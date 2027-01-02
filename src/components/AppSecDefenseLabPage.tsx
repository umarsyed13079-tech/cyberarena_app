import { type KeyboardEvent, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Server,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { APPSEC_CHALLENGES, XP_REWARDS } from '../data/arenaData';
import {
  PASSWORD_CHALLENGE_MIN_BITS,
  XSS_PRESETS,
  analyzePasswordEntropy,
  detectXssPatterns,
  escapeHtml,
  getEscapedCharBreakdown,
} from '../utils/appsecLab';

type LabTab = 'xss' | 'password';

interface AppSecDefenseLabPageProps {
  completedChallengeIds: string[];
  onCompleteChallenge: (challengeId: 'appsec-xss-defense' | 'appsec-password-entropy') => boolean;
  onBackDashboard: () => void;
}

const XSS_QUIZ_OPTIONS = [
  {
    id: 'strip-script',
    label: 'Delete the exact lowercase word "script" using string.replace()',
    correct: false,
    feedback:
      'Insufficient: attackers bypass naive word filters with <ScRiPt>, <img onerror=...>, or <svg/onload=...>.',
  },
  {
    id: 'encode-and-text',
    label: 'Render untrusted data as text (or HTML-entity-escape &, <, >, ", \', /) and validate URL schemes',
    correct: true,
    feedback:
      'Correct! Context-aware output encoding and safe text bindings keep untrusted input inert data instead of executable code.',
  },
  {
    id: 'hide-with-css',
    label: 'Wrap the raw HTML inside a hidden <div> using display: none',
    correct: false,
    feedback:
      'Unsafe: browsers still parse and execute event handlers such as <img src=x onerror=alert(1)> inside hidden elements.',
  },
] as const;

export function AppSecDefenseLabPage({
  completedChallengeIds,
  onCompleteChallenge,
  onBackDashboard,
}: AppSecDefenseLabPageProps) {
  const [activeTab, setActiveTab] = useState<LabTab>('xss');

  // Tab 1: XSS Sandbox state
  const [payload, setPayload] = useState<string>(XSS_PRESETS[0].payload);
  const [copiedEscaped, setCopiedEscaped] = useState(false);
  const [selectedXssOption, setSelectedXssOption] = useState<string | null>(null);
  const [xssQuizMessage, setXssQuizMessage] = useState<string | null>(null);
  const [xssEverTestedVector, setXssEverTestedVector] = useState<boolean>(false);

  // Tab 2: Password Entropy state
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);

  const xssCompleted = completedChallengeIds.includes('appsec-xss-defense');
  const passwordCompleted = completedChallengeIds.includes('appsec-password-entropy');
  const completedCount =
    (xssCompleted ? 1 : 0) + (passwordCompleted ? 1 : 0);
  const moduleXpEarned = completedCount * XP_REWARDS.appsecChallenge;
  const moduleXpMax = APPSEC_CHALLENGES.length * XP_REWARDS.appsecChallenge;

  const escapedPayload = useMemo(() => escapeHtml(payload), [payload]);
  const charBreakdown = useMemo(() => getEscapedCharBreakdown(payload), [payload]);
  const xssFindings = useMemo(() => detectXssPatterns(payload), [payload]);
  const hasVectorInCurrent = xssFindings.length > 0;
  const hasTestedVector = xssEverTestedVector || hasVectorInCurrent;

  const passwordAnalysis = useMemo(
    () => analyzePasswordEntropy(passwordInput),
    [passwordInput],
  );

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, current: LabTab) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      setActiveTab(current === 'xss' ? 'password' : 'xss');
    } else if (event.key === 'Home') {
      event.preventDefault();
      setActiveTab('xss');
    } else if (event.key === 'End') {
      event.preventDefault();
      setActiveTab('password');
    }
  };

  const handlePayloadChange = (value: string) => {
    setPayload(value);
    if (detectXssPatterns(value).length > 0) {
      setXssEverTestedVector(true);
    }
  };

  const handleCopyEscaped = async () => {
    try {
      await navigator.clipboard.writeText(escapedPayload);
      setCopiedEscaped(true);
      window.setTimeout(() => setCopiedEscaped(false), 1800);
    } catch {
      setCopiedEscaped(false);
    }
  };

  const handleVerifyXssChallenge = () => {
    if (xssCompleted) return;
    if (!hasTestedVector) {
      setXssQuizMessage(
        'Enter or pick a payload containing HTML or script characters first so you can inspect how it gets escaped.',
      );
      return;
    }
    const chosen = XSS_QUIZ_OPTIONS.find((opt) => opt.id === selectedXssOption);
    if (!chosen) {
      setXssQuizMessage('Select one of the defense answers above before verifying.');
      return;
    }
    if (!chosen.correct) {
      setXssQuizMessage(chosen.feedback);
      return;
    }
    setXssQuizMessage(chosen.feedback);
    onCompleteChallenge('appsec-xss-defense');
  };

  const handleClaimPasswordChallenge = () => {
    if (passwordCompleted) return;
    if (!passwordAnalysis.meetsChallenge) {
      setPasswordMessage(
        `Keep strengthening: aim for at least ${PASSWORD_CHALLENGE_MIN_BITS} effective bits of entropy, 10+ characters, 3+ character classes, and no common weak patterns.`,
      );
      return;
    }
    const awarded = onCompleteChallenge('appsec-password-entropy');
    if (awarded) {
      setPasswordMessage(
        `Challenge complete! +${XP_REWARDS.appsecChallenge} XP added to your dashboard.`,
      );
    }
  };

  const strengthBarClass =
    passwordAnalysis.strengthLabel === 'Very Strong'
      ? 'from-emerald-400 to-[#34D399]'
      : passwordAnalysis.strengthLabel === 'Strong'
        ? 'from-[#34D399] to-[#34D399]'
        : passwordAnalysis.strengthLabel === 'Fair'
          ? 'from-amber-400 to-yellow-300'
          : passwordAnalysis.strengthLabel === 'Weak'
            ? 'from-orange-500 to-amber-400'
            : 'from-rose-500 to-red-400';

  const strengthTextClass =
    passwordAnalysis.strengthLabel === 'Very Strong'
      ? 'text-[#34D399]'
      : passwordAnalysis.strengthLabel === 'Strong'
        ? 'text-[#34D399]'
        : passwordAnalysis.strengthLabel === 'Fair'
          ? 'text-[#FBBF24]'
          : passwordAnalysis.strengthLabel === 'Weak'
            ? 'text-orange-300'
            : 'text-[#F87171]';

  const escapedCharactersCount = charBreakdown.reduce((sum, item) => sum + item.count, 0);

  return (
    <div className="min-h-screen bg-[#111111] pb-20 pt-8 text-[#F5F5F4]">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        {/* Top bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackDashboard}
            className="inline-flex items-center gap-2 rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] px-3.5 py-2 text-xs font-medium text-[#A8A29E] transition-colors hover:border-[#34D399]/50 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Dashboard</span>
          </button>

          <div className="inline-flex items-center gap-2 rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] px-3.5 py-2 text-xs text-[#A8A29E] tabular-nums">
            <Lock className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
            <span>100% browser-only sandbox · nothing leaves your device</span>
          </div>
        </div>

        {/* Hero header */}
        <section className="rounded-xl border border-[#2E2E2E] bg-gradient-to-br from-[#1A1A1A] via-[#0e1a30] to-[#111111] p-6 sm:p-8 shadow-2xl shadow-black/40">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#34D399]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Interactive Module</span>
              </div>
              <h1
                className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                AppSec Defense Lab
              </h1>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#A8A29E]">
                Practice two foundational application security defenses right in your browser:
                safe output encoding against Cross-Site Scripting (XSS) and measuring real
                password entropy against online and offline cracking attacks.
              </p>
            </div>

            <div className="w-full lg:w-72 rounded-xl border border-[#1e3456] bg-[#111111]/90 p-4 tabular-nums">
              <div className="flex items-center justify-between text-xs text-[#A8A29E]">
                <span>Lab Progress</span>
                <span className="font-semibold text-[#34D399]">
                  {completedCount} / {APPSEC_CHALLENGES.length} challenges
                </span>
              </div>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#152540]">
                <div
                  className="h-full rounded-full bg-[#34D399] hover:bg-[#6EE7B7] transition-transform duration-300 origin-left"
                  style={{
                    transform: `scaleX(${completedCount / APPSEC_CHALLENGES.length})`,
                  }}
                />
              </div>
              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#A8A29E]">
                  <Zap className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                  Module XP
                </span>
                <span className="font-semibold text-white">
                  {moduleXpEarned} / {moduleXpMax} XP
                </span>
              </div>
            </div>
          </div>

          {/* Accessible Tablist */}
          <div
            role="tablist"
            aria-label="AppSec Defense Lab modules"
            className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3"
          >
            <button
              id="tab-xss"
              type="button"
              role="tab"
              aria-selected={activeTab === 'xss'}
              aria-controls="panel-xss"
              tabIndex={activeTab === 'xss' ? 0 : -1}
              onClick={() => setActiveTab('xss')}
              onKeyDown={(e) => handleTabKeyDown(e, 'xss')}
              className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] ${
                activeTab === 'xss'
                  ? 'border-[#34D399]/70 bg-[#34D399]/12 text-white'
                  : 'border-[#2E2E2E] bg-[#111111]/70 text-[#A8A29E] hover:border-[#34D399]/40 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                    activeTab === 'xss'
                      ? 'border-[#34D399]/40 bg-[#34D399]/15 text-[#34D399]'
                      : 'border-[#2E2E2E] bg-[#1A1A1A] text-[#A8A29E]'
                  }`}
                >
                  <Code2 className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold truncate">
                    XSS Escaping Sandbox
                  </span>
                  <span className="block text-xs text-[#A8A29E] truncate">
                    Compare unsafe preview vs escaped output
                  </span>
                </span>
              </span>
              {xssCompleted ? (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#34D399]" aria-label="Completed" />
              ) : (
                <span className="shrink-0 text-[11px] font-semibold text-[#34D399] tabular-nums">
                  +{XP_REWARDS.appsecChallenge} XP
                </span>
              )}
            </button>

            <button
              id="tab-password"
              type="button"
              role="tab"
              aria-selected={activeTab === 'password'}
              aria-controls="panel-password"
              tabIndex={activeTab === 'password' ? 0 : -1}
              onClick={() => setActiveTab('password')}
              onKeyDown={(e) => handleTabKeyDown(e, 'password')}
              className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] ${
                activeTab === 'password'
                  ? 'border-[#34D399]/70 bg-[#34D399]/12 text-white'
                  : 'border-[#2E2E2E] bg-[#111111]/70 text-[#A8A29E] hover:border-[#34D399]/40 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                    activeTab === 'password'
                      ? 'border-[#34D399]/40 bg-[#34D399]/15 text-[#34D399]'
                      : 'border-[#2E2E2E] bg-[#1A1A1A] text-[#A8A29E]'
                  }`}
                >
                  <KeyRound className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold truncate">
                    Password Entropy Checker
                  </span>
                  <span className="block text-xs text-[#A8A29E] truncate">
                    Live bits & offline vs online crack time
                  </span>
                </span>
              </span>
              {passwordCompleted ? (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#34D399]" aria-label="Completed" />
              ) : (
                <span className="shrink-0 text-[11px] font-semibold text-[#34D399] tabular-nums">
                  +{XP_REWARDS.appsecChallenge} XP
                </span>
              )}
            </button>
          </div>
        </section>

        {/* TAB PANEL 1: XSS ESCAPING SANDBOX */}
        {activeTab === 'xss' && (
          <div
            id="panel-xss"
            role="tabpanel"
            aria-labelledby="tab-xss"
            className="mt-6 space-y-6"
          >
            {/* Payload Input Card */}
            <section className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2
                    className="text-lg font-bold text-white"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    1. Enter or choose an untrusted input payload
                  </h2>
                  <p className="mt-1 text-xs text-[#A8A29E]">
                    Input is analyzed and displayed strictly as plain text—no raw HTML or scripts
                    are ever executed.
                  </p>
                </div>
                <span className="text-xs font-medium text-[#34D399] tabular-nums">
                  {escapedCharactersCount} character{escapedCharactersCount === 1 ? '' : 's'} neutralized
                </span>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {XSS_PRESETS.map((preset) => {
                  const isSelected = payload === preset.payload;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handlePayloadChange(preset.payload)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] ${
                        isSelected
                          ? 'border-[#34D399]/70 bg-[#34D399]/15 text-[#34D399]'
                          : 'border-[#2E2E2E] bg-[#111111] text-[#A8A29E] hover:border-[#34D399]/40 hover:text-white'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <label htmlFor="xss-payload-input" className="sr-only">
                Untrusted input payload
              </label>
              <textarea
                id="xss-payload-input"
                rows={3}
                value={payload}
                onChange={(e) => handlePayloadChange(e.target.value)}
                placeholder="Type a payload like <img src=x onerror=alert(1)>"
                spellCheck={false}
                className="mt-4 w-full min-w-0 rounded-xl border border-[#2E2E2E] bg-[#111111] px-3.5 sm:px-4 py-3 text-sm text-[#F5F5F4] placeholder:text-[#A8A29E] focus:border-[#34D399] focus:outline-none focus:ring-2 focus:ring-[#34D399]/30"
                style={{ fontFamily: 'var(--font-mono)' }}
              />
            </section>

            {/* Side-by-side comparison */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Simulated Vulnerable Render (safe plain text only!) */}
              <section className="rounded-xl border -[#F87171]/35 bg-[#1A1A1A] p-5 flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F87171]">
                      <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                      <span>Vulnerable HTML Render (Simulated Safely)</span>
                    </div>
                    <p className="mt-1 text-xs text-[#A8A29E]">
                      What an unsafe sink (like raw innerHTML) would receive — shown strictly as
                      plain text for safety.
                    </p>
                  </div>
                </div>

                <div
                  className="mt-4 rounded-xl border -[#F87171]/30 bg-[#140c16] p-4 text-xs sm:text-sm text-[#F5F5F4] break-all whitespace-pre-wrap"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {`<div class="comment">${payload || ' '}</div>`}
                </div>

                <div className="mt-4 flex-1">
                  {xssFindings.length > 0 ? (
                    <ul className="space-y-2.5">
                      {xssFindings.map((finding) => (
                        <li
                          key={finding.id}
                          className="rounded-xl border -[#F87171]/25 -[#F87171]/[0.06] px-3.5 py-2.5"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-[#F87171] flex items-center gap-1.5">
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              {finding.label}
                            </span>
                            <code className="rounded bg-[#111111] px-1.5 py-0.5 text-[11px] text-[#F87171]">
                              {finding.match}
                            </code>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[#A8A29E]">
                            {finding.explanation}
                          </p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="rounded-xl border border-[#2E2E2E] bg-[#111111] px-4 py-3 text-xs text-[#A8A29E]">
                      No obvious script tag, event handler, or HTML breakout detected in this text.
                      Try one of the preset attack payloads above to see how raw HTML sinks behave.
                    </div>
                  )}
                </div>
              </section>

              {/* Sanitized / Escaped Output */}
              <section className="rounded-xl border -[#34D399]/35 bg-[#1A1A1A] p-5 flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#34D399]">
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      <span>Sanitized / Escaped Output</span>
                    </div>
                    <p className="mt-1 text-xs text-[#A8A29E]">
                      HTML-entity-encoded string and how the browser safely displays it as inert text.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyEscaped()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#2E2E2E] bg-[#111111] px-2.5 py-1.5 text-[11px] font-medium text-[#F5F5F4] hover:-[#34D399]/50 hover:text-white transition-colors cursor-pointer shrink-0"
                  >
                    {copiedEscaped ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="mt-4">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-[#A8A29E] mb-1.5">
                    HTML Source Sent to Browser
                  </p>
                  <div
                    className="rounded-xl border -[#34D399]/30 bg-[#081715] p-4 text-xs sm:text-sm text-[#34D399] break-all whitespace-pre-wrap"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {`<div class="comment">${escapedPayload || ' '}</div>`}
                  </div>
                </div>

                <div className="mt-4">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-[#A8A29E] mb-1.5">
                    What the User Safely Sees (Zero Script Execution)
                  </p>
                  <div className="rounded-xl border border-[#2E2E2E] bg-[#111111] p-4 text-sm text-[#F5F5F4] break-all whitespace-pre-wrap">
                    {payload || '(empty output)'}
                  </div>
                </div>

                <p className="mt-4 text-xs leading-relaxed text-[#A8A29E]">
                  Note: In React, normal JSX text interpolation (<code className="text-[#34D399]">{'{userInput}'}</code>)
                  already escapes text safely by default. Never pass untrusted input into raw HTML
                  sinks or unvalidated <code className="text-[#34D399]">href</code> attributes.
                </p>
              </section>
            </div>

            {/* Character-by-character Escape Explanation Table */}
            <section className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-5 sm:p-6">
              <h2
                className="text-lg font-bold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                2. Why each character is escaped
              </h2>
              <p className="mt-1 text-xs text-[#A8A29E]">
                Live counts reflect the exact characters found in your payload above.
              </p>

              <div
                tabIndex={0}
                role="region"
                aria-label="Character escaping breakdown table"
                className="mt-4 overflow-x-auto rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
              >
                <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#2E2E2E] text-[#A8A29E]">
                      <th className="py-2.5 pr-4 font-semibold">Character</th>
                      <th className="py-2.5 pr-4 font-semibold">Escaped Form</th>
                      <th className="py-2.5 pr-4 font-semibold text-right">In Payload</th>
                      <th className="py-2.5 font-semibold">Security Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2E2E2E]">
                    {charBreakdown.map((item) => (
                      <tr
                        key={item.char}
                        className={item.count > 0 ? 'bg-[#34D399]/[0.04]' : undefined}
                      >
                        <td className="py-3 pr-4 align-top">
                          <code
                            className={`inline-block rounded border px-2 py-0.5 font-bold ${
                              item.count > 0
                                ? 'border-[#34D399]/50 bg-[#34D399]/15 text-[#34D399]'
                                : 'border-[#2E2E2E] bg-[#111111] text-[#A8A29E]'
                            }`}
                            style={{ fontFamily: 'var(--font-mono)' }}
                          >
                            {item.char}
                          </code>
                          <span className="ml-2 text-[#A8A29E]">{item.label}</span>
                        </td>
                        <td className="py-3 pr-4 align-top">
                          <code
                            className="text-[#34D399] font-semibold"
                            style={{ fontFamily: 'var(--font-mono)' }}
                          >
                            {item.entity}
                          </code>
                        </td>
                        <td
                          className={`py-3 pr-4 align-top text-right font-semibold tabular-nums ${
                            item.count > 0 ? 'text-[#34D399]' : 'text-[#A8A29E]'
                          }`}
                        >
                          {item.count}
                        </td>
                        <td className="py-3 align-top leading-relaxed text-[#A8A29E]">
                          {item.why}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Tab 1 Defense Challenge */}
            <section
              className={`rounded-xl border p-5 sm:p-6 ${
                xssCompleted
                  ? '-[#34D399]/45 -[#34D399]/[0.06]'
                  : 'border-[#34D399]/35 bg-[#1A1A1A]'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#34D399]">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    <span>Defense Challenge · +{XP_REWARDS.appsecChallenge} XP</span>
                  </div>
                  <h3
                    className="mt-1 text-lg font-bold text-white"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Neutralize Reflected XSS Safely
                  </h3>
                  <p className="mt-1 text-xs text-[#A8A29E]">
                    1) Inspect an active HTML/script payload in the sandbox above, then 2) choose
                    the most reliable engineering fix for displaying untrusted user comments.
                  </p>
                </div>
                {xssCompleted && (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border -[#34D399]/40 -[#34D399]/15 px-3 py-1.5 text-xs font-semibold text-[#34D399]">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Completed (+{XP_REWARDS.appsecChallenge} XP)
                  </span>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs">
                <span
                  className={`inline-flex items-center gap-1.5 ${
                    hasTestedVector ? 'text-[#34D399]' : 'text-[#A8A29E]'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Payload containing HTML/JS tested
                </span>
              </div>

              <fieldset className="mt-4 space-y-2.5" disabled={xssCompleted}>
                <legend className="sr-only">Choose the safest XSS defense</legend>
                {XSS_QUIZ_OPTIONS.map((option) => {
                  const selected = selectedXssOption === option.id;
                  return (
                    <label
                      key={option.id}
                      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-xs sm:text-sm transition-colors ${
                        xssCompleted ? 'cursor-default' : 'cursor-pointer'
                      } ${
                        selected || (xssCompleted && option.correct)
                          ? 'border-[#34D399]/60 bg-[#34D399]/10 text-white'
                          : 'border-[#2E2E2E] bg-[#111111] text-[#A8A29E] hover:border-[#34D399]/35'
                      }`}
                    >
                      <input
                        type="radio"
                        name="xss-defense-quiz"
                        value={option.id}
                        checked={xssCompleted ? option.correct : selected}
                        onChange={() => setSelectedXssOption(option.id)}
                        className="mt-0.5 accent-[#34D399]"
                      />
                      <span className="leading-relaxed">{option.label}</span>
                    </label>
                  );
                })}
              </fieldset>

              {xssQuizMessage && (
                <p
                  role="status"
                  className={`mt-3 text-xs leading-relaxed ${
                    xssCompleted ? 'text-[#34D399]' : 'text-[#FBBF24]'
                  }`}
                >
                  {xssQuizMessage}
                </p>
              )}

              {!xssCompleted && (
                <button
                  type="button"
                  onClick={handleVerifyXssChallenge}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#34D399] hover:bg-[#6EE7B7] px-5 py-2.5 text-sm font-semibold text-[#111111] hover:brightness-110 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Verify Defense & Claim +{XP_REWARDS.appsecChallenge} XP</span>
                </button>
              )}
            </section>
          </div>
        )}

        {/* TAB PANEL 2: PASSWORD ENTROPY CHECKER */}
        {activeTab === 'password' && (
          <div
            id="panel-password"
            role="tabpanel"
            aria-labelledby="tab-password"
            className="mt-6 space-y-6"
          >
            {/* Input + Entropy Meter */}
            <section className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2
                    className="text-lg font-bold text-white"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    1. Test a sample password or passphrase
                  </h2>
                  <p className="mt-1 text-xs text-[#A8A29E]">
                    Never enter your real banking or email password into any training tool—use a
                    made-up example. All math runs locally in memory.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPasswordInput('Summer2024!');
                      setPasswordMessage(null);
                    }}
                    className="rounded-lg border border-[#2E2E2E] bg-[#111111] px-2.5 py-1.5 text-[11px] font-medium text-[#A8A29E] hover:-[#F87171]/50 hover:text-white cursor-pointer"
                  >
                    Try weak sample
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPasswordInput('orbit!velvet-73#LANTERN');
                      setPasswordMessage(null);
                    }}
                    className="rounded-lg border border-[#2E2E2E] bg-[#111111] px-2.5 py-1.5 text-[11px] font-medium text-[#A8A29E] hover:-[#34D399]/50 hover:text-white cursor-pointer"
                  >
                    Try strong sample
                  </button>
                </div>
              </div>

              <div className="relative mt-4">
                <label htmlFor="entropy-password-input" className="sr-only">
                  Sample password to analyze
                </label>
                <input
                  id="entropy-password-input"
                  type={showPassword ? 'text' : 'password'}
                  value={passwordInput}
                  onChange={(e) => {
                    setPasswordInput(e.target.value);
                    setPasswordMessage(null);
                  }}
                  autoComplete="new-password"
                  placeholder="Type a fictional password or passphrase..."
                  className="w-full rounded-xl border border-[#2E2E2E] bg-[#111111] py-3 pl-4 pr-12 text-sm text-white placeholder:text-[#A8A29E] focus:border-[#34D399] focus:outline-none focus:ring-2 focus:ring-[#34D399]/30"
                  style={{ fontFamily: 'var(--font-mono)' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-lg text-[#A8A29E] hover:bg-[#1A1A1A] hover:text-white cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>

              {/* Entropy Meter */}
              <div className="mt-5 rounded-xl border border-[#2E2E2E] bg-[#111111] p-4 tabular-nums">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <span className="text-xs text-[#A8A29E]">Effective Entropy</span>
                    <div className="flex items-baseline gap-2.5 mt-0.5">
                      <span
                        className={`text-3xl font-bold ${strengthTextClass}`}
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {passwordAnalysis.effectiveEntropyBits.toFixed(1)} bits
                      </span>
                      <span className={`text-xs font-semibold ${strengthTextClass}`}>
                        {passwordInput.length === 0 ? 'Waiting for input' : passwordAnalysis.strengthLabel}
                      </span>
                    </div>
                  </div>
                  <div className="text-right text-xs text-[#A8A29E]">
                    <div>
                      Length: <strong className="text-[#F5F5F4]">{passwordAnalysis.length}</strong>
                    </div>
                    <div>
                      Char pool: <strong className="text-[#F5F5F4]">{passwordAnalysis.poolSize}</strong>
                    </div>
                  </div>
                </div>

                <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#152540]">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r transition-all duration-300 ${strengthBarClass}`}
                    style={{ width: `${passwordInput.length === 0 ? 0 : passwordAnalysis.strengthPercent}%` }}
                  />
                </div>

                <p className="mt-2.5 text-[11px] text-[#A8A29E]">
                  Formula:{' '}
                  <code className="text-[#34D399]">
                    H = L × log₂(pool)
                  </code>
                  {passwordAnalysis.penaltyBits > 0 ? (
                    <>
                      {' '}
                      → raw {passwordAnalysis.rawEntropyBits.toFixed(1)} bits minus{' '}
                      <span className="text-[#FBBF24]">
                        {passwordAnalysis.penaltyBits} bits
                      </span>{' '}
                      for predictable patterns.
                    </>
                  ) : (
                    <>
                      {' '}
                      (currently {passwordAnalysis.length} × log₂(
                      {passwordAnalysis.poolSize || 1}) ≈ {passwordAnalysis.rawEntropyBits.toFixed(1)}{' '}
                      bits).
                    </>
                  )}
                </p>

                <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
                  {[
                    { active: passwordAnalysis.hasLower, label: 'a-z (+26)' },
                    { active: passwordAnalysis.hasUpper, label: 'A-Z (+26)' },
                    { active: passwordAnalysis.hasDigit, label: '0-9 (+10)' },
                    { active: passwordAnalysis.hasSymbol, label: 'Symbols (+32)' },
                  ].map((item) => (
                    <span
                      key={item.label}
                      className={`rounded-md border px-2.5 py-1 font-medium ${
                        item.active
                          ? '-[#34D399]/45 -[#34D399]/12 text-[#34D399]'
                          : 'border-[#2E2E2E] bg-[#1A1A1A] text-[#A8A29E]'
                      }`}
                    >
                      {item.label}
                    </span>
                  ))}
                </div>
              </div>
            </section>

            {/* Online vs Offline Crack Time Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <section className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#34D399]">
                  <Server className="h-4 w-4" aria-hidden="true" />
                  <span>Online Attack (Rate-Limited)</span>
                </div>
                <p
                  className="mt-3 text-2xl sm:text-3xl font-bold text-white tabular-nums"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {passwordAnalysis.onlineCrackTime}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-[#A8A29E]">
                  Assumes ~100 guesses/second against a live login form with weak rate limiting.
                  Strong lockout rules, CAPTCHAs, and MFA slow online attackers dramatically.
                </p>
              </section>

              <section className="rounded-xl border -[#FBBF24]/30 bg-[#1A1A1A] p-5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#FBBF24]">
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  <span>Offline Attack (Fast GPU Rig)</span>
                </div>
                <p
                  className="mt-3 text-2xl sm:text-3xl font-bold text-white tabular-nums"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {passwordAnalysis.offlineCrackTime}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-[#A8A29E]">
                  Assumes ~10 billion guesses/second if a weak hash database leaks. This is why
                  high entropy AND slow memory-hard hashes (Argon2id, bcrypt, scrypt) both matter.
                </p>
              </section>
            </div>

            {/* Warnings & Actionable Tips */}
            <section className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-5 sm:p-6">
              <h2
                className="text-lg font-bold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                2. Strength diagnostics & actionable tips
              </h2>

              {passwordAnalysis.warnings.length > 0 && (
                <ul className="mt-4 space-y-2">
                  {passwordAnalysis.warnings.map((warning) => (
                    <li
                      key={warning}
                      className="flex items-start gap-2.5 rounded-xl border -[#FBBF24]/30 -[#FBBF24]/[0.06] px-3.5 py-2.5 text-xs text-[#F5F5F4]"
                    >
                      <AlertTriangle className="h-4 w-4 shrink-0 text-[#FBBF24] mt-0.5" aria-hidden="true" />
                      <span>{warning}</span>
                    </li>
                  ))}
                </ul>
              )}

              <ul className="mt-4 space-y-2">
                {passwordAnalysis.tips.map((tip) => (
                  <li
                    key={tip}
                    className="flex items-start gap-2.5 rounded-xl border border-[#2E2E2E] bg-[#111111] px-3.5 py-2.5 text-xs text-[#F5F5F4]"
                  >
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[#34D399] mt-0.5" aria-hidden="true" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Tab 2 Defense Challenge */}
            <section
              className={`rounded-xl border p-5 sm:p-6 ${
                passwordCompleted
                  ? '-[#34D399]/45 -[#34D399]/[0.06]'
                  : 'border-[#34D399]/35 bg-[#1A1A1A]'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#34D399]">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    <span>Defense Challenge · +{XP_REWARDS.appsecChallenge} XP</span>
                  </div>
                  <h3
                    className="mt-1 text-lg font-bold text-white"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Engineer a High-Entropy Passphrase
                  </h3>
                  <p className="mt-1 text-xs text-[#A8A29E]">
                    Build a fictional password that satisfies every check below to resist offline
                    GPU cracking.
                  </p>
                </div>
                {passwordCompleted && (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border -[#34D399]/40 -[#34D399]/15 px-3 py-1.5 text-xs font-semibold text-[#34D399]">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Completed (+{XP_REWARDS.appsecChallenge} XP)
                  </span>
                )}
              </div>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                {[
                  {
                    met: passwordAnalysis.length >= 10,
                    label: `Length ≥ 10 (${passwordAnalysis.length})`,
                  },
                  {
                    met: passwordAnalysis.classCount >= 3,
                    label: `3+ char classes (${passwordAnalysis.classCount}/4)`,
                  },
                  {
                    met: passwordInput.length > 0 && !passwordAnalysis.hasCommonPattern,
                    label: 'No common weak pattern',
                  },
                  {
                    met: passwordAnalysis.effectiveEntropyBits >= PASSWORD_CHALLENGE_MIN_BITS,
                    label: `≥ ${PASSWORD_CHALLENGE_MIN_BITS} bits (${passwordAnalysis.effectiveEntropyBits.toFixed(1)})`,
                  },
                ].map((req) => (
                  <div
                    key={req.label}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 ${
                      req.met || passwordCompleted
                        ? '-[#34D399]/40 -[#34D399]/10 text-[#34D399]'
                        : 'border-[#2E2E2E] bg-[#111111] text-[#A8A29E]'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="tabular-nums">{req.label}</span>
                  </div>
                ))}
              </div>

              {passwordMessage && (
                <p
                  role="status"
                  className={`mt-3 text-xs leading-relaxed ${
                    passwordCompleted ? 'text-[#34D399]' : 'text-[#FBBF24]'
                  }`}
                >
                  {passwordMessage}
                </p>
              )}

              {!passwordCompleted && (
                <button
                  type="button"
                  onClick={handleClaimPasswordChallenge}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#34D399] hover:bg-[#6EE7B7] px-5 py-2.5 text-sm font-semibold text-[#111111] hover:brightness-110 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Claim +{XP_REWARDS.appsecChallenge} XP</span>
                </button>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
