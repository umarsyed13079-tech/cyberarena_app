import { useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Code2,
  Flag,
  HelpCircle,
  Link2,
  TerminalSquare,
  XCircle,
} from 'lucide-react';
import type { RoomQuestion } from '../data/roomsData';

interface RoomExerciseCardProps {
  index: number;
  question: RoomQuestion;
  isSolved: boolean;
  hintOpen: boolean;
  value: string;
  feedback?: { ok: boolean; message: string };
  onChangeValue: (val: string) => void;
  onSubmitAnswer: (val: string) => void;
  onRevealHint: () => void;
}

const KIND_LABELS: Record<NonNullable<RoomQuestion['kind']>, string> = {
  choice: 'Multiple Choice',
  text: 'Fill in the Blank',
  command: 'Command Prediction',
  code: 'Code Reading',
  match: 'Match the Following',
  flag: 'Flag Challenge',
};

export function RoomExerciseCard({
  index,
  question,
  isSolved,
  hintOpen,
  value,
  feedback,
  onChangeValue,
  onSubmitAnswer,
  onRevealHint,
}: RoomExerciseCardProps) {
  const kind = question.kind ?? (question.choices?.length ? 'choice' : 'text');
  const [matchSelections, setMatchSelections] = useState<Record<string, string>>({});

  useEffect(() => {
    setMatchSelections({});
  }, [question.id]);

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmitAnswer(value);
  };

  const handleMatchVerify = () => {
    const pairs = question.matchPairs ?? [];
    const allCorrect = pairs.every((pair) => matchSelections[pair.left] === pair.right);
    if (allCorrect && pairs.length > 0) {
      onSubmitAnswer('all-matched');
    } else {
      onSubmitAnswer('__mismatch__');
    }
  };

  const rightOptions = question.matchPairs
    ? [...question.matchPairs.map((p) => p.right)].sort((a, b) => a.localeCompare(b))
    : [];

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 transition-all duration-300 ${
        isSolved
          ? 'border-emerald-400/50 bg-emerald-500/8 shadow-[0_0_24px_-12px_rgba(16,185,129,0.55)]'
          : feedback && !feedback.ok
            ? 'border-rose-400/50 bg-[#120f1e]'
            : 'border-[#1f3457] bg-[#0a1324] hover:border-[#22d3ee]/40'
      }`}
    >
      {/* Top Question Header */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-violet-300">
            {kind === 'command' && <TerminalSquare className="h-3.5 w-3.5 text-[#22d3ee]" />}
            {kind === 'code' && <Code2 className="h-3.5 w-3.5 text-violet-300" />}
            {kind === 'flag' && <Flag className="h-3.5 w-3.5 text-emerald-300" />}
            {kind === 'match' && <Link2 className="h-3.5 w-3.5 text-sky-300" />}
            <span>{KIND_LABELS[kind]}</span>
          </p>
          <p className="text-sm font-medium text-white leading-snug">
            {index + 1}. {question.prompt}
          </p>
        </div>

        <span
          className={`text-xs font-mono font-bold tabular-nums shrink-0 ${
            isSolved ? 'text-emerald-400' : 'text-[#22d3ee]'
          }`}
        >
          {isSolved ? 'SOLVED' : `+${question.xp} XP`}
        </span>
      </div>

      {/* Optional Code or Command Snippet */}
      {question.codeSnippet && (
        <pre
          className="mt-3 overflow-x-auto rounded-xl border border-[#1d3152] bg-[#050a14] p-3.5 text-xs leading-relaxed text-cyan-200"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          {question.codeSnippet}
        </pre>
      )}

      {/* Interactive Controls by Task Kind */}
      {kind === 'choice' && question.choices ? (
        <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {question.choices.map((choice) => {
            const isCorrectChoice = question.acceptedAnswers.some(
              (a) => a.toLowerCase() === choice.toLowerCase(),
            );
            return (
              <button
                key={choice}
                type="button"
                disabled={isSolved}
                onClick={() => {
                  onChangeValue(choice);
                  onSubmitAnswer(choice);
                }}
                className={`min-h-[42px] rounded-xl border px-3.5 py-2 text-left text-xs font-medium transition-all cursor-pointer disabled:cursor-default ${
                  isSolved && isCorrectChoice
                    ? 'border-emerald-400/70 bg-emerald-400/15 text-emerald-200'
                    : isSolved
                      ? 'border-[#1a2944] bg-[#080e1b] text-slate-500'
                      : 'border-[#243d67] bg-[#0e192d] text-slate-100 hover:border-[#22d3ee] hover:bg-[#132540]'
                }`}
              >
                {choice}
              </button>
            );
          })}
        </div>
      ) : kind === 'match' && question.matchPairs ? (
        <div className="mt-4 space-y-2.5">
          {question.matchPairs.map((pair) => {
            const currentVal = isSolved ? pair.right : (matchSelections[pair.left] ?? '');
            return (
              <div
                key={pair.left}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-xl border border-[#1d3152] bg-[#0d1729] p-2.5"
              >
                <span className="sm:col-span-4 font-mono text-xs font-semibold text-[#22d3ee] px-1">
                  {pair.left}
                </span>
                <select
                  value={currentVal}
                  disabled={isSolved}
                  onChange={(e) =>
                    setMatchSelections((prev) => ({ ...prev, [pair.left]: e.target.value }))
                  }
                  aria-label={`Match definition for ${pair.left}`}
                  className="sm:col-span-8 min-h-[38px] rounded-lg border border-[#243d67] bg-[#060c18] px-3 text-xs text-slate-100 focus:border-[#22d3ee] focus:outline-none disabled:opacity-80"
                >
                  <option value="">Select matching definition...</option>
                  {rightOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            );
          })}

          {!isSolved && (
            <button
              type="button"
              onClick={handleMatchVerify}
              className="mt-2 min-h-[40px] rounded-xl bg-gradient-to-r from-[#22d3ee] to-sky-400 px-5 text-xs font-bold text-[#080e1b] hover:opacity-95 transition-opacity cursor-pointer"
            >
              Check Matches
            </button>
          )}
        </div>
      ) : (
        <form onSubmit={handleFormSubmit} className="mt-3.5 flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={isSolved ? question.acceptedAnswers[0] : value}
            onChange={(e) => onChangeValue(e.target.value)}
            disabled={isSolved}
            placeholder={question.placeholder}
            aria-label={question.prompt}
            className={`flex-1 min-h-[42px] rounded-xl border bg-[#060c18] px-3.5 text-xs text-white placeholder:text-slate-500 focus:outline-none disabled:opacity-80 ${
              kind === 'flag' || kind === 'command' || kind === 'code' ? 'font-mono' : ''
            } ${
              isSolved
                ? 'border-emerald-400/50'
                : 'border-[#243d67] focus:border-[#22d3ee]'
            }`}
          />
          {isSolved ? (
            <span className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-emerald-400/55 bg-emerald-400/15 px-4 text-xs font-bold text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              <span>Completed</span>
            </span>
          ) : (
            <button
              type="submit"
              className="min-h-[42px] rounded-xl bg-gradient-to-r from-[#22d3ee] to-sky-400 px-5 text-xs font-bold text-[#080e1b] hover:opacity-95 transition-opacity cursor-pointer shrink-0"
            >
              {kind === 'flag' ? 'Submit Flag' : 'Submit Answer'}
            </button>
          )}
        </form>
      )}

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`mt-3 flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${
            feedback.ok
              ? 'border-emerald-400/45 bg-emerald-400/10 text-emerald-200 cyber-stage-in'
              : 'border-rose-400/45 bg-rose-400/10 text-rose-200'
          }`}
        >
          {feedback.ok ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <XCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {isSolved && !feedback && (
        <p className="mt-2.5 text-xs text-emerald-300">{question.explanation}</p>
      )}

      {/* Hint Control */}
      {!isSolved && (
        <div className="mt-3">
          <button
            type="button"
            onClick={onRevealHint}
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-[#22d3ee] transition-colors cursor-pointer"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span>{hintOpen ? 'Hint revealed' : 'Show hint'}</span>
          </button>
          {hintOpen && (
            <p className="mt-2 rounded-xl border border-violet-400/30 bg-violet-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-violet-100">
              <strong className="text-violet-300">Hint:</strong> {question.hint}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
