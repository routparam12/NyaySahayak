import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Car,
  FileSearch,
  HelpCircle,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  COMING_SOON_MODULES,
  MODULES_BY_ID,
  REGISTERED_MODULES,
} from '../../content/modules/index.ts';
import type { LegalModule } from '../../content/rules/types.ts';
import { pickText, t } from '../../lib/i18n.ts';
import { evaluateResult, findNextUnansweredIndex } from '../../lib/rules-engine.ts';
import { scanUserInput } from '../../lib/proctor.ts';
import { useAppStore } from '../store/useAppStore.ts';
import { VoiceInput } from './VoiceInput.tsx';

interface EntryScreenProps {
  navigate: (path: string) => void;
}

export const EntryScreen: React.FC<EntryScreenProps> = ({ navigate }) => {
  const {
    language,
    isUrgentNow,
    setUrgentNow,
    sessionId,
    setSessionId,
    startModule,
    setResult,
  } = useAppStore();

  const [freeText, setFreeText] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lowConfidenceOptions, setLowConfidenceOptions] = useState<boolean>(false);

  const ensureSession = async () => {
    if (sessionId) return sessionId;
    try {
      const res = await fetch('/api/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language }),
      });
      if (res.ok) {
        const data = await res.json();
        setSessionId(data.sessionId);
        return data.sessionId as string;
      }
    } catch {
      // Works offline without session endpoint
    }
    return null;
  };

  const trackModulePick = async (moduleId: string) => {
    try {
      await fetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ moduleId, language }),
      });
    } catch {
      // Ignore offline
    }
  };

  const handleSelectModule = async (mod: LegalModule) => {
    await ensureSession();
    void trackModulePick(mod.id);

    if (mod.id === 'notice-explainer') {
      startModule('notice-explainer');
      navigate('/notice');
      return;
    }

    // If "Is this happening right now?" is ON and module supports urgent skip, jump straight to urgent card!
    if (isUrgentNow && mod.supportsUrgentSkip) {
      const preset = mod.urgentSkipAnswerPreset || {};
      const urgentAnswers = {
        ...preset,
        ...(mod.id === 'police-stop' ? { situation_type: 'detained_or_arrested' } : {}),
      };
      startModule(mod.id, urgentAnswers, 0, true);
      const evaluation = evaluateResult(mod, urgentAnswers, true);
      setResult(evaluation);
      navigate('/result');
      return;
    }

    startModule(mod.id);
    navigate(`/flow/${mod.id}`);
  };

  const handleFreeTextSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = freeText.trim();
    if (!trimmed) return;

    setAnalyzing(true);
    setErrorMsg(null);
    setLowConfidenceOptions(false);

    // Local Proctor check first (also works offline)
    const localScan = scanUserInput(trimmed, {});
    if (localScan.blocked) {
      setAnalyzing(false);
      setErrorMsg(pickText(localScan.blockReason, language));
      return;
    }

    try {
      await ensureSession();
      const res = await fetch('/api/understand', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: trimmed, language }),
      });
      const data = await res.json();

      if (!res.ok || data.blocked) {
        setErrorMsg(pickText(data.message, language) || 'Could not process input.');
        setAnalyzing(false);
        return;
      }

      if (data.confidence !== undefined && data.confidence < 0.6 && data.moduleId === 'something-else') {
        setLowConfidenceOptions(true);
        setAnalyzing(false);
        return;
      }

      if (data.moduleId === 'notice-explainer') {
        startModule('notice-explainer');
        navigate('/notice');
        return;
      }

      if (data.moduleId === 'something-else') {
        navigate('/something-else');
        return;
      }

      const mod = MODULES_BY_ID[data.moduleId];
      if (mod) {
        const extracted = data.extractedAnswers || {};
        const forceRed = Boolean(data.forceRed || localScan.forceRed);
        if (isUrgentNow || forceRed) {
          startModule(mod.id, extracted, 0, forceRed);
          const evalRes = evaluateResult(mod, extracted, forceRed);
          setResult(evalRes);
          navigate('/result');
          return;
        }
        const nextIdx = findNextUnansweredIndex(mod, extracted, 0);
        if (nextIdx === -1) {
          startModule(mod.id, extracted, 0, forceRed);
          setResult(evaluateResult(mod, extracted, forceRed));
          navigate('/result');
        } else {
          startModule(mod.id, extracted, nextIdx, forceRed);
          navigate(`/flow/${mod.id}`);
        }
        return;
      }

      navigate('/something-else');
    } catch {
      // Offline fallback: keyword match locally
      navigate('/something-else');
    } finally {
      setAnalyzing(false);
    }
  };

  const renderIcon = (icon: LegalModule['icon']) => {
    switch (icon) {
      case 'traffic':
        return <Car className="h-6 w-6 text-[#1E3A8A]" aria-hidden="true" />;
      case 'police':
        return <ShieldAlert className="h-6 w-6 text-[#B45309]" aria-hidden="true" />;
      case 'notice':
        return <FileSearch className="h-6 w-6 text-[#1E3A8A]" aria-hidden="true" />;
      default:
        return <HelpCircle className="h-6 w-6 text-slate-700" aria-hidden="true" />;
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
      {/* Top Urgent Toggle — "Is this happening right now?" */}
      <section aria-label="Urgency check" className="mb-8">
        <div
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border p-4 sm:px-6 transition-colors ${
            isUrgentNow
              ? 'border-red-300 bg-red-50'
              : 'border-slate-200 bg-white'
          }`}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className={`mt-0.5 h-5 w-5 shrink-0 ${isUrgentNow ? 'text-red-700' : 'text-[#B45309]'}`}
              aria-hidden="true"
            />
            <div>
              <p className="text-sm sm:text-base font-semibold text-slate-900">
                {t(language, 'entry.urgentToggleLabel')}
              </p>
              <p className="mt-0.5 text-xs sm:text-sm text-slate-600">
                {t(language, 'entry.urgentToggleHint')}
              </p>
            </div>
          </div>

          <div role="group" aria-label={t(language, 'entry.urgentToggleLabel')} className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setUrgentNow(false)}
              className={`min-h-[44px] rounded-lg border px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                !isUrgentNow
                  ? 'border-[#1E3A8A] bg-[#1E3A8A] text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {language === 'hi' ? 'नहीं' : 'No'}
            </button>
            <button
              type="button"
              onClick={() => setUrgentNow(true)}
              className={`min-h-[44px] rounded-lg border px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                isUrgentNow
                  ? 'border-red-700 bg-red-700 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-red-50 hover:border-red-300'
              }`}
            >
              {language === 'hi' ? 'हाँ, अभी हो रहा है' : 'Yes, right now'}
            </button>
          </div>
        </div>
      </section>

      {/* Hero Entry Headline */}
      <section className="max-w-3xl">
        <p className="text-xs sm:text-sm font-medium text-slate-500">
          {t(language, 'entry.kicker')}
        </p>
        <h1 className="mt-2 text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-slate-900 text-balance">
          {t(language, 'entry.headline')}
        </h1>
        <p className="mt-3 text-base sm:text-lg text-slate-600 leading-relaxed">
          {t(language, 'entry.subheadline')}
        </p>
      </section>

      {/* Big Tappable MVP Cards (4 Cards Grid) */}
      <section aria-label={t(language, 'entry.chooseSituation')} className="mt-8">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {REGISTERED_MODULES.map((mod) => (
            <button
              key={mod.id}
              type="button"
              onClick={() => handleSelectModule(mod)}
              className="group flex min-h-[120px] w-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 text-left transition-all hover:border-[#1E3A8A] hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 group-hover:bg-[#1E3A8A]/10 transition-colors">
                  {renderIcon(mod.icon)}
                </div>
                <ArrowRight
                  className="h-5 w-5 text-slate-400 group-hover:text-[#1E3A8A] group-hover:translate-x-0.5 transition-all"
                  aria-hidden="true"
                />
              </div>
              <div className="mt-4">
                <h2 className="text-lg sm:text-xl font-semibold text-slate-900">
                  {pickText(mod.title, language)}
                </h2>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  {pickText(mod.shortDescription, language)}
                </p>
              </div>
            </button>
          ))}

          {/* 4th Active Card: Something Else */}
          <button
            type="button"
            onClick={() => navigate('/something-else')}
            className="group flex min-h-[120px] w-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 text-left transition-all hover:border-[#1E3A8A] hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 group-hover:bg-[#1E3A8A]/10 transition-colors">
                <HelpCircle className="h-6 w-6 text-slate-700" aria-hidden="true" />
              </div>
              <ArrowRight
                className="h-5 w-5 text-slate-400 group-hover:text-[#1E3A8A] group-hover:translate-x-0.5 transition-all"
                aria-hidden="true"
              />
            </div>
            <div className="mt-4">
              <h2 className="text-lg sm:text-xl font-semibold text-slate-900">
                {t(language, 'entry.somethingElseTitle')}
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                {t(language, 'entry.somethingElseDesc')}
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* Free-text + Voice Input Routing */}
      <section aria-label={t(language, 'entry.freeTextLabel')} className="mt-8">
        <form
          onSubmit={handleFreeTextSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label htmlFor="free-text-situation" className="text-base font-semibold text-slate-900">
              {t(language, 'entry.freeTextLabel')}
            </label>
            <VoiceInput
              language={language}
              onTranscript={(spoken) => setFreeText((prev) => (prev ? `${prev} ${spoken}` : spoken))}
            />
          </div>

          <textarea
            id="free-text-situation"
            rows={3}
            value={freeText}
            onChange={(e) => setFreeText(e.target.value)}
            placeholder={t(language, 'entry.freeTextPlaceholder')}
            className="mt-3 w-full rounded-xl border border-slate-300 bg-[#F9F9FB] px-4 py-3 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
          />

          {errorMsg && (
            <div role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
              {errorMsg}
            </div>
          )}

          {lowConfidenceOptions && (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-900">{t(language, 'entry.lowConfidenceTitle')}</p>
              <p className="text-xs text-slate-600 mt-0.5">{t(language, 'entry.lowConfidenceSubtitle')}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {REGISTERED_MODULES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleSelectModule(m)}
                    className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-800 hover:border-[#1E3A8A]"
                  >
                    {pickText(m.title, language)}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => navigate('/something-else')}
                  className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-800 hover:border-[#1E3A8A]"
                >
                  {t(language, 'entry.somethingElseTitle')}
                </button>
              </div>
            </div>
          )}

          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              disabled={analyzing || !freeText.trim()}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#1E3A8A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50 transition-colors"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{analyzing ? t(language, 'entry.freeTextAnalyzing') : t(language, 'entry.freeTextSubmit')}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Greyed Coming Soon Modules */}
      <section aria-label={t(language, 'entry.comingSoonHeading')} className="mt-12">
        <div className="flex items-baseline justify-between border-b border-slate-200 pb-3">
          <h2 className="text-base sm:text-lg font-semibold text-slate-700">
            {t(language, 'entry.comingSoonHeading')}
          </h2>
          <span className="text-xs text-slate-500">{t(language, 'entry.comingSoonTag')}</span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {COMING_SOON_MODULES.map((item) => (
            <div
              key={item.id}
              aria-disabled="true"
              className="rounded-xl border border-slate-200/80 bg-slate-100/70 p-4 opacity-75"
            >
              <p className="text-xs font-medium text-slate-500">
                {t(language, 'entry.comingSoonTag')}
              </p>
              <h3 className="mt-1 text-sm font-semibold text-slate-700">
                {pickText(item.title, language)}
              </h3>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                {pickText(item.description, language)}
              </p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
};
