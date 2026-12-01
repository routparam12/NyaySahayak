import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { MODULES_BY_ID, REGISTERED_MODULES } from './content/modules/index.ts';
import { TEMPLATES_BY_ID } from './content/templates/index.ts';
import { SITE_CONFIG } from './content/site-config.ts';
import type { AnswersMap, Language, Severity } from './content/rules/types.ts';
import {
  evaluateResult,
  findNextUnansweredIndex,
  getVisibleQuestions,
} from './lib/rules-engine.ts';
import {
  maskPII,
  scanUserInput,
  verifyDocumentDraft,
  verifyLlmOutput,
} from './lib/proctor.ts';

const PORT = Number(process.env.PORT || 3000);
const FASTAPI_BACKEND_URL = (process.env.FASTAPI_BACKEND_URL || '').replace(/\/+$/, '');
const SESSION_TTL_MS = 45 * 60 * 1000; // 45 minutes

// Ephemeral in-memory session store (TTL encrypted-mindset: wiped on expiry or Delete Everything)
interface SessionRecord {
  id: string;
  createdAt: number;
  expiresAt: number;
  moduleId?: string;
  answers: AnswersMap;
  proctorRedOverride: boolean;
  language: Language;
}

const sessions = new Map<string, SessionRecord>();

// Anonymous telemetry & logs (NO PII, NO user text)
const analyticsEvents: Array<{
  ts: string;
  moduleId: string;
  stepReached?: number;
  severity?: Severity;
  docTypeDownloaded?: string;
  language: Language;
  state?: string;
}> = [];

const proctorLogs: Array<{
  ts: string;
  eventType: 'block' | 'fix';
  ruleId: string;
  moduleId?: string;
}> = [];

const feedbackLogs: Array<{
  ts: string;
  moduleId: string;
  step?: number;
  reason: string;
}> = [];

const somethingElseLogs: Array<{
  ts: string;
  category: string;
  cleanedSummary: string;
}> = [];

const handoffRequests: Array<{
  ts: string;
  name: string;
  phone: string;
  city: string;
  briefMasked: string;
  autoDeleteAt: string;
}> = [];

setInterval(() => {
  const now = Date.now();
  for (const [id, sess] of sessions.entries()) {
    if (sess.expiresAt <= now) {
      sessions.delete(id);
    }
  }
}, 5 * 60 * 1000).unref();

function isLlmEnabled(): boolean {
  const provider = (process.env.LLM_PROVIDER || 'gemini').toLowerCase();
  if (provider === 'none' || provider === 'off' || provider === 'disabled') {
    return false;
  }
  const key = process.env.GEMINI_API_KEY || '';
  return Boolean(key && key !== 'MY_GEMINI_API_KEY');
}

function getGeminiClient(): GoogleGenAI | null {
  if (!isLlmEnabled()) return null;
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function deterministicUnderstand(text: string): {
  moduleId: string;
  confidence: number;
  extractedAnswers: AnswersMap;
} {
  const lower = text.toLowerCase();
  const extractedAnswers: AnswersMap = {};

  if (
    lower.includes('hospital') ||
    lower.includes('injur') ||
    lower.includes('accident') ||
    lower.includes('चोट') ||
    lower.includes('अस्पताल')
  ) {
    extractedAnswers.anyone_injured = 'yes';
  }
  if (
    lower.includes('custody') ||
    lower.includes('arrest') ||
    lower.includes('lockup') ||
    lower.includes('thana') ||
    lower.includes('थाने') ||
    lower.includes('गिरफ्तार') ||
    lower.includes('हिरासत')
  ) {
    extractedAnswers.in_custody = 'yes';
  }

  // Match Notice / Summons
  if (
    /notice|summon|warrant|legal letter|court sms|समन|नोटिस/.test(lower) &&
    !/challan|चालान|traffic/.test(lower)
  ) {
    return { moduleId: 'notice-explainer', confidence: 0.85, extractedAnswers };
  }

  // Match Police stop / arrest
  if (
    /police|arrest|detain|station|fir|thana|questioning|पुलिस|गिरफ्तार|थाना|हिरासत/.test(lower) &&
    !/challan|vehicle|scooter|bike|car|breathaly|drink|driving|चालान|वाहन|स्कूटर/.test(lower)
  ) {
    if (extractedAnswers.in_custody === 'yes') {
      extractedAnswers.situation_type = 'detained_or_arrested';
    }
    return { moduleId: 'police-stop', confidence: 0.85, extractedAnswers };
  }

  // Match Traffic Challan
  if (
    /challan|traffic|breathaly|drink|drunk|seize|impound|licence|license|puc|helmet|overspeed|parivahan|चालान|ट्रैफिक|वाहन|स्कूटर|बाइक|लाइसेंस|शराब/.test(
      lower
    )
  ) {
    if (/drink|drunk|alcohol|breathaly|शराब/.test(lower)) {
      extractedAnswers.what_happened = 'drink_driving';
    } else if (/seize|impound|ज़ब्त/.test(lower)) {
      extractedAnswers.what_happened = 'vehicle_seized';
    } else if (/court|लोक अदालत|वर्चुअल/.test(lower)) {
      extractedAnswers.what_happened = 'court_notice';
    } else if (/e-?challan|echallan|sms|camera|ई-चालान/.test(lower)) {
      extractedAnswers.what_happened = 'e_challan';
    } else if (/stopped|पुलिस ने रोका/.test(lower)) {
      extractedAnswers.what_happened = 'stopped_police';
    }
    return { moduleId: 'traffic-challan', confidence: 0.85, extractedAnswers };
  }

  return { moduleId: 'something-else', confidence: 0.35, extractedAnswers };
}

function logProctorFlags(
  flags: Array<{ code: string; severity: 'info' | 'fix' | 'block' }>,
  moduleId?: string
) {
  for (const f of flags) {
    if (f.severity === 'block' || f.severity === 'fix') {
      proctorLogs.push({
        ts: new Date().toISOString(),
        eventType: f.severity,
        ruleId: f.code,
        moduleId,
      });
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '8mb' }));

  // Optional FastAPI Backend Proxy (active when FASTAPI_BACKEND_URL is set, e.g. in Docker Compose)
  if (FASTAPI_BACKEND_URL) {
    app.use('/api', async (req, res, next) => {
      try {
        const targetPath = req.originalUrl.replace(/^\/api/, '') || '/';
        const targetUrl = `${FASTAPI_BACKEND_URL}${targetPath}`;
        const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
        const upstream = await fetch(targetUrl, {
          method: req.method,
          headers: {
            'Content-Type': req.headers['content-type'] || 'application/json',
          },
          body: hasBody ? JSON.stringify(req.body ?? {}) : undefined,
        });

        res.status(upstream.status);
        const ct = upstream.headers.get('content-type');
        if (ct) res.setHeader('Content-Type', ct);
        const cd = upstream.headers.get('content-disposition');
        if (cd) res.setHeader('Content-Disposition', cd);

        if (!upstream.body) {
          res.end();
          return;
        }

        if (ct && ct.includes('text/event-stream')) {
          res.setHeader('Cache-Control', 'no-cache');
          res.setHeader('Connection', 'keep-alive');
          const reader = upstream.body.getReader();
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value) res.write(Buffer.from(value));
          }
          res.end();
          return;
        }

        const buf = Buffer.from(await upstream.arrayBuffer());
        res.send(buf);
      } catch (err) {
        console.warn('FastAPI proxy error, falling back to local handler:', err);
        next();
      }
    });
  }

  // 1. Session Management
  app.post('/api/session', (req, res) => {
    const id = crypto.randomUUID();
    const now = Date.now();
    const language: Language = req.body?.language === 'hi' ? 'hi' : 'en';
    const session: SessionRecord = {
      id,
      createdAt: now,
      expiresAt: now + SESSION_TTL_MS,
      answers: {},
      proctorRedOverride: false,
      language,
    };
    sessions.set(id, session);
    res.json({ sessionId: id, expiresAt: new Date(session.expiresAt).toISOString() });
  });

  app.delete('/api/session/:id', (req, res) => {
    const id = req.params.id;
    sessions.delete(id);
    res.json({ deleted: true });
  });

  // 2. Understand free-text / voice transcript -> module + extracted answers
  app.post('/api/understand', async (req, res) => {
    try {
      const rawText = String(req.body?.text || '').trim();
      const language: Language = req.body?.language === 'hi' ? 'hi' : 'en';
      if (!rawText) {
        res.status(400).json({ error: 'Text is required' });
        return;
      }

      // Proctor Checkpoint A
      const proctor = scanUserInput(rawText, {});
      logProctorFlags(proctor.flags);

      if (proctor.blocked) {
        res.status(400).json({
          blocked: true,
          message: proctor.blockReason,
          flags: proctor.flags,
        });
        return;
      }

      // Deterministic baseline always computed first
      const fallback = deterministicUnderstand(proctor.maskedText);

      const ai = getGeminiClient();
      if (!ai) {
        res.json({
          ...fallback,
          forceRed: proctor.forceRed,
          proctorFlags: proctor.flags,
          usedLlm: false,
        });
        return;
      }

      try {
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Classify this user legal help request in India (English, Hindi, or Hinglish) into one module and extract any obvious facts.
Available modules:
- "traffic-challan": traffic e-challan, stopped by traffic police, breathalyser/drink-driving, vehicle/RC/DL seized, virtual court traffic notice.
- "police-stop": police stopped/questioned/detained/arrested someone, lockup, FIR inquiry.
- "notice-explainer": received a legal notice, court summons, or official legal letter to understand.
- "something-else": cheque bounce, cyber fraud, landlord/rent, consumer, RTI, or unclear.

User text (PII already masked): "${proctor.maskedText}"`,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            systemInstruction:
              'You are a legal intake router for India. Never invent facts. Extract only facts explicitly stated.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                moduleId: {
                  type: Type.STRING,
                  description: 'One of traffic-challan, police-stop, notice-explainer, something-else',
                },
                confidence: {
                  type: Type.NUMBER,
                  description: 'Confidence score between 0 and 1',
                },
                what_happened: { type: Type.STRING },
                anyone_injured: { type: Type.STRING },
                in_custody: { type: Type.STRING },
                vehicle_type: { type: Type.STRING },
                first_or_repeat: { type: Type.STRING },
                situation_type: { type: Type.STRING },
              },
              required: ['moduleId', 'confidence'],
            },
          },
        });

        const parsed = JSON.parse((response.text || '{}').trim());
        const validModule = ['traffic-challan', 'police-stop', 'notice-explainer', 'something-else'].includes(
          parsed.moduleId
        )
          ? parsed.moduleId
          : fallback.moduleId;

        const extractedAnswers: AnswersMap = { ...fallback.extractedAnswers };
        if (['e_challan', 'stopped_police', 'drink_driving', 'vehicle_seized', 'court_notice'].includes(parsed.what_happened)) {
          extractedAnswers.what_happened = parsed.what_happened;
        }
        if (['yes', 'no'].includes(parsed.anyone_injured)) {
          extractedAnswers.anyone_injured = parsed.anyone_injured;
        }
        if (['yes', 'no'].includes(parsed.in_custody)) {
          extractedAnswers.in_custody = parsed.in_custody;
        }
        if (['two_wheeler', 'car_lmv', 'commercial'].includes(parsed.vehicle_type)) {
          extractedAnswers.vehicle_type = parsed.vehicle_type;
        }
        if (['first', 'repeat'].includes(parsed.first_or_repeat)) {
          extractedAnswers.first_or_repeat = parsed.first_or_repeat;
        }
        if (['questioned', 'detained_or_arrested'].includes(parsed.situation_type)) {
          extractedAnswers.situation_type = parsed.situation_type;
        }

        // Proctor red-flag cannot be downgraded by LLM
        if (proctor.forceRed) {
          if (validModule === 'traffic-challan') extractedAnswers.anyone_injured = extractedAnswers.anyone_injured || 'yes';
        }

        res.json({
          moduleId: validModule,
          confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0.8,
          extractedAnswers,
          forceRed: proctor.forceRed,
          proctorFlags: proctor.flags,
          language,
          usedLlm: true,
        });
      } catch (llmErr) {
        console.warn('LLM /api/understand fallback used:', llmErr);
        res.json({
          ...fallback,
          forceRed: proctor.forceRed,
          proctorFlags: proctor.flags,
          usedLlm: false,
        });
      }
    } catch (err) {
      console.error('/api/understand error:', err);
      res.status(500).json({ error: 'Unable to process request' });
    }
  });

  // 3. Get module definition
  app.get('/api/module/:id', (req, res) => {
    const mod = MODULES_BY_ID[req.params.id];
    if (!mod) {
      res.status(404).json({ error: 'Module not found' });
      return;
    }
    res.json(mod);
  });

  app.get('/api/modules', (_req, res) => {
    res.json(REGISTERED_MODULES);
  });

  // 4. Submit one flow answer -> Proctor Checkpoint A -> next question or ready for result
  app.post('/api/flow/answer', (req, res) => {
    const { sessionId, moduleId, questionId, value, answers = {}, freeTextNote = '' } = req.body || {};
    const mod = MODULES_BY_ID[moduleId];
    if (!mod) {
      res.status(404).json({ error: 'Module not found' });
      return;
    }

    const updatedAnswers: AnswersMap = { ...answers };
    if (questionId && value !== undefined) {
      updatedAnswers[questionId] = value;
    }

    const qDef = mod.questions.find((q) => q.id === questionId);
    const valueText = qDef?.type === 'text' && typeof value === 'string' ? value : '';
    const textToScan = `${freeTextNote} ${valueText}`.trim();
    const proctor = scanUserInput(textToScan, updatedAnswers);
    logProctorFlags(proctor.flags, moduleId);

    if (sessionId && sessions.has(sessionId)) {
      const s = sessions.get(sessionId)!;
      s.moduleId = moduleId;
      s.answers = updatedAnswers;
      if (proctor.forceRed) s.proctorRedOverride = true;
      s.expiresAt = Date.now() + SESSION_TTL_MS;
    }

    const visible = getVisibleQuestions(mod, updatedAnswers);
    const currentIndex = visible.findIndex((q) => q.id === questionId);
    const nextIndex = findNextUnansweredIndex(
      mod,
      updatedAnswers,
      currentIndex >= 0 ? currentIndex + 1 : 0
    );

    res.json({
      answers: updatedAnswers,
      nextQuestionIndex: nextIndex,
      isComplete: nextIndex === -1,
      proctor,
    });
  });

  // 5. Evaluate deterministic Rules Engine result
  app.post('/api/result', (req, res) => {
    const { moduleId, answers = {}, proctorRedOverride = false } = req.body || {};
    const mod = MODULES_BY_ID[moduleId];
    if (!mod) {
      res.status(404).json({ error: 'Module not found' });
      return;
    }
    const evaluation = evaluateResult(mod, answers, Boolean(proctorRedOverride));
    res.json(evaluation);
  });

  // 6. Streamed plain-language LLM explanation (SSE) with Proctor Checkpoint B
  app.post('/api/explain', async (req, res) => {
    const { moduleId, answers = {}, language = 'en', proctorRedOverride = false } = req.body || {};
    const mod = MODULES_BY_ID[moduleId];
    if (!mod) {
      res.status(404).json({ error: 'Module not found' });
      return;
    }

    const evaluation = evaluateResult(mod, answers, Boolean(proctorRedOverride));

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const sendEvent = (payload: Record<string, unknown>) => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    const ai = getGeminiClient();
    if (!ai) {
      const fallbackText =
        language === 'hi'
          ? `${evaluation.guidance.headline.hi}\n\n${evaluation.guidance.summary.hi}\n\nयह केवल कानूनी जानकारी है, कानूनी सलाह नहीं। किसी गंभीर मामले में वकील से परामर्श अवश्य करें।`
          : `${evaluation.guidance.headline.en}\n\n${evaluation.guidance.summary.en}\n\nNote: This is plain-language legal information, not legal advice. Consult a qualified advocate for your situation.`;
      sendEvent({ chunk: fallbackText, done: true, usedLlm: false });
      res.end();
      return;
    }

    try {
      const rulesContext = evaluation.citedRules
        .map(
          (r) =>
            `- ${r.act} ${r.section}${r.legacySection ? ` (${r.legacySection})` : ''}: ${r.title.en}. ${r.summary.en} ${r.fineRangeInr ? `Fine note: ${r.fineRangeInr}` : ''} [Verified: ${r.verified}]`
        )
        .join('\n');

      const prompt = `Explain this Indian legal situation in plain, calm, empathetic Class-8 reading-level ${language === 'hi' ? 'Hindi (natural spoken Devanagari)' : 'English'}.
STRICT RULES:
1. Severity is ${evaluation.severity}: ${evaluation.severityReason.en}. Never contradict this severity.
2. You may ONLY cite section numbers, fines, and deadlines listed in the VERIFIED/REVIEWED RULES below. Do NOT invent any other section number, fine amount, or deadline.
3. Never promise bail, guaranteed acquittal, or avoiding fines. Frame everything as "know your rights and the lawful process".
4. Keep it concise (3 short paragraphs / bullet points) and end with: "${SITE_CONFIG.disclaimer[language as Language]}".

User structured answers: ${JSON.stringify(answers)}

ALLOWED RULES TABLE:
${rulesContext}`;

      const stream = await ai.models.generateContentStream({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
          systemInstruction:
            'You are a careful plain-language legal educator for India. Never give legal advice or promise outcomes. Only cite rules provided in the prompt.',
        },
      });

      let fullText = '';
      for await (const chunk of stream) {
        const piece = chunk.text || '';
        if (piece) {
          fullText += piece;
          sendEvent({ chunk: piece, done: false });
        }
      }

      // Proctor Checkpoint B verification on complete output
      const checkB = verifyLlmOutput(fullText, moduleId);
      logProctorFlags(checkB.flags, moduleId);

      sendEvent({
        done: true,
        usedLlm: true,
        verifiedText: checkB.cleanedText,
        proctorVerdict: checkB.verdict,
        proctorFlags: checkB.flags,
      });
      res.end();
    } catch (err) {
      console.error('/api/explain stream error:', err);
      const fallback =
        language === 'hi'
          ? `${evaluation.guidance.summary.hi}\n\n${SITE_CONFIG.disclaimer.hi}`
          : `${evaluation.guidance.summary.en}\n\n${SITE_CONFIG.disclaimer.en}`;
      sendEvent({ chunk: fallback, done: true, usedLlm: false, error: 'AI stream fallback used' });
      res.end();
    }
  });

  // 7. Document Generate (LLM structured slot fill + Proctor Checkpoint C)
  app.post('/api/document/generate', async (req, res) => {
    const { moduleId, templateId, answers = {}, userFields = {}, severity = 'GREEN' } = req.body || {};
    const template = TEMPLATES_BY_ID[templateId];
    if (!template) {
      res.status(404).json({ error: 'Template not found' });
      return;
    }

    const mergedFields: Record<string, string> = {};
    for (const f of template.fields) {
      const fromAns = f.mapFromAnswer && typeof answers[f.mapFromAnswer] === 'string' ? (answers[f.mapFromAnswer] as string) : '';
      mergedFields[f.key] = String(userFields[f.key] ?? (fromAns || f.defaultValue || ''));
    }

    const mod = MODULES_BY_ID[moduleId];
    const docRef = mod?.documents.find((d) => d.templateId === templateId);
    const checkC = verifyDocumentDraft({
      templateId,
      tier: template.tier,
      severity: severity as Severity,
      requiredFields: docRef?.requiredFields || template.fields.filter((f) => f.required).map((f) => f.key),
      fieldValues: mergedFields,
    });
    logProctorFlags(checkC.flags, moduleId);

    res.json({
      templateId,
      tier: template.tier,
      fields: mergedFields,
      proctor: checkC,
    });
  });

  // 8. Notice / Summons Explainer (OCR / PDF / Text -> Gemini 4 Hydrogen HIGH thinking, in-memory only)
  app.post('/api/notice/explain', async (req, res) => {
    try {
      const { text = '', fileBase64 = '', mimeType = '', language = 'en' } = req.body || {};
      const lang: Language = language === 'hi' ? 'hi' : 'en';

      if (!text && !fileBase64) {
        res.status(400).json({ error: 'Provide either notice text or an uploaded image/PDF.' });
        return;
      }

      const proctor = scanUserInput(String(text), {});
      logProctorFlags(proctor.flags, 'notice-explainer');
      if (proctor.blocked) {
        res.status(400).json({ blocked: true, message: proctor.blockReason });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        // Deterministic offline/LLM-off fallback parser
        const lower = proctor.maskedText.toLowerCase();
        const isCourt = /court|magistrate|summon|न्यायालय|समन/.test(lower);
        const isPolice = /police|station|bnss|crpc|थाना|पुलिस/.test(lower);
        const dateMatches = proctor.maskedText.match(/\b\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}\b/g) || [];
        res.json({
          documentType: isCourt
            ? 'Court Summons / Legal Notice (Preliminary Pattern Match)'
            : isPolice
            ? 'Police Notice / Inquiry Letter (Preliminary Pattern Match)'
            : 'Official / Legal Communication',
          sender: isCourt ? 'Magistrate / Court Registry (verify stamp & CNR)' : isPolice ? 'Police Station / Investigating Officer' : 'Check letterhead at top of document',
          keyDates: dateMatches.length > 0 ? dateMatches.join(', ') : 'Check the "Appear on" or "Within X days" line on your document.',
          asksUserToDo: 'Read the exact date, time, and office/court address carefully. Keep all supporting receipts ready.',
          consequencesIfIgnored: 'Ignoring a genuine court summons or police notice can lead to ex-parte orders or a bailable/non-bailable warrant.',
          recommendedNextStep: isCourt || isPolice ? 'Consult an advocate or call Tele-Law (14454) / NALSA (15100) before the listed date.' : 'Verify authenticity on services.ecourts.gov.in and consult an advocate.',
          disclaimer: 'This is an explanation, not legal advice. Verify with an advocate.',
          usedLlm: false,
        });
        return;
      }

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
      if (fileBase64 && mimeType) {
        const cleanBase64 = String(fileBase64).replace(/^data:[^;]+;base64,/, '');
        parts.push({ inlineData: { mimeType, data: cleanBase64 } });
      }
      parts.push({
        text: `Analyze this Indian legal notice, summons, challan, or official letter and explain it in simple ${
          lang === 'hi' ? 'Hindi (Devanagari)' : 'English (Class 8 reading level)'
        }.
${proctor.maskedText ? `Extracted/Pasted text:\n${proctor.maskedText}` : ''}

Rules:
- Be accurate and cautious. If anything is unreadable or unclear, say "Unclear in document — verify with an advocate".
- Never promise bail or outcomes.
- Recommended next step should be one of: "Self-serve verification", "Consult an advocate", or "Urgent: Free legal aid / advocate immediately".`,
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
          systemInstruction:
            'You explain Indian legal notices and summonses in plain language. You are not a law firm and never give legal advice.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              documentType: { type: Type.STRING },
              sender: { type: Type.STRING },
              keyDates: { type: Type.STRING },
              asksUserToDo: { type: Type.STRING },
              consequencesIfIgnored: { type: Type.STRING },
              recommendedNextStep: { type: Type.STRING },
            },
            required: [
              'documentType',
              'sender',
              'keyDates',
              'asksUserToDo',
              'consequencesIfIgnored',
              'recommendedNextStep',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text || '{}').trim());
      const checkB = verifyLlmOutput(
        `${parsed.documentType} ${parsed.asksUserToDo} ${parsed.consequencesIfIgnored}`,
        'notice-explainer'
      );
      logProctorFlags(checkB.flags, 'notice-explainer');

      res.json({
        ...parsed,
        disclaimer:
          lang === 'hi'
            ? 'यह केवल एक व्याख्या है, कानूनी सलाह नहीं। कृपया वकील से पुष्टि अवश्य करें।'
            : 'This is an explanation, not legal advice. Verify with an advocate.',
        proctorFlags: checkB.flags,
        usedLlm: true,
      });
    } catch (err) {
      console.error('/api/notice/explain error:', err);
      res.status(500).json({ error: 'Unable to analyze notice right now. Please try pasting the text or consult an advocate.' });
    }
  });

  // 9. Talk to a lawyer / Handoff request
  app.post('/api/handoff', async (req, res) => {
    const { name = '', phone = '', city = '', brief = '', consent = false } = req.body || {};
    if (!consent || !name.trim() || !phone.trim() || !city.trim()) {
      res.status(400).json({ error: 'Name, phone, city, and consent are required.' });
      return;
    }

    const { maskedText } = maskPII(String(brief));
    const autoDeleteAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const entry = {
      ts: new Date().toISOString(),
      name: String(name).trim(),
      phone: String(phone).trim(),
      city: String(city).trim(),
      briefMasked: maskedText.slice(0, 500),
      autoDeleteAt,
    };
    handoffRequests.push(entry);

    const webhook = process.env.ADVOCATE_HANDOFF_WEBHOOK;
    if (webhook) {
      try {
        await fetch(webhook, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(entry),
        });
      } catch (err) {
        console.warn('Handoff webhook forward failed:', err);
      }
    }

    res.json({ submitted: true, autoDeleteAt });
  });

  // 10. Feedback ("Wrong or unclear" flag)
  app.post('/api/feedback', (req, res) => {
    const { moduleId = 'unknown', step, reason = 'flagged' } = req.body || {};
    const { maskedText } = maskPII(String(reason));
    feedbackLogs.push({
      ts: new Date().toISOString(),
      moduleId: String(moduleId),
      step: typeof step === 'number' ? step : undefined,
      reason: maskedText.slice(0, 300),
    });
    res.json({ recorded: true });
  });

  // 11. Something else anonymous roadmap log
  app.post('/api/something-else', (req, res) => {
    const { category = 'other', description = '' } = req.body || {};
    const { maskedText } = maskPII(String(description));
    somethingElseLogs.push({
      ts: new Date().toISOString(),
      category: String(category),
      cleanedSummary: maskedText.slice(0, 300),
    });
    res.json({ logged: true, maskedSummary: maskedText });
  });

  // 12. Anonymous analytics (no PII, no free text)
  app.post('/api/analytics', (req, res) => {
    const { moduleId = 'entry', stepReached, severity, docTypeDownloaded, language = 'en', state } = req.body || {};
    analyticsEvents.push({
      ts: new Date().toISOString(),
      moduleId: String(moduleId),
      stepReached: typeof stepReached === 'number' ? stepReached : undefined,
      severity,
      docTypeDownloaded: docTypeDownloaded ? String(docTypeDownloaded) : undefined,
      language: language === 'hi' ? 'hi' : 'en',
      state: state ? String(state) : undefined,
    });
    res.json({ ok: true });
  });

  // Serve Vite or production dist/
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);

    app.get('/{*splat}', async (req, res, next) => {
      try {
        const htmlPath = path.resolve(process.cwd(), 'index.html');
        let html = fs.readFileSync(htmlPath, 'utf-8');
        html = await vite.transformIndexHtml(req.originalUrl, html);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (err) {
        next(err);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NyaySahayak server listening on http://0.0.0.0:${PORT} (LLM=${isLlmEnabled() ? 'gemini-4-hydrogen' : 'disabled'})`);
  });
}

startServer();
