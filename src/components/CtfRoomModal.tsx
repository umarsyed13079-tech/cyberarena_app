import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Flag,
  HelpCircle,
  Shield,
  Target,
  X,
} from 'lucide-react';
import type { CtfArenaChallenge, CtfArenaDifficulty } from '../data/ctfArenaData';

interface CtfRoomModalProps {
  challenge: CtfArenaChallenge | null;
  solved: boolean;
  attempts: number;
  hintsRevealed: number;
  hasPrev: boolean;
  hasNext: boolean;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSubmitFlag: (challenge: CtfArenaChallenge, submittedFlag: string) => boolean;
  onRevealHint: (challengeId: string, nextCount: number) => void;
}

const DIFFICULTY_TEXT: Record<CtfArenaDifficulty, string> = {
  Easy: 'text-emerald-300',
  Medium: 'text-amber-300',
  Hard: 'text-rose-300',
};

export function CtfRoomModal({
  challenge,
  solved,
  attempts,
  hintsRevealed,
  hasPrev,
  hasNext,
  onClose,
  onPrev,
  onNext,
  onSubmitFlag,
  onRevealHint,
}: CtfRoomModalProps) {
  const [flagInput, setFlagInput] = useState('');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [copiedArtifact, setCopiedArtifact] = useState(false);

  useEffect(() => {
    setFlagInput('');
    setFeedback(null);
    setCopiedArtifact(false);
  }, [challenge?.id]);

  useEffect(() => {
    if (!challenge) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [challenge, onClose]);

  if (!challenge) return null;

  const handleCopyArtifact = async () => {
    try {
      await navigator.clipboard.writeText(challenge.artifactContent);
      setCopiedArtifact(true);
      window.setTimeout(() => setCopiedArtifact(false), 1800);
    } catch {
      setCopiedArtifact(false);
    }
  };

  const handleFormSubmit = (event: FormEvent) => {
    event.preventDefault();
    const cleaned = flagInput.trim();
    if (!cleaned) {
      setFeedback({
        type: 'error',
        message: 'Enter a flag (format: CYBERARENA{...}) before submitting.',
      });
      return;
    }

    const correct = onSubmitFlag(challenge, cleaned);
    if (correct) {
      setFeedback({
        type: 'success',
        message: `Correct flag! +${challenge.xp} XP awarded and saved locally.`,
      });
    } else {
      setFeedback({
        type: 'error',
        message:
          'Incorrect flag. Check spelling, braces, and exact wording — or reveal a hint below.',
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ctf-room-title"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-3xl my-auto rounded-2xl border bg-[#101a2b] shadow-2xl shadow-black/70 transition-colors overflow-hidden ${
          solved ? 'border-emerald-400/50' : 'border-[#1c2e4d]'
        }`}
        onClick={(event) => event.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-start justify-between gap-4 border-b border-[#1c2e4d] bg-[#0b1322] px-6 py-5">
          <div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs tabular-nums">
              <span
                className="font-semibold text-[#22d3ee]"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {challenge.code}
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-slate-300">{challenge.category}</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className={`font-semibold ${DIFFICULTY_TEXT[challenge.difficulty]}`}>
                {challenge.difficulty}
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-[#22d3ee] font-semibold">+{challenge.xp} XP</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-slate-400">
                <Clock className="h-3 w-3" />
                <span>{challenge.estimatedMinutes} min</span>
              </span>
            </div>
            <h2
              id="ctf-room-title"
              className="mt-2 text-2xl font-bold tracking-tight text-white flex flex-wrap items-center gap-2.5"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              <span>{challenge.title}</span>
              {solved && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Solved</span>
                </span>
              )}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close challenge room"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#1c2e4d] text-slate-300 hover:text-white hover:border-[#22d3ee]/50 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content body */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-slate-200">{challenge.description}</p>

            {/* Learning Objectives */}
            <div className="rounded-xl border border-[#1c2e4d] bg-[#0b1322] p-4">
              <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#22d3ee]">
                <Target className="h-3.5 w-3.5" />
                <span>Learning Objectives</span>
              </h3>
              <ul className="mt-2.5 space-y-1.5 text-xs sm:text-sm text-slate-300">
                {challenge.learningObjectives.map((objective) => (
                  <li key={objective} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#22d3ee]" />
                    <span>{objective}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Simulated Environment Artifact */}
          <div className="overflow-hidden rounded-xl border border-[#1c2e4d] bg-[#040812]">
            <div className="flex items-center justify-between gap-2 border-b border-[#1c2e4d] bg-[#080e1b] px-4 py-2.5">
              <span
                className="text-xs text-slate-300 truncate"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {challenge.artifactLabel}
              </span>
              <button
                type="button"
                onClick={handleCopyArtifact}
                className="inline-flex items-center gap-1 rounded-md border border-[#1c2e4d] bg-[#101a2b] px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-[#22d3ee]/50 hover:text-white transition-colors shrink-0 cursor-pointer"
              >
                {copiedArtifact ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-300" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <pre
              className="overflow-x-auto p-4 text-xs leading-relaxed text-cyan-100"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {challenge.artifactContent}
            </pre>
          </div>

          {/* Submission Form */}
          <form onSubmit={handleFormSubmit} className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="ctf-room-flag-input"
                className="flex items-center gap-2 text-sm font-medium text-white"
              >
                <Flag className="h-4 w-4 text-[#22d3ee]" />
                <span>{challenge.question}</span>
              </label>
              {attempts > 0 && (
                <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                  {attempts} attempt{attempts === 1 ? '' : 's'}
                </span>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                id="ctf-room-flag-input"
                type="text"
                autoComplete="off"
                spellCheck={false}
                disabled={solved}
                value={solved ? challenge.acceptedFlags[0] : flagInput}
                onChange={(event) => {
                  setFlagInput(event.target.value);
                  if (feedback?.type === 'error') setFeedback(null);
                }}
                placeholder={challenge.placeholder}
                className={`min-h-[44px] flex-1 rounded-lg border bg-[#040812] px-4 text-sm placeholder:text-slate-500 focus:outline-none focus:ring-2 ${
                  solved
                    ? 'border-emerald-400/50 text-emerald-200'
                    : feedback?.type === 'error'
                      ? 'border-rose-400/70 text-white focus:border-rose-400 focus:ring-rose-400/25'
                      : 'border-[#1c2e4d] text-white focus:border-[#22d3ee] focus:ring-[#22d3ee]/30'
                }`}
                style={{ fontFamily: 'var(--font-mono)' }}
              />
              <button
                type="submit"
                disabled={solved}
                className={`min-h-[44px] rounded-lg px-6 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  solved
                    ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 cursor-default'
                    : 'bg-[#22d3ee] text-[#080e1b] hover:bg-cyan-300 cursor-pointer'
                }`}
              >
                {solved ? 'Flag Captured' : 'Submit Flag'}
              </button>
            </div>
          </form>

          {/* Success / Error Feedback */}
          {solved && (
            <div
              role="status"
              className="rounded-xl border border-emerald-400/45 bg-emerald-950/30 p-4 text-xs sm:text-sm leading-relaxed text-emerald-100"
            >
              <div className="flex items-center gap-2 font-semibold text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  {feedback?.type === 'success'
                    ? feedback.message
                    : `Solved! +${challenge.xp} XP earned for this room.`}
                </span>
              </div>
              <p className="mt-2 text-emerald-100/90">
                <span className="font-semibold text-white">Defensive takeaway: </span>
                {challenge.explanation}
              </p>
            </div>
          )}

          {!solved && feedback?.type === 'error' && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-500/45 bg-rose-950/30 px-4 py-3 text-xs sm:text-sm text-rose-100"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
              <span>{feedback.message}</span>
            </div>
          )}

          {/* Progressive Hints */}
          <div className="rounded-xl border border-[#1c2e4d] bg-[#0b1322] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
                <HelpCircle className="h-4 w-4 text-[#22d3ee]" />
                <span>
                  Progressive Hints ({Math.min(hintsRevealed, challenge.hints.length)} /{' '}
                  {challenge.hints.length})
                </span>
              </div>
              {hintsRevealed < challenge.hints.length && (
                <button
                  type="button"
                  onClick={() => onRevealHint(challenge.id, hintsRevealed + 1)}
                  className="rounded-lg border border-[#1c2e4d] bg-[#101a2b] px-3 py-1.5 text-xs font-medium text-[#22d3ee] hover:border-[#22d3ee]/50 transition-colors cursor-pointer"
                >
                  Reveal Hint {hintsRevealed + 1}
                </button>
              )}
            </div>

            {hintsRevealed > 0 ? (
              <ul className="space-y-2 text-xs leading-relaxed text-slate-300">
                {challenge.hints.slice(0, hintsRevealed).map((hintText, idx) => (
                  <li
                    key={hintText}
                    className="rounded-lg border border-[#1c2e4d] bg-[#080e1b] px-3.5 py-2.5"
                  >
                    <span className="font-semibold text-[#22d3ee]">Hint {idx + 1}: </span>
                    {hintText}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-400">
                Stuck on the artifact? Reveal hints one step at a time without spoiling the entire room.
              </p>
            )}
          </div>

          <p className="flex items-center gap-2 text-[11px] text-slate-500">
            <Shield className="h-3.5 w-3.5 text-[#22d3ee] shrink-0" />
            <span>
              Safe simulation: this room runs strictly inside your browser using mock training artifacts.
            </span>
          </p>
        </div>

        {/* Navigation footer */}
        <div className="flex items-center justify-between gap-3 border-t border-[#1c2e4d] bg-[#0b1322] px-6 py-3.5">
          <button
            type="button"
            disabled={!hasPrev}
            onClick={onPrev}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#1c2e4d] bg-[#101a2b] px-3.5 text-xs font-medium text-slate-200 hover:border-[#22d3ee]/50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Previous Room</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            Back to Grid
          </button>
          <button
            type="button"
            disabled={!hasNext}
            onClick={onNext}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#1c2e4d] bg-[#101a2b] px-3.5 text-xs font-medium text-slate-200 hover:border-[#22d3ee]/50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <span>Next Room</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
