import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileSearch,
  Flag,
  Flame,
  Globe,
  KeyRound,
  Lock,
  Network,
  RotateCcw,
  Search,
  Shield,
  TerminalSquare,
  Trophy,
} from 'lucide-react';
import { ResetProgressModal } from './ResetProgressModal';
import { trackAnalyticsEvent } from '../utils/analytics';
import { captureProductEvent } from '../utils/posthog';
import {
  CTF_ARENA_BADGES,
  CTF_ARENA_CATEGORIES,
  CTF_ARENA_CHALLENGES,
  CTF_ARENA_DIFFICULTIES,
  DEFAULT_CTF_ARENA_STATE,
  DEMO_LEADERBOARD_STUDENTS,
  TOTAL_CTF_ARENA_XP,
  getCtfArenaStorageKey,
  readCtfArenaState,
  type CtfArenaCategory,
  type CtfArenaChallenge,
  type CtfArenaDifficulty,
  type CtfArenaStorageState,
} from '../data/ctfArenaData';
import { CtfRoomModal } from './CtfRoomModal';
import type { UserProfile } from '../types';

interface CtfArenaPageProps {
  user: UserProfile | null;
}

type ArenaTab = 'challenges' | 'leaderboard' | 'badges';
type StatusFilter = 'all' | 'unsolved' | 'solved';

const getStorageKey = getCtfArenaStorageKey;
const readArenaState = readCtfArenaState;

function writeArenaState(storageKey: string, state: CtfArenaStorageState): void {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted browser environments.
  }
}

function getCategoryIcon(category: CtfArenaCategory) {
  switch (category) {
    case 'Linux':
      return TerminalSquare;
    case 'Networking':
      return Network;
    case 'Web Security':
      return Globe;
    case 'Cryptography':
      return KeyRound;
    case 'Digital Forensics':
      return FileSearch;
  }
}

const DIFFICULTY_STYLES: Record<CtfArenaDifficulty, string> = {
  Easy: 'text-emerald-300',
  Medium: 'text-amber-300',
  Hard: 'text-rose-300',
};

function formatSolvedDate(iso?: string): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function CtfArenaPage({ user }: CtfArenaPageProps) {
  const storageKey = useMemo(() => getStorageKey(user), [user]);
  const [arenaState, setArenaState] = useState<CtfArenaStorageState>(() =>
    typeof window !== 'undefined' ? readArenaState(storageKey) : DEFAULT_CTF_ARENA_STATE,
  );
  const [activeTab, setActiveTab] = useState<ArenaTab>('challenges');
  const [selectedCategory, setSelectedCategory] = useState<'all' | CtfArenaCategory>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<'all' | CtfArenaDifficulty>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeChallengeId, setActiveChallengeId] = useState<string | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  // Sync state when active user account switches
  useEffect(() => {
    setArenaState(readArenaState(storageKey));
    setResetConfirmOpen(false);
  }, [storageKey]);

  // Persist changes to localStorage
  useEffect(() => {
    writeArenaState(storageKey, arenaState);
  }, [storageKey, arenaState]);

  const solvedChallenges = useMemo(
    () => CTF_ARENA_CHALLENGES.filter((c) => arenaState.solvedIds.includes(c.id)),
    [arenaState.solvedIds],
  );

  const earnedXp = useMemo(
    () => solvedChallenges.reduce((sum, c) => sum + c.xp, 0),
    [solvedChallenges],
  );

  const overallPercent = Math.round((solvedChallenges.length / CTF_ARENA_CHALLENGES.length) * 100);

  const badges = useMemo(
    () =>
      CTF_ARENA_BADGES.map((badge) => ({
        ...badge,
        unlocked: badge.checkUnlocked(solvedChallenges),
      })),
    [solvedChallenges],
  );

  const unlockedBadgesCount = badges.filter((b) => b.unlocked).length;

  const categoryStats = useMemo(
    () =>
      CTF_ARENA_CATEGORIES.map((category) => {
        const items = CTF_ARENA_CHALLENGES.filter((c) => c.category === category);
        const solved = items.filter((c) => arenaState.solvedIds.includes(c.id)).length;
        return {
          category,
          solved,
          total: items.length,
          percent: Math.round((solved / items.length) * 100),
        };
      }),
    [arenaState.solvedIds],
  );

  const leaderboardEntries = useMemo(() => {
    const currentEntry = {
      id: 'current-user',
      handle: user ? user.username : 'you_guest',
      name: user ? user.name : 'You (Local Guest)',
      role: user ? user.role : 'CyberArena Learner',
      xp: earnedXp,
      solvedCount: solvedChallenges.length,
      streakDays: solvedChallenges.length > 0 ? Math.min(7, solvedChallenges.length) : 0,
      specialty:
        categoryStats.slice().sort((a, b) => b.solved - a.solved)[0]?.category ?? 'Linux',
      isCurrentUser: true,
    };

    const demoRows = DEMO_LEADERBOARD_STUDENTS.map((row) => ({
      ...row,
      isCurrentUser: false,
    }));

    return [...demoRows, currentEntry]
      .sort((a, b) => {
        if (b.xp !== a.xp) return b.xp - a.xp;
        if (b.solvedCount !== a.solvedCount) return b.solvedCount - a.solvedCount;
        return a.isCurrentUser ? -1 : 1;
      })
      .map((entry, idx) => ({ ...entry, rank: idx + 1 }));
  }, [user, earnedXp, solvedChallenges.length, categoryStats]);

  const currentUserRank =
    leaderboardEntries.find((row) => row.isCurrentUser)?.rank ?? leaderboardEntries.length;

  const filteredChallenges = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CTF_ARENA_CHALLENGES.filter((challenge) => {
      if (selectedCategory !== 'all' && challenge.category !== selectedCategory) return false;
      if (selectedDifficulty !== 'all' && challenge.difficulty !== selectedDifficulty) return false;
      const isSolved = arenaState.solvedIds.includes(challenge.id);
      if (statusFilter === 'solved' && !isSolved) return false;
      if (statusFilter === 'unsolved' && isSolved) return false;
      if (q) {
        const hay = `${challenge.code} ${challenge.title} ${challenge.category} ${challenge.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [selectedCategory, selectedDifficulty, statusFilter, searchQuery, arenaState.solvedIds]);

  const activeChallengeIndex = activeChallengeId
    ? filteredChallenges.findIndex((c) => c.id === activeChallengeId)
    : -1;
  const activeChallenge: CtfArenaChallenge | null =
    activeChallengeId
      ? CTF_ARENA_CHALLENGES.find((c) => c.id === activeChallengeId) ?? null
      : null;

  const handleSubmitFlag = (challenge: CtfArenaChallenge, submittedFlag: string): boolean => {
    const normalized = submittedFlag.trim().toLowerCase();
    const isCorrect = challenge.acceptedFlags.some((flag) => flag.toLowerCase() === normalized);
    const isFirstSolve = isCorrect && !arenaState.solvedIds.includes(challenge.id);

    trackAnalyticsEvent('ctf_attempt', {
      actor: user?.username ?? 'guest',
      isAuthenticated: Boolean(user && !user.isDemo),
      meta: { challenge_id: challenge.id, category: challenge.category, success: isCorrect },
    });
    if (isFirstSolve) {
      trackAnalyticsEvent('ctf_flag', {
        actor: user?.username ?? 'guest',
        isAuthenticated: Boolean(user && !user.isDemo),
        meta: { challenge_id: challenge.id, category: challenge.category, xp: challenge.xp },
      });
      captureProductEvent(
        'ctf_completed',
        {
          event_category: 'ctf',
          challenge_id: challenge.id,
          category: challenge.category,
          difficulty: challenge.difficulty,
        },
        { oncePerSessionKey: challenge.id },
      );
    }

    setArenaState((prev) => {
      const nextAttempts = {
        ...prev.attemptsByChallenge,
        [challenge.id]: (prev.attemptsByChallenge[challenge.id] ?? 0) + 1,
      };
      if (!isCorrect) {
        return {
          ...prev,
          attemptsByChallenge: nextAttempts,
        };
      }
      if (prev.solvedIds.includes(challenge.id)) {
        return {
          ...prev,
          attemptsByChallenge: nextAttempts,
        };
      }
      return {
        ...prev,
        solvedIds: [...prev.solvedIds, challenge.id],
        attemptsByChallenge: nextAttempts,
        solvedTimestamps: {
          ...prev.solvedTimestamps,
          [challenge.id]: new Date().toISOString(),
        },
      };
    });

    return isCorrect;
  };

  const handleRevealHint = (challengeId: string, nextCount: number) => {
    setArenaState((prev) => ({
      ...prev,
      hintsUsedByChallenge: {
        ...prev.hintsUsedByChallenge,
        [challengeId]: Math.max(prev.hintsUsedByChallenge[challengeId] ?? 0, nextCount),
      },
    }));
  };

  const handleResetProgress = () => {
    setArenaState(DEFAULT_CTF_ARENA_STATE);
    setResetConfirmOpen(false);
  };

  const clearFilters = () => {
    setSelectedCategory('all');
    setSelectedDifficulty('all');
    setStatusFilter('all');
    setSearchQuery('');
  };

  return (
    <div className="bg-[#080e1b] min-h-[calc(100vh-4rem)]">
      {/* Header Banner */}
      <section className="relative overflow-hidden border-b border-[#1c2e4d] bg-gradient-to-b from-[#0b152a] to-[#080e1b]">
        <div className="arena-grid-bg absolute inset-0 pointer-events-none" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -top-24 right-8 h-72 w-72 rounded-full bg-[#22d3ee]/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-6xl px-5 sm:px-8 pt-12 pb-10 sm:pt-14 sm:pb-12">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-medium tracking-wide text-[#22d3ee]">
                Simulated Cyber Range · CYBERARENA Flags
              </p>
              <h1
                className="mt-2.5 text-balance text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.1]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                CTF Challenge Arena
              </h1>
              <p className="mt-3.5 text-base sm:text-lg leading-relaxed text-slate-300">
                Sharpen defensive instincts across Linux, Networking, Web Security, Cryptography,
                and Digital Forensics inside 12 browser-safe training rooms.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setResetConfirmOpen((prev) => !prev)}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#1c2e4d] bg-[#101a2b] px-4 text-xs font-medium text-slate-300 hover:border-rose-400/50 hover:text-rose-200 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Progress</span>
              </button>
            </div>
          </div>

          <ResetProgressModal
            open={resetConfirmOpen}
            title="Reset CTF Arena Progress?"
            description={`This will permanently clear all solved CTF flags, attempts, hints, and badges saved for ${user && !user.isDemo ? `@${user.username}` : 'this browser'}.`}
            statsLabel={`${solvedChallenges.length}/${CTF_ARENA_CHALLENGES.length} flags captured · ${earnedXp} CTF XP`}
            confirmLabel="Confirm Reset"
            onCancel={() => setResetConfirmOpen(false)}
            onConfirm={handleResetProgress}
          />

          {/* KPI Progress Strip */}
          <dl className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
            <div className="rounded-2xl border border-[#1c2e4d] bg-[#101a2b]/95 p-5">
              <dt className="text-xs text-slate-400 flex items-center gap-1.5">
                <Flag className="h-3.5 w-3.5 text-[#22d3ee]" />
                <span>Flags Captured</span>
              </dt>
              <dd
                className="mt-1.5 text-2xl font-bold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {solvedChallenges.length}
                <span className="text-sm font-normal text-slate-500">
                  /{CTF_ARENA_CHALLENGES.length}
                </span>
              </dd>
              <p className="mt-0.5 text-xs text-emerald-300">{overallPercent}% complete</p>
            </div>

            <div className="rounded-2xl border border-[#1c2e4d] bg-[#101a2b]/95 p-5">
              <dt className="text-xs text-slate-400 flex items-center gap-1.5">
                <Flame className="h-3.5 w-3.5 text-[#22d3ee]" />
                <span>CTF XP Earned</span>
              </dt>
              <dd
                className="mt-1.5 text-2xl font-bold text-[#22d3ee]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {earnedXp}
              </dd>
              <p className="mt-0.5 text-xs text-slate-400">of {TOTAL_CTF_ARENA_XP} XP available</p>
            </div>

            <div className="rounded-2xl border border-[#1c2e4d] bg-[#101a2b]/95 p-5">
              <dt className="text-xs text-slate-400 flex items-center gap-1.5">
                <Trophy className="h-3.5 w-3.5 text-[#22d3ee]" />
                <span>Demo Rank</span>
              </dt>
              <dd
                className="mt-1.5 text-2xl font-bold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                #{currentUserRank}
              </dd>
              <p className="mt-0.5 text-xs text-slate-400">
                of {leaderboardEntries.length} profiles
              </p>
            </div>

            <div className="rounded-2xl border border-[#1c2e4d] bg-[#101a2b]/95 p-5">
              <dt className="text-xs text-slate-400 flex items-center gap-1.5">
                <Award className="h-3.5 w-3.5 text-[#22d3ee]" />
                <span>Arena Badges</span>
              </dt>
              <dd
                className="mt-1.5 text-2xl font-bold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {unlockedBadgesCount}
                <span className="text-sm font-normal text-slate-500">/{badges.length}</span>
              </dd>
              <p className="mt-0.5 text-xs text-slate-400">achievements unlocked</p>
            </div>
          </dl>

          {/* Navigation Tabs */}
          <div
            role="tablist"
            aria-label="CTF Arena sections"
            className="mt-8 inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#1c2e4d] bg-[#040812] p-1"
          >
            {(
              [
                { id: 'challenges', label: 'Challenges', icon: Flag },
                { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
                { id: 'badges', label: 'Badges & Progress', icon: Award },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-4 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#22d3ee] text-[#080e1b] font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-[#101a2b]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="mx-auto max-w-6xl px-5 sm:px-8 py-10 sm:py-12">
        {activeTab === 'challenges' && (
          <div className="space-y-8">
            {/* Overall + Category Progress Rail */}
            <div className="rounded-2xl border border-[#1c2e4d] bg-[#101a2b] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="text-sm font-semibold text-white">Arena Completion</span>
                <span className="text-xs font-semibold text-emerald-300 tabular-nums">
                  {solvedChallenges.length} of {CTF_ARENA_CHALLENGES.length} solved ({overallPercent}%)
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#080e1b]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#22d3ee] to-emerald-400 transition-transform duration-300 origin-left"
                  style={{ transform: `scaleX(${overallPercent / 100})` }}
                />
              </div>
              <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {categoryStats.map((stat) => {
                  const Icon = getCategoryIcon(stat.category);
                  const active = selectedCategory === stat.category;
                  return (
                    <button
                      key={stat.category}
                      type="button"
                      onClick={() =>
                        setSelectedCategory(active ? 'all' : stat.category)
                      }
                      className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#22d3ee] bg-[#0b1930]'
                          : 'border-[#1c2e4d] bg-[#080e1b] hover:border-[#22d3ee]/45'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Icon className="h-4 w-4 text-[#22d3ee] shrink-0" />
                        <span className="text-[11px] text-slate-400 tabular-nums">
                          {stat.solved}/{stat.total}
                        </span>
                      </div>
                      <p className="mt-2 text-xs font-medium text-white truncate">
                        {stat.category}
                      </p>
                      <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-[#101a2b]">
                        <div
                          className="h-full rounded-full bg-[#22d3ee] transition-transform duration-300 origin-left"
                          style={{ transform: `scaleX(${stat.percent / 100})` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#1c2e4d] bg-[#101a2b] p-1">
                  {(['all', ...CTF_ARENA_DIFFICULTIES] as const).map((diff) => {
                    const active = selectedDifficulty === diff;
                    return (
                      <button
                        key={diff}
                        type="button"
                        onClick={() => setSelectedDifficulty(diff)}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#22d3ee] text-[#080e1b] font-semibold'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {diff === 'all' ? 'All Levels' : diff}
                      </button>
                    );
                  })}
                </div>

                <div className="inline-flex items-center gap-1 rounded-lg border border-[#1c2e4d] bg-[#101a2b] p-1">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'unsolved', label: 'Unsolved' },
                      { id: 'solved', label: 'Solved' },
                    ] as const
                  ).map((item) => {
                    const active = statusFilter === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setStatusFilter(item.id)}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="relative w-full lg:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search rooms or codes..."
                  className="min-h-[40px] w-full rounded-lg border border-[#1c2e4d] bg-[#101a2b] pl-9 pr-3.5 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#22d3ee] focus:outline-none focus:ring-2 focus:ring-[#22d3ee]/30"
                />
              </div>
            </div>

            {/* Active filter indicator */}
            {(selectedCategory !== 'all' ||
              selectedDifficulty !== 'all' ||
              statusFilter !== 'all' ||
              searchQuery.trim() !== '') && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <span className="tabular-nums">
                  Showing {filteredChallenges.length} of {CTF_ARENA_CHALLENGES.length} rooms
                  {selectedCategory !== 'all' ? ` · ${selectedCategory}` : ''}
                </span>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="font-medium text-[#22d3ee] hover:text-cyan-300 cursor-pointer"
                >
                  Clear filters
                </button>
              </div>
            )}

            {/* Challenges Grid */}
            {filteredChallenges.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredChallenges.map((challenge) => {
                  const isSolved = arenaState.solvedIds.includes(challenge.id);
                  const Icon = getCategoryIcon(challenge.category);
                  const attempts = arenaState.attemptsByChallenge[challenge.id] ?? 0;

                  return (
                    <article
                      key={challenge.id}
                      onClick={() => {
                        setActiveChallengeId(challenge.id);
                        captureProductEvent(
                          'ctf_started',
                          {
                            event_category: 'ctf',
                            challenge_id: challenge.id,
                            category: challenge.category,
                            difficulty: challenge.difficulty,
                          },
                          { oncePerSessionKey: challenge.id },
                        );
                      }}
                      className={`arena-card-interactive group flex flex-col rounded-2xl border p-6 cursor-pointer transition-colors ${
                        isSolved
                          ? 'border-emerald-400/50 bg-[#0d1f26]'
                          : 'border-[#1c2e4d] bg-[#101a2b]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#1c2e4d] bg-[#080e1b] text-[#22d3ee] group-hover:border-[#22d3ee]/50 transition-colors">
                          <Icon className="h-5 w-5" />
                        </div>
                        {isSolved ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300">
                            <CheckCircle2 className="h-4 w-4" />
                            <span>Solved</span>
                          </span>
                        ) : (
                          <span
                            className="text-xs text-slate-400"
                            style={{ fontFamily: 'var(--font-mono)' }}
                          >
                            {challenge.code}
                          </span>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-x-2 text-xs tabular-nums">
                        <span className={`font-semibold ${DIFFICULTY_STYLES[challenge.difficulty]}`}>
                          {challenge.difficulty}
                        </span>
                        <span className="text-slate-600" aria-hidden="true">·</span>
                        <span className="text-slate-400">{challenge.category}</span>
                        <span className="text-slate-600" aria-hidden="true">·</span>
                        <span className="font-semibold text-[#22d3ee]">+{challenge.xp} XP</span>
                      </div>

                      <h2
                        className="mt-2.5 text-lg font-semibold text-white group-hover:text-cyan-200 transition-colors"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {challenge.title}
                      </h2>

                      <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-400 flex-1 line-clamp-3">
                        {challenge.description}
                      </p>

                      <div className="mt-5 pt-4 border-t border-[#1c2e4d]/80 flex items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 text-slate-400 tabular-nums">
                          <Clock className="h-3.5 w-3.5" />
                          <span>{challenge.estimatedMinutes} min</span>
                          {attempts > 0 && !isSolved && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{attempts} tried</span>
                            </>
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            setActiveChallengeId(challenge.id);
                            captureProductEvent(
                              'ctf_started',
                              {
                                event_category: 'ctf',
                                challenge_id: challenge.id,
                                category: challenge.category,
                                difficulty: challenge.difficulty,
                              },
                              { oncePerSessionKey: challenge.id },
                            );
                          }}
                          className={`inline-flex items-center gap-1 font-semibold transition-colors cursor-pointer ${
                            isSolved
                              ? 'text-emerald-300 hover:text-emerald-200'
                              : 'text-[#22d3ee] group-hover:text-cyan-300'
                          }`}
                        >
                          <span>{isSolved ? 'Review Room' : 'Launch Room'}</span>
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-[#1c2e4d] bg-[#101a2b] p-12 text-center">
                <p className="text-base font-semibold text-white">No challenges match those filters</p>
                <p className="mt-2 text-sm text-slate-400">
                  Try clearing your search or switching category/difficulty filters.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 rounded-lg bg-[#22d3ee] px-5 py-2.5 text-sm font-semibold text-[#080e1b] hover:bg-cyan-300 transition-colors cursor-pointer"
                >
                  Show All 12 Rooms
                </button>
              </div>
            )}

            <p className="flex items-center gap-2 text-xs text-slate-500 pt-2">
              <Shield className="h-4 w-4 text-[#22d3ee] shrink-0" />
              <span>
                All CTF rooms operate in safe, simulated browser environments with mock artifacts. Do not test offensive techniques against unauthorized systems.
              </span>
            </p>
          </div>
        )}

        {/* Leaderboard Tab */}
        {activeTab === 'leaderboard' && (
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <h2
                  className="text-2xl font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Arena Standings (Demo Profiles)
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Your real local CTF XP is ranked live alongside sample student profiles.
                </p>
              </div>
              <span className="text-xs font-medium text-[#22d3ee] tabular-nums">
                Your live rank: #{currentUserRank} · {earnedXp} XP
              </span>
            </div>

            {/* Top 3 Podium */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {leaderboardEntries.slice(0, 3).map((entry) => (
                <div
                  key={entry.id}
                  className={`rounded-2xl border p-6 ${
                    entry.isCurrentUser
                      ? 'border-[#22d3ee]/60 bg-[#0d1f36]'
                      : entry.rank === 1
                        ? 'border-amber-400/45 bg-[#101a2b]'
                        : 'border-[#1c2e4d] bg-[#101a2b]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-sm font-bold tabular-nums ${
                        entry.rank === 1
                          ? 'text-amber-300'
                          : entry.rank === 2
                            ? 'text-slate-200'
                            : 'text-orange-300'
                      }`}
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      Rank #{entry.rank}
                    </span>
                    <Trophy
                      className={`h-4 w-4 ${
                        entry.rank === 1
                          ? 'text-amber-300'
                          : entry.rank === 2
                            ? 'text-slate-300'
                            : 'text-orange-300'
                      }`}
                    />
                  </div>
                  <p className="mt-3 text-lg font-semibold text-white truncate">{entry.name}</p>
                  <p className="text-xs text-slate-400">
                    @{entry.handle} · {entry.role}
                  </p>
                  <div className="mt-4 pt-3 border-t border-[#1c2e4d] flex items-center justify-between text-xs tabular-nums">
                    <span className="font-semibold text-[#22d3ee]">{entry.xp} XP</span>
                    <span className="text-slate-300">
                      {entry.solvedCount}/{CTF_ARENA_CHALLENGES.length} flags
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Standings Table */}
            <div className="overflow-x-auto rounded-2xl border border-[#1c2e4d] bg-[#101a2b]">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="border-b border-[#1c2e4d] bg-[#0b1322] text-xs uppercase tracking-wide text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5 font-medium">Rank</th>
                    <th className="px-5 py-3.5 font-medium">Student</th>
                    <th className="px-5 py-3.5 font-medium">Specialty</th>
                    <th className="px-5 py-3.5 font-medium text-right">Flags</th>
                    <th className="px-5 py-3.5 font-medium text-right">XP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1c2e4d]/80 tabular-nums">
                  {leaderboardEntries.map((entry) => (
                    <tr
                      key={entry.id}
                      className={
                        entry.isCurrentUser
                          ? 'bg-[#22d3ee]/10 text-white'
                          : 'hover:bg-[#142238]/60 text-slate-200 transition-colors'
                      }
                    >
                      <td className="px-5 py-3.5 font-semibold text-slate-300">#{entry.rank}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-white">{entry.name}</span>
                          {entry.isCurrentUser && (
                            <span className="text-[11px] font-semibold text-[#22d3ee]">(You)</span>
                          )}
                        </div>
                        <span className="text-xs text-slate-400">
                          @{entry.handle} · {entry.role}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-300">{entry.specialty}</td>
                      <td className="px-5 py-3.5 text-right text-slate-300">
                        {entry.solvedCount}/{CTF_ARENA_CHALLENGES.length}
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold text-[#22d3ee]">
                        {entry.xp} XP
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Badges & Progress Tab */}
        {activeTab === 'badges' && (
          <div className="space-y-10">
            <div>
              <div className="flex items-center justify-between gap-2 mb-5">
                <h2
                  className="text-2xl font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Achievement Badges
                </h2>
                <span className="text-xs text-slate-400 tabular-nums">
                  {unlockedBadgesCount} / {badges.length} unlocked
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {badges.map((badge) => (
                  <div
                    key={badge.id}
                    className={`rounded-2xl border p-5 transition-colors ${
                      badge.unlocked
                        ? 'border-emerald-400/50 bg-[#0d2026]'
                        : 'border-[#1c2e4d] bg-[#101a2b]/75 opacity-80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                          badge.unlocked
                            ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-300'
                            : 'border-[#1c2e4d] bg-[#080e1b] text-slate-500'
                        }`}
                      >
                        {badge.unlocked ? (
                          <Award className="h-5 w-5" />
                        ) : (
                          <Lock className="h-4 w-4" />
                        )}
                      </span>
                      <span
                        className={`text-[11px] font-medium ${
                          badge.unlocked ? 'text-emerald-300' : 'text-slate-500'
                        }`}
                      >
                        {badge.unlocked ? 'Unlocked' : 'Locked'}
                      </span>
                    </div>
                    <h3 className="mt-3 text-base font-semibold text-white">{badge.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      {badge.description}
                    </p>
                    <p className="mt-3 text-[11px] text-[#22d3ee] font-medium">
                      {badge.requirementLabel}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Category Breakdown */}
              <div className="lg:col-span-6 space-y-4">
                <h2
                  className="text-xl font-semibold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Progress by Category
                </h2>
                <div className="space-y-3 rounded-2xl border border-[#1c2e4d] bg-[#101a2b] p-5">
                  {categoryStats.map((stat) => {
                    const Icon = getCategoryIcon(stat.category);
                    return (
                      <div key={stat.category} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs tabular-nums">
                          <span className="inline-flex items-center gap-2 font-medium text-white">
                            <Icon className="h-4 w-4 text-[#22d3ee]" />
                            <span>{stat.category}</span>
                          </span>
                          <span className="text-slate-300">
                            {stat.solved}/{stat.total} ({stat.percent}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[#080e1b]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-blue-500 to-[#22d3ee] transition-transform duration-300 origin-left"
                            style={{ transform: `scaleX(${stat.percent / 100})` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Solved Flags Log */}
              <div className="lg:col-span-6 space-y-4">
                <h2
                  className="text-xl font-semibold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Captured Flags
                </h2>
                <div className="rounded-2xl border border-[#1c2e4d] bg-[#101a2b] overflow-hidden">
                  {solvedChallenges.length > 0 ? (
                    <ul className="divide-y divide-[#1c2e4d]">
                      {solvedChallenges.map((challenge) => (
                        <li
                          key={challenge.id}
                          className="flex items-center justify-between gap-4 px-5 py-3.5"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-white truncate">
                              {challenge.title}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
                              {challenge.code} · {challenge.category}
                              {arenaState.solvedTimestamps[challenge.id]
                                ? ` · ${formatSolvedDate(arenaState.solvedTimestamps[challenge.id])}`
                                : ''}
                            </p>
                          </div>
                          <span className="text-xs font-semibold text-emerald-300 tabular-nums shrink-0">
                            +{challenge.xp} XP
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="p-8 text-center">
                      <p className="text-sm font-medium text-white">No flags captured yet</p>
                      <p className="mt-1.5 text-xs text-slate-400">
                        Launch any room in the Challenges tab to earn your first badge and XP.
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab('challenges')}
                        className="mt-4 rounded-lg bg-[#22d3ee] px-4 py-2 text-xs font-semibold text-[#080e1b] hover:bg-cyan-300 transition-colors cursor-pointer"
                      >
                        Browse Challenges
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      <CtfRoomModal
        challenge={activeChallenge}
        solved={activeChallenge ? arenaState.solvedIds.includes(activeChallenge.id) : false}
        attempts={activeChallenge ? (arenaState.attemptsByChallenge[activeChallenge.id] ?? 0) : 0}
        hintsRevealed={
          activeChallenge ? (arenaState.hintsUsedByChallenge[activeChallenge.id] ?? 0) : 0
        }
        hasPrev={activeChallengeIndex > 0}
        hasNext={
          activeChallengeIndex >= 0 && activeChallengeIndex < filteredChallenges.length - 1
        }
        onClose={() => setActiveChallengeId(null)}
        onPrev={() => {
          if (activeChallengeIndex > 0) {
            setActiveChallengeId(filteredChallenges[activeChallengeIndex - 1].id);
          }
        }}
        onNext={() => {
          if (activeChallengeIndex >= 0 && activeChallengeIndex < filteredChallenges.length - 1) {
            setActiveChallengeId(filteredChallenges[activeChallengeIndex + 1].id);
          }
        }}
        onSubmitFlag={handleSubmitFlag}
        onRevealHint={handleRevealHint}
      />
    </div>
  );
}
