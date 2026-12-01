import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Download,
  FileText,
  MessageCircle,
} from 'lucide-react';
import { MODULES_BY_ID } from '../../content/modules/index.ts';
import { SITE_CONFIG } from '../../content/site-config.ts';
import { TEMPLATES_BY_ID } from '../../content/templates/index.ts';
import {
  buildWhatsAppShareUrl,
  generateCaseBriefPdf,
  generateTemplatePdf,
} from '../../lib/document.ts';
import { pickText, t } from '../../lib/i18n.ts';
import { verifyDocumentDraft } from '../../lib/proctor.ts';
import { evaluateResult } from '../../lib/rules-engine.ts';
import { useAppStore } from '../store/useAppStore.ts';

interface DocumentEditorProps {
  templateId: string;
  navigate: (path: string) => void;
}

export const DocumentEditor: React.FC<DocumentEditorProps> = ({ templateId, navigate }) => {
  const { language, activeModuleId, answers, proctorRedOverride, result } = useAppStore();
  const template = TEMPLATES_BY_ID[templateId];
  const mod = activeModuleId ? MODULES_BY_ID[activeModuleId] : MODULES_BY_ID['traffic-challan'];
  const evaluation = result || (mod ? evaluateResult(mod, answers, proctorRedOverride) : null);

  const [fields, setFields] = useState<Record<string, string>>({});
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!template) return;
    const init: Record<string, string> = {};
    for (const f of template.fields) {
      const fromAns =
        f.mapFromAnswer && typeof answers[f.mapFromAnswer] === 'string'
          ? (answers[f.mapFromAnswer] as string)
          : '';
      init[f.key] = fromAns || f.defaultValue || '';
    }
    setFields(init);
  }, [templateId, answers, template]);

  if (!template) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 text-center">
        <p className="text-base text-slate-700">Document template not found.</p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="mt-4 min-h-[44px] rounded-xl bg-[#1E3A8A] px-5 py-2.5 text-sm font-semibold text-white"
        >
          {t(language, 'nav.home')}
        </button>
      </main>
    );
  }

  const currentSeverity = evaluation?.severity || 'GREEN';
  const docCheck = verifyDocumentDraft({
    templateId: template.id,
    tier: template.tier,
    severity: currentSeverity,
    requiredFields: template.fields.filter((f) => f.required).map((f) => f.key),
    fieldValues: fields,
  });

  const isAdvocateRequiredGate =
    template.tier === 'ADVOCATE REQUIRED' ||
    (currentSeverity === 'RED' &&
      template.id !== 'case-brief-advocate' &&
      template.id !== 'family-contact-message');

  const previewLines = template.renderBody(fields, language);

  const handleDownloadPdf = async () => {
    if (isAdvocateRequiredGate) return;
    setDownloading(true);
    try {
      const bytes = await generateTemplatePdf({ template, fields, lang: language });
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${template.id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);

      void fetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          moduleId: mod?.id || 'document',
          docTypeDownloaded: template.id,
          severity: currentSeverity,
          language,
        }),
      }).catch(() => {});
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadCaseBrief = async () => {
    if (!mod || !evaluation) return;
    setDownloading(true);
    try {
      const bytes = await generateCaseBriefPdf({
        module: mod,
        answers,
        evaluation,
        extraFields: fields,
      });
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `case-brief-${mod.id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => navigate(result ? '/result' : '/')}
            className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#1E3A8A] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t(language, 'documents.backToResult')}</span>
          </button>
          <p className="mt-2 text-xs font-semibold text-slate-500">
            {template.tier} · Last reviewed: {template.lastReviewedDate} · {template.reviewedBy}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold text-slate-900">
            {pickText(template.name, language)}
          </h1>
        </div>
      </div>

      {/* Plain-language guidance boxes at the top */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-[#1E3A8A]">{t(language, 'documents.whatItDoes')}</h2>
          <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
            {pickText(template.whatThisDoes, language)}
          </p>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-5">
          <h2 className="text-sm font-semibold text-amber-950">{t(language, 'documents.whatToDo')}</h2>
          <p className="mt-1.5 text-sm text-amber-900 leading-relaxed">
            {pickText(template.whatYouMustStillDo, language)}
          </p>
          {template.stampPaperNote && (
            <p className="mt-2 text-xs text-amber-800">
              <strong>{t(language, 'documents.stampNote')}:</strong> {pickText(template.stampPaperNote, language)}
            </p>
          )}
        </div>
      </div>

      {isAdvocateRequiredGate && (
        <div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-5 text-sm text-red-950 flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
          <div>
            <p className="font-semibold">{t(language, 'documents.advocateRequiredBanner')}</p>
            <button
              type="button"
              onClick={handleDownloadCaseBrief}
              className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>{t(language, 'documents.downloadCaseBrief')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Two-column Editor & Live Preview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Editable Fields */}
        <section className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">{t(language, 'documents.editFields')}</h2>
          {template.fields.map((f) => (
            <div key={f.key}>
              <label htmlFor={`field-${f.key}`} className="block text-sm font-medium text-slate-800">
                {pickText(f.label, language)}
                {f.required && <span className="text-red-600 ml-1">*</span>}
              </label>
              {f.type === 'textarea' ? (
                <textarea
                  id={`field-${f.key}`}
                  rows={4}
                  value={fields[f.key] || ''}
                  onChange={(e) => setFields((prev) => ({ ...prev, [f.key]: e.target.value }))}
                  placeholder={pickText(f.placeholder, language)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-[#F9F9FB] px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
                />
              ) : (
                <input
                  id={`field-${f.key}`}
                  type={f.type}
                  value={fields[f.key] || ''}
                  onChange={(e) => setFields((prev) => ({ ...prev, [f.key]: e.target.value }))}
                  placeholder={pickText(f.placeholder, language)}
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-[#F9F9FB] px-3.5 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
                />
              )}
            </div>
          ))}

          {/* Proctor Checkpoint C validation warnings */}
          {docCheck.flags.length > 0 && !isAdvocateRequiredGate && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 space-y-1">
              {docCheck.flags.map((fl, i) => (
                <p key={i}>{pickText(fl.message, language)}</p>
              ))}
            </div>
          )}

          <div className="pt-2 flex flex-col gap-2.5">
            {!isAdvocateRequiredGate && (
              <button
                type="button"
                disabled={downloading}
                onClick={handleDownloadPdf}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#1E3A8A] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>{t(language, 'documents.downloadPdf')}</span>
              </button>
            )}

            <button
              type="button"
              disabled={downloading}
              onClick={handleDownloadCaseBrief}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>{t(language, 'documents.downloadCaseBrief')}</span>
            </button>

            <a
              href={buildWhatsAppShareUrl(previewLines.join('\n'))}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-emerald-700 bg-emerald-50 px-5 py-2.5 text-sm font-semibold text-emerald-900 hover:bg-emerald-100"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>{t(language, 'documents.shareWhatsapp')}</span>
            </a>
          </div>
        </section>

        {/* Live Paper Preview */}
        <section aria-label={t(language, 'documents.livePreview')} className="lg:col-span-7 rounded-2xl border border-slate-300 bg-white p-6 sm:p-10 shadow-xs">
          <div className="border-b border-slate-200 pb-3 mb-5 flex items-center justify-between text-xs text-slate-500">
            <span>{t(language, 'documents.livePreview')}</span>
            <span className="font-mono-tabular">{template.tier}</span>
          </div>

          <div className="space-y-2.5 text-sm sm:text-base text-slate-900 leading-relaxed font-serif whitespace-pre-wrap">
            {previewLines.map((line, i) => (
              <p key={i} className={line === '' ? 'h-3' : ''}>
                {line}
              </p>
            ))}
          </div>

          <div className="mt-8 border-t border-slate-200 pt-4 text-xs text-slate-500">
            {pickText(SITE_CONFIG.disclaimer, language)}
          </div>
        </section>
      </div>
    </main>
  );
};
