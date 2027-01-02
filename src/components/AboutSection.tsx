import { memo } from 'react';
import { ArrowRight, Award, BookOpen, Lock, ShieldCheck, TerminalSquare } from 'lucide-react';

interface AboutSectionProps {
  onStartLearning: () => void;
}

const STAGES = [
  {
    number: '01',
    label: 'Learn',
    title: 'Master the Fundamentals',
    description:
      'Understand core cybersecurity concepts through clear, bite-sized guided lessons covering networks, Linux, Python, and web defense.',
    Icon: BookOpen,
  },
  {
    number: '02',
    label: 'Practice',
    title: 'Run Safe Interactive Labs',
    description:
      'Complete interactive missions and terminal drills inside controlled browser sandboxes — zero risky setup or local VM headaches.',
    Icon: TerminalSquare,
  },
  {
    number: '03',
    label: 'Defend',
    title: 'Level Up & Earn Badges',
    description:
      'Earn XP for every solved task, maintain daily streaks, unlock defender badges, and climb the training arena ranks.',
    Icon: Award,
  },
];

export const AboutSection = memo(function AboutSection({ onStartLearning }: AboutSectionProps) {
  return (
    <section
      id="about"
      className="cv-section border-b border-[var(--border-subtle)] bg-[var(--bg-primary)] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-medium text-[var(--accent)]">
            How CyberArena Works
          </p>
          <h2
            className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)] text-balance"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            From First Command to Cyber Defender
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[var(--text-secondary)]">
            Three connected training stages built to turn curiosity into repeatable security skill.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {STAGES.map((stage) => {
            const Icon = stage.Icon;
            return (
              <div
                key={stage.number}
                className="flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 sm:p-8"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]">
                  <Icon className="h-6 w-6 text-[var(--accent)]" strokeWidth={1.75} aria-hidden="true" />
                </div>

                <p className="mt-6 text-xs font-medium text-[var(--text-secondary)]">
                  {stage.number} · {stage.label}
                </p>

                <h3
                  className="mt-2 text-xl font-bold tracking-tight text-[var(--text-primary)]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {stage.title}
                </h3>

                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {stage.description}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-12 text-center">
          <button
            type="button"
            onClick={onStartLearning}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-[var(--accent-text)] hover:bg-[var(--accent-hover)] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <span>Start your journey</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Trust: About & Privacy */}
        <div className="mt-16 grid grid-cols-1 lg:grid-cols-2 gap-6 border-t border-[var(--border-subtle)] pt-12">
          <article className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 sm:p-8">
            <div className="inline-flex items-center gap-2 text-sm font-medium text-[var(--accent)]">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>About CyberArena</span>
            </div>
            <h3
              className="mt-2 text-xl font-bold text-[var(--text-primary)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Safe, Education-First Cybersecurity Practice
            </h3>
            <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
              CyberArena is a beginner-friendly educational platform designed for authorized,
              browser-based learning. All terminal exercises, HTTP snapshots, and CTF challenges
              run inside isolated simulations so learners can practice defensive fundamentals
              without scanning real systems or installing local virtual machines.
            </p>
            <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[var(--border-subtle)] pt-4 text-xs">
              <div>
                <dt className="text-[var(--text-secondary)]">Operator</dt>
                <dd className="mt-1 font-medium text-[var(--text-primary)]">[Organization / Founder Name]</dd>
              </div>
              <div>
                <dt className="text-[var(--text-secondary)]">Contact</dt>
                <dd className="mt-1 font-medium text-[var(--text-primary)]">[Contact Email]</dd>
              </div>
            </dl>
          </article>

          <article
            id="privacy"
            className="scroll-mt-20 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 sm:p-8"
          >
            <div className="inline-flex items-center gap-2 text-sm font-medium text-[var(--accent)]">
              <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Privacy &amp; Data</span>
            </div>
            <h3
              className="mt-2 text-xl font-bold text-[var(--text-primary)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Respectful Progress Storage &amp; Opt-In Analytics
            </h3>
            <ul className="mt-4 space-y-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              <li>
                Guest progress is stored locally in your browser. Signed-in accounts sync course
                progress securely through protected account storage when configured.
              </li>
              <li>
                Optional product analytics only run after you explicitly grant consent, with no
                session recording and respect for Do Not Track / Global Privacy Control signals.
              </li>
              <li>
                You can update your analytics preference at any time from the footer or reset your
                local progress from the dashboard.
              </li>
            </ul>
            <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[var(--border-subtle)] pt-4 text-xs">
              <div>
                <dt className="text-[var(--text-secondary)]">Jurisdiction</dt>
                <dd className="mt-1 font-medium text-[var(--text-primary)]">[Jurisdiction / Location]</dd>
              </div>
              <div>
                <dt className="text-[var(--text-secondary)]">Policy Updated</dt>
                <dd className="mt-1 font-medium text-[var(--text-primary)]">[Last Updated Date]</dd>
              </div>
            </dl>
          </article>
        </div>
      </div>
    </section>
  );
});
