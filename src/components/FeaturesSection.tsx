import { memo, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Cpu,
  Lock,
  RotateCcw,
  ShieldAlert,
  TerminalSquare,
  Zap,
} from 'lucide-react';
import type { Course } from '../types';

interface FeaturesSectionProps {
  courses: Course[];
  completedLabs: string[];
  solvedChallengesCount: number;
  completedTerminalCount: number;
  onOpenLab: (course: Course) => void;
  onOpenPractice: () => void;
  onOpenDashboard: () => void;
}

interface PreviewTask {
  id: string;
  title: string;
  command: string;
  xp: number;
  output: string[];
}

const PREVIEW_TASKS: PreviewTask[] = [
  {
    id: 'whoami',
    title: 'Confirm active operator session',
    command: 'whoami',
    xp: 25,
    output: ['cadet@cyberarena — clearance: DEFENDER_LVL_1'],
  },
  {
    id: 'ls',
    title: 'Inspect hidden mission files',
    command: 'ls -la',
    xp: 35,
    output: [
      'drwxr-x---  notes.txt',
      '-rw-------  .secret_flag',
      'drwxr-xr-x  pcaps/',
    ],
  },
  {
    id: 'ping',
    title: 'Probe simulated gateway node',
    command: 'ping 10.24.1.10',
    xp: 40,
    output: [
      'PING 10.24.1.10 (10.24.1.10): 56 data bytes',
      '64 bytes from 10.24.1.10: icmp_seq=1 ttl=64 time=1.2 ms (simulated)',
      'Status: REACHABLE — port scan unlocked',
    ],
  },
  {
    id: 'flag',
    title: 'Read the protected mission marker',
    command: 'cat .secret_flag',
    xp: 50,
    output: [
      'CYBERARENA{hands_on_beats_theory}',
      'Mission objective verified inside sandbox.',
    ],
  },
];

export const FeaturesSection = memo(function FeaturesSection({
  courses,
  completedLabs,
  solvedChallengesCount,
  completedTerminalCount,
  onOpenLab,
  onOpenPractice,
  onOpenDashboard,
}: FeaturesSectionProps) {
  const [completedIds, setCompletedIds] = useState<string[]>(['whoami']);
  const [terminalLines, setTerminalLines] = useState<
    Array<{ type: 'cmd' | 'out' | 'sys'; text: string }>
  >([
    { type: 'sys', text: 'CyberArena Sandbox — safe client-side simulation' },
    { type: 'cmd', text: 'whoami' },
    { type: 'out', text: 'cadet@cyberarena — clearance: DEFENDER_LVL_1' },
  ]);
  const [commandInput, setCommandInput] = useState('');
  const terminalEndRef = useRef<HTMLDivElement | null>(null);

  const totalPreviewXp = PREVIEW_TASKS.reduce(
    (sum, t) => sum + (completedIds.includes(t.id) ? t.xp : 0),
    0,
  );
  const maxPreviewXp = PREVIEW_TASKS.reduce((sum, t) => sum + t.xp, 0);
  const progressPct = Math.round((completedIds.length / PREVIEW_TASKS.length) * 100);

  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'auto', block: 'nearest' });
  }, [terminalLines]);

  const executeCommand = (rawCmd: string) => {
    const trimmed = rawCmd.trim();
    if (!trimmed) return;
    setCommandInput('');

    const matchedTask = PREVIEW_TASKS.find(
      (task) => task.command.toLowerCase() === trimmed.toLowerCase(),
    );

    if (trimmed.toLowerCase() === 'clear') {
      setTerminalLines([
        { type: 'sys', text: 'Terminal cleared. Try clicking a mission task or typing "help".' },
      ]);
      return;
    }

    let output: string[];
    if (matchedTask) {
      output = matchedTask.output;
    } else if (trimmed.toLowerCase() === 'help') {
      output = [
        'Safe preview commands: whoami, ls -la, ping 10.24.1.10, cat .secret_flag, clear',
      ];
    } else {
      output = [
        `Simulated shell: "${trimmed}" — try "help" or click a task on the left.`,
      ];
    }

    setTerminalLines((prev) => [
      ...prev,
      { type: 'cmd', text: trimmed },
      ...output.map((line) => ({ type: 'out' as const, text: line })),
    ]);

    if (matchedTask && !completedIds.includes(matchedTask.id)) {
      setCompletedIds((prev) => [...prev, matchedTask.id]);
    }
  };

  const resetPreview = () => {
    setCompletedIds([]);
    setTerminalLines([
      { type: 'sys', text: 'Preview reset. Run a task command to earn sandbox XP.' },
    ]);
  };

  const sampleCourse = courses[0];
  const sampleSolved = completedLabs.includes(sampleCourse.id);

  return (
    <section
      id="training-preview"
      className="cv-section border-b border-[var(--border-subtle)] bg-[var(--bg-primary)] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        {/* Heading */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[var(--accent)]">
              Interactive Training Preview
            </p>
            <h2
              className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)] text-balance"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Train Inside a Safe Browser Workspace
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[var(--text-secondary)]">
              Click any mission task below or type a command in the simulated terminal to see how CyberArena delivers instant feedback and XP.
            </p>
          </div>

          <button
            type="button"
            onClick={resetPreview}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors duration-150 self-start cursor-pointer"
          >
            <RotateCcw className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span>Reset preview</span>
          </button>
        </div>

        {/* Workspace Shell */}
        <div className="mt-10 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 sm:px-6 py-4">
            <div className="text-sm font-semibold text-[var(--text-primary)]">
              Sandbox Mission · Network Reconnaissance
            </div>

            <div className="flex items-center gap-4 tabular-nums">
              <div className="hidden sm:flex items-center gap-2">
                <span className="text-xs text-[var(--text-secondary)]">{progressPct}%</span>
                <div className="h-2 w-28 overflow-hidden rounded-full bg-[var(--bg-primary)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent)] transition-transform duration-200 origin-left"
                    style={{ transform: `scaleX(${progressPct / 100})` }}
                  />
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--badge-amber)]">
                <Zap className="h-4 w-4" aria-hidden="true" />
                {totalPreviewXp} / {maxPreviewXp} XP
              </span>
            </div>
          </div>

          {/* 3-Column Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)]">
            {/* Left: Mission Tasks */}
            <div className="lg:col-span-4 p-4 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Mission Tasks
                </h3>
                <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                  {completedIds.length}/{PREVIEW_TASKS.length} done
                </span>
              </div>

              <div className="space-y-2">
                {PREVIEW_TASKS.map((task, idx) => {
                  const done = completedIds.includes(task.id);
                  return (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => executeCommand(task.command)}
                      className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                        done
                          ? 'border-[var(--status-success)]/50 bg-[var(--status-success-soft)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-primary)] hover:border-[var(--accent)]'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 text-[var(--status-success)] shrink-0" aria-hidden="true" />
                      ) : (
                        <Circle className="mt-0.5 h-4 w-4 text-[var(--text-secondary)] shrink-0" aria-hidden="true" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-[var(--text-primary)]">
                            {idx + 1}. {task.title}
                          </span>
                          <span
                            className={`text-xs font-medium tabular-nums shrink-0 ${
                              done ? 'text-[var(--status-success)]' : 'text-[var(--badge-amber)]'
                            }`}
                          >
                            +{task.xp}
                          </span>
                        </div>
                        <code
                          className="mt-1 inline-block text-xs text-[var(--accent)]"
                          style={{ fontFamily: 'var(--font-mono)' }}
                        >
                          $ {task.command}
                        </code>
                      </div>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={onOpenPractice}
                className="mt-4 inline-flex min-h-[40px] items-center gap-2 text-sm font-medium text-[var(--accent)] underline decoration-[var(--accent)]/40 underline-offset-4 hover:decoration-[var(--accent)] transition-colors duration-150 cursor-pointer"
              >
                <span>Open Practice Arena</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Center: Simulated Terminal (instant output, zero typing animation) */}
            <div className="lg:col-span-5 flex flex-col bg-[var(--bg-primary)]">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3 text-xs text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-2 text-[var(--text-primary)]" style={{ fontFamily: 'var(--font-mono)' }}>
                  <TerminalSquare className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                  cadet@arena:~$
                </span>
                <span className="text-[var(--status-success)]">Simulated Sandbox</span>
              </div>

              <div
                tabIndex={0}
                role="region"
                aria-label="Preview terminal output"
                className="flex-1 space-y-2 overflow-y-auto p-4 text-xs sm:text-sm leading-relaxed min-h-[240px] max-h-[320px] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent)]"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {terminalLines.map((line, idx) => (
                  <div
                    key={`${line.type}-${idx}`}
                    className={
                      line.type === 'cmd'
                        ? 'text-[var(--accent)] font-medium pt-1'
                        : line.type === 'sys'
                          ? 'text-[var(--text-secondary)]'
                          : 'text-[var(--text-primary)] pl-3'
                    }
                  >
                    {line.type === 'cmd' ? `cadet@arena:~$ ${line.text}` : line.text}
                  </div>
                ))}
                <div ref={terminalEndRef} />
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  executeCommand(commandInput);
                }}
                className="flex items-center gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-3"
              >
                <span className="text-xs font-semibold text-[var(--accent)] shrink-0" style={{ fontFamily: 'var(--font-mono)' }}>
                  &gt;
                </span>
                <input
                  type="text"
                  value={commandInput}
                  onChange={(e) => setCommandInput(e.target.value)}
                  placeholder='Type a command (try "help")...'
                  aria-label="Simulated terminal command input"
                  className="min-h-[40px] min-w-0 flex-1 bg-transparent text-xs sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
                  style={{ fontFamily: 'var(--font-mono)' }}
                />
                <button
                  type="submit"
                  className="min-h-[40px] rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-text)] hover:bg-[var(--accent-hover)] transition-colors duration-150 cursor-pointer shrink-0"
                >
                  Run
                </button>
              </form>
            </div>

            {/* Right: Snapshot Panel */}
            <div className="lg:col-span-3 flex flex-col justify-between p-4 sm:p-6">
              <div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-4">
                  Host Snapshot
                </h3>

                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2">
                    <span className="inline-flex items-center gap-2 text-[var(--text-primary)]">
                      <Lock className="h-3.5 w-3.5 text-[var(--status-success)]" aria-hidden="true" />
                      22/tcp SSH
                    </span>
                    <span className="font-medium text-[var(--status-success)]">OK</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2">
                    <span className="inline-flex items-center gap-2 text-[var(--text-primary)]">
                      <ShieldAlert className="h-3.5 w-3.5 text-[var(--status-error)]" aria-hidden="true" />
                      23/tcp Telnet
                    </span>
                    <span className="font-medium text-[var(--status-error)]">Risk</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2">
                    <span className="inline-flex items-center gap-2 text-[var(--text-primary)]">
                      <Cpu className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                      443/tcp HTTPS
                    </span>
                    <span className="font-medium text-[var(--accent)]">TLS</span>
                  </div>
                </div>

                <div className="mt-6 border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--text-secondary)]">
                  <p className="font-medium text-[var(--text-primary)]">Session progress</p>
                  <p className="mt-1 tabular-nums">
                    {solvedChallengesCount} CTF flags · {completedTerminalCount} shell missions
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-2">
                <button
                  type="button"
                  onClick={() => onOpenLab(sampleCourse)}
                  className="inline-flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-text)] hover:bg-[var(--accent-hover)] transition-colors duration-150 cursor-pointer"
                >
                  <span>{sampleSolved ? 'Review Port Scan Lab' : 'Launch Port Scan Lab'}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onOpenDashboard}
                  className="inline-flex w-full min-h-[40px] items-center justify-center text-xs font-medium text-[var(--accent)] underline decoration-[var(--accent)]/40 underline-offset-4 hover:decoration-[var(--accent)] transition-colors duration-150 cursor-pointer"
                >
                  View Student Dashboard
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});
