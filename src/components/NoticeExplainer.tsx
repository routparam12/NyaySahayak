import React, { useState } from 'react';
import { FileUp, PhoneCall, ShieldAlert, Sparkles } from 'lucide-react';
import { t } from '../../lib/i18n.ts';
import { useAppStore } from '../store/useAppStore.ts';

interface NoticeExplainerProps {
  navigate: (path: string) => void;
}

interface NoticeAnalysis {
  documentType: string;
  sender: string;
  keyDates: string;
  asksUserToDo: string;
  consequencesIfIgnored: string;
  recommendedNextStep: string;
  disclaimer: string;
  usedLlm?: boolean;
}

export const NoticeExplainer: React.FC<NoticeExplainerProps> = ({ navigate }) => {
  const { language } = useAppStore();
  const [pastedText, setPastedText] = useState('');
  const [fileInfo, setFileInfo] = useState<{ name: string; mimeType: string; base64: string } | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<NoticeAnalysis | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('File exceeds 5 MB limit.');
      return;
    }
    setErrorMsg(null);
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      setFileInfo({
        name: file.name,
        mimeType: file.type || 'image/jpeg',
        base64: result,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pastedText.trim() && !fileInfo) return;
    setLoading(true);
    setErrorMsg(null);
    setAnalysis(null);

    try {
      const res = await fetch('/api/notice/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: pastedText,
          fileBase64: fileInfo?.base64 || '',
          mimeType: fileInfo?.mimeType || '',
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.blocked) {
        setErrorMsg(data.error || data.message?.en || 'Unable to analyze this document.');
      } else {
        setAnalysis(data);
      }
    } catch {
      setErrorMsg('Network error. Please paste text or consult an advocate.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-10 space-y-6">
      <h1 className="text-3xl sm:text-4xl font-semibold text-slate-900">
        {t(language, 'notice.title')}
      </h1>

      {/* Clear Privacy Notice BEFORE Upload */}
      <div className="rounded-xl border border-slate-200 bg-[#F4F5F7] p-4 sm:p-5 flex items-start gap-3">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#1E3A8A]" aria-hidden="true" />
        <div>
          <h2 className="text-sm font-semibold text-slate-900">{t(language, 'notice.privacyBoxTitle')}</h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-700 leading-relaxed">
            {t(language, 'notice.privacyBoxText')}
          </p>
        </div>
      </div>

      <form onSubmit={handleAnalyze} className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
        <div>
          <label htmlFor="notice-file" className="block text-sm font-semibold text-slate-900">
            {t(language, 'notice.uploadLabel')}
          </label>
          <p className="text-xs text-slate-500 mt-0.5">{t(language, 'notice.uploadHint')}</p>
          <label
            htmlFor="notice-file"
            className="mt-2 flex min-h-[88px] cursor-pointer items-center justify-center gap-3 rounded-xl border border-dashed border-slate-300 bg-[#F9F9FB] px-4 py-4 text-sm font-medium text-slate-700 hover:border-[#1E3A8A]"
          >
            <FileUp className="h-5 w-5 text-[#1E3A8A]" aria-hidden="true" />
            <span>{fileInfo ? fileInfo.name : t(language, 'notice.uploadLabel')}</span>
            <input
              id="notice-file"
              type="file"
              accept="image/*,application/pdf"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
        </div>

        <div>
          <label htmlFor="notice-text" className="block text-sm font-semibold text-slate-900">
            {t(language, 'notice.pasteLabel')}
          </label>
          <textarea
            id="notice-text"
            rows={5}
            value={pastedText}
            onChange={(e) => setPastedText(e.target.value)}
            placeholder={t(language, 'notice.pastePlaceholder')}
            className="mt-2 w-full rounded-xl border border-slate-300 bg-[#F9F9FB] px-4 py-3 text-sm text-slate-900 focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
          />
        </div>

        {errorMsg && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
            {errorMsg}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading || (!pastedText.trim() && !fileInfo)}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#1E3A8A] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>{loading ? t(language, 'notice.analyzing') : t(language, 'notice.analyzeBtn')}</span>
          </button>
        </div>
      </form>

      {analysis && (
        <section aria-label="Notice Analysis" className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-950">
            {analysis.disclaimer || t(language, 'notice.disclaimer')}
          </div>

          <dl className="divide-y divide-slate-100">
            <div className="py-3">
              <dt className="text-xs font-semibold text-slate-500 uppercase">{t(language, 'notice.fields.documentType')}</dt>
              <dd className="mt-1 text-base font-semibold text-slate-900">{analysis.documentType}</dd>
            </div>
            <div className="py-3">
              <dt className="text-xs font-semibold text-slate-500 uppercase">{t(language, 'notice.fields.sender')}</dt>
              <dd className="mt-1 text-sm sm:text-base text-slate-800">{analysis.sender}</dd>
            </div>
            <div className="py-3 rounded-lg bg-amber-50/50 px-3">
              <dt className="text-xs font-semibold text-amber-900 uppercase">{t(language, 'notice.fields.keyDates')}</dt>
              <dd className="mt-1 font-mono-tabular text-base font-semibold text-amber-950">{analysis.keyDates}</dd>
            </div>
            <div className="py-3">
              <dt className="text-xs font-semibold text-slate-500 uppercase">{t(language, 'notice.fields.asksUserToDo')}</dt>
              <dd className="mt-1 text-sm sm:text-base text-slate-800 leading-relaxed">{analysis.asksUserToDo}</dd>
            </div>
            <div className="py-3">
              <dt className="text-xs font-semibold text-red-800 uppercase">{t(language, 'notice.fields.ifIgnored')}</dt>
              <dd className="mt-1 text-sm sm:text-base text-slate-800 leading-relaxed">{analysis.consequencesIfIgnored}</dd>
            </div>
            <div className="py-3">
              <dt className="text-xs font-semibold text-[#1E3A8A] uppercase">{t(language, 'notice.fields.nextStep')}</dt>
              <dd className="mt-1 text-base font-semibold text-slate-900">{analysis.recommendedNextStep}</dd>
            </div>
          </dl>

          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate('/help')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1E3A8A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF]"
            >
              <PhoneCall className="h-4 w-4" aria-hidden="true" />
              <span>{t(language, 'nav.talkToLawyer')}</span>
            </button>
          </div>
        </section>
      )}
    </main>
  );
};
