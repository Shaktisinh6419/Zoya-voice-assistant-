import React, { useState } from 'react';
import { Cookie, X } from 'lucide-react';

interface StorageNoticeBannerProps {
  onOpenCookiesPolicy: () => void;
  elevated?: boolean;
}

const STORAGE_KEY = 'zoya_storage_notice_ack';

export const StorageNoticeBanner: React.FC<StorageNoticeBannerProps> = ({
  onOpenCookiesPolicy,
  elevated = false,
}) => {
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  if (dismissed) return null;

  const handleDismiss = () => {
    try {
      localStorage.setItem(STORAGE_KEY, 'true');
    } catch {}
    setDismissed(true);
  };

  return (
    <div
      role="region"
      aria-label="Cookie and browser storage notice"
      className={`fixed left-3 right-3 z-50 mx-auto max-w-md transition-all ${
        elevated ? 'bottom-20' : 'bottom-4'
      }`}
    >
      <div className="rounded-2xl bg-[#0c1229]/95 border border-amber-400/30 shadow-2xl backdrop-blur-xl px-3.5 py-3 flex items-start gap-2.5">
        <div className="w-7 h-7 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center shrink-0 mt-0.5">
          <Cookie className="w-3.5 h-3.5 text-amber-300" />
        </div>

        <div className="flex-1 min-w-0 space-y-2">
          <p className="text-[11px] leading-relaxed text-white/85">
            We use only essential browser storage for login, preferences, and age verification.
            No tracking or ad cookies are active.
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleDismiss}
              className="px-3 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-100 text-[11px] font-semibold transition-colors cursor-pointer"
            >
              Got it
            </button>
            <button
              type="button"
              onClick={onOpenCookiesPolicy}
              className="text-[11px] text-amber-300 hover:text-amber-200 underline underline-offset-2 font-medium cursor-pointer"
            >
              Cookies Policy
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss storage notice"
          className="p-1 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
