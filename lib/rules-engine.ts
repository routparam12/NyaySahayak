import { RULES_BY_ID } from '../content/rules/index.ts';
import type {
  AnswersMap,
  ComputedDeadline,
  LegalModule,
  LegalRule,
  LocalizedText,
  ModuleQuestion,
  ResultEvaluation,
  Severity,
  SeverityCondition,
} from '../content/rules/types.ts';

function matchesCriterion(
  answers: AnswersMap,
  criterion: { questionId: string; equals?: string | string[]; includes?: string }
): boolean {
  const ans = answers[criterion.questionId];
  if (ans === undefined || ans === null) return false;

  if (criterion.equals !== undefined) {
    const targets = Array.isArray(criterion.equals) ? criterion.equals : [criterion.equals];
    if (Array.isArray(ans)) {
      return ans.some((v) => targets.includes(v));
    }
    return targets.includes(ans);
  }

  if (criterion.includes !== undefined) {
    if (Array.isArray(ans)) {
      return ans.includes(criterion.includes);
    }
    return String(ans).toLowerCase().includes(criterion.includes.toLowerCase());
  }

  return false;
}

export function isQuestionVisible(question: ModuleQuestion, answers: AnswersMap): boolean {
  if (!question.showIf || question.showIf.length === 0) return true;
  return question.showIf.every((cond) => {
    const val = answers[cond.questionId];
    if (cond.equals !== undefined) {
      const targets = Array.isArray(cond.equals) ? cond.equals : [cond.equals];
      if (Array.isArray(val)) return val.some((v) => targets.includes(v));
      return typeof val === 'string' && targets.includes(val);
    }
    if (cond.notEquals !== undefined) {
      return val !== cond.notEquals;
    }
    return true;
  });
}

export function getVisibleQuestions(module: LegalModule, answers: AnswersMap): ModuleQuestion[] {
  return module.questions.filter((q) => isQuestionVisible(q, answers));
}

/**
 * Finds the next unanswered visible question index, or returns -1 when complete.
 * Used when extraction pre-fills some answers so already-answered questions are skipped.
 */
export function findNextUnansweredIndex(
  module: LegalModule,
  answers: AnswersMap,
  startIndex = 0
): number {
  const visible = getVisibleQuestions(module, answers);
  for (let i = startIndex; i < visible.length; i++) {
    const q = visible[i];
    const val = answers[q.id];
    const isEmpty = val === undefined || val === '' || (Array.isArray(val) && val.length === 0);
    if (isEmpty) return i;
  }
  return -1;
}

function conditionMatches(cond: SeverityCondition, answers: AnswersMap): boolean {
  if (cond.whenAll && cond.whenAll.length > 0) {
    const allOk = cond.whenAll.every((c) => matchesCriterion(answers, c));
    if (!allOk) return false;
  }
  if (cond.whenAny && cond.whenAny.length > 0) {
    const anyOk = cond.whenAny.some((c) => matchesCriterion(answers, c));
    if (!anyOk) return false;
  }
  return Boolean((cond.whenAll && cond.whenAll.length > 0) || (cond.whenAny && cond.whenAny.length > 0));
}

/**
 * Deterministic Severity Gate.
 * Hard-coded RED triggers (injury, custody, death, non-bailable/serious, proctor red flag)
 * ALWAYS force RED and cannot be overridden by user options or LLM output.
 */
export function evaluateSeverity(
  module: LegalModule,
  answers: AnswersMap,
  proctorRedOverride = false
): { severity: Severity; reason: LocalizedText; redFlagTriggered: boolean } {
  // Global non-overridable RED triggers across all modules
  const universalRed =
    proctorRedOverride ||
    answers.anyone_injured === 'yes' ||
    answers.in_custody === 'yes' ||
    answers.situation_type === 'detained_or_arrested' ||
    answers.alleged_offence === 'serious';

  if (universalRed) {
    // Prefer matching RED rule reason from module if present, otherwise standard urgent reason
    const redRule = module.severityRules.find(
      (r) => r.severity === 'RED' && conditionMatches(r, answers)
    );
    return {
      severity: 'RED',
      redFlagTriggered: true,
      reason:
        redRule?.reason ?? {
          en: 'Injury, police custody, or a serious/non-bailable situation was detected. Self-serve flow is stopped — speak with a qualified advocate or free legal aid immediately.',
          hi: 'चोट, पुलिस हिरासत या गंभीर/गैर-जमानती स्थिति पाई गई है। स्वयं-सहायता प्रक्रिया रोक दी गई है — कृपया तुरंत वकील या निःशुल्क कानूनी सहायता से संपर्क करें।',
        },
    };
  }

  // Evaluate RED rules in module
  for (const rule of module.severityRules) {
    if (rule.severity === 'RED' && conditionMatches(rule, answers)) {
      return {
        severity: 'RED',
        redFlagTriggered: true,
        reason: rule.reason,
      };
    }
  }

  // Evaluate AMBER rules in module
  for (const rule of module.severityRules) {
    if (rule.severity === 'AMBER' && conditionMatches(rule, answers)) {
      return {
        severity: 'AMBER',
        redFlagTriggered: false,
        reason: rule.reason,
      };
    }
  }

  // Fallback to module defaultSeverity
  return {
    severity: module.defaultSeverity,
    redFlagTriggered: module.defaultSeverity === 'RED',
    reason:
      module.defaultSeverity === 'AMBER'
        ? {
            en: 'Guided action recommended — consult an advocate before formal submissions.',
            hi: 'सावधानीपूर्वक मार्गदर्शन आवश्यक — औपचारिक आवेदन से पहले वकील से सलाह लें।',
          }
        : {
            en: 'Minor situation with no injury or custody — self-serve steps are available.',
            hi: 'बिना चोट या हिरासत वाला सामान्य मामला — आप स्वयं कार्रवाई कर सकते हैं।',
          },
  };
}

export function computeDeadlines(
  module: LegalModule,
  answers: AnswersMap,
  referenceDate: Date = new Date()
): ComputedDeadline[] {
  const stateCode = typeof answers.state === 'string' ? answers.state : '';

  return module.deadlines.map((def) => {
    const days = (stateCode && def.stateOverrides?.[stateCode]) || def.baseDays;
    let baseDate = new Date(referenceDate);

    if (def.dateAnswerKey && typeof answers[def.dateAnswerKey] === 'string' && answers[def.dateAnswerKey]) {
      const parsed = new Date(answers[def.dateAnswerKey] as string);
      if (!Number.isNaN(parsed.getTime())) {
        baseDate = parsed;
      }
    }

    const due = new Date(baseDate.getTime() + days * 24 * 60 * 60 * 1000);
    const msPerDay = 24 * 60 * 60 * 1000;
    const daysRemaining = Math.ceil((due.getTime() - referenceDate.getTime()) / msPerDay);

    return {
      id: def.id,
      label: def.label,
      dueDateIso: due.toISOString().slice(0, 10),
      daysRemaining,
      verified: def.verified,
      reminderText: def.reminderText,
    };
  });
}

export function evaluateResult(
  module: LegalModule,
  answers: AnswersMap,
  proctorRedOverride = false,
  referenceDate: Date = new Date()
): ResultEvaluation {
  const { severity, reason, redFlagTriggered } = evaluateSeverity(
    module,
    answers,
    proctorRedOverride
  );

  const guidance = module.resultTemplates[severity];
  const citedRules: LegalRule[] = module.ruleIds
    .map((id) => RULES_BY_ID[id])
    .filter((r): r is LegalRule => Boolean(r));

  const deadlines = computeDeadlines(module, answers, referenceDate);

  // Enforce Severity Gate on Documents:
  // In RED, never offer self-serve court filings — only Case Brief / Family Alert if permitted.
  const documents = module.documents.filter((doc) => {
    if (severity === 'RED') {
      return doc.templateId === 'case-brief-advocate' || doc.templateId === 'family-contact-message';
    }
    if (doc.minSeverityAllowed && !doc.minSeverityAllowed.includes(severity)) {
      return false;
    }
    return true;
  });

  return {
    moduleId: module.id,
    severity,
    severityReason: reason,
    redFlagTriggered,
    guidance,
    citedRules,
    officialLinks: module.officialLinks,
    deadlines,
    documents,
    papersChecklist: module.papersChecklist,
    reviewedBy: module.reviewedBy,
    lastReviewedDate: module.lastReviewedDate,
    version: module.version,
  };
}
