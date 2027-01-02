import { ShieldCheck, X } from 'lucide-react';
import {
  browserSignalsOptOut,
  type AnalyticsConsentStatus,
} from '../utils/posthog';

interface AnalyticsConsentBannerProps {
  open: boolean;
  currentConsent: AnalyticsConsentStatus;
  onAccept: () => void;
  onDecline: () => void;
  onClose: () => void;
}

export function AnalyticsConsentBanner({
  open,
  currentConsent,
  onAccept,
  onDecline,
  onClose,
}: AnalyticsConsentBannerProps) {
  if (!open) return null;

  const dntActive = browserSignalsOptOut();

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Analytics privacy preferences"
      className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-xl rounded-xl border border-[#34D399]/30 bg-[#1A1A1A] p-4 text-[#F5F5F4] shadow-2xl shadow-black/70 backdrop-blur-md"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#34D399]/35 bg-[#34D399]/10 text-[#34D399]">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-sm font-semibold text-white">
              Privacy &amp; Product Analytics
            </h2>
            {currentConsent !== null && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close analytics preferences"
                className="rounded-lg p-1 text-[#A8A29E] hover:bg-white/5 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <p className="mt-1 text-xs leading-relaxed text-[#A8A29E]">
            {dntActive
              ? 'Your browser Do Not Track / Global Privacy Control signal is enabled, so optional product analytics remain turned off automatically.'
              : 'May CyberArena use privacy-safe product analytics to understand which paths, rooms, and labs help learners most? We never collect passwords, emails, flags, or session recordings.'}
          </p>

          {!dntActive && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onAccept}
                className="min-h-[36px] rounded-xl bg-[#34D399] px-3.5 text-xs font-bold text-[#111111] hover:bg-[#6EE7B7] transition-colors cursor-pointer"
              >
                {currentConsent === 'granted' ? 'Keep Enabled' : 'Accept Analytics'}
              </button>
              <button
                type="button"
                onClick={onDecline}
                className="min-h-[36px] rounded-xl border border-[#2E2E2E] bg-[#111111] px-3.5 text-xs font-semibold text-[#F5F5F4] hover:border-[#34D399]/50 hover:text-white transition-colors cursor-pointer"
              >
                {currentConsent === 'denied' ? 'Keep Disabled' : 'Decline'}
              </button>
              {currentConsent !== null && (
                <span className="ml-1 text-[11px] text-[#A8A29E]">
                  Current: {currentConsent === 'granted' ? 'Allowed' : 'Disabled'}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
