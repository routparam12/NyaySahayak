import React, { useState } from 'react';
import { ExternalLink, PhoneCall } from 'lucide-react';
import { SITE_CONFIG } from '../../content/site-config.ts';
import { pickText, t } from '../../lib/i18n.ts';
import { useAppStore } from '../store/useAppStore.ts';

interface SomethingElseScreenProps {
  navigate: (path: string) => void;
}

export const SomethingElseScreen: React.FC<SomethingElseScreenProps> = ({ navigate }) => {
  const { language } = useAppStore();
  const [category, setCategory] = useState('cheque-bounce');
  const [description, setDescription] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetch('/api/something-else', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, description }),
      });
    } catch {
      // Offline ok
    }
    setSubmitted(true);
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-10 space-y-6">
      <h1 className="text-3xl font-semibold text-slate-900">{t(language, 'somethingElse.title')}</h1>
      <p className="text-sm sm:text-base text-slate-600">{t(language, 'somethingElse.subtitle')}</p>

      <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <div>
          <label htmlFor="se-category" className="block text-sm font-semibold text-slate-900">
            {t(language, 'somethingElse.categoryLabel')}
          </label>
          <select
            id="se-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900"
          >
            <option value="cheque-bounce">Cheque Bounce (NI Act § 138)</option>
            <option value="cyber-fraud">Cyber Fraud / UPI Scam (1930)</option>
            <option value="rent-landlord">Rent / Landlord Deposit Dispute</option>
            <option value="consumer-complaint">Consumer Complaint</option>
            <option value="rti">RTI Application</option>
            <option value="other">Other Legal Question</option>
          </select>
        </div>

        <div>
          <label htmlFor="se-desc" className="block text-sm font-semibold text-slate-900">
            {t(language, 'somethingElse.descLabel')}
          </label>
          <textarea
            id="se-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F9F9FB] px-4 py-3 text-sm text-slate-900"
          />
        </div>

        <button
          type="submit"
          className="min-h-[46px] rounded-xl bg-[#1E3A8A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF]"
        >
          {t(language, 'somethingElse.submit')}
        </button>
      </form>

      {/* Free legal aid always accessible (never dead-end) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        {submitted && (
          <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900">
            {t(language, 'somethingElse.loggedNote')}
          </p>
        )}
        <h2 className="text-lg font-semibold text-slate-900">{t(language, 'help.freeAidHeading')}</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {SITE_CONFIG.helplines.map((h) => (
            <a
              key={h.id}
              href={h.actionValue}
              target={h.actionType === 'whatsapp' ? '_blank' : undefined}
              rel={h.actionType === 'whatsapp' ? 'noreferrer' : undefined}
              className="rounded-xl border border-slate-200 p-4 hover:border-[#1E3A8A]"
            >
              <p className="text-sm font-semibold text-slate-900">{pickText(h.name, language)}</p>
              <p className="mt-1 font-mono-tabular text-base font-bold text-[#1E3A8A]">{h.number}</p>
              <p className="mt-1 text-xs text-slate-600">{pickText(h.description, language)}</p>
            </a>
          ))}
        </div>
        <div className="pt-2">
          <button
            type="button"
            onClick={() => navigate('/help')}
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[#1E3A8A] hover:underline"
          >
            <PhoneCall className="h-4 w-4" aria-hidden="true" />
            <span>{t(language, 'nav.talkToLawyer')}</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </section>
    </main>
  );
};
