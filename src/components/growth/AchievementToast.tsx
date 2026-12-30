import { AlertCircle, Award, CheckCircle2, Info, X, Zap } from 'lucide-react';
import type { ToastNotice } from '../../hooks/useGrowthState';

interface AchievementToastProps {
  toasts: ToastNotice[];
  onDismiss: (id: string) => void;
}

export function AchievementToast({ toasts, onDismiss }: AchievementToastProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-[80] flex w-[calc(100vw-2rem)] sm:w-[calc(100vw-2.5rem)] max-w-sm flex-col gap-2.5 pointer-events-none"
    >
      {toasts.map((toast) => {
        const isError = toast.tone === 'rose';
        const toneStyles = isError
          ? 'border-rose-400/55 bg-[#1c0a10]/95 text-rose-100 shadow-[0_12px_36px_-10px_rgba(244,63,94,0.45)]'
          : toast.tone === 'emerald'
            ? 'border-emerald-400/50 bg-[#081918]/95 text-emerald-100 shadow-[0_12px_36px_-10px_rgba(16,185,129,0.45)]'
            : toast.tone === 'amber'
              ? 'border-amber-400/50 bg-[#1a1508]/95 text-amber-100 shadow-[0_12px_36px_-10px_rgba(245,158,11,0.4)]'
              : 'border-cyan-400/50 bg-[#071525]/95 text-cyan-50 shadow-[0_12px_36px_-10px_rgba(34,211,238,0.45)]';

        const Icon = isError
          ? AlertCircle
          : toast.tone === 'emerald'
            ? CheckCircle2
            : toast.tone === 'amber'
              ? Info
              : Award;

        return (
          <div
            key={toast.id}
            role={isError ? 'alert' : 'status'}
            aria-live={isError ? 'assertive' : 'polite'}
            className={`pointer-events-auto arena-toast-in flex items-start gap-3 rounded-2xl border p-4 backdrop-blur-md transition-all ${toneStyles}`}
          >
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-white truncate">{toast.title}</p>
                {toast.xpBadge && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-400/20 px-2 py-0.5 text-[11px] font-bold text-emerald-300 shrink-0 tabular-nums">
                    <Zap className="h-3 w-3" aria-hidden="true" />
                    {toast.xpBadge}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-slate-300 leading-snug">{toast.detail}</p>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 text-slate-400 hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
