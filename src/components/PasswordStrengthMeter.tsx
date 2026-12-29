import { AlertTriangle, CheckCircle2, Circle, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { PasswordStrength } from '../types';

interface PasswordStrengthMeterProps {
  strength: PasswordStrength;
  passwordLength: number;
  compact?: boolean;
}

const SCORE_STYLES: Record<
  number,
  { bar: string; text: string; border: string; bg: string }
> = {
  0: {
    bar: 'bg-rose-500',
    text: 'text-rose-300',
    border: 'border-rose-500/35',
    bg: 'bg-rose-950/20',
  },
  1: {
    bar: 'bg-orange-400',
    text: 'text-orange-300',
    border: 'border-orange-400/35',
    bg: 'bg-orange-950/20',
  },
  2: {
    bar: 'bg-amber-400',
    text: 'text-amber-300',
    border: 'border-amber-400/35',
    bg: 'bg-amber-950/20',
  },
  3: {
    bar: 'bg-blue-400',
    text: 'text-blue-300',
    border: 'border-blue-400/35',
    bg: 'bg-blue-950/20',
  },
  4: {
    bar: 'bg-[#22d3ee]',
    text: 'text-[#22d3ee]',
    border: 'border-[#22d3ee]/40',
    bg: 'bg-[#22d3ee]/10',
  },
};

export function PasswordStrengthMeter({
  strength,
  passwordLength,
  compact = false,
}: PasswordStrengthMeterProps) {
  if (passwordLength === 0) return null;

  const tone = SCORE_STYLES[strength.score] ?? SCORE_STYLES[0];
  const activeSegments = Math.max(1, strength.score + 1);

  const checklistItems: Array<{ label: string; met: boolean; warn?: boolean }> = [
    {
      label: strength.checks.longLength ? '12+ characters (strong length)' : '8+ characters minimum',
      met: strength.checks.length,
    },
    {
      label: 'Upper & lowercase letters',
      met: strength.checks.uppercase && strength.checks.lowercase,
    },
    {
      label: 'Number (0–9)',
      met: strength.checks.number,
    },
    {
      label: 'Symbol (!@#$...)',
      met: strength.checks.symbol,
    },
    {
      label: 'No common words or runs',
      met: strength.checks.noCommonPattern,
      warn: !strength.checks.noCommonPattern,
    },
    {
      label: 'No name, username, or email',
      met: strength.checks.noPersonalInfo,
      warn: !strength.checks.noPersonalInfo,
    },
  ];

  return (
    <div
      className={`mt-2.5 rounded-xl border p-3 transition-colors ${tone.border} ${tone.bg}`}
      aria-live="polite"
    >
      {/* Strength header row */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 font-semibold">
          {strength.score >= 3 ? (
            <ShieldCheck className={`h-3.5 w-3.5 shrink-0 ${tone.text}`} />
          ) : (
            <ShieldAlert className={`h-3.5 w-3.5 shrink-0 ${tone.text}`} />
          )}
          <span className={tone.text}>{strength.label}</span>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-slate-300 tabular-nums">
          <span>{strength.entropyBits} bits</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span>Est. crack: {strength.crackTimeLabel}</span>
        </div>
      </div>

      {/* 5-segment tactical meter */}
      <div
        className="mt-2 grid grid-cols-5 gap-1.5"
        role="meter"
        aria-label="Password strength"
        aria-valuemin={0}
        aria-valuemax={4}
        aria-valuenow={strength.score}
        aria-valuetext={`${strength.label}, ${strength.entropyBits} bits of entropy`}
      >
        {[0, 1, 2, 3, 4].map((index) => (
          <div
            key={index}
            className="h-1.5 overflow-hidden rounded-full bg-[#080e1b]/80 border border-[#1c2e4d]/60"
          >
            <div
              className={`h-full rounded-full transition-all duration-200 ${
                index < activeSegments ? tone.bar : 'bg-transparent'
              }`}
            />
          </div>
        ))}
      </div>

      {/* Requirement checklist */}
      {!compact && (
        <ul className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
          {checklistItems.map((item) => (
            <li
              key={item.label}
              className={`flex items-center gap-1.5 ${
                item.met
                  ? 'text-cyan-100'
                  : item.warn
                    ? 'text-amber-300'
                    : 'text-slate-400'
              }`}
            >
              {item.met ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#22d3ee]" />
              ) : item.warn ? (
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-300" />
              ) : (
                <Circle className="h-3 w-3 shrink-0 text-slate-600" />
              )}
              <span>{item.label}</span>
            </li>
          ))}
        </ul>
      )}

      {/* Real-time warnings */}
      {strength.warnings.length > 0 && (
        <ul className="mt-2 space-y-1 border-t border-white/10 pt-2 text-[11px] text-amber-200">
          {strength.warnings.map((warning) => (
            <li key={warning} className="flex items-start gap-1.5">
              <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-amber-300" />
              <span>{warning}</span>
            </li>
          ))}
        </ul>
      )}

      {/* Actionable next tip */}
      <p className="mt-2 text-[11px] text-slate-300">{strength.suggestion}</p>
    </div>
  );
}
