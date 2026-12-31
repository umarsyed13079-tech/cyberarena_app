import { memo } from 'react';
import { ArrowRight, Award, BookOpen, TerminalSquare } from 'lucide-react';
import { CyberCard3D } from './CyberCard3D';

interface AboutSectionProps {
  onStartLearning: () => void;
}

const STAGES = [
  {
    number: '01',
    label: 'LEARN',
    title: 'Master the Fundamentals',
    description:
      'Understand core cybersecurity concepts through clear, bite-sized guided lessons covering networks, Linux, Python, and web defense.',
    Icon: BookOpen,
    accent: 'text-cyan-300',
    glow: 'rgba(34, 211, 238, 0.25)',
    pedestal:
      'from-cyan-500/25 via-blue-500/15 to-transparent border-cyan-400/45 shadow-[0_0_32px_-8px_rgba(34,211,238,0.6)]',
    ring: 'border-cyan-400/40',
  },
  {
    number: '02',
    label: 'PRACTICE',
    title: 'Run Safe Interactive Labs',
    description:
      'Complete interactive missions and terminal drills inside controlled browser sandboxes—zero risky setup or local VM headaches.',
    Icon: TerminalSquare,
    accent: 'text-blue-300',
    glow: 'rgba(59, 130, 246, 0.28)',
    pedestal:
      'from-blue-500/25 via-indigo-500/15 to-transparent border-blue-400/45 shadow-[0_0_32px_-8px_rgba(59,130,246,0.6)]',
    ring: 'border-blue-400/40',
  },
  {
    number: '03',
    label: 'MASTER',
    title: 'Level Up & Earn Badges',
    description:
      'Earn XP for every solved task, maintain daily streaks, unlock defender achievements, and climb the training arena ranks.',
    Icon: Award,
    accent: 'text-purple-300',
    glow: 'rgba(139, 92, 246, 0.3)',
    pedestal:
      'from-purple-500/25 via-fuchsia-500/15 to-transparent border-purple-400/45 shadow-[0_0_32px_-8px_rgba(139,92,246,0.6)]',
    ring: 'border-purple-400/40',
  },
];

export const AboutSection = memo(function AboutSection({ onStartLearning }: AboutSectionProps) {
  return (
    <section
      id="about"
      className="cv-section relative overflow-hidden bg-[#0b1424] py-24 sm:py-28 border-b border-cyan-500/15"
    >
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute left-1/2 top-0 h-72 w-[42rem] -translate-x-1/2 rounded-full bg-blue-600/10 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p
            className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            How CyberArena Works
          </p>
          <h2
            className="mt-3 text-3xl sm:text-5xl font-bold tracking-tight text-white text-balance"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            From First Command to <span className="cyber-shimmer-text">Cyber Defender</span>
          </h2>
          <p className="mt-4 text-base sm:text-lg leading-relaxed text-slate-300">
            Three connected training stages built to turn curiosity into repeatable security skill.
          </p>
        </div>

        {/* Three visual stages connected by animated glowing lines */}
        <div className="relative mt-16">
          {/* Desktop Animated Glowing Connector Line */}
          <svg
            aria-hidden="true"
            className="pointer-events-none hidden lg:block absolute top-14 left-[15%] right-[15%] h-12 w-[70%] z-0"
            viewBox="0 0 800 40"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="stage-line-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.85" />
                <stop offset="50%" stopColor="#3b82f6" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.85" />
              </linearGradient>
            </defs>
            <path
              d="M 10 20 L 790 20"
              stroke="rgba(34, 211, 238, 0.16)"
              strokeWidth="2"
              fill="none"
            />
            <path
              d="M 10 20 L 790 20"
              stroke="url(#stage-line-grad)"
              strokeWidth="2.5"
              strokeLinecap="round"
              fill="none"
              className="cyber-data-flow"
            />
          </svg>

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-7 lg:gap-8">
            {STAGES.map((stage) => {
              const Icon = stage.Icon;
              return (
                <CyberCard3D
                  key={stage.number}
                  maxTilt={6}
                  glowColor={stage.glow}
                  className="cyber-animated-border flex flex-col items-center text-center rounded-3xl bg-[#070e1c] p-8 sm:p-9 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.8)]"
                >
                  {/* 3D-feel Icon Pedestal */}
                  <div className="relative mb-6">
                    <div
                      className={`flex h-20 w-20 items-center justify-center rounded-2xl border bg-gradient-to-br ${stage.pedestal} transition-transform duration-300`}
                    >
                      <Icon className={`h-9 w-9 ${stage.accent}`} strokeWidth={1.75} />
                    </div>
                    <span
                      className={`pointer-events-none absolute -inset-2 rounded-3xl border ${stage.ring} opacity-40`}
                      aria-hidden="true"
                    />
                  </div>

                  <p
                    className={`text-xs font-bold tracking-[0.22em] ${stage.accent}`}
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {stage.number} — {stage.label}
                  </p>

                  <h3
                    className="mt-3 text-2xl font-bold tracking-tight text-white"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {stage.title}
                  </h3>

                  <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-slate-300">
                    {stage.description}
                  </p>
                </CyberCard3D>
              );
            })}
          </div>
        </div>

        <div className="mt-14 text-center">
          <button
            type="button"
            onClick={onStartLearning}
            className="cyber-glow-btn-primary inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-500 px-8 py-3 text-sm font-bold uppercase tracking-[0.08em] text-[#040812] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            <span>Start Your Journey</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
});
