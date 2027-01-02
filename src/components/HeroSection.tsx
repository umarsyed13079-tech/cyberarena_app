import { memo } from 'react';
import {
  ArrowRight,
  Flame,
  Flag,
  Globe,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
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

export const HeroSection = memo(function HeroSection({
  totalXp,
  levelInfo,
  streak,
  solvedChallengesCount,
  onStartLearning,
  onExploreWorld,
}: HeroSectionProps) {
  return (
    <section
      id="home"
      className="border-b border-[var(--border-subtle)] bg-[var(--bg-primary)] py-16 sm:py-24"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Primary message */}
          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-2 text-sm font-medium text-[var(--accent)]">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Safe, authorized browser learning sandbox</span>
            </p>

            <h1
              className="mt-4 text-balance font-bold tracking-tight text-[var(--text-primary)]"
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(2.25rem, 4.8vw, 3.75rem)',
                lineHeight: 1.08,
              }}
            >
              Learn Cybersecurity Hands-On.
            </h1>

            <p className="mt-6 max-w-xl text-base sm:text-lg leading-relaxed text-[var(--text-secondary)]">
              Free browser-based labs, guided paths, CTF challenges, and progress tracking — no local VM setup required.
            </p>

            {/* Single Primary CTA + quiet text link */}
            <div className="mt-8 flex flex-wrap items-center gap-6">
              <button
                type="button"
                onClick={onStartLearning}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-[var(--accent-text)] hover:bg-[var(--accent-hover)] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-primary)]"
              >
                <span>Start learning</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onExploreWorld}
                className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-[var(--accent)] underline decoration-[var(--accent)]/40 underline-offset-4 hover:decoration-[var(--accent)] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <Globe className="h-4 w-4" aria-hidden="true" />
                <span>Explore 3D world</span>
              </button>
            </div>
          </div>

          {/* Static overview card */}
          <div className="lg:col-span-5">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Platform Snapshot
              </p>

              <div className="mt-6 grid grid-cols-2 gap-6">
                <div>
                  <p
                    className="text-3xl font-bold text-[var(--text-primary)] tabular-nums"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {LEARNING_PATHS.length}
                  </p>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">Learning Paths</p>
                </div>
                <div>
                  <p
                    className="text-3xl font-bold text-[var(--text-primary)] tabular-nums"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {TRAINING_ROOMS.length}
                  </p>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">Training Rooms</p>
                </div>
                <div>
                  <p
                    className="text-3xl font-bold text-[var(--text-primary)] tabular-nums"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {CTF_ARENA_CHALLENGES.length}
                  </p>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">CTF Challenges</p>
                </div>
                <div>
                  <p
                    className="text-3xl font-bold text-[var(--text-primary)] tabular-nums"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Lv {levelInfo.level}
                  </p>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">Your Level</p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-[var(--border-subtle)] pt-6 text-sm text-[var(--text-secondary)] tabular-nums">
                <span className="inline-flex items-center gap-2 text-[var(--text-primary)] font-medium">
                  <Trophy className="h-4 w-4 text-[var(--badge-amber)]" aria-hidden="true" />
                  {totalXp} XP
                </span>
                <span className="inline-flex items-center gap-2 text-[var(--badge-amber)] font-medium">
                  <Flame className="h-4 w-4" aria-hidden="true" />
                  {streak}-day streak
                </span>
                <span className="inline-flex items-center gap-2">
                  <Flag className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                  {solvedChallengesCount} solved
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});
