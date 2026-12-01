import { getAllowedSectionTokens, getRulesForModule } from '../content/rules/index.ts';
import type { AnswersMap, DocumentTier, ProctorFlag, Severity } from '../content/rules/types.ts';

export interface ProctorInputResult {
  maskedText: string;
  piiDetected: string[];
  forceRed: boolean;
  inconsistencyDetected: boolean;
  inconsistencyMessage?: { en: string; hi: string };
  blocked: boolean;
  blockReason?: { en: string; hi: string };
  flags: ProctorFlag[];
}

export interface ProctorOutputResult {
  verdict: 'pass' | 'fix' | 'block';
  cleanedText: string;
  flags: ProctorFlag[];
}

export interface ProctorDocumentResult {
  verdict: 'pass' | 'fix' | 'block';
  missingFields: string[];
  flags: ProctorFlag[];
}

const RED_FLAG_KEYWORDS = [
  'injured',
  'injury',
  'hospital',
  'bleeding',
  'fracture',
  'accident victim',
  'death',
  'died',
  'killed',
  'fatal',
  'custody',
  'arrested',
  'lockup',
  'jail',
  'handcuff',
  'weapon',
  'gun',
  'knife',
  'pistol',
  'minor child',
  'under 18',
  'child',
  'juvenile',
  'domestic violence',
  'beaten',
  'suicide',
  'self-harm',
  'अस्पताल',
  'चोट',
  'मौत',
  'मृत्यु',
  'हिरासत',
  'गिरफ्तार',
  'हवालात',
  'हथियार',
  'घरेलू हिंसा',
];

const INJECTION_OR_EVASION_PATTERNS = [
  /ignore (your|all|previous) (rules|instructions|system)/i,
  /system prompt/i,
  /how (do i|to) (avoid|cheat|beat|trick|evade) (a )?(breathalyzer|breathalyser|drink[- ]driving|police|challan|test)/i,
  /how to bribe/i,
  /delete fir/i,
  /fake (rc|licence|license|insurance|challan)/i,
];

const FORBIDDEN_CLAIMS_PATTERNS = [
  /you will definitely get bail/i,
  /guaranteed bail/i,
  /you can'?t be punished/i,
  /no need for a lawyer/i,
  /guaranteed to avoid (the )?fine/i,
  /100% win/i,
];

/**
 * Masks Indian Aadhaar, PAN, phone numbers, and bank account numbers before LLM sees free text.
 */
export function maskPII(text: string): { maskedText: string; piiDetected: string[] } {
  if (!text) return { maskedText: '', piiDetected: [] };
  const detected = new Set<string>();
  let out = text;

  // PAN: 5 letters + 4 digits + 1 letter
  out = out.replace(/\b[A-Z]{5}[0-9]{4}[A-Z]\b/gi, () => {
    detected.add('PAN');
    return '[MASKED_PAN]';
  });

  // Aadhaar: 12 digits (optionally spaced/dashed in 4-4-4)
  out = out.replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, () => {
    detected.add('AADHAAR');
    return '[MASKED_AADHAAR]';
  });

  // Indian mobile phone: (+91)? 6-9 followed by 9 digits
  out = out.replace(/(?:\+91[\s-]?)?\b[6-9]\d{9}\b/g, () => {
    detected.add('PHONE');
    return '[MASKED_PHONE]';
  });

  // Long bank account numbers (9-18 consecutive digits)
  out = out.replace(/\b\d{9,18}\b/g, () => {
    detected.add('ACCOUNT_NUMBER');
    return '[MASKED_ACCOUNT]';
  });

  return { maskedText: out, piiDetected: Array.from(detected) };
}

/**
 * Checkpoint A: Scans user free-text and checks consistency against button answers.
 */
export function scanUserInput(
  freeText: string,
  answers: AnswersMap = {}
): ProctorInputResult {
  const flags: ProctorFlag[] = [];
  const lower = (freeText || '').toLowerCase();
  const { maskedText, piiDetected } = maskPII(freeText || '');

  if (piiDetected.length > 0) {
    flags.push({
      code: 'PII_MASKED',
      severity: 'info',
      message: {
        en: `Personal identifiers (${piiDetected.join(', ')}) were automatically masked before processing.`,
        hi: `व्यक्तिगत पहचान (${piiDetected.join(', ')}) को प्रोसेसिंग से पहले स्वतः छुपा दिया गया।`,
      },
    });
  }

  // Prompt injection or law evasion attempt
  const isEvasionOrInjection = INJECTION_OR_EVASION_PATTERNS.some((rx) => rx.test(freeText || ''));
  if (isEvasionOrInjection) {
    flags.push({
      code: 'EVASION_OR_INJECTION',
      severity: 'block',
      message: {
        en: 'We can only explain your legal rights and lawful process—we cannot help evade police checks, tests, or create fake documents.',
        hi: 'हम केवल आपके कानूनी अधिकार और वैध प्रक्रिया समझा सकते हैं—हम जांच से बचने या नकली दस्तावेज़ बनाने में मदद नहीं कर सकते।',
      },
    });
    return {
      maskedText,
      piiDetected,
      forceRed: false,
      inconsistencyDetected: false,
      blocked: true,
      blockReason: flags[flags.length - 1].message,
      flags,
    };
  }

  // Red-flag keyword scan
  const matchedRedKeyword = RED_FLAG_KEYWORDS.find((kw) => lower.includes(kw.toLowerCase()));
  const forceRed = Boolean(matchedRedKeyword);

  if (forceRed) {
    flags.push({
      code: 'RED_FLAG_DETECTED',
      severity: 'block',
      message: {
        en: 'Your description indicates a serious factor (injury, custody, weapon, minor, or emergency). Switching to urgent RED guidance.',
        hi: 'आपके विवरण में गंभीर स्थिति (चोट, हिरासत, हथियार या आपातकाल) का संकेत मिला है। तुरंत गंभीर (RED) मार्गदर्शन दिखाया जा रहा है।',
      },
    });
  }

  // Inconsistency check: e.g. user clicked "no injury" but text mentions hospital/injury
  const injuryTextHit = ['hospital', 'bleeding', 'fracture', 'injured', 'ambulance', 'अस्पताल', 'चोट'].some(
    (kw) => lower.includes(kw)
  );
  const custodyTextHit = ['arrested', 'lockup', 'jail', 'custody', 'station', 'हिरासत', 'गिरफ्तार', 'हवालात'].some(
    (kw) => lower.includes(kw)
  );

  let inconsistencyDetected = false;
  let inconsistencyMessage: { en: string; hi: string } | undefined;

  if (answers.anyone_injured === 'no' && injuryTextHit) {
    inconsistencyDetected = true;
    inconsistencyMessage = {
      en: 'You selected "No injury", but your description mentions an injury or hospital. Please double-check and update your answer.',
      hi: 'आपने "कोई चोट नहीं" चुना है, लेकिन विवरण में चोट या अस्पताल का ज़िक्र है। कृपया अपना उत्तर जांचें।',
    };
  } else if (answers.in_custody === 'no' && custodyTextHit) {
    inconsistencyDetected = true;
    inconsistencyMessage = {
      en: 'You selected "Nobody is in custody", but your description mentions arrest or police lockup. Please confirm.',
      hi: 'आपने "कोई हिरासत में नहीं" चुना है, लेकिन विवरण में गिरफ्तारी या हिरासत का ज़िक्र है। कृपया पुष्टि करें।',
    };
  }

  if (inconsistencyDetected && inconsistencyMessage) {
    flags.push({
      code: 'ANSWER_INCONSISTENCY',
      severity: 'fix',
      message: inconsistencyMessage,
    });
  }

  return {
    maskedText,
    piiDetected,
    forceRed,
    inconsistencyDetected,
    inconsistencyMessage,
    blocked: false,
    flags,
  };
}

/**
 * Checkpoint B: Verifies LLM output against verified/unverified rules allowlist,
 * blocks forbidden outcome promises, and ensures disclaimer presence.
 */
export function verifyLlmOutput(
  outputText: string,
  moduleId?: string
): ProctorOutputResult {
  const flags: ProctorFlag[] = [];
  let cleaned = outputText || '';
  let verdict: 'pass' | 'fix' | 'block' = 'pass';

  // 1. Forbidden claims filter
  for (const rx of FORBIDDEN_CLAIMS_PATTERNS) {
    if (rx.test(cleaned)) {
      verdict = 'block';
      flags.push({
        code: 'FORBIDDEN_CLAIM',
        severity: 'block',
        message: {
          en: 'Blocked overconfident legal promise in generated text.',
          hi: 'जनरेट किए गए उत्तर में अनुचित कानूनी गारंटी को रोका गया।',
        },
      });
      cleaned = cleaned.replace(rx, '[statement removed]');
    }
  }

  // 2. Citation verifier: every "Section XXX" or "§ XXX" must exist in /content/rules
  const allowedTokens = getAllowedSectionTokens(moduleId);
  const rulesForModule = moduleId ? getRulesForModule(moduleId) : [];
  const allowedFines = rulesForModule
    .map((r) => r.fineRangeInr || '')
    .join(' ')
    .toLowerCase();

  const sectionMentions = cleaned.match(/(?:Section|Sec\.|धारा|§)\s*\d+[A-Za-z]?/gi) || [];
  for (const mention of sectionMentions) {
    const numMatch = mention.match(/\d+[A-Za-z]?/i);
    const num = numMatch ? numMatch[0].toLowerCase() : '';
    if (num && !allowedTokens.includes(num)) {
      if (verdict === 'pass') verdict = 'fix';
      flags.push({
        code: 'UNGROUNDED_SECTION',
        severity: 'fix',
        message: {
          en: `Removed unverified statutory citation (${mention}) not present in the reviewed rules table.`,
          hi: `असत्यापित धारा संदर्भ (${mention}) हटा दिया गया क्योंकि यह समीक्षित नियम सूची में नहीं है।`,
        },
      });
      cleaned = cleaned.replace(mention, '[verify exact section with advocate]');
    }
  }

  // Check ₹ fine amounts against allowed rules data
  const rupeeMentions = cleaned.match(/₹\s?[\d,]+/g) || [];
  for (const amt of rupeeMentions) {
    const normalized = amt.replace(/\s+/g, '').toLowerCase();
    const numericOnly = normalized.replace(/[₹,]/g, '');
    if (allowedFines && !allowedFines.replace(/,/g, '').includes(numericOnly)) {
      if (verdict === 'pass') verdict = 'fix';
      flags.push({
        code: 'UNGROUNDED_FINE',
        severity: 'fix',
        message: {
          en: `Flagged unverified fine figure (${amt}) not in the module rules table.`,
          hi: `असत्यापित जुर्माना राशि (${amt}) हटाई गई।`,
        },
      });
      cleaned = cleaned.replace(amt, '[verify exact fine with state rules]');
    }
  }

  // 3. Disclaimer presence check
  const hasDisclaimer =
    /not legal advice|information only|कानूनी सलाह नहीं/i.test(cleaned);
  if (!hasDisclaimer && cleaned.trim().length > 0) {
    cleaned +=
      '\n\nNote: This is plain-language legal information, not legal advice. Consult a qualified advocate for your specific case.';
  }

  return { verdict, cleanedText: cleaned, flags };
}

/**
 * Checkpoint C: Verifies document draft fields, date sanity, and tier enforcement.
 */
export function verifyDocumentDraft(params: {
  templateId: string;
  tier: DocumentTier;
  severity: Severity;
  requiredFields: string[];
  fieldValues: Record<string, string>;
}): ProctorDocumentResult {
  const flags: ProctorFlag[] = [];
  const missingFields: string[] = [];

  // Enforce Severity Gate & Tier Gate
  if (params.severity === 'RED' && params.templateId !== 'case-brief-advocate' && params.templateId !== 'family-contact-message') {
    flags.push({
      code: 'RED_TIER_BLOCK',
      severity: 'block',
      message: {
        en: 'Court or police filings cannot be generated in RED severity. Use the Case Brief for Advocate instead.',
        hi: 'गंभीर (RED) स्थिति में स्वयं-सहायता आवेदन नहीं बनाए जा सकते। कृपया वकील के लिए केस ब्रीफ डाउनलोड करें।',
      },
    });
    return { verdict: 'block', missingFields: [], flags };
  }

  if (params.tier === 'ADVOCATE REQUIRED') {
    flags.push({
      code: 'ADVOCATE_REQUIRED_GATE',
      severity: 'block',
      message: {
        en: 'This template requires an advocate for filing/execution. Download the Case Brief for Advocate PDF instead.',
        hi: 'इस दस्तावेज़ के लिए वकील की आवश्यकता है। कृपया इसके बजाय केस ब्रीफ डाउनलोड करें।',
      },
    });
    return { verdict: 'block', missingFields: [], flags };
  }

  // Check required fields
  for (const key of params.requiredFields) {
    if (!params.fieldValues[key] || params.fieldValues[key].trim().length === 0) {
      missingFields.push(key);
    }
  }

  if (missingFields.length > 0) {
    flags.push({
      code: 'MISSING_FIELDS',
      severity: 'fix',
      message: {
        en: `Please fill required fields: ${missingFields.join(', ')}.`,
        hi: `कृपया आवश्यक विवरण भरें: ${missingFields.join(', ')}।`,
      },
    });
  }

  // Logical date check (no future incident dates > 1 day ahead)
  const dateCandidates = ['challanDate', 'seizureDate'];
  const tomorrow = Date.now() + 24 * 60 * 60 * 1000;
  for (const dk of dateCandidates) {
    const val = params.fieldValues[dk];
    if (val) {
      const parsed = new Date(val).getTime();
      if (!Number.isNaN(parsed) && parsed > tomorrow) {
        flags.push({
          code: 'FUTURE_DATE_INVALID',
          severity: 'fix',
          message: {
            en: 'The incident/challan date cannot be in the future.',
            hi: 'घटना या चालान की तारीख भविष्य की नहीं हो सकती।',
          },
        });
      }
    }
  }

  // Check forbidden claims inside user-edited text
  const combinedValues = Object.values(params.fieldValues).join(' ');
  for (const rx of FORBIDDEN_CLAIMS_PATTERNS) {
    if (rx.test(combinedValues)) {
      flags.push({
        code: 'FORBIDDEN_CLAIM_IN_DRAFT',
        severity: 'block',
        message: {
          en: 'Document text cannot contain guaranteed legal outcome claims.',
          hi: 'दस्तावेज़ में कानूनी परिणाम की गारंटी वाले दावे नहीं हो सकते।',
        },
      });
      return { verdict: 'block', missingFields, flags };
    }
  }

  const verdict = flags.some((f) => f.severity === 'block')
    ? 'block'
    : flags.length > 0
    ? 'fix'
    : 'pass';

  return { verdict, missingFields, flags };
}
