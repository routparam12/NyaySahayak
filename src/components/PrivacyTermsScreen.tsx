import React from 'react';
import { Trash2 } from 'lucide-react';
import { SITE_CONFIG } from '../../content/site-config.ts';
import { t } from '../../lib/i18n.ts';
import { useAppStore } from '../store/useAppStore.ts';

interface PrivacyTermsProps {
  mode: 'privacy' | 'terms';
}

export const PrivacyTermsScreen: React.FC<PrivacyTermsProps> = ({ mode }) => {
  const { language, deletedNoticeVisible, deleteEverything } = useAppStore();

  if (mode === 'privacy') {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-semibold text-slate-900">
            {language === 'hi' ? 'गोपनीयता नीति (DPDP Act)' : 'Privacy Policy (DPDP-Act Ready)'}
          </h1>
          <button
            type="button"
            onClick={() => deleteEverything()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-2 text-sm font-semibold text-red-900 hover:bg-red-100"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>{t(language, 'privacy.deleteBtn')}</span>
          </button>
        </div>

        {deletedNoticeVisible && (
          <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
            {t(language, 'privacy.deletedConfirm')}
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-4 text-sm sm:text-base text-slate-700 leading-relaxed">
          <p className="text-xs font-medium text-amber-800">
            [Draft Policy — Pending Final Legal Counsel Review before Public Launch]
          </p>
          <p>
            <strong>1. Data Minimisation:</strong> {SITE_CONFIG.siteName} operates without user accounts.
            Your answers are kept in browser memory for your active session and in an ephemeral session
            store that auto-expires within 45 minutes.
          </p>
          <p>
            <strong>2. Zero Storage of Sensitive Case Files:</strong> Uploaded notices, photos, PDFs,
            arrest details, and generated PDFs are processed in memory and never stored in a database.
            PDFs are generated directly inside your browser.
          </p>
          <p>
            <strong>3. PII Masking:</strong> Aadhaar, PAN, mobile numbers, and bank account numbers
            entered into free-text fields are automatically masked before any AI language processing.
          </p>
          <p>
            <strong>4. Anonymous Analytics:</strong> We only count non-identifying metrics (module
            selected, step reached, severity bucket, language, and document type downloaded) to improve
            clarity.
          </p>
          <p>
            <strong>5. Instant Erasure:</strong> Clicking “Delete everything” immediately wipes your
            browser state and deletes your ephemeral server session.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-10 space-y-6">
      <h1 className="text-3xl font-semibold text-slate-900">
        {language === 'hi' ? 'उपयोग की शर्तें' : 'Terms of Use'}
      </h1>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-4 text-sm sm:text-base text-slate-700 leading-relaxed">
        <p className="text-xs font-medium text-amber-800">
          [Draft Terms — Pending Final Legal Counsel Review before Public Launch]
        </p>
        <p>
          <strong>1. Information Only — Not Legal Advice:</strong> {SITE_CONFIG.siteName} (a{' '}
          {SITE_CONFIG.partnerName} partner initiative) provides general legal information and
          document preparation tools for India. We are not a law firm, do not provide legal advice,
          and no advocate-client relationship is created by using this website.
        </p>
        <p>
          <strong>2. Verification Required:</strong> Statutory fine slabs, state rules, and deadlines
          marked “Not yet verified” must be confirmed with a licensed advocate or official government
          portal before relying on them in court.
        </p>
        <p>
          <strong>3. Lawful Use Only:</strong> This platform explains citizens’ legal rights and
          procedural steps. It must not be used to evade lawful checks, fabricate documents, or delay
          emergency medical assistance.
        </p>
        <p>
          <strong>4. Limitation of Liability:</strong> While we review content with advocates and cite
          official sources, final outcomes depend on court/authority discretion and exact facts.
        </p>
      </div>
    </main>
  );
};
