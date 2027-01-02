import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Flag,
  HelpCircle,
  Shield,
  TerminalSquare,
} from 'lucide-react';
import { CTF_CHALLENGES, TERMINAL_MISSIONS } from '../data/arenaData';
import { SimulatedTerminal } from './SimulatedTerminal';
import type { CtfChallenge, DifficultyLevel } from '../types';

interface PracticePageProps {
  solvedChallenges: string[];
  completedTerminalMissions: string[];
  totalXp: number;
  onChallengeSolved: (challengeId: string, submittedAnswer?: string) => void;
  onTerminalCommand: () => void;
  onTerminalMissionComplete: (missionId: string) => void;
}

type DifficultyFilter = 'all' | DifficultyLevel;

const DIFFICULTY_FILTERS: Array<{ id: DifficultyFilter; label: string }> = [
  { id: 'all', label: 'All Levels' },
  { id: 'Beginner', label: 'Beginner' },
  { id: 'Intermediate', label: 'Intermediate' },
  { id: 'Advanced', label: 'Advanced' },
];

export function PracticePage({
  solvedChallenges,
  completedTerminalMissions,
  totalXp,
  onChallengeSolved,
  onTerminalCommand,
  onTerminalMissionComplete,
}: PracticePageProps) {
  const [activeTab, setActiveTab] = useState<'ctf' | 'terminal'>('ctf');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('all');
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [hintsOpen, setHintsOpen] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState<
    Record<string, { type: 'success' | 'error'; message: string }>
  >({});

  const filteredChallenges = useMemo(() => {
    if (difficultyFilter === 'all') return CTF_CHALLENGES;
    return CTF_CHALLENGES.filter((c) => c.difficulty === difficultyFilter);
  }, [difficultyFilter]);

  const handleSubmitFlag = (event: FormEvent, challenge: CtfChallenge) => {
    event.preventDefault();
    const submitted = (inputs[challenge.id] ?? '').trim();
    if (!submitted) {
      setFeedback((prev) => ({
        ...prev,
        [challenge.id]: {
          type: 'error',
          message: 'Enter a flag (format: CYBER{...}) before submitting.',
        },
      }));
      return;
    }

    const isCorrect = challenge.acceptedFlags.some(
      (flag) => flag.toLowerCase() === submitted.toLowerCase(),
    );

    if (isCorrect) {
      onChallengeSolved(challenge.id, submitted);
      setFeedback((prev) => ({
        ...prev,
        [challenge.id]: {
          type: 'success',
          message: `Flag accepted! +${challenge.xp} XP awarded.`,
        },
      }));
    } else {
      setFeedback((prev) => ({
        ...prev,
        [challenge.id]: {
          type: 'error',
          message: 'Incorrect flag. Double-check the artifact or open the hint.',
        },
      }));
    }
  };

  return (
    <div className="bg-[#111111] min-h-[calc(100vh-4rem)]">
      {/* Header */}
      <section className="relative overflow-hidden border-b border-[#2E2E2E] bg-gradient-to-b from-[#1A1A1A] to-[#111111]">
        <div className="arena-grid-bg absolute inset-0 pointer-events-none" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-[#34D399]/10 hidden"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-6xl px-5 sm:px-8 pt-12 pb-12 sm:pt-14 sm:pb-14">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-medium tracking-wide text-[#34D399]">
                Safe Simulated Labs
              </p>
              <h1
                className="mt-3 text-balance text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.1]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Practice Arena
              </h1>
              <p className="mt-4 text-base sm:text-lg leading-relaxed text-[#A8A29E]">
                Solve CTF-style defensive challenges, validate flags for XP, and practice
                Linux commands safely inside a browser-only simulated shell.
              </p>
            </div>

            <dl className="grid grid-cols-3 gap-6 border-t border-[#2E2E2E] pt-6 lg:border-t-0 lg:border-l lg:pl-8 lg:pt-0 tabular-nums shrink-0">
              <div>
                <dt className="text-xs text-[#A8A29E]">Flags solved</dt>
                <dd
                  className="mt-1 text-2xl font-semibold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {solvedChallenges.length}
                  <span className="text-sm font-normal text-[#A8A29E]">
                    /{CTF_CHALLENGES.length}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#A8A29E]">Terminal tasks</dt>
                <dd
                  className="mt-1 text-2xl font-semibold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {completedTerminalMissions.length}
                  <span className="text-sm font-normal text-[#A8A29E]">
                    /{TERMINAL_MISSIONS.length}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#A8A29E]">Total XP</dt>
                <dd
                  className="mt-1 text-2xl font-semibold text-[#34D399]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {totalXp}
                </dd>
              </div>
            </dl>
          </div>

          {/* Mode Tabs */}
          <div className="mt-8 inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#2E2E2E] bg-[#111111] p-1">
            <button
              type="button"
              onClick={() => setActiveTab('ctf')}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-md px-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'ctf'
                  ? 'bg-[#34D399] #111111]'
                  : 'text-[#A8A29E] hover:text-white hover:bg-[#1A1A1A]'
              }`}
            >
              <Flag className="h-4 w-4" />
              <span>CTF Challenges</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('terminal')}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-md px-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'terminal'
                  ? 'bg-[#34D399] #111111]'
                  : 'text-[#A8A29E] hover:text-white hover:bg-[#1A1A1A]'
              }`}
            >
              <TerminalSquare className="h-4 w-4" />
              <span>Simulated Terminal</span>
            </button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 sm:px-8 py-10 sm:py-14">
        {activeTab === 'ctf' ? (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
              <div
                role="tablist"
                aria-label="Filter challenges by difficulty"
                className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#2E2E2E] bg-[#1A1A1A] p-1 self-start"
              >
                {DIFFICULTY_FILTERS.map((filter) => {
                  const isActive = difficultyFilter === filter.id;
                  return (
                    <button
                      key={filter.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setDifficultyFilter(filter.id)}
                      className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-[#34D399] text-[#111111] font-semibold'
                          : 'text-[#A8A29E] hover:text-white'
                      }`}
                    >
                      {filter.label}
                    </button>
                  );
                })}
              </div>

              <p className="inline-flex items-center gap-2 text-xs text-[#A8A29E]">
                <Shield className="h-3.5 w-3.5 text-[#34D399]" />
                <span>All scenarios are safe simulations for authorized training only.</span>
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {filteredChallenges.map((challenge) => {
                const isSolved = solvedChallenges.includes(challenge.id);
                const hintOpen = Boolean(hintsOpen[challenge.id]);
                const entryFeedback = feedback[challenge.id];

                return (
                  <article
                    key={challenge.id}
                    className={`arena-card-interactive flex flex-col rounded-xl border p-6 transition-colors ${
                      isSolved
                        ? 'border-[#34D399]/45 bg-[#0d1a2e]'
                        : 'border-[#2E2E2E] bg-[#1A1A1A]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#A8A29E] tabular-nums">
                        <span className="font-semibold text-[#34D399]">
                          {challenge.difficulty}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{challenge.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>+{challenge.xp} XP</span>
                      </div>
                      {isSolved && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#34D399]">
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Solved</span>
                        </span>
                      )}
                    </div>

                    <h2
                      className="mt-3 text-xl font-semibold text-white"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {challenge.title}
                    </h2>

                    <p className="mt-2 text-sm leading-relaxed text-[#A8A29E]">
                      {challenge.scenario}
                    </p>

                    <div className="mt-4 overflow-hidden rounded-xl border border-[#2E2E2E] bg-[#111111]">
                      <div className="border-b border-[#2E2E2E] px-3.5 py-2 text-xs text-[#A8A29E]">
                        <span style={{ fontFamily: 'var(--font-mono)' }}>
                          {challenge.artifactLabel}
                        </span>
                      </div>
                      <pre
                        tabIndex={0}
                        aria-label={challenge.artifactLabel}
                        className="overflow-x-auto p-3.5 text-xs leading-relaxed text-[#F5F5F4] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#34D399]"
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {challenge.artifactCode}
                      </pre>
                    </div>

                    <form
                      onSubmit={(event) => handleSubmitFlag(event, challenge)}
                      className="mt-5"
                    >
                      <label
                        htmlFor={`flag-${challenge.id}`}
                        className="block text-xs font-medium text-[#F5F5F4]"
                      >
                        {challenge.prompt}
                      </label>
                      <div className="mt-2 flex flex-col sm:flex-row gap-2.5">
                        <input
                          id={`flag-${challenge.id}`}
                          type="text"
                          value={
                            isSolved
                              ? challenge.acceptedFlags[0]
                              : (inputs[challenge.id] ?? '')
                          }
                          disabled={isSolved}
                          onChange={(event) => {
                            setInputs((prev) => ({
                              ...prev,
                              [challenge.id]: event.target.value,
                            }));
                            if (entryFeedback?.type === 'error') {
                              setFeedback((prev) => {
                                const next = { ...prev };
                                delete next[challenge.id];
                                return next;
                              });
                            }
                          }}
                          placeholder={challenge.flagPlaceholder}
                          autoComplete="off"
                          spellCheck={false}
                          className="min-h-[42px] min-w-0 flex-1 rounded-lg border border-[#2E2E2E] bg-[#111111] px-3.5 text-xs sm:text-sm text-white placeholder:text-[#A8A29E] disabled:text-[#34D399] disabled:border-[#34D399]/40 focus:border-[#34D399] focus:outline-none focus:ring-2 focus:ring-[#34D399]/30"
                          style={{ fontFamily: 'var(--font-mono)' }}
                        />
                        <button
                          type="submit"
                          disabled={isSolved}
                          className="min-h-[42px] rounded-lg bg-[#34D399] px-5 text-xs sm:text-sm font-semibold text-[#111111] hover:bg-[#6EE7B7] disabled:opacity-50 disabled:cursor-default transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {isSolved ? 'Verified' : 'Submit Flag'}
                        </button>
                      </div>
                    </form>

                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={() =>
                          setHintsOpen((prev) => ({
                            ...prev,
                            [challenge.id]: !prev[challenge.id],
                          }))
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A8A29E] hover:text-[#34D399] transition-colors cursor-pointer"
                      >
                        <HelpCircle className="h-3.5 w-3.5" />
                        <span>{hintOpen ? 'Hide hint' : 'Show hint'}</span>
                      </button>
                      {hintOpen && (
                        <p className="mt-2 rounded-lg border border-[#2E2E2E] bg-[#111111] px-3.5 py-2.5 text-xs leading-relaxed text-[#A8A29E]">
                          {challenge.hint}
                        </p>
                      )}
                    </div>

                    {entryFeedback?.type === 'error' && !isSolved && (
                      <div
                        role="status"
                        className="mt-4 flex items-center gap-2 rounded-lg border -[#FBBF24]/40 bg-[#1A1A1A]/30 px-3.5 py-2.5 text-xs text-[#F5F5F4]"
                      >
                        <AlertCircle className="h-4 w-4 shrink-0 text-[#FBBF24]" />
                        <span>{entryFeedback.message}</span>
                      </div>
                    )}

                    {isSolved && (
                      <div className="mt-4 rounded-lg border border-[#34D399]/35 bg-[#081529] px-3.5 py-3 text-xs leading-relaxed text-[#F5F5F4]">
                        <span className="font-semibold text-[#34D399]">Explanation: </span>
                        {challenge.explanation}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </>
        ) : (
          <SimulatedTerminal
            completedMissions={completedTerminalMissions}
            onCommandRun={onTerminalCommand}
            onMissionComplete={onTerminalMissionComplete}
          />
        )}
      </section>
    </div>
  );
}
