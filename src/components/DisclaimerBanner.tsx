import React from 'react';
import { Info, WifiOff, X } from 'lucide-react';
import { SITE_CONFIG } from '../../content/site-config.ts';
import { pickText, t } from '../../lib/i18n.ts';
import { useAppStore } from '../store/useAppStore.ts';
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts';

export const DisclaimerBanner: React.FC = () => {
  const { language, bannerDismissed, dismissBanner } = useAppStore();
  const isOnline = useOnlineStatus();

  return (
    <div className="space-y-2">
      {!isOnline && (
        <div
          role="status"
          className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs sm:text-sm font-medium text-amber-900"
        >
          <div className="mx-auto flex max-w-6xl items-center gap-2">
            <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t(language, 'banner.offlineMode')}</span>
          </div>
        </div>
      )}

      {!bannerDismissed && (
        <div className="border-b border-slate-200 bg-[#F4F5F7] px-4 py-2.5 text-xs sm:text-sm text-slate-700">
          <div className="mx-auto flex max-w-6xl items-start sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-2">
              <Info className="mt-0.5 sm:mt-0 h-4 w-4 shrink-0 text-[#1E3A8A]" aria-hidden="true" />
              <p className="leading-snug">{pickText(SITE_CONFIG.disclaimer, language)}</p>
            </div>
            <button
              type="button"
              onClick={dismissBanner}
              aria-label={t(language, 'banner.dismiss')}
              className="inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-200 hover:text-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
