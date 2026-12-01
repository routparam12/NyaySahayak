import React from 'react';
import { Trash2 } from 'lucide-react';
import { SITE_CONFIG } from '../../content/site-config.ts';
import { pickText, t } from '../../lib/i18n.ts';
import { useAppStore } from '../store/useAppStore.ts';

interface FooterProps {
  navigate: (path: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ navigate }) => {
  const { language, deleteEverything } = useAppStore();

  const handleDeleteAll = async () => {
    await deleteEverything();
    navigate('/privacy');
  };

  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed max-w-4xl">
          {pickText(SITE_CONFIG.disclaimer, language)}
        </p>

        <div className="mt-6 flex flex-col gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
            <span className="font-medium text-slate-700">{t(language, 'footer.copyright')}</span>
            <span aria-hidden="true">·</span>
            <a
              href={SITE_CONFIG.partnerUrl}
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#1E3A8A] underline underline-offset-2"
            >
              Nyayflow.com
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                navigate('/privacy');
              }}
              className="hover:text-[#1E3A8A]"
            >
              {t(language, 'nav.privacy')}
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                navigate('/terms');
              }}
              className="hover:text-[#1E3A8A]"
            >
              {t(language, 'nav.terms')}
            </a>
          </div>

          <button
            type="button"
            onClick={handleDeleteAll}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-800 hover:bg-red-100 transition-colors whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t(language, 'footer.deleteAll')}</span>
          </button>
        </div>
      </div>
    </footer>
  );
};
