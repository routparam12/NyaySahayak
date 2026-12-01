import React, { useEffect, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileText,
  Flag,
  MessageCircle,
  PhoneCall,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { MODULES_BY_ID } from '../../content/modules/index.ts';
import { SITE_CONFIG } from '../../content/site-config.ts';
import { buildWhatsAppShareUrl, generateCaseBriefPdf, generateICS } from '../../lib/document.ts';
import { pickText, t } from '../../lib/i18n.ts';
import { evaluateResult } from '../../lib/rules-engine.ts';
import { useAppStore } from '../store/useAppStore.ts';

interface ResultScreenProps {
  navigate: (path: string) => void;
}

export const ResultScreen: React.FC<ResultScreenProps> = ({ navigate }) => {
  const {
    language,
    activeModuleId,
    answers,
    proctorRedOverride,
    result,
    setResult,
    startModule,
  } = useAppStore();

  const mod = activeModuleId ? MODULES_BY_ID[activeModuleId] : undefined;

  // Re-evaluate deterministically if store has module + answers
  const evaluation =
    result || (mod ? evaluateResult(mod, answers, proctorRedOverride) : null);

  const [aiText, setAiText] = useState<string>('');
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiOfflineFallback, setAiOfflineFallback] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedbackSent, setFeedbackSent] = useState(false);

  const fetchExplanation = async () => {
    if (!mod || !evaluation) return;
    setAiLoading(true);
    setAiText('');
    setAiOfflineFallback(false);

    try {
      const response = await fetch('/api/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          moduleId: mod.id,
          answers,
          language,
          proctorRedOverride,
        }),
      });

      if (!response.ok || !response.body) {
        setAiOfflineFallback(true);
        setAiText(pickText(evaluation.guidance.summary, language));
        setAiLoading(false);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';
        for (const ev of events) {
          const line = ev.trim();
          if (!line.startsWith('data:')) continue;
          try {
            const payload = JSON.parse(line.slice(5).trim());
            if (payload.chunk) {
              setAiText((prev) => prev + payload.chunk);
            }
            if (payload.verifiedText) {
              setAiText(payload.verifiedText);
            }
            if (payload.done && payload.usedLlm === false) {
              setAiOfflineFallback(true);
            }
          } catch {
            // ignore partial SSE line
          }
        }
      }
    } catch {
      setAiOfflineFallback(true);
      setAiText(pickText(evaluation.guidance.summary, language));
    } finally {
      setAiLoading(false);
    }
  };

  useEffect(() => {
    if (mod && evaluation && !result) {
      setResult(evaluation);
    }
    if (mod && evaluation) {
      void fetchExplanation();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mod?.id, language]);

  if (!mod || !evaluation) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 text-center">
        <p className="text-base text-slate-700">No active assessment found.</p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="mt-4 min-h-[44px] rounded-xl bg-[#1E3A8A] px-5 py-2.5 text-sm font-semibold text-white"
        >
          {t(language, 'result.startOver')}
        </button>
      </main>
    );
  }

  const sev = evaluation.severity;
  const sevStyles = {
    GREEN: {
      box: 'border-emerald-200 bg-emerald-50 text-emerald-950',
      icon: <CheckCircle2 className="h-7 w-7 shrink-0 text-emerald-700" aria-hidden="true" />,
      label: t(language, 'result.severity.GREEN'),
    },
    AMBER: {
      box: 'border-amber-200 bg-amber-50 text-amber-950',
      icon: <AlertTriangle className="h-7 w-7 shrink-0 text-amber-700" aria-hidden="true" />,
      label: t(language, 'result.severity.AMBER'),
    },
    RED: {
      box: 'border-red-300 bg-red-50 text-red-950',
      icon: <AlertOctagon className="h-8 w-8 shrink-0 text-red-700" aria-hidden="true" />,
      label: t(language, 'result.severity.RED'),
    },
  }[sev];

  const familyAlertText =
    language === 'hi'
      ? `तत्काल सहायता संदेश: मुझे या मेरे परिचित को पुलिस/ट्रैफिक जांच के सिलसिले में रोका गया है (${pickText(mod.title, 'hi')})। कृपया इस नंबर पर संपर्क करें और ज़रूरत पड़ने पर NALSA (15100) या Tele-Law (14454) से वकील बुलाएं।`
      : `URGENT HELP ALERT: I or someone with me has been stopped/detained regarding ${mod.title.en}. Please stay reachable on phone and help contact an advocate or NALSA (15100) / Tele-Law (14454).`;

  const handleDownloadIcs = (deadline: (typeof evaluation.deadlines)[number]) => {
    const ics = generateICS(deadline, language);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${deadline.id}-${deadline.dueDateIso}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyReminder = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleDirectCaseBriefPdf = async () => {
    const bytes = await generateCaseBriefPdf({
      module: mod,
      answers,
      evaluation,
    });
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `case-brief-${mod.id}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleReportWrong = async () => {
    setFeedbackSent(true);
    try {
      await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ moduleId: mod.id, reason: `User flagged result (${sev})` }),
      });
    } catch {
      // Offline ok
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-10 space-y-8">
      {/* SeverityBanner */}
      <section aria-label="Severity Assessment" className={`rounded-2xl border p-6 sm:p-8 ${sevStyles.box}`}>
        <div className="flex flex-col sm:flex-row sm:items-start gap-4">
          {sevStyles.icon}
          <div className="flex-1">
            <p className="text-xs sm:text-sm font-bold tracking-wide uppercase">
              {sevStyles.label}
            </p>
            <h1 className="mt-1.5 text-2xl sm:text-3xl font-semibold text-balance">
              {pickText(evaluation.guidance.headline, language)}
            </h1>
            <p className="mt-2 text-sm sm:text-base leading-relaxed opacity-90">
              {pickText(evaluation.severityReason, language)}
            </p>

            {/* Primary Urgent Actions for GREEN / AMBER / RED */}
            <div className="mt-5 flex flex-wrap gap-3">
              {sev === 'GREEN' && (
                <a
                  href="#documents-section"
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 transition-colors"
                >
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  <span>{t(language, 'result.documentsHeading')}</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => navigate('/help')}
                className={`inline-flex min-h-[46px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors ${
                  sev === 'RED'
                    ? 'bg-red-700 text-white hover:bg-red-800'
                    : sev === 'AMBER'
                    ? 'bg-[#1E3A8A] text-white hover:bg-[#1E40AF]'
                    : 'border border-emerald-700 bg-white text-emerald-900 hover:bg-emerald-50'
                }`}
              >
                <PhoneCall className="h-4 w-4" aria-hidden="true" />
                <span>{t(language, 'result.talkLawyerBtn')}</span>
              </button>

              {(sev === 'RED' || mod.id === 'police-stop') && (
                <a
                  href={buildWhatsAppShareUrl(familyAlertText)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-emerald-700 bg-white px-5 py-2.5 text-sm font-semibold text-emerald-900 hover:bg-emerald-50 transition-colors"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>{t(language, 'result.alertFamilyBtn')}</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* RED Quick Helplines Card */}
      {sev === 'RED' && (
        <section aria-label="Immediate Legal Aid Helplines" className="rounded-2xl border border-red-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-900">{t(language, 'help.freeAidHeading')}</h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {SITE_CONFIG.helplines.map((h) => (
              <a
                key={h.id}
                href={h.actionValue}
                target={h.actionType === 'whatsapp' ? '_blank' : undefined}
                rel={h.actionType === 'whatsapp' ? 'noreferrer' : undefined}
                className="flex min-h-[64px] flex-col justify-between rounded-xl border border-slate-200 p-4 hover:border-[#1E3A8A]"
              >
                <span className="text-sm font-semibold text-slate-900">{pickText(h.name, language)}</span>
                <span className="mt-1 font-mono-tabular text-base font-bold text-[#1E3A8A]">{h.number}</span>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* Streamed Plain-Language Explanation */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-slate-900">{t(language, 'result.aiExplainHeading')}</h2>
          <button
            type="button"
            onClick={fetchExplanation}
            disabled={aiLoading}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${aiLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{t(language, 'result.aiExplainRefresh')}</span>
          </button>
        </div>

        <div className="mt-3 text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
          {aiLoading && !aiText ? t(language, 'result.aiExplainLoading') : aiText}
        </div>
        {aiOfflineFallback && (
          <p className="mt-2 text-xs text-slate-500">{t(language, 'result.aiExplainOffline')}</p>
        )}
      </section>

      {/* Action Guidance Grid (Rights, Next 30 mins, Do NOT do, Ask in writing) */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-900">{t(language, 'result.rightsHeading')}</h2>
          <ul className="mt-3 space-y-2.5 text-sm sm:text-base text-slate-700 leading-relaxed list-disc pl-5">
            {evaluation.guidance.rights.map((item, i) => (
              <li key={i}>{pickText(item, language)}</li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-900">{t(language, 'result.next30Heading')}</h2>
          <ul className="mt-3 space-y-2.5 text-sm sm:text-base text-slate-700 leading-relaxed list-disc pl-5">
            {evaluation.guidance.doInNext30Mins.map((item, i) => (
              <li key={i}>{pickText(item, language)}</li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-red-900">{t(language, 'result.doNotHeading')}</h2>
          <ul className="mt-3 space-y-2.5 text-sm sm:text-base text-slate-700 leading-relaxed list-disc pl-5">
            {evaluation.guidance.doNotDo.map((item, i) => (
              <li key={i}>{pickText(item, language)}</li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-900">{t(language, 'result.askWritingHeading')}</h2>
          <ul className="mt-3 space-y-2.5 text-sm sm:text-base text-slate-700 leading-relaxed list-disc pl-5">
            {evaluation.guidance.askInWriting.map((item, i) => (
              <li key={i}>{pickText(item, language)}</li>
            ))}
          </ul>
        </section>
      </div>

      {/* Deadlines Card */}
      {evaluation.deadlines.length > 0 && (
        <section aria-label={t(language, 'result.deadlinesHeading')} className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-900">{t(language, 'result.deadlinesHeading')}</h2>
          <div className="mt-4 space-y-4">
            {evaluation.deadlines.map((d) => {
              const reminderMsg = `${pickText(d.label, language)} — Due ${d.dueDateIso}. ${pickText(d.reminderText, language)}`;
              return (
                <div
                  key={d.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-slate-200 bg-[#F9F9FB] p-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                      <span className="font-mono-tabular font-semibold text-[#1E3A8A]">
                        {d.dueDateIso}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {d.verified
                          ? t(language, 'result.verifiedBadge')
                          : t(language, 'result.unverifiedBadge')}
                      </span>
                    </div>
                    <h3 className="mt-1 text-base font-semibold text-slate-900">
                      {pickText(d.label, language)}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">{pickText(d.reminderText, language)}</p>
                  </div>

                  <div className="flex flex-wrap gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleDownloadIcs(d)}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                      <span>{t(language, 'result.addCalendar')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyReminder(d.id, reminderMsg)}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {copiedId === d.id
                          ? t(language, 'result.copied')
                          : t(language, 'result.copyReminder')}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Documents & Case Brief */}
      <section id="documents-section" aria-label={t(language, 'result.documentsHeading')} className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">{t(language, 'result.documentsHeading')}</h2>
          <button
            type="button"
            onClick={handleDirectCaseBriefPdf}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#1E3A8A] bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#1E3A8A] hover:bg-[#1E3A8A]/5"
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            <span>{t(language, 'documents.downloadCaseBrief')}</span>
          </button>
        </div>

        {sev === 'RED' && (
          <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
            {t(language, 'result.documentsRedNotice')}
          </p>
        )}

        <div className="mt-4 divide-y divide-slate-100">
          {evaluation.documents.map((doc) => (
            <div
              key={doc.templateId}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 first:pt-2 last:pb-0"
            >
              <div>
                <p className="text-xs font-medium text-slate-500">
                  {doc.tier}
                </p>
                <h3 className="mt-0.5 text-base font-semibold text-slate-900">
                  {pickText(doc.name, language)}
                </h3>
                {doc.stampPaperNote && (
                  <p className="mt-1 text-xs text-slate-600">{pickText(doc.stampPaperNote, language)}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => navigate(`/documents/${doc.templateId}`)}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#1E3A8A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span>{t(language, 'result.openDocument')}</span>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Papers Checklist & Official Links */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-900">{t(language, 'result.checklistHeading')}</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-700 list-disc pl-5">
            {evaluation.papersChecklist.map((item, i) => (
              <li key={i}>{pickText(item, language)}</li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-900">{t(language, 'result.officialLinksHeading')}</h2>
          <div className="mt-3 space-y-3">
            {evaluation.officialLinks.map((lnk) => (
              <a
                key={lnk.url}
                href={lnk.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-3.5 hover:border-[#1E3A8A]"
              >
                <div>
                  <p className="text-sm font-semibold text-[#1E3A8A]">{pickText(lnk.label, language)}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{pickText(lnk.description, language)}</p>
                </div>
                <ExternalLink className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
              </a>
            ))}
          </div>
        </section>
      </div>

      {/* Cited Legal Rules (with Verified vs Pending Advocate Review flags) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900">{t(language, 'result.rulesHeading')}</h2>
        <div className="mt-4 divide-y divide-slate-100">
          {evaluation.citedRules.map((rule) => (
            <div key={rule.id} className="py-3.5 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                <span className="font-mono-tabular font-semibold text-slate-900">
                  {rule.act} · {rule.section}
                </span>
                {rule.legacySection && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-500">{rule.legacySection}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                {rule.verified ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    {t(language, 'result.verifiedBadge')}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-800">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    {t(language, 'result.unverifiedBadge')}
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm font-semibold text-slate-900">{pickText(rule.title, language)}</p>
              <p className="mt-1 text-sm text-slate-600 leading-relaxed">{pickText(rule.summary, language)}</p>
              {rule.fineRangeInr && (
                <p className="mt-1 font-mono-tabular text-xs text-slate-700">{rule.fineRangeInr}</p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Review Attribution + Report Wrong + Start Over */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-600">
        <p>
          {t(language, 'result.reviewedMeta', {
            date: evaluation.lastReviewedDate,
            reviewer: evaluation.reviewedBy,
            version: evaluation.version,
          })}
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={feedbackSent}
            onClick={handleReportWrong}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <Flag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{feedbackSent ? t(language, 'result.reportSent') : t(language, 'result.reportWrong')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              startModule(mod.id);
              navigate('/');
            }}
            className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            {t(language, 'result.startOver')}
          </button>
        </div>
      </div>
    </main>
  );
};
