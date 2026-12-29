import { useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Eye,
  Lightbulb,
  Send,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { AcademySimulatedApp } from './AcademySimulatedApp';
import { MYSTERY_MISSIONS, type AcademyLab } from '../../data/academyData';
import type { SimulatedHttpRecord } from '../../data/academyContentData';

interface AcademyLabWorkspaceProps {
  lab: AcademyLab;
  isMystery: boolean;
  isCompleted: boolean;
  isBookmarked: boolean;
  hintsRevealedCount: number;
  onBack: () => void;
  onRevealHint: (labId: string) => void;
  onToggleBookmark: (labId: string) => void;
  onCompleteLab: (labId: string, isMystery: boolean) => { awardedXp: number; bonusAwarded: boolean };
  onLogTraffic: (record: Omit<SimulatedHttpRecord, 'id' | 'timestamp'>) => SimulatedHttpRecord;
  onSendToRepeater: (record: SimulatedHttpRecord) => void;
}

export function AcademyLabWorkspace({
  lab,
  isMystery,
  isCompleted,
  isBookmarked,
  hintsRevealedCount,
  onBack,
  onRevealHint,
  onToggleBookmark,
  onCompleteLab,
  onLogTraffic,
  onSendToRepeater,
}: AcademyLabWorkspaceProps) {
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [showSolution, setShowSolution] = useState(isCompleted);
  const hideCategory = isMystery && !isCompleted;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = answer.trim().toLowerCase();
    if (!cleaned) return;
    const matched = lab.acceptedAnswers.some((acc) => acc.toLowerCase() === cleaned);
    if (matched) {
      const result = onCompleteLab(lab.id, isMystery);
      setShowSolution(true);
      setFeedback({
        ok: true,
        text:
          result.awardedXp > 0
            ? `Verified! +${result.awardedXp} XP earned${result.bonusAwarded ? ' (includes independent no-hint bonus!)' : ''}.`
            : 'Verified! Lab already recorded in your Academy profile.',
      });
    } else {
      setFeedback({
        ok: false,
        text: 'Not quite — inspect the simulated application response or reveal a progressive hint.',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-cyan-500/25 bg-[#0b1424] px-5 py-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#1d3356] bg-[#060b16] px-3 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-400 cursor-pointer shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
              <span className="text-cyan-300" style={{ fontFamily: 'var(--font-mono)' }}>
                {isMystery ? 'MYSTERY LAB' : lab.code}
              </span>
              <span className="text-slate-400">·</span>
              <span className="text-purple-300">{hideCategory ? 'Category Hidden' : lab.category}</span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-300">{lab.tier}</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white truncate" style={{ fontFamily: 'var(--font-display)' }}>
              {lab.title}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/35 bg-cyan-500/10 px-3 py-1.5 text-xs font-bold text-cyan-200 tabular-nums">
            <Zap className="h-3.5 w-3.5" />
            {lab.xp} XP (+{lab.noHintBonusXp} bonus)
          </span>
          <button
            type="button"
            onClick={() => onToggleBookmark(lab.id)}
            aria-label="Toggle bookmark"
            className={`rounded-xl border p-2 cursor-pointer ${
              isBookmarked
                ? 'border-amber-400/50 bg-amber-500/15 text-amber-300'
                : 'border-[#1d3356] bg-[#060b16] text-slate-400'
            }`}
          >
            <Bookmark className="h-4 w-4" fill={isBookmarked ? 'currentColor' : 'none'} />
          </button>
        </div>
      </div>

      {/* Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: Mission Brief + Live Simulated Vulnerable App */}
        <div className="xl:col-span-7 space-y-5">
          <div className="rounded-2xl border border-cyan-500/20 bg-[#0b1424] p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-2">
              {isMystery ? 'Blind Mission Brief' : 'Mission Objective'}
            </p>
            <p className="text-sm leading-relaxed text-slate-200">
              {isMystery && MYSTERY_MISSIONS[lab.id] ? MYSTERY_MISSIONS[lab.id] : lab.missionObjective}
            </p>
            {!isMystery && (
              <p className="mt-2 text-xs text-slate-400">{lab.description}</p>
            )}
          </div>

          <AcademySimulatedApp
            appType={lab.appType}
            onLogTraffic={onLogTraffic}
            onSendToRepeater={onSendToRepeater}
          />
        </div>

        {/* Right: Answer Submission + Progressive Hints + Solution */}
        <div className="xl:col-span-5 space-y-5">
          {/* Submission Form */}
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-cyan-500/25 bg-[#0b1424] p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-white">
                {lab.answerPrompt}
              </label>
              {isCompleted && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Solved
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder={lab.answerPlaceholder}
                className="flex-1 rounded-xl border border-[#1d3356] bg-[#060b16] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                style={{ fontFamily: 'var(--font-mono)' }}
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-2.5 text-xs font-bold text-[#040812] cursor-pointer shrink-0"
              >
                <Send className="h-3.5 w-3.5" /> Verify
              </button>
            </div>
            {feedback && (
              <p
                className={`rounded-xl border p-3 text-xs ${
                  feedback.ok
                    ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200'
                    : 'border-rose-400/40 bg-rose-500/10 text-rose-200'
                }`}
              >
                {feedback.text}
              </p>
            )}
          </form>

          {/* Progressive Hint System */}
          <div className="rounded-2xl border border-amber-500/25 bg-[#0b1424] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <Lightbulb className="h-4 w-4" />
                Progressive Hints ({hintsRevealedCount}/3)
              </h3>
              {hintsRevealedCount === 0 && !isCompleted && (
                <span className="text-[10px] font-semibold text-emerald-300">
                  +{lab.noHintBonusXp} XP intact
                </span>
              )}
            </div>

            {['Hint 1: Conceptual Direction', 'Hint 2: Technical Clue', 'Hint 3: Specific Guidance'].map(
              (label, idx) => {
                const revealed = hintsRevealedCount > idx;
                return (
                  <div key={label} className="rounded-xl border border-white/[0.06] bg-[#070f1f] p-3">
                    <p className="text-[11px] font-bold text-slate-300">{label}</p>
                    {revealed ? (
                      <p className="mt-1 text-xs text-amber-100 leading-relaxed">{lab.hints[idx]}</p>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onRevealHint(lab.id)}
                        disabled={idx > hintsRevealedCount}
                        className="mt-1.5 rounded-lg border border-amber-400/35 bg-amber-500/10 px-3 py-1 text-[11px] font-semibold text-amber-200 disabled:opacity-40 cursor-pointer"
                      >
                        Reveal Hint {idx + 1}
                      </button>
                    )}
                  </div>
                );
              },
            )}
          </div>

          {/* Final Educational Explanation */}
          <div className="rounded-2xl border border-purple-500/25 bg-[#0b1424] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-purple-200 flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4" /> Solution & Defense Breakdown
              </h3>
              {!showSolution && (
                <button
                  type="button"
                  onClick={() => setShowSolution(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-300 hover:text-white cursor-pointer"
                >
                  <Eye className="h-3 w-3" /> Show
                </button>
              )}
            </div>

            {showSolution ? (
              <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
                <p><strong className="text-white">What happened:</strong> {lab.solutionExplanation.whatHappened}</p>
                <p><strong className="text-white">Why it happened:</strong> {lab.solutionExplanation.whyItHappened}</p>
                <p><strong className="text-emerald-300">How to prevent:</strong> {lab.solutionExplanation.howToPrevent}</p>
                <pre className="overflow-x-auto rounded-xl border border-emerald-500/25 bg-[#040812] p-3 text-[11px] text-emerald-200" style={{ fontFamily: 'var(--font-mono)' }}>
                  {lab.solutionExplanation.secureCodeExample}
                </pre>
              </div>
            ) : (
              <p className="text-xs text-slate-400 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-purple-300" />
                Solve the lab to unlock the complete defensive analysis automatically.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
