import { memo, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Cpu,
  Lock,
  RotateCcw,
  ShieldAlert,
  Sparkles,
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
      '✔ Mission objective verified inside sandbox!',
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
  const [xpBurst, setXpBurst] = useState<{ id: number; amount: number } | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [terminalLines, setTerminalLines] = useState<
    Array<{ type: 'cmd' | 'out' | 'sys'; text: string }>
  >([
    { type: 'sys', text: 'CyberArena Sandbox v2.4 — safe client-side simulation' },
    { type: 'cmd', text: 'whoami' },
    { type: 'out', text: 'cadet@cyberarena — clearance: DEFENDER_LVL_1' },
  ]);
  const [commandInput, setCommandInput] = useState('');
  const terminalEndRef = useRef<HTMLDivElement | null>(null);
  const burstCounterRef = useRef(0);

  const totalPreviewXp = PREVIEW_TASKS.reduce(
    (sum, t) => sum + (completedIds.includes(t.id) ? t.xp : 0),
    0,
  );
  const maxPreviewXp = PREVIEW_TASKS.reduce((sum, t) => sum + t.xp, 0);
  const progressPct = Math.round((completedIds.length / PREVIEW_TASKS.length) * 100);

  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [terminalLines]);

  const executeCommand = (rawCmd: string) => {
    const trimmed = rawCmd.trim();
    if (!trimmed || isTyping) return;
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

    setTerminalLines((prev) => [...prev, { type: 'cmd', text: trimmed }]);
    setIsTyping(true);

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

    window.setTimeout(() => {
      setTerminalLines((prev) => [
        ...prev,
        ...output.map((line) => ({ type: 'out' as const, text: line })),
      ]);
      setIsTyping(false);

      if (matchedTask && !completedIds.includes(matchedTask.id)) {
        setCompletedIds((prev) => [...prev, matchedTask.id]);
        burstCounterRef.current += 1;
        setXpBurst({ id: burstCounterRef.current, amount: matchedTask.xp });
        window.setTimeout(() => setXpBurst(null), 1400);
      }
    }, 260);
  };

  const resetPreview = () => {
    setCompletedIds([]);
    setXpBurst(null);
    setTerminalLines([
      { type: 'sys', text: 'Preview reset. Run a task command to earn sandbox XP.' },
    ]);
  };

  const sampleCourse = courses[0];
  const sampleSolved = completedLabs.includes(sampleCourse.id);

  return (
    <section
      id="training-preview"
      className="cv-section relative overflow-hidden bg-[#060b16] py-24 sm:py-28 border-b border-cyan-500/15"
    >
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute right-0 top-1/4 h-[26rem] w-[26rem] rounded-full bg-blue-600/12 blur-3xl" />
        <div className="absolute left-10 bottom-10 h-80 w-80 rounded-full bg-cyan-500/10 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        {/* Heading */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p
              className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              Interactive Training Preview
            </p>
            <h2
              className="mt-3 text-3xl sm:text-5xl font-bold tracking-tight text-white text-balance"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Train Inside a Live <span className="cyber-shimmer-text">Cyber Workspace</span>
            </h2>
            <p className="mt-4 text-base sm:text-lg leading-relaxed text-slate-300">
              Click any mission task below or type a safe command in the simulated terminal to
              experience how CyberArena rewards every action with instant feedback and XP.
            </p>
          </div>

          <button
            type="button"
            onClick={resetPreview}
            className="inline-flex items-center gap-2 rounded-xl border border-[#1d3356] bg-[#0b1424] px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-cyan-400/50 hover:text-white transition-colors self-start cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5 text-cyan-300" />
            <span>Reset Preview</span>
          </button>
        </div>

        {/* Interactive Training Interface Shell */}
        <div className="mt-12 cyber-animated-border overflow-hidden rounded-3xl bg-[#091222] shadow-[0_32px_80px_-28px_rgba(0,0,0,0.9)]">
          {/* Workspace Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-cyan-500/20 bg-[#070d1a] px-5 sm:px-7 py-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500/75" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400/75" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
              </div>
              <span
                className="text-xs font-semibold text-slate-200"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                MISSION: NET-01 // SANDBOX RECONNAISSANCE
              </span>
            </div>

            <div className="flex items-center gap-5">
              {/* Progress Bar */}
              <div className="hidden sm:flex items-center gap-3">
                <span className="text-xs text-slate-400 tabular-nums">{progressPct}%</span>
                <div className="h-2 w-32 overflow-hidden rounded-full bg-[#13223b]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500 transition-transform duration-500 ease-out origin-left"
                    style={{ transform: `scaleX(${Math.max(progressPct / 100, 0.03)})` }}
                  />
                </div>
              </div>

              {/* Animated XP Counter */}
              <div className="relative flex items-center gap-2 rounded-lg border border-cyan-400/35 bg-cyan-500/10 px-3 py-1.5 tabular-nums">
                <Zap className="h-3.5 w-3.5 text-cyan-300" />
                <span className="text-xs font-bold text-white">
                  {totalPreviewXp} / {maxPreviewXp} XP
                </span>
                {xpBurst && (
                  <span
                    key={xpBurst.id}
                    className="cyber-xp-burst pointer-events-none absolute -top-2 right-0 text-xs font-bold text-emerald-300"
                  >
                    +{xpBurst.amount} XP
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* 3-Column Training Preview Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-cyan-500/15">
            {/* Left: Mission Tasks Panel */}
            <div className="lg:col-span-4 p-5 sm:p-6 bg-[#08101e]">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                  Mission Tasks
                </h3>
                <span className="text-xs text-cyan-300 font-medium tabular-nums">
                  {completedIds.length}/{PREVIEW_TASKS.length} done
                </span>
              </div>

              <div className="space-y-2.5">
                {PREVIEW_TASKS.map((task, idx) => {
                  const done = completedIds.includes(task.id);
                  return (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => executeCommand(task.command)}
                      className={`group flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                        done
                          ? 'border-emerald-500/40 bg-emerald-500/[0.07]'
                          : 'border-[#1c3255] bg-[#0b1424] hover:border-cyan-400/55 hover:bg-[#0f1c34]'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-400 shrink-0" />
                      ) : (
                        <Circle className="mt-0.5 h-4 w-4 text-slate-500 group-hover:text-cyan-300 shrink-0" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-100">
                            {idx + 1}. {task.title}
                          </span>
                          <span
                            className={`text-[11px] font-semibold tabular-nums shrink-0 ${
                              done ? 'text-emerald-300' : 'text-cyan-300'
                            }`}
                          >
                            +{task.xp}
                          </span>
                        </div>
                        <p
                          className="mt-1.5 inline-block rounded bg-[#060b16] px-2 py-0.5 text-[11px] text-cyan-200 border border-[#1a2e4d]"
                          style={{ fontFamily: 'var(--font-mono)' }}
                        >
                          $ {task.command}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={onOpenPractice}
                className="mt-5 inline-flex w-full min-h-[42px] items-center justify-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/10 px-4 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20 hover:text-white transition-colors cursor-pointer"
              >
                <span>Open Full Practice Arena</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Center: Interactive Simulated Terminal */}
            <div className="lg:col-span-5 flex flex-col bg-[#040812]">
              <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-3 text-xs text-slate-400">
                <span
                  className="inline-flex items-center gap-2 text-slate-200"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  <TerminalSquare className="h-3.5 w-3.5 text-cyan-300" />
                  cadet@arena:~$
                </span>
                <span className="text-[11px] text-emerald-300">Simulated Sandbox</span>
              </div>

              <div
                className="flex-1 space-y-2 overflow-y-auto p-5 text-xs sm:text-[13px] leading-relaxed min-h-[250px] max-h-[320px]"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {terminalLines.map((line, idx) => (
                  <div
                    key={`${line.type}-${idx}`}
                    className={
                      line.type === 'cmd'
                        ? 'text-cyan-300 font-medium pt-1'
                        : line.type === 'sys'
                          ? 'text-slate-500 italic'
                          : 'text-slate-200 pl-3 border-l border-cyan-500/30'
                    }
                  >
                    {line.type === 'cmd' ? `cadet@arena:~$ ${line.text}` : line.text}
                  </div>
                ))}
                {isTyping && (
                  <p className="text-sky-300 animate-pulse pl-3">Executing safe command...</p>
                )}
                <div ref={terminalEndRef} />
              </div>

              {/* Command Input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  executeCommand(commandInput);
                }}
                className="flex items-center gap-2 border-t border-cyan-500/20 bg-[#070d1a] px-4 py-3"
              >
                <span
                  className="text-xs font-bold text-cyan-400 shrink-0"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  &gt;
                </span>
                <input
                  type="text"
                  value={commandInput}
                  onChange={(e) => setCommandInput(e.target.value)}
                  placeholder='Type a command (try "help")...'
                  aria-label="Simulated terminal command input"
                  className="w-full bg-transparent text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none"
                  style={{ fontFamily: 'var(--font-mono)' }}
                />
                <button
                  type="submit"
                  className="rounded-lg bg-cyan-400 px-3 py-1.5 text-xs font-bold text-[#040812] hover:bg-cyan-300 transition-colors cursor-pointer shrink-0"
                >
                  Run
                </button>
              </form>
            </div>

            {/* Right: Challenge Visualization Panel */}
            <div className="lg:col-span-3 flex flex-col justify-between p-5 sm:p-6 bg-[#08101e]">
              <div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
                  Threat Snapshot
                </h3>

                {/* Stylized Network Security Diagram */}
                <div className="rounded-2xl border border-[#1d3356] bg-[#060b16] p-4">
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mb-3">
                    <span style={{ fontFamily: 'var(--font-mono)' }}>10.24.18.42</span>
                    <span className="text-cyan-300 font-semibold">Simulated</span>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2">
                      <span className="inline-flex items-center gap-2 text-emerald-200 font-medium">
                        <Lock className="h-3.5 w-3.5" />
                        22/tcp SSH
                      </span>
                      <span className="text-[10px] font-semibold text-emerald-300">OK</span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2">
                      <span className="inline-flex items-center gap-2 text-rose-200 font-medium">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        23/tcp Telnet
                      </span>
                      <span className="text-[10px] font-semibold text-rose-300">RISK</span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-2">
                      <span className="inline-flex items-center gap-2 text-cyan-200 font-medium">
                        <Cpu className="h-3.5 w-3.5" />
                        443/tcp HTTPS
                      </span>
                      <span className="text-[10px] font-semibold text-cyan-300">TLS</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 rounded-xl border border-purple-500/25 bg-purple-500/[0.08] p-3.5 text-xs text-slate-300 leading-relaxed">
                  <p className="font-semibold text-purple-200 flex items-center gap-1.5 mb-1">
                    <Sparkles className="h-3.5 w-3.5" />
                    Your Session Status
                  </p>
                  <p className="tabular-nums">
                    {solvedChallengesCount} CTF flags · {completedTerminalCount} shell missions
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-2.5">
                <button
                  type="button"
                  onClick={() => onOpenLab(sampleCourse)}
                  className="inline-flex w-full min-h-[42px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 text-xs font-bold text-[#040812] hover:brightness-110 transition-all cursor-pointer"
                >
                  <span>{sampleSolved ? 'Review Port Scan Lab' : 'Launch Port Scan Lab'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onOpenDashboard}
                  className="inline-flex w-full min-h-[40px] items-center justify-center rounded-xl border border-[#1d3356] bg-[#0b1424] px-4 text-xs font-medium text-slate-300 hover:border-cyan-400/50 hover:text-white transition-colors cursor-pointer"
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
