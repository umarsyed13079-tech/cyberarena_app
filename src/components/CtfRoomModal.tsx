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
  Easy: 'text-[#34D399]',
  Medium: 'text-[#FBBF24]',
  Hard: 'text-[#F87171]',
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
        className={`w-full max-w-3xl my-auto rounded-xl border bg-[#1A1A1A] shadow-2xl shadow-black/70 transition-colors overflow-hidden ${
          solved ? '-[#34D399]/50' : 'border-[#2E2E2E]'
        }`}
        onClick={(event) => event.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-start justify-between gap-4 border-b border-[#2E2E2E] bg-[#1A1A1A] px-6 py-5">
          <div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs tabular-nums">
              <span
                className="font-semibold text-[#34D399]"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {challenge.code}
              </span>
              <span className="text-[#A8A29E]" aria-hidden="true">·</span>
              <span className="text-[#A8A29E]">{challenge.category}</span>
              <span className="text-[#A8A29E]" aria-hidden="true">·</span>
              <span className={`font-semibold ${DIFFICULTY_TEXT[challenge.difficulty]}`}>
                {challenge.difficulty}
              </span>
              <span className="text-[#A8A29E]" aria-hidden="true">·</span>
              <span className="text-[#34D399] font-semibold">+{challenge.xp} XP</span>
              <span className="text-[#A8A29E]" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-[#A8A29E]">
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
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#34D399]">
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
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#2E2E2E] text-[#A8A29E] hover:text-white hover:border-[#34D399]/50 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content body */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-[#F5F5F4]">{challenge.description}</p>

            {/* Learning Objectives */}
            <div className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-4">
              <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#34D399]">
                <Target className="h-3.5 w-3.5" />
                <span>Learning Objectives</span>
              </h3>
              <ul className="mt-2.5 space-y-1.5 text-xs sm:text-sm text-[#A8A29E]">
                {challenge.learningObjectives.map((objective) => (
                  <li key={objective} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#34D399]" />
                    <span>{objective}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Simulated Environment Artifact */}
          <div className="overflow-hidden rounded-xl border border-[#2E2E2E] bg-[#111111]">
            <div className="flex items-center justify-between gap-2 border-b border-[#2E2E2E] bg-[#111111] px-4 py-2.5">
              <span
                className="text-xs text-[#A8A29E] truncate"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {challenge.artifactLabel}
              </span>
              <button
                type="button"
                onClick={handleCopyArtifact}
                className="inline-flex items-center gap-1 rounded-md border border-[#2E2E2E] bg-[#1A1A1A] px-2.5 py-1 text-[11px] font-medium text-[#F5F5F4] hover:border-[#34D399]/50 hover:text-white transition-colors shrink-0 cursor-pointer"
              >
                {copiedArtifact ? (
                  <>
                    <Check className="h-3 w-3 text-[#34D399]" />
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
              className="overflow-x-auto p-4 text-xs leading-relaxed text-[#F5F5F4]"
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
                <Flag className="h-4 w-4 text-[#34D399]" />
                <span>{challenge.question}</span>
              </label>
              {attempts > 0 && (
                <span className="text-[11px] text-[#A8A29E] tabular-nums shrink-0">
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
                className={`min-h-[44px] flex-1 rounded-lg border bg-[#111111] px-4 text-sm placeholder:text-[#A8A29E] focus:outline-none focus:ring-2 ${
                  solved
                    ? '-[#34D399]/50 text-[#34D399]'
                    : feedback?.type === 'error'
                      ? '-[#F87171]/70 text-white focus:-[#F87171] focus:-[#F87171]/25'
                      : 'border-[#2E2E2E] text-white focus:border-[#34D399] focus:ring-[#34D399]/30'
                }`}
                style={{ fontFamily: 'var(--font-mono)' }}
              />
              <button
                type="submit"
                disabled={solved}
                className={`min-h-[44px] rounded-lg px-6 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  solved
                    ? '-[#34D399]/20 border -[#34D399]/50 text-[#34D399] cursor-default'
                    : 'bg-[#34D399] text-[#111111] hover:bg-[#6EE7B7] cursor-pointer'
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
              className="rounded-xl border -[#34D399]/45 bg-[#1A1A1A]/30 p-4 text-xs sm:text-sm leading-relaxed text-[#F5F5F4]"
            >
              <div className="flex items-center gap-2 font-semibold text-[#34D399]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  {feedback?.type === 'success'
                    ? feedback.message
                    : `Solved! +${challenge.xp} XP earned for this room.`}
                </span>
              </div>
              <p className="mt-2 text-[#F5F5F4]/90">
                <span className="font-semibold text-white">Defensive takeaway: </span>
                {challenge.explanation}
              </p>
            </div>
          )}

          {!solved && feedback?.type === 'error' && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border -[#F87171]/45 bg-[#1A1A1A]/30 px-4 py-3 text-xs sm:text-sm text-[#F5F5F4]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F87171]" />
              <span>{feedback.message}</span>
            </div>
          )}

          {/* Progressive Hints */}
          <div className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-[#F5F5F4]">
                <HelpCircle className="h-4 w-4 text-[#34D399]" />
                <span>
                  Progressive Hints ({Math.min(hintsRevealed, challenge.hints.length)} /{' '}
                  {challenge.hints.length})
                </span>
              </div>
              {hintsRevealed < challenge.hints.length && (
                <button
                  type="button"
                  onClick={() => onRevealHint(challenge.id, hintsRevealed + 1)}
                  className="rounded-lg border border-[#2E2E2E] bg-[#1A1A1A] px-3 py-1.5 text-xs font-medium text-[#34D399] hover:border-[#34D399]/50 transition-colors cursor-pointer"
                >
                  Reveal Hint {hintsRevealed + 1}
                </button>
              )}
            </div>

            {hintsRevealed > 0 ? (
              <ul className="space-y-2 text-xs leading-relaxed text-[#A8A29E]">
                {challenge.hints.slice(0, hintsRevealed).map((hintText, idx) => (
                  <li
                    key={hintText}
                    className="rounded-lg border border-[#2E2E2E] bg-[#111111] px-3.5 py-2.5"
                  >
                    <span className="font-semibold text-[#34D399]">Hint {idx + 1}: </span>
                    {hintText}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#A8A29E]">
                Stuck on the artifact? Reveal hints one step at a time without spoiling the entire room.
              </p>
            )}
          </div>

          <p className="flex items-center gap-2 text-[11px] text-[#A8A29E]">
            <Shield className="h-3.5 w-3.5 text-[#34D399] shrink-0" />
            <span>
              Safe simulation: this room runs strictly inside your browser using mock training artifacts.
            </span>
          </p>
        </div>

        {/* Navigation footer */}
        <div className="flex items-center justify-between gap-3 border-t border-[#2E2E2E] bg-[#1A1A1A] px-6 py-3.5">
          <button
            type="button"
            disabled={!hasPrev}
            onClick={onPrev}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#2E2E2E] bg-[#1A1A1A] px-3.5 text-xs font-medium text-[#F5F5F4] hover:border-[#34D399]/50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Previous Room</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-[#A8A29E] hover:text-white transition-colors cursor-pointer"
          >
            Back to Grid
          </button>
          <button
            type="button"
            disabled={!hasNext}
            onClick={onNext}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#2E2E2E] bg-[#1A1A1A] px-3.5 text-xs font-medium text-[#F5F5F4] hover:border-[#34D399]/50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <span>Next Room</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
