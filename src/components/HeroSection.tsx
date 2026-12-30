import { Suspense, lazy, useEffect, useRef } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Flame,
  Flag,
  Globe,
  Play,
  Trophy,
} from 'lucide-react';

const CyberWorldCanvas = lazy(() =>
  import('./CyberWorldCanvas').then((m) => ({ default: m.CyberWorldCanvas })),
);
import { CTF_ARENA_CHALLENGES } from '../data/ctfArenaData';
import { LEARNING_PATHS, TRAINING_ROOMS } from '../data/roomsData';
import type { LevelInfo } from '../types';

interface HeroSectionProps {
  totalXp: number;
  levelInfo: LevelInfo;
  streak: number;
  solvedChallengesCount: number;
  onStartLearning: () => void;
  onExploreWorld: () => void;
}

const DIGITAL_RAIN_STREAKS = [
  { left: '6%', height: 110, delay: '0s', duration: '9s', color: 'from-transparent via-cyan-400/35 to-transparent' },
  { left: '16%', height: 140, delay: '2.1s', duration: '11s', color: 'from-transparent via-blue-400/30 to-transparent' },
  { left: '28%', height: 95, delay: '4.5s', duration: '8.5s', color: 'from-transparent via-cyan-300/25 to-transparent' },
  { left: '42%', height: 130, delay: '1.2s', duration: '12s', color: 'from-transparent via-purple-400/25 to-transparent' },
  { left: '58%', height: 105, delay: '3.4s', duration: '10s', color: 'from-transparent via-cyan-400/25 to-transparent' },
  { left: '72%', height: 150, delay: '0.8s', duration: '11.5s', color: 'from-transparent via-blue-400/30 to-transparent' },
  { left: '84%', height: 120, delay: '2.8s', duration: '9.5s', color: 'from-transparent via-purple-400/28 to-transparent' },
  { left: '93%', height: 100, delay: '5s', duration: '10.8s', color: 'from-transparent via-cyan-400/30 to-transparent' },
];

export function HeroSection({
  totalXp,
  levelInfo,
  streak,
  solvedChallengesCount,
  onStartLearning,
  onExploreWorld,
}: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const scrollProgressRef = useRef(0);

  useEffect(() => {
    const updateScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = Math.max(rect.height, 1);
      const progress = Math.min(1, Math.max(0, -rect.top / total));
      scrollProgressRef.current = progress;
    };
    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    return () => window.removeEventListener('scroll', updateScroll);
  }, []);

  const handleScrollDown = () => {
    const target = document.getElementById('courses');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      ref={sectionRef}
      id="home"
      className="relative flex min-h-[calc(100vh-4rem)] items-center overflow-hidden bg-[#060b16] border-b border-cyan-500/15"
    >
      {/* Background atmospheric layers (no backdrop-blur over WebGL canvas) */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {/* Radial atmospheric lighting */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_72%_45%,rgba(34,211,238,0.14),transparent_68%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_55%_50%_at_18%_28%,rgba(59,130,246,0.13),transparent_65%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_45%_40%_at_80%_80%,rgba(139,92,246,0.12),transparent_70%)]" />

        {/* Subtle CSS perspective floor grid */}
        <div
          className="absolute inset-x-0 bottom-0 h-[42%]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(34, 211, 238, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(59, 130, 246, 0.08) 1px, transparent 1px)',
            backgroundSize: '56px 38px',
            transform: 'perspective(520px) rotateX(62deg)',
            transformOrigin: 'bottom center',
            maskImage: 'linear-gradient(to top, rgba(0,0,0,0.65), transparent 95%)',
            WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,0.65), transparent 95%)',
          }}
        />

        {/* Subtle vertical digital rain streaks */}
        <div className="absolute inset-0 overflow-hidden opacity-60">
          {DIGITAL_RAIN_STREAKS.map((streakItem) => (
            <span
              key={streakItem.left}
              className={`cyber-rain-streak absolute top-0 w-px bg-gradient-to-b ${streakItem.color}`}
              style={{
                left: streakItem.left,
                height: `${streakItem.height}px`,
                animationDelay: streakItem.delay,
                animationDuration: streakItem.duration,
              }}
            />
          ))}
        </div>
      </div>

      {/* Interactive 3D Holographic Globe & Floating Cyber Icons (lazy-loaded so Three.js never blocks first paint) */}
      <Suspense fallback={null}>
        <CyberWorldCanvas
          scrollProgressRef={scrollProgressRef}
          className="opacity-95"
        />
      </Suspense>

      {/* Directional readability scrims (pure rgba, zero backdrop-blur) */}
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
        style={{
          background:
            'linear-gradient(90deg, rgba(6,11,22,0.92) 0%, rgba(6,11,22,0.78) 42%, rgba(6,11,22,0.22) 72%, rgba(6,11,22,0.12) 100%)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#060b16] via-[#060b16]/65 to-transparent"
        aria-hidden="true"
      />

      {/* Foreground Cinematic Content */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-5 sm:px-8 pt-14 pb-20 lg:pt-20 lg:pb-24">
        <div className="max-w-2xl cyber-stage-in">
          {/* Status Indicator explicitly requested */}
          <div className="inline-flex items-center gap-2.5 rounded-full border border-emerald-400/35 bg-[#0b1424]/90 px-3.5 py-1.5 shadow-[0_0_24px_-8px_rgba(16,185,129,0.5)]">
            <span className="relative flex h-2 w-2">
              <span className="cyber-pulse-ring absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            <span
              className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-300"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              CYBER TRAINING SYSTEM ONLINE
            </span>
          </div>

          <h1
            className="mt-6 text-balance font-extrabold tracking-tight text-white uppercase"
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(2.5rem, 5.4vw, 4.45rem)',
              lineHeight: 1.03,
            }}
          >
            THE FUTURE OF{' '}
            <span className="cyber-shimmer-text">CYBERSECURITY</span>{' '}
            STARTS HERE.
          </h1>

          <p className="mt-6 max-w-xl text-base sm:text-lg leading-relaxed text-slate-300">
            Free browser-based cybersecurity training with guided paths, safe interactive labs,
            CTF challenges, and progress tracking — no local VM setup required.
          </p>

          {/* Primary Cinematic Action Buttons */}
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onExploreWorld}
              className="cyber-glow-btn-primary inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-500 px-7 py-3 text-sm font-bold uppercase tracking-[0.08em] text-[#040812] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#060b16]"
            >
              <Globe className="h-4 w-4" />
              <span>EXPLORE CYBERARENA</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onStartLearning}
              className="cyber-glow-btn-secondary inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-xl border border-cyan-400/40 px-7 py-3 text-sm font-semibold uppercase tracking-[0.08em] text-slate-100 hover:text-white hover:border-cyan-300/80 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <Play className="h-4 w-4 text-cyan-300" />
              <span>START LEARNING</span>
            </button>
          </div>

          {/* Real curriculum scope + local session progress (no fake stats) */}
          <div className="mt-12 grid grid-cols-2 sm:grid-cols-4 gap-5 border-t border-cyan-500/20 pt-7">
            <div>
              <p
                className="text-2xl sm:text-3xl font-bold text-white tabular-nums"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {LEARNING_PATHS.length}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-400">Learning Paths</p>
            </div>
            <div>
              <p
                className="text-2xl sm:text-3xl font-bold text-cyan-300 tabular-nums"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {TRAINING_ROOMS.length}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-400">Training Rooms</p>
            </div>
            <div>
              <p
                className="text-2xl sm:text-3xl font-bold text-blue-400 tabular-nums"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {CTF_ARENA_CHALLENGES.length}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-400">CTF Challenges</p>
            </div>
            <div>
              <p
                className="text-2xl sm:text-3xl font-bold text-purple-300 tabular-nums"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Lv {levelInfo.level}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-400 tabular-nums flex items-center gap-2">
                <span className="inline-flex items-center gap-1">
                  <Trophy className="h-3 w-3 text-cyan-300" />
                  {totalXp} XP
                </span>
                <span className="inline-flex items-center gap-1">
                  <Flame className="h-3 w-3 text-amber-400" />
                  {streak}d
                </span>
                <span className="hidden sm:inline-flex items-center gap-1">
                  <Flag className="h-3 w-3 text-purple-300" />
                  {solvedChallengesCount}
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Subtle Scroll Cue */}
      <button
        type="button"
        onClick={handleScrollDown}
        aria-label="Scroll to Learning Paths"
        className="cyber-cue-bounce absolute bottom-5 left-1/2 z-10 -translate-x-1/2 flex flex-col items-center gap-1 text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
      >
        <span
          className="text-[10px] uppercase tracking-[0.22em]"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          Scroll
        </span>
        <ChevronDown className="h-4 w-4" />
      </button>
    </section>
  );
}
