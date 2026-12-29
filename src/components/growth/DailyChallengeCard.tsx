import { useState, type FormEvent } from 'react';
import { CheckCircle2, Flame, HelpCircle, Share2, Sparkles, Zap } from 'lucide-react';
import type { DailyChallengeItem } from '../../data/growthData';

interface DailyChallengeCardProps {
  challenge: DailyChallengeItem;
  solved: boolean;
  onSolve: (challengeId: string, xpReward: number, title: string) => boolean;
  onShareResult?: (message: string) => void;
}

export function DailyChallengeCard({
  challenge,
  solved,
  onSolve,
  onShareResult,
}: DailyChallengeCardProps) {
  const [answer, setAnswer] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (solved) return;
    const normalized = answer.trim().toLowerCase();
    if (!normalized) {
      setFeedback({ ok: false, text: 'Enter an answer to check your solution.' });
      return;
    }
    const matched = challenge.acceptedAnswers.some(
      (candidate) => candidate.toLowerCase() === normalized,
    );
    if (matched) {
      onSolve(challenge.id, challenge.xp, challenge.title);
      setFeedback({ ok: true, text: challenge.explanation });
    } else {
      setFeedback({
        ok: false,
        text: 'Not quite right yet. Check the snippet or reveal the hint for a nudge.',
      });
    }
  };

  const handleCopyShare = async () => {
    const shareText = `I solved today's CyberArena Daily Challenge: "${challenge.title}" (+${challenge.xp} XP)! ${window.location.origin}/dashboard`;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      onShareResult?.('Challenge result copied! Share it with friends or your team.');
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      onShareResult?.('Copy unavailable in this browser context.');
    }
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-cyan-500/35 bg-gradient-to-br from-[#0b172c] via-[#0b1424] to-[#12122e] p-6">
      <div className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-cyan-400/12 blur-3xl" />
      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/40 bg-cyan-500/15 text-cyan-300">
            <Flame className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
              Daily Cyber Challenge
            </p>
            <h3
              className="text-lg font-bold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {challenge.title}
            </h3>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs tabular-nums">
          <span className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-slate-300">
            {challenge.category}
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1 font-bold text-emerald-300">
            <Zap className="h-3.5 w-3.5" />
            +{challenge.xp} XP
          </span>
        </div>
      </div>

      <p className="relative mt-4 text-sm leading-relaxed text-slate-200">{challenge.prompt}</p>

      {challenge.snippet && (
        <pre className="relative mt-3 overflow-x-auto rounded-xl border border-[#1d3356] bg-[#060b16] p-3.5 font-mono text-xs text-cyan-200">
          {challenge.snippet}
        </pre>
      )}

      {solved ? (
        <div className="relative mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-400/40 bg-emerald-500/12 p-4">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-emerald-200">Completed Today!</p>
              <p className="mt-0.5 text-xs text-slate-200 leading-relaxed">
                {challenge.explanation}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCopyShare}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 transition-colors cursor-pointer shrink-0"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>{copied ? 'Copied!' : 'Share Result'}</span>
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="relative mt-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={answer}
              onChange={(e) => {
                setAnswer(e.target.value);
                if (feedback) setFeedback(null);
              }}
              placeholder={challenge.inputPlaceholder}
              className="flex-1 rounded-xl border border-[#243d63] bg-[#060b16] px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/30"
            />
            <button
              type="submit"
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 text-sm font-bold text-[#040812] hover:brightness-110 transition-all cursor-pointer shrink-0"
            >
              <Sparkles className="h-4 w-4" />
              <span>Check Answer</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={() => setShowHint((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>{showHint ? 'Hide hint' : 'Need a hint?'}</span>
            </button>
            <span className="text-slate-500">Rotates daily · Saved locally</span>
          </div>

          {showHint && (
            <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-100">
              <strong>Hint:</strong> {challenge.hint}
            </div>
          )}

          {feedback && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                feedback.ok
                  ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200'
                  : 'border-rose-400/40 bg-rose-500/10 text-rose-200'
              }`}
            >
              {feedback.text}
            </div>
          )}
        </form>
      )}
    </div>
  );
}
