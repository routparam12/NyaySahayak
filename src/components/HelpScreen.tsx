import React, { useState } from 'react';
import { ExternalLink, MessageCircle, PhoneCall } from 'lucide-react';
import { SITE_CONFIG } from '../../content/site-config.ts';
import { pickText, t } from '../../lib/i18n.ts';
import { useAppStore } from '../store/useAppStore.ts';

export const HelpScreen: React.FC = () => {
  const { language } = useAppStore();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [brief, setBrief] = useState('');
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!consent || !name.trim() || !phone.trim() || !city.trim()) {
      setErrorMsg('Please fill name, phone, city, and consent checkbox.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/handoff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, city, brief, consent }),
      });
      if (!res.ok) {
        const d = await res.json();
        setErrorMsg(d.error || 'Could not submit request.');
      } else {
        setSubmittedMsg(t(language, 'help.callbackSuccess'));
        setName('');
        setPhone('');
        setCity('');
        setBrief('');
        setConsent(false);
      }
    } catch {
      setErrorMsg('Network unavailable. Please call Tele-Law 14454 or NALSA 15100 directly.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-10 space-y-8">
      <div className="max-w-3xl">
        <h1 className="text-3xl sm:text-4xl font-semibold text-slate-900">{t(language, 'help.title')}</h1>
        <p className="mt-2 text-base text-slate-600 leading-relaxed">{t(language, 'help.subtitle')}</p>
      </div>

      {/* Free Government Helplines */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-slate-900">{t(language, 'help.freeAidHeading')}</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {SITE_CONFIG.helplines.map((h) => (
            <div key={h.id} className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6">
              <div>
                <h3 className="text-base font-semibold text-slate-900">{pickText(h.name, language)}</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{pickText(h.description, language)}</p>
              </div>
              <div className="mt-5 space-y-2">
                <a
                  href={h.actionValue}
                  target={h.actionType === 'whatsapp' ? '_blank' : undefined}
                  rel={h.actionType === 'whatsapp' ? 'noreferrer' : undefined}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#1E3A8A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF]"
                >
                  {h.actionType === 'whatsapp' ? (
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <PhoneCall className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {h.actionType === 'whatsapp'
                      ? t(language, 'help.openWhatsapp')
                      : t(language, 'help.callNow', { number: h.number })}
                  </span>
                </a>
                {'url' in h && h.url && (
                  <a
                    href={h.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 text-xs font-semibold text-[#1E3A8A] hover:underline"
                  >
                    <span>{t(language, 'help.visitPortal')}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* On-Call Advocate Callback Form */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 max-w-2xl">
        <h2 className="text-xl font-semibold text-slate-900">{t(language, 'help.callbackHeading')}</h2>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">{t(language, 'help.callbackDisclaimer')}</p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="help-name" className="block text-sm font-medium text-slate-800">
              {t(language, 'help.nameLabel')} *
            </label>
            <input
              id="help-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="help-phone" className="block text-sm font-medium text-slate-800">
                {t(language, 'help.phoneLabel')} *
              </label>
              <input
                id="help-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="help-city" className="block text-sm font-medium text-slate-800">
                {t(language, 'help.cityLabel')} *
              </label>
              <input
                id="help-city"
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="help-brief" className="block text-sm font-medium text-slate-800">
              {t(language, 'help.briefLabel')}
            </label>
            <textarea
              id="help-brief"
              rows={3}
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <label className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-slate-300"
            />
            <span>{t(language, 'help.consentLabel')}</span>
          </label>

          {errorMsg && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-900">
              {errorMsg}
            </div>
          )}

          {submittedMsg && (
            <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              {submittedMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[48px] rounded-xl bg-[#1E3A8A] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50"
          >
            {t(language, 'help.submitCallback')}
          </button>
        </form>
      </section>
    </main>
  );
};
