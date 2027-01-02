import { memo } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Flag,
  Flame,
  Info,
  Medal,
  Shield,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  CTF_ARENA_CHALLENGES,
  DEMO_LEADERBOARD_STUDENTS,
  type CtfArenaDifficulty,
} from '../data/ctfArenaData';
import { LEARNING_PATHS } from '../data/roomsData';

interface HomeShowcaseSectionsProps {
  onOpenCtf: () => void;
  onOpenDashboard: () => void;
  onOpenRooms: () => void;
}

const DIFFICULTY_TEXT: Record<CtfArenaDifficulty, string> = {
  Easy: 'text-[var(--status-success)]',
  Medium: 'text-[var(--badge-amber)]',
  Hard: 'text-[var(--status-error)]',
};

const FEATURED_CTF_IDS = ['arena-linux-dotfiles', 'arena-linux-perms'];

const DEMO_BADGES = [
  { title: 'First Flag', desc: 'Solve 1 CTF challenge', unlocked: true },
  { title: 'Shell Scout', desc: 'Finish 5 Linux rooms', unlocked: true },
  { title: '7-Day Streak', desc: 'Train 7 days straight', unlocked: true },
  { title: 'Web Sentinel', desc: 'Master Web Security', unlocked: false },
];

const DEMO_PATH_PROGRESS = [
  { id: 'networking', pct: 80 },
  { id: 'linux', pct: 60 },
  { id: 'python', pct: 40 },
  { id: 'web-security', pct: 20 },
];

const DEMO_MISSIONS = [
  { title: 'Inspect hidden dotfiles in Linux sandbox', xp: '+50 XP', done: true },
  { title: 'Verify simulated DNS A-record lookup', xp: '+65 XP', done: true },
  { title: 'Audit HTTP cookie security flags', xp: '+80 XP', done: false },
];

export const HomeShowcaseSections = memo(function HomeShowcaseSections({
  onOpenCtf,
  onOpenDashboard,
  onOpenRooms,
}: HomeShowcaseSectionsProps) {
  const featuredChallenges = (() => {
    const picked = CTF_ARENA_CHALLENGES.filter((c) => FEATURED_CTF_IDS.includes(c.id));
    const remaining = CTF_ARENA_CHALLENGES.filter((c) => !FEATURED_CTF_IDS.includes(c.id));
    const seenCategories = new Set(picked.map((c) => c.category));
    for (const challenge of remaining) {
      if (picked.length >= 4) break;
      if (!seenCategories.has(challenge.category)) {
        seenCategories.add(challenge.category);
        picked.push(challenge);
      }
    }
    return picked;
  })();

  const topLeaderboard = DEMO_LEADERBOARD_STUDENTS.slice(0, 5);
  const demoLevelProgress = 68;
  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - demoLevelProgress / 100);

  return (
    <>
      {/* CTF ARENA SHOWCASE */}
      <section
        id="ctf-showcase"
        className="cv-section border-b border-[var(--border-subtle)] bg-[var(--bg-primary)] py-16 sm:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5">
              <p className="text-sm font-medium text-[var(--accent)]">
                Capture The Flag · {CTF_ARENA_CHALLENGES.length} sandbox challenges
              </p>

              <h2
                className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)] text-balance"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Crack Real-Style CTF Challenges
              </h2>

              <p className="mt-4 text-base leading-relaxed text-[var(--text-secondary)]">
                Decode hidden artifacts, inspect simulated packet logs, audit misconfigured
                permissions, and submit flags to climb the CyberArena ranks — all safely in your browser.
              </p>

              <div className="mt-8">
                <button
                  type="button"
                  onClick={onOpenCtf}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-[var(--accent-text)] hover:bg-[var(--accent-hover)] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                >
                  <Flag className="h-4 w-4" aria-hidden="true" />
                  <span>Enter the arena</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
              {featuredChallenges.map((challenge) => (
                <button
                  key={challenge.id}
                  type="button"
                  onClick={onOpenCtf}
                  className="group flex h-full flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 text-left hover:border-[var(--accent)] transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs font-medium">
                      <span className="text-[var(--text-secondary)]">
                        {challenge.code} · {challenge.category}
                      </span>
                      <span className={DIFFICULTY_TEXT[challenge.difficulty]}>
                        {challenge.difficulty}
                      </span>
                    </div>

                    <h3
                      className="mt-2 text-lg font-bold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors duration-150"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {challenge.title}
                    </h3>

                    <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)] line-clamp-2">
                      {challenge.description}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-[var(--border-subtle)] pt-4 text-xs tabular-nums">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--badge-amber)]">
                      <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                      +{challenge.xp} XP
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-[var(--accent)]">
                      <span>Inspect</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* GAMIFICATION SHOWCASE & LEADERBOARD PREVIEW */}
      <section
        id="leaderboard"
        className="cv-section border-b border-[var(--border-subtle)] bg-[var(--bg-primary)] py-16 sm:py-24 scroll-mt-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[var(--accent)]">
                Progress &amp; Rankings
              </p>
              <h2
                className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)] text-balance"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Track Every XP, Streak &amp; Rank
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[var(--text-secondary)]">
                Stay motivated with structured level progression, daily learning streaks,
                unlockable achievement badges, and arena leaderboards.
              </p>
            </div>

            <div className="inline-flex items-center gap-2 text-xs font-medium text-[var(--badge-amber)] self-start">
              <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Demo Data — sample learner metrics for preview</span>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Level + Badges */}
            <div className="lg:col-span-4 flex flex-col gap-6">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6">
                <div className="flex items-center gap-4">
                  <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
                    <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                      <circle
                        cx="50"
                        cy="50"
                        r={ringRadius}
                        stroke="var(--bg-primary)"
                        strokeWidth="8"
                        fill="none"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r={ringRadius}
                        stroke="var(--accent)"
                        strokeWidth="8"
                        strokeLinecap="round"
                        fill="none"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={ringOffset}
                      />
                    </svg>
                    <div className="absolute text-center tabular-nums">
                      <p className="text-[11px] font-medium text-[var(--text-secondary)]">Lv</p>
                      <p
                        className="text-2xl font-bold leading-none text-[var(--text-primary)]"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        6
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-[var(--accent)]">Demo Profile</p>
                    <h3
                      className="mt-1 text-xl font-bold text-[var(--text-primary)]"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      Cyber Analyst
                    </h3>
                    <p className="mt-1 text-sm text-[var(--text-secondary)] tabular-nums">
                      <strong className="text-[var(--text-primary)]">1,475</strong> / 2,000 XP
                    </p>
                    <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--badge-amber)] tabular-nums">
                      <Flame className="h-4 w-4" aria-hidden="true" />
                      <span>11-day streak</span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                    <Award className="h-4 w-4 text-[var(--badge-amber)]" aria-hidden="true" />
                    Achievement Badges
                  </h3>
                  <span className="text-xs text-[var(--text-secondary)]">Demo</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {DEMO_BADGES.map((badge) => (
                    <div
                      key={badge.title}
                      className={`rounded-xl border p-4 ${
                        badge.unlocked
                          ? 'border-[var(--badge-amber)]/40 bg-[var(--badge-amber-soft)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-primary)]'
                      }`}
                    >
                      <Shield
                        className={`h-4 w-4 mb-2 ${
                          badge.unlocked ? 'text-[var(--badge-amber)]' : 'text-[var(--text-secondary)]'
                        }`}
                        aria-hidden="true"
                      />
                      <p className="text-xs font-semibold text-[var(--text-primary)]">{badge.title}</p>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">{badge.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Center: Progress + Missions */}
            <div className="lg:col-span-4 flex flex-col gap-6">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                    <Target className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                    Learning Progress
                  </h3>
                  <span className="text-xs text-[var(--text-secondary)]">Demo</span>
                </div>

                <div className="space-y-4">
                  {DEMO_PATH_PROGRESS.map((item) => {
                    const meta = LEARNING_PATHS.find((p) => p.id === item.id);
                    if (!meta) return null;
                    return (
                      <div key={item.id}>
                        <div className="flex items-center justify-between text-xs mb-2 tabular-nums">
                          <span className="font-medium text-[var(--text-primary)]">{meta.title}</span>
                          <span className="font-semibold text-[var(--accent)]">{item.pct}%</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-primary)]">
                          <div
                            className="h-full rounded-full bg-[var(--accent)] origin-left"
                            style={{ transform: `scaleX(${item.pct / 100})` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[var(--status-success)]" aria-hidden="true" />
                    Mission Checklist
                  </h3>
                  <span className="text-xs text-[var(--text-secondary)]">Sample</span>
                </div>
                <div className="space-y-2">
                  {DEMO_MISSIONS.map((mission) => (
                    <div
                      key={mission.title}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-3 text-xs"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <CheckCircle2
                          className={`h-4 w-4 shrink-0 ${
                            mission.done ? 'text-[var(--status-success)]' : 'text-[var(--text-secondary)]'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="truncate text-[var(--text-primary)]">{mission.title}</span>
                      </span>
                      <span className="font-semibold text-[var(--badge-amber)] tabular-nums shrink-0">
                        {mission.xp}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Leaderboard */}
            <div className="lg:col-span-4">
              <div className="flex h-full flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                      <Trophy className="h-4 w-4 text-[var(--badge-amber)]" aria-hidden="true" />
                      Arena Leaderboard
                    </h3>
                    <span className="text-xs text-[var(--text-secondary)]">Demo Data</span>
                  </div>

                  <div className="space-y-2">
                    {topLeaderboard.map((student, idx) => (
                      <div
                        key={student.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-xs font-bold tabular-nums ${
                              idx < 3
                                ? 'border-[var(--badge-amber)]/40 bg-[var(--badge-amber-soft)] text-[var(--badge-amber)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)]'
                            }`}
                          >
                            {idx < 3 ? <Medal className="h-3.5 w-3.5" aria-hidden="true" /> : idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                              {student.name}
                            </p>
                            <p className="text-xs text-[var(--text-secondary)] truncate">
                              @{student.handle} · {student.specialty}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0 tabular-nums">
                          <p className="text-xs font-semibold text-[var(--accent)]">
                            {student.xp.toLocaleString()} XP
                          </p>
                          <p className="text-xs text-[var(--text-secondary)]">
                            {student.solvedCount} flags
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={onOpenDashboard}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-text)] hover:bg-[var(--accent-hover)] transition-colors duration-150 cursor-pointer"
                  >
                    <span>My dashboard</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={onOpenRooms}
                    className="inline-flex min-h-[44px] items-center justify-center px-2 text-sm font-medium text-[var(--accent)] underline decoration-[var(--accent)]/40 underline-offset-4 hover:decoration-[var(--accent)] transition-colors duration-150 cursor-pointer"
                  >
                    Training rooms
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
});
