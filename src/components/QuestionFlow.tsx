import React, { useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, PhoneCall } from 'lucide-react';
import { MODULES_BY_ID } from '../../content/modules/index.ts';
import { INDIAN_STATES } from '../../content/states.ts';
import { pickText, t } from '../../lib/i18n.ts';
import {
  evaluateResult,
  evaluateSeverity,
  getVisibleQuestions,
} from '../../lib/rules-engine.ts';
import { scanUserInput } from '../../lib/proctor.ts';
import { useAppStore } from '../store/useAppStore.ts';

interface QuestionFlowProps {
  moduleId: string;
  navigate: (path: string) => void;
}

export const QuestionFlow: React.FC<QuestionFlowProps> = ({ moduleId, navigate }) => {
  const mod = MODULES_BY_ID[moduleId];
  const {
    language,
    sessionId,
    answers,
    currentQuestionIndex,
    proctorRedOverride,
    proctorClarification,
    setAnswer,
    setCurrentQuestionIndex,
    setProctorState,
    setResult,
  } = useAppStore();

  const [submitting, setSubmitting] = useState(false);

  if (!mod) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12 text-center">
        <p className="text-base text-slate-700">Situation module not found.</p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="mt-4 min-h-[44px] rounded-lg bg-[#1E3A8A] px-5 py-2 text-sm font-semibold text-white"
        >
          {t(language, 'nav.home')}
        </button>
      </main>
    );
  }

  const visibleQuestions = getVisibleQuestions(mod, answers);
  const safeIndex = Math.min(currentQuestionIndex, Math.max(0, visibleQuestions.length - 1));
  const question = visibleQuestions[safeIndex];

  if (!question) {
    const evalRes = evaluateResult(mod, answers, proctorRedOverride);
    setResult(evalRes);
    navigate('/result');
    return null;
  }

  const currentValue = answers[question.id];
  const isLast = safeIndex === visibleQuestions.length - 1;
  const progressPct = Math.round(((safeIndex + 1) / visibleQuestions.length) * 100);

  const finalizeFlow = async (updatedAnswers: typeof answers, redFlag: boolean) => {
    const evaluation = evaluateResult(mod, updatedAnswers, redFlag);
    setResult(evaluation);
    try {
      await fetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          moduleId: mod.id,
          stepReached: safeIndex + 1,
          severity: evaluation.severity,
          language,
          state: typeof updatedAnswers.state === 'string' ? updatedAnswers.state : undefined,
        }),
      });
    } catch {
      // Offline ok
    }
    navigate('/result');
  };

  const submitAnswer = async (val: string | string[]) => {
    setSubmitting(true);
    const nextAnswers = { ...answers, [question.id]: val };
    setAnswer(question.id, val);

    // Local deterministic Proctor check (scan free-text inputs only, not option enums)
    const freeText = question.type === 'text' && typeof val === 'string' ? val : '';
    const localCheck = scanUserInput(freeText, nextAnswers);
    let nextRed = proctorRedOverride || localCheck.forceRed;

    // Immediate RED Gate check: if user selects injury or custody, stop self-serve flow immediately!
    const quickSev = evaluateSeverity(mod, nextAnswers, nextRed);
    if (quickSev.severity === 'RED' && quickSev.redFlagTriggered) {
      setProctorState({ redOverride: true, flags: localCheck.flags });
      setSubmitting(false);
      await finalizeFlow(nextAnswers, true);
      return;
    }

    try {
      const res = await fetch('/api/flow/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          moduleId: mod.id,
          questionId: question.id,
          value: val,
          answers: nextAnswers,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.proctor?.forceRed) nextRed = true;
        if (data.proctor?.inconsistencyDetected && data.proctor?.inconsistencyMessage) {
          setProctorState({
            redOverride: nextRed,
            clarification: data.proctor.inconsistencyMessage,
            flags: data.proctor.flags,
          });
          setSubmitting(false);
          return;
        }
      }
    } catch {
      // Offline mode continues cleanly
    }

    setProctorState({ redOverride: nextRed, clarification: null });
    setSubmitting(false);

    if (isLast) {
      await finalizeFlow(nextAnswers, nextRed);
    } else {
      setCurrentQuestionIndex(safeIndex + 1);
    }
  };

  const handleBack = () => {
    if (safeIndex > 0) {
      setCurrentQuestionIndex(safeIndex - 1);
    } else {
      navigate('/');
    }
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:py-12">
      {/* Module Kicker & Progress Bar */}
      <div className="mb-6">
        <div className="flex items-center justify-between text-xs sm:text-sm text-slate-600">
          <span className="font-medium text-[#1E3A8A]">{pickText(mod.title, language)}</span>
          <span className="font-mono-tabular">
            {t(language, 'flow.stepOf', { current: safeIndex + 1, total: visibleQuestions.length })}
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
          className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200"
        >
          <div
            className="h-full bg-[#1E3A8A] transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Proctor Clarification Prompt if inconsistency detected */}
      {proctorClarification && (
        <div role="alert" className="mb-6 rounded-xl border border-amber-300 bg-amber-50 p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-amber-950">
                {t(language, 'flow.proctorClarifyTitle')}
              </p>
              <p className="mt-1 text-sm text-amber-900">{pickText(proctorClarification, language)}</p>
              <button
                type="button"
                onClick={() => {
                  setProctorState({ clarification: null });
                  if (isLast) void finalizeFlow(answers, proctorRedOverride);
                  else setCurrentQuestionIndex(safeIndex + 1);
                }}
                className="mt-3 min-h-[40px] rounded-lg border border-amber-400 bg-white px-3.5 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100"
              >
                {t(language, 'flow.proctorClarifyDismiss')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Question Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
        <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 text-balance leading-snug">
          {pickText(question.text, language)}
        </h1>
        {question.helpText && (
          <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
            {pickText(question.helpText, language)}
          </p>
        )}

        {/* Single-choice options */}
        {question.type === 'single' && question.options && (
          <div className="mt-6 space-y-3">
            {question.options.map((opt) => {
              const selected = currentValue === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={submitting}
                  onClick={() => submitAnswer(opt.value)}
                  className={`flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl border px-5 py-3.5 text-left text-sm sm:text-base font-medium transition-colors ${
                    selected
                      ? 'border-[#1E3A8A] bg-[#1E3A8A]/5 text-[#1E3A8A]'
                      : 'border-slate-200 bg-white text-slate-900 hover:border-[#1E3A8A] hover:bg-slate-50'
                  }`}
                >
                  <span>{pickText(opt.label, language)}</span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        )}

        {/* State Selector */}
        {question.type === 'state' && (
          <div className="mt-6 space-y-4">
            <label htmlFor="state-select" className="sr-only">
              {t(language, 'flow.selectState')}
            </label>
            <select
              id="state-select"
              value={typeof currentValue === 'string' ? currentValue : ''}
              onChange={(e) => setAnswer(question.id, e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 focus:border-[#1E3A8A] focus:outline-none"
            >
              <option value="">{t(language, 'flow.selectState')}</option>
              {INDIAN_STATES.map((st) => (
                <option key={st.code} value={st.code}>
                  {language === 'hi' ? st.hi : st.en}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!currentValue || submitting}
              onClick={() => submitAnswer(currentValue as string)}
              className="min-h-[48px] w-full rounded-xl bg-[#1E3A8A] px-5 py-3 text-base font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50"
            >
              {isLast ? t(language, 'flow.seeResult') : t(language, 'flow.next')}
            </button>
          </div>
        )}

        {/* Text or Date input */}
        {(question.type === 'text' || question.type === 'date') && (
          <div className="mt-6 space-y-4">
            <label htmlFor={`q-${question.id}`} className="sr-only">
              {pickText(question.text, language)}
            </label>
            <input
              id={`q-${question.id}`}
              type={question.type === 'date' ? 'date' : 'text'}
              value={typeof currentValue === 'string' ? currentValue : ''}
              onChange={(e) => setAnswer(question.id, e.target.value)}
              placeholder={pickText(question.placeholder, language)}
              className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 focus:border-[#1E3A8A] focus:outline-none"
            />
            <div className="flex flex-col sm:flex-row gap-3">
              {!question.required && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => submitAnswer('')}
                  className="min-h-[48px] flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {t(language, 'flow.skip')}
                </button>
              )}
              <button
                type="button"
                disabled={(question.required && !currentValue) || submitting}
                onClick={() => submitAnswer((currentValue as string) || '')}
                className="min-h-[48px] flex-1 rounded-xl bg-[#1E3A8A] px-5 py-3 text-sm sm:text-base font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50"
              >
                {isLast ? t(language, 'flow.seeResult') : t(language, 'flow.next')}
              </button>
            </div>
          </div>
        )}

        {/* Bottom Back + Talk to a lawyer escape hatch */}
        <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-5">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t(language, 'flow.back')}</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/help')}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold text-[#1E3A8A] hover:bg-[#1E3A8A]/5"
          >
            <PhoneCall className="h-4 w-4" aria-hidden="true" />
            <span>{t(language, 'nav.talkToLawyer')}</span>
          </button>
        </div>
      </section>
    </main>
  );
};
