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
  Sparkles,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { CyberCard3D } from './CyberCard3D';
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

const DIFFICULTY_STYLES: Record<CtfArenaDifficulty, string> = {
  Easy: 'border-emerald-400/40 bg-emerald-500/12 text-emerald-300',
  Medium: 'border-amber-400/40 bg-amber-500/12 text-amber-300',
  Hard: 'border-rose-400/40 bg-rose-500/12 text-rose-300',
};

// Carefully selected real challenge preview items across categories & difficulties
const FEATURED_CTF_IDS = [
  'arena-linux-dotfiles',
  'arena-linux-perms',
];

const DEMO_BADGES = [
  { title: 'First Flag', desc: 'Solve 1 CTF challenge', unlocked: true, accent: 'text-cyan-300 border-cyan-400/40 bg-cyan-500/10' },
  { title: 'Shell Scout', desc: 'Finish 5 Linux rooms', unlocked: true, accent: 'text-blue-300 border-blue-400/40 bg-blue-500/10' },
  { title: '7-Day Streak', desc: 'Train 7 days straight', unlocked: true, accent: 'text-amber-300 border-amber-400/40 bg-amber-500/10' },
  { title: 'Web Sentinel', desc: 'Master Web Security', unlocked: false, accent: 'text-slate-400 border-[#1c3255] bg-[#0b1424]' },
];

const DEMO_PATH_PROGRESS = [
  { id: 'networking', pct: 80, color: 'from-cyan-400 to-blue-500' },
  { id: 'linux', pct: 60, color: 'from-sky-400 to-indigo-500' },
  { id: 'python', pct: 40, color: 'from-purple-400 to-cyan-400' },
  { id: 'web-security', pct: 20, color: 'from-emerald-400 to-cyan-400' },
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
  // Build 4 diverse preview cards directly from CTF_ARENA_CHALLENGES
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
        className="cv-section relative overflow-hidden bg-[#060b16] py-24 sm:py-28 border-b border-cyan-500/15"
      >
        {/* Dramatic Cyber Gradient Background */}
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="absolute -left-24 top-10 h-[28rem] w-[28rem] rounded-full bg-purple-600/15 blur-3xl" />
          <div className="absolute right-0 bottom-0 h-[26rem] w-[26rem] rounded-full bg-cyan-500/12 blur-3xl" />
          <div className="arena-grid-bg absolute inset-0 opacity-50" />
        </div>

        <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Copy & Floating Digital Flag Graphic */}
            <div className="lg:col-span-5">
              {/* Floating Digital Flag Visual */}
              <div className="mb-8 inline-flex items-center gap-5">
                <div className="cyber-flag-float relative flex h-24 w-24 items-center justify-center rounded-3xl border border-purple-400/45 bg-gradient-to-br from-purple-500/25 via-blue-600/20 to-cyan-500/15 shadow-[0_0_50px_-10px_rgba(139,92,246,0.65)]">
                  <svg
                    viewBox="0 0 64 64"
                    className="h-14 w-14"
                    fill="none"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="ctf-flag-grad" x1="16" y1="10" x2="54" y2="34" gradientUnits="userSpaceOnUse">
                        <stop stopColor="#22d3ee" />
                        <stop offset="0.5" stopColor="#3b82f6" />
                        <stop offset="1" stopColor="#a78bfa" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M16 8V56"
                      stroke="#a5f3fc"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M18 12C27 8 36 17 50 12V34C36 39 27 30 18 34V12Z"
                      fill="url(#ctf-flag-grad)"
                      fillOpacity="0.88"
                      stroke="#e0f2fe"
                      strokeWidth="1.5"
                      strokeLinejoin="round"
                    />
                    <circle cx="16" cy="56" r="3" fill="#22d3ee" />
                  </svg>
                  <span
                    className="pointer-events-none absolute -inset-3 rounded-[2rem] border border-cyan-400/25"
                    aria-hidden="true"
                  />
                </div>
                <div>
                  <p
                    className="text-xs font-bold uppercase tracking-[0.22em] text-purple-300"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    Capture The Flag
                  </p>
                  <p className="mt-1 text-sm text-slate-300 tabular-nums">
                    {CTF_ARENA_CHALLENGES.length} sandbox challenges ready
                  </p>
                </div>
              </div>

              <h2
                className="text-3xl sm:text-5xl font-bold tracking-tight text-white text-balance"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Crack Real-Style <span className="cyber-shimmer-text">CTF Challenges</span>
              </h2>

              <p className="mt-4 text-base sm:text-lg leading-relaxed text-slate-300">
                Decode hidden artifacts, inspect simulated packet logs, audit misconfigured
                permissions, and submit flags to climb the CyberArena ranks—all safely in your browser.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onOpenCtf}
                  className="cyber-glow-btn-primary inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500 px-7 py-3 text-sm font-bold uppercase tracking-[0.08em] text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                >
                  <Flag className="h-4 w-4" />
                  <span>ENTER THE ARENA</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Right Challenge Preview Cards */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
              {featuredChallenges.map((challenge) => (
                <CyberCard3D
                  key={challenge.id}
                  asButton
                  onClick={onOpenCtf}
                  maxTilt={6}
                  glowColor="rgba(139, 92, 246, 0.28)"
                  className="cyber-animated-border group flex h-full flex-col justify-between rounded-2xl bg-[#0b1424] p-5 sm:p-6 shadow-[0_20px_50px_-24px_rgba(0,0,0,0.85)]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[11px] font-bold tracking-wider text-cyan-300"
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {challenge.code} · {challenge.category}
                      </span>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase ${DIFFICULTY_STYLES[challenge.difficulty]}`}
                      >
                        {challenge.difficulty}
                      </span>
                    </div>

                    <h3
                      className="mt-3 text-lg font-bold text-white group-hover:text-cyan-200 transition-colors"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {challenge.title}
                    </h3>

                    <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-400 line-clamp-2">
                      {challenge.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-3.5 text-xs tabular-nums">
                    <span className="inline-flex items-center gap-1.5 font-bold text-purple-300">
                      <Zap className="h-3.5 w-3.5 text-cyan-300" />
                      +{challenge.xp} XP
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-slate-300 group-hover:text-cyan-300 transition-colors">
                      <span>Inspect</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </CyberCard3D>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* GAMIFICATION SHOWCASE & LEADERBOARD PREVIEW */}
      <section
        id="leaderboard"
        className="cv-section relative overflow-hidden bg-[#0b1424] py-24 sm:py-28 border-b border-cyan-500/15 scroll-mt-16"
      >
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="absolute left-1/4 top-1/3 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />
          <div className="absolute right-10 bottom-10 h-80 w-80 rounded-full bg-purple-600/10 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
          {/* Header + Clear Demo Data Notice */}
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p
                className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                Gamified Progress & Rankings
              </p>
              <h2
                className="mt-3 text-3xl sm:text-5xl font-bold tracking-tight text-white text-balance"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Track Every <span className="cyber-shimmer-text">XP, Streak & Rank</span>
              </h2>
              <p className="mt-4 text-base sm:text-lg leading-relaxed text-slate-300">
                Stay motivated with structured level progression, daily learning streaks,
                unlockable achievement badges, and friendly arena leaderboards.
              </p>
            </div>

            <div className="inline-flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 px-3.5 py-2 text-xs font-medium text-amber-200 self-start">
              <Info className="h-3.5 w-3.5 shrink-0" />
              <span>Demo Data — sample learner metrics for preview</span>
            </div>
          </div>

          {/* Dashboard Preview Grid */}
          <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: XP Level Ring + Streak + Badges */}
            <div className="lg:col-span-4 flex flex-col gap-6">
              <div className="cyber-animated-border rounded-3xl bg-[#070e1c] p-6">
                <div className="flex items-center gap-5">
                  {/* SVG Level Ring */}
                  <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
                    <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                      <circle
                        cx="50"
                        cy="50"
                        r={ringRadius}
                        stroke="rgba(30, 58, 95, 0.7)"
                        strokeWidth="8"
                        fill="none"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r={ringRadius}
                        stroke="url(#xp-ring-grad)"
                        strokeWidth="8"
                        strokeLinecap="round"
                        fill="none"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={ringOffset}
                      />
                      <defs>
                        <linearGradient id="xp-ring-grad" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#22d3ee" />
                          <stop offset="100%" stopColor="#8b5cf6" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <div className="absolute text-center tabular-nums">
                      <p className="text-[10px] font-semibold uppercase text-slate-400">Lv</p>
                      <p
                        className="text-2xl font-bold leading-none text-white"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        6
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-cyan-300 uppercase tracking-wider">
                      Demo Profile
                    </p>
                    <h3
                      className="mt-1 text-xl font-bold text-white"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      Cyber Analyst
                    </h3>
                    <p className="mt-1 text-sm text-slate-300 tabular-nums">
                      <strong className="text-white">1,475</strong> / 2,000 XP
                    </p>
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-300 tabular-nums">
                      <Flame className="h-3.5 w-3.5" />
                      <span>11-day streak</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Achievement Badges Preview */}
              <div className="cyber-animated-border flex-1 rounded-3xl bg-[#070e1c] p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
                    <Award className="h-4 w-4 text-purple-300" />
                    Achievement Badges
                  </h3>
                  <span className="text-[11px] text-slate-400">Demo preview</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {DEMO_BADGES.map((badge) => (
                    <div
                      key={badge.title}
                      className={`rounded-2xl border p-3.5 ${badge.accent}`}
                    >
                      <Shield className="h-5 w-5 mb-2" />
                      <p className="text-xs font-bold text-white">{badge.title}</p>
                      <p className="mt-0.5 text-[11px] text-slate-300/80">{badge.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Center Column: Learning Path Progress + Mission Completion */}
            <div className="lg:col-span-4 flex flex-col gap-6">
              <div className="cyber-animated-border rounded-3xl bg-[#070e1c] p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
                    <Target className="h-4 w-4 text-cyan-300" />
                    Learning Progress
                  </h3>
                  <span className="text-[11px] text-slate-400">Demo</span>
                </div>

                <div className="space-y-4">
                  {DEMO_PATH_PROGRESS.map((item) => {
                    const meta = LEARNING_PATHS.find((p) => p.id === item.id);
                    if (!meta) return null;
                    return (
                      <div key={item.id}>
                        <div className="flex items-center justify-between text-xs mb-1.5 tabular-nums">
                          <span className="font-medium text-slate-200">{meta.title}</span>
                          <span className="font-semibold text-cyan-300">{item.pct}%</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[#13223b]">
                          <div
                            className={`h-full rounded-full bg-gradient-to-r ${item.color} origin-left`}
                            style={{ transform: `scaleX(${item.pct / 100})` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="cyber-animated-border flex-1 rounded-3xl bg-[#070e1c] p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-emerald-300" />
                    Mission Checklist
                  </h3>
                  <span className="text-[11px] text-slate-400">Sample</span>
                </div>
                <div className="space-y-3">
                  {DEMO_MISSIONS.map((mission) => (
                    <div
                      key={mission.title}
                      className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs ${
                        mission.done
                          ? 'border-emerald-500/30 bg-emerald-500/[0.06] text-slate-100'
                          : 'border-[#1c3255] bg-[#0b1424] text-slate-300'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <CheckCircle2
                          className={`h-4 w-4 shrink-0 ${
                            mission.done ? 'text-emerald-400' : 'text-slate-600'
                          }`}
                        />
                        <span className="truncate">{mission.title}</span>
                      </span>
                      <span className="font-bold text-cyan-300 tabular-nums shrink-0">
                        {mission.xp}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: Leaderboard Preview (Clearly Labeled Demo Data) */}
            <div className="lg:col-span-4">
              <div className="cyber-animated-border flex h-full flex-col justify-between rounded-3xl bg-[#070e1c] p-6">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
                      <Trophy className="h-4 w-4 text-amber-300" />
                      Arena Leaderboard
                    </h3>
                    <span className="rounded-md border border-amber-400/35 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-200">
                      Demo Data
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {topLeaderboard.map((student, idx) => {
                      const rankColor =
                        idx === 0
                          ? 'text-amber-300 bg-amber-500/15 border-amber-400/40'
                          : idx === 1
                            ? 'text-slate-200 bg-slate-400/15 border-slate-400/40'
                            : idx === 2
                              ? 'text-orange-300 bg-orange-500/15 border-orange-400/40'
                              : 'text-slate-400 bg-[#0b1424] border-[#1c3255]';

                      return (
                        <div
                          key={student.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[#1a2e4d] bg-[#0b1424] px-3.5 py-2.5"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-xs font-bold tabular-nums ${rankColor}`}
                            >
                              {idx < 3 ? <Medal className="h-3.5 w-3.5" /> : idx + 1}
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-white truncate">
                                {student.name}
                              </p>
                              <p className="text-[11px] text-slate-400 truncate">
                                @{student.handle} · {student.specialty}
                              </p>
                            </div>
                          </div>

                          <div className="text-right shrink-0 tabular-nums">
                            <p className="text-xs font-bold text-cyan-300">
                              {student.xp.toLocaleString()} XP
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {student.solvedCount} flags
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={onOpenDashboard}
                    className="cyber-glow-btn-primary inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-3 text-xs font-bold text-[#040812] cursor-pointer"
                  >
                    <span>My Dashboard</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={onOpenRooms}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#233d63] bg-[#0b1424] px-3 text-xs font-semibold text-slate-200 hover:border-cyan-400/50 hover:text-white transition-colors cursor-pointer"
                  >
                    Training Rooms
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
