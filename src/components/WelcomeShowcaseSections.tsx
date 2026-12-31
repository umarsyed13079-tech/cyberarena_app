import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Code2,
  Flag,
  Globe,
  Network,
  RotateCcw,
  ShieldCheck,
  TerminalSquare,
  XCircle,
} from 'lucide-react';
import { CyberCard3D } from './CyberCard3D';
import {
  LEARNING_PATHS,
  TRAINING_ROOMS,
  getRoomsForPath,
  type RoomPathId,
} from '../data/roomsData';
import { CTF_ARENA_CHALLENGES } from '../data/ctfArenaData';

interface WelcomeShowcaseSectionsProps {
  onStartJourney: () => void;
  onExploreArena: () => void;
  onSelectTrack: (pathId: RoomPathId) => void;
  onExplorePaths: () => void;
}

const TRACK_IMAGES: Record<RoomPathId, string> = {
  networking: '/src/assets/images/course_networking_1798441687446.webp',
  linux: '/src/assets/images/course_linux_1798441686565.webp',
  python: '/src/assets/images/course_python_1798441686754.webp',
  'web-security': '/src/assets/images/course_web_security_1798441686741.webp',
};

const TRACK_ACCENTS: Record<RoomPathId, { icon: typeof Network; glow: string; borderHover: string; text: string }> = {
  networking: {
    icon: Network,
    glow: 'rgba(34, 211, 238, 0.25)',
    borderHover: 'hover:border-[#22d3ee]/70',
    text: 'text-[#22d3ee]',
  },
  linux: {
    icon: TerminalSquare,
    glow: 'rgba(56, 189, 248, 0.25)',
    borderHover: 'hover:border-sky-400/70',
    text: 'text-sky-300',
  },
  python: {
    icon: Code2,
    glow: 'rgba(129, 140, 248, 0.26)',
    borderHover: 'hover:border-indigo-400/70',
    text: 'text-indigo-300',
  },
  'web-security': {
    icon: Globe,
    glow: 'rgba(167, 139, 250, 0.25)',
    borderHover: 'hover:border-violet-400/70',
    text: 'text-violet-300',
  },
};

const SIMULATED_COMMANDS: Record<string, string[]> = {
  help: [
    'Available simulated commands:',
    '  whoami           Show active sandbox identity',
    '  ls -la           List files including hidden lab notes',
    '  cat .lab_marker  Read the welcome mission marker',
    '  nmap --sim       Preview a safe mock service map',
    '  dig academy.local Inspect a fictional DNS record',
    '  clear            Clear the terminal screen',
  ],
  whoami: ['cadet-sandbox (isolated browser simulation)'],
  'ls -la': [
    'total 16',
    'drwxr-x--- 2 cadet cadet 4096 welcome',
    '-rw------- 1 cadet cadet   96 .lab_marker',
    '-rw-r--r-- 1 cadet cadet  214 mission_brief.txt',
  ],
  'cat .lab_marker': [
    'TRAINING_MODE=safe_local_simulation',
    'MISSION_FLAG=CYBERARENA{welcome_defender}',
  ],
  'nmap --sim': [
    'Simulated scan on 10.10.0.12 (fictional lab node):',
    '  22/tcp   open   ssh      (lab-openssh)',
    '  80/tcp   open   http     (academy-portal)',
    '  443/tcp  open   https    (tls-sandbox)',
  ],
  'dig academy.local': [
    ';; Simulated DNS Answer Section',
    'academy.local.   300   IN   A   10.10.0.12',
    'notes.local.     300   IN   TXT "Inspect hidden files with ls -la"',
  ],
};

const QUICK_COMMANDS = ['whoami', 'ls -la', 'cat .lab_marker', 'nmap --sim', 'dig academy.local'];
const SAMPLE_FLAG = 'CYBERARENA{welcome_defender}';

const MISSION_STAGES = [
  {
    step: '01',
    title: 'Learn',
    subtitle: 'Interactive Rooms',
    description:
      'Build rock-solid fundamentals through guided theory, visual diagrams, and step-by-step knowledge checks.',
    actionLabel: 'Explore Learning Paths',
    Icon: BookOpen,
    accent: 'text-[#22d3ee] border-[#22d3ee]/40 bg-[#22d3ee]/10',
    glow: 'rgba(34, 211, 238, 0.22)',
  },
  {
    step: '02',
    title: 'Practice',
    subtitle: 'Safe Simulated Labs',
    description:
      'Test Linux commands, DNS queries, packets, and web defenses inside isolated browser-only training sandboxes.',
    actionLabel: 'Try the Onboarding',
    Icon: ShieldCheck,
    accent: 'text-sky-300 border-sky-400/40 bg-sky-400/10',
    glow: 'rgba(56, 189, 248, 0.22)',
  },
  {
    step: '03',
    title: 'Master',
    subtitle: 'CTF Challenges & XP',
    description:
      'Capture flags across five disciplines, unlock achievement badges, and climb the training leaderboard.',
    actionLabel: 'Explore the Arena',
    Icon: Award,
    accent: 'text-indigo-300 border-indigo-400/40 bg-indigo-400/10',
    glow: 'rgba(129, 140, 248, 0.24)',
  },
];

function AnimatedCounter({
  target,
  suffix = '',
  started,
}: {
  target: number;
  suffix?: string;
  started: boolean;
}) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!started) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setValue(target);
      return;
    }

    let frameId = 0;
    const duration = 1200;
    const startTime = performance.now();

    const step = (now: number) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(eased * target));
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [started, target]);

  return (
    <span className="tabular-nums">
      {value.toLocaleString()}
      {suffix}
    </span>
  );
}

export function WelcomeShowcaseSections({
  onStartJourney,
  onExploreArena,
  onSelectTrack,
  onExplorePaths,
}: WelcomeShowcaseSectionsProps) {
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [terminalInput, setTerminalInput] = useState('');
  const [terminalHistory, setTerminalHistory] = useState<Array<{ cmd: string; output: string[] }>>([
    {
      cmd: 'welcome',
      output: [
        'CyberArena Simulated Lab Shell (safe browser sandbox)',
        'Click a quick command below or type "help" to explore.',
      ],
    },
  ]);
  const [flagInput, setFlagInput] = useState('');
  const [flagState, setFlagState] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [xpBurstKey, setXpBurstKey] = useState(0);
  const [previewXp, setPreviewXp] = useState(50);

  const statsRef = useRef<HTMLDivElement | null>(null);
  const [statsVisible, setStatsVisible] = useState(false);

  useEffect(() => {
    const el = statsRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setStatsVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setStatsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const runSimulatedCommand = (rawCmd: string) => {
    const cmd = rawCmd.trim().toLowerCase();
    if (!cmd) return;
    if (cmd === 'clear') {
      setTerminalHistory([]);
      setTerminalInput('');
      return;
    }
    const output =
      SIMULATED_COMMANDS[cmd] ?? [
        `Unknown simulated command: "${cmd}".`,
        'Type "help" to see supported sandbox commands.',
      ];
    setTerminalHistory((prev) => [...prev.slice(-4), { cmd, output }]);
    if (cmd === 'cat .lab_marker') {
      setPreviewXp((xp) => Math.max(xp, 100));
    }
    setTerminalInput('');
  };

  const handleTerminalSubmit = (e: FormEvent) => {
    e.preventDefault();
    runSimulatedCommand(terminalInput);
  };

  const handleFlagSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = flagInput.trim();
    if (!cleaned) return;
    if (cleaned.toUpperCase() === SAMPLE_FLAG.toUpperCase()) {
      if (flagState !== 'correct') {
        setXpBurstKey((k) => k + 1);
        setPreviewXp(250);
      }
      setFlagState('correct');
    } else {
      setFlagState('wrong');
    }
  };

  const handleResetPreview = () => {
    setFlagInput('');
    setFlagState('idle');
    setPreviewXp(50);
    setTerminalHistory([
      {
        cmd: 'welcome',
        output: [
          'CyberArena Simulated Lab Shell (safe browser sandbox)',
          'Click a quick command below or type "help" to explore.',
        ],
      },
    ]);
  };

  const missionProgress = Math.min(Math.round((previewXp / 250) * 100), 100);

  return (
    <div className="relative bg-[#080e1b]">
      {/* SECTION 1: EXPLORE THE CYBER WORLD */}
      <section
        id="explore-cyber-world"
        className="relative mx-auto max-w-7xl px-5 sm:px-8 py-20 sm:py-24 border-t border-[#162540]"
      >
        <div
          className="pointer-events-none absolute -top-12 left-1/2 h-64 w-3/4 -translate-x-1/2 rounded-full bg-gradient-to-r from-[#22d3ee]/10 via-blue-600/12 to-indigo-600/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-[#22d3ee]">
              Interactive Learning Worlds
            </p>
            <h2
              className="mt-2 text-balance text-3xl sm:text-4xl lg:text-[2.65rem] font-bold tracking-tight text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Explore the Cyber World
            </h2>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-300">
              Choose a discipline and step inside hands-on rooms crafted for curious beginners and
              growing defenders.
            </p>
          </div>
          <button
            type="button"
            onClick={onExplorePaths}
            className="inline-flex min-h-[42px] items-center gap-2 self-start md:self-auto rounded-xl border border-[#25406b] bg-[#101a2b] px-5 text-sm font-medium text-slate-200 hover:border-[#22d3ee]/60 hover:text-white transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22d3ee]"
          >
            <span>View All Paths</span>
            <ArrowRight className="h-4 w-4 text-[#22d3ee]" />
          </button>
        </div>

        <div className="relative mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {LEARNING_PATHS.map((path) => {
            const accent = TRACK_ACCENTS[path.id];
            const Icon = accent.icon;
            const roomsCount = getRoomsForPath(path.id).length;
            const imgFailed = brokenImages[path.id];

            return (
              <CyberCard3D
                key={path.id}
                glowColor={accent.glow}
                maxTilt={10}
                className={`group flex flex-col rounded-2xl border border-[#1d3152] bg-gradient-to-b from-[#101a2b] to-[#0b1322] ${accent.borderHover} hover:shadow-[0_24px_48px_-20px_rgba(0,0,0,0.8),0_0_32px_-12px_rgba(34,211,238,0.3)]`}
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[#1c2e4d]">
                  {!imgFailed ? (
                    <img
                      src={TRACK_IMAGES[path.id]}
                      alt={`${path.title} 3D cyber training illustration`}
                      width={960}
                      height={717}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [path.id]: true }))
                      }
                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0e203d] via-[#0a162b] to-[#1a1a40]">
                      <Icon className={`h-12 w-12 ${accent.text}`} />
                    </div>
                  )}
                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b1322] via-transparent to-transparent"
                    aria-hidden="true"
                  />
                  <span
                    className={`absolute bottom-3 left-3.5 flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-[#080e1b]/88 ${accent.text} transition-transform duration-300 group-hover:-translate-y-0.5`}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                </div>

                <div className="relative flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span>{path.difficulty}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{roomsCount} rooms</span>
                  </div>

                  <h3 className="mt-2 text-lg font-bold text-white leading-snug">
                    {path.shortTitle}
                  </h3>
                  <p className="mt-2 flex-1 text-xs sm:text-sm leading-relaxed text-slate-400">
                    {path.description}
                  </p>

                  <div className="mt-5 pt-4 border-t border-[#182944]">
                    <button
                      type="button"
                      onClick={() => onSelectTrack(path.id)}
                      className={`inline-flex w-full min-h-[40px] items-center justify-between text-xs sm:text-sm font-semibold ${accent.text} hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22d3ee] rounded-lg`}
                    >
                      <span>Enter {path.shortTitle}</span>
                      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                    </button>
                  </div>
                </div>
              </CyberCard3D>
            );
          })}
        </div>
      </section>

      {/* SECTION 2: TRAIN LIKE A CYBER DEFENDER */}
      <section className="relative mx-auto max-w-7xl px-5 sm:px-8 py-20 sm:py-24 border-t border-[#162540]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Narrative */}
          <div className="lg:col-span-5 space-y-5">
            <p className="text-xs font-semibold tracking-wide text-[#22d3ee]">
              Interactive Preview
            </p>
            <h2
              className="text-balance text-3xl sm:text-4xl font-bold tracking-tight text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Train Like a Cyber Defender
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-slate-300">
              Try a live simulated terminal right here. Discover the hidden mission marker and
              submit the flag to experience how CyberArena rooms reward real curiosity.
            </p>

            {/* Mission Progress Widget */}
            <div className="rounded-2xl border border-[#1d3152] bg-[#101a2b] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-white">Preview Mission Progress</p>
                  <p className="text-xs text-slate-400">
                    {flagState === 'correct'
                      ? 'Mission completed — ready for the real arena.'
                      : 'Read .lab_marker and submit the flag.'}
                  </p>
                </div>
                <div className="relative text-right">
                  <span className="font-mono text-lg font-bold text-[#22d3ee] tabular-nums">
                    {previewXp} XP
                  </span>
                  {xpBurstKey > 0 && (
                    <span
                      key={xpBurstKey}
                      aria-hidden="true"
                      className="cyber-xp-burst pointer-events-none absolute -top-5 right-0 font-mono text-xs font-bold text-emerald-400 whitespace-nowrap"
                    >
                      +150 XP
                    </span>
                  )}
                </div>
              </div>

              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#080e1b] border border-[#1c2e4d]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#22d3ee] via-sky-400 to-emerald-400 transition-all duration-500 ease-out"
                  style={{ width: `${missionProgress}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Safe browser simulation · No real commands</span>
                <button
                  type="button"
                  onClick={handleResetPreview}
                  className="inline-flex items-center gap-1 text-slate-300 hover:text-[#22d3ee] transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onStartJourney}
                className="cyber-glow-btn-primary inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#22d3ee] to-sky-400 px-6 text-sm font-semibold text-[#080e1b] cursor-pointer"
              >
                <span>Start Your Journey</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onExploreArena}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[#26426d] bg-[#101a2b] px-5 text-sm font-medium text-white hover:border-[#22d3ee]/60 transition-colors cursor-pointer"
              >
                <Flag className="h-4 w-4 text-[#22d3ee]" />
                <span>Open CTF Arena</span>
              </button>
            </div>
          </div>

          {/* Right Simulated Terminal + Flag Check Panel */}
          <div className="lg:col-span-7 space-y-4">
            {/* Terminal Window */}
            <div className="overflow-hidden rounded-2xl border border-[#21385e] bg-[#060c18] arena-panel-shadow">
              <div className="flex items-center justify-between border-b border-[#192b49] bg-[#0d1628] px-4 py-3">
                <div className="flex items-center gap-2">
                  <TerminalSquare className="h-4 w-4 text-[#22d3ee]" />
                  <span className="font-mono text-xs text-slate-200">
                    cadet@cyberarena:~/welcome
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">Simulated Shell</span>
              </div>

              <div className="p-4 sm:p-5 font-mono text-xs sm:text-[13px] space-y-3 min-h-[210px] max-h-[260px] overflow-y-auto">
                {terminalHistory.length === 0 ? (
                  <p className="text-slate-500">Terminal cleared. Select a command below.</p>
                ) : (
                  terminalHistory.map((entry, idx) => (
                    <div key={`${entry.cmd}-${idx}`} className="space-y-1">
                      <p className="text-[#22d3ee]">
                        <span className="text-emerald-400">$</span> {entry.cmd}
                      </p>
                      {entry.output.map((line, lineIdx) => (
                        <p key={lineIdx} className="pl-3 text-slate-300 leading-relaxed break-all">
                          {line}
                        </p>
                      ))}
                    </div>
                  ))
                )}
              </div>

              {/* Quick Command Buttons */}
              <div className="flex flex-wrap items-center gap-2 border-t border-[#162742] bg-[#091224] px-4 py-3">
                {QUICK_COMMANDS.map((cmd) => (
                  <button
                    key={cmd}
                    type="button"
                    onClick={() => runSimulatedCommand(cmd)}
                    className="rounded-lg border border-[#1f365a] bg-[#101a2b] px-2.5 py-1.5 font-mono text-[11px] text-slate-200 hover:border-[#22d3ee]/60 hover:text-[#22d3ee] transition-colors cursor-pointer"
                  >
                    {cmd}
                  </button>
                ))}
              </div>

              <form
                onSubmit={handleTerminalSubmit}
                className="flex items-center gap-2 border-t border-[#162742] bg-[#060c18] px-4 py-3"
              >
                <span className="font-mono text-sm text-emerald-400">$</span>
                <input
                  type="text"
                  value={terminalInput}
                  onChange={(e) => setTerminalInput(e.target.value)}
                  placeholder="Type help, ls -la, or cat .lab_marker"
                  aria-label="Simulated terminal command input"
                  className="flex-1 bg-transparent font-mono text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="min-h-[34px] rounded-lg bg-[#22d3ee]/15 border border-[#22d3ee]/40 px-3.5 text-xs font-semibold text-[#22d3ee] hover:bg-[#22d3ee] hover:text-[#080e1b] transition-colors cursor-pointer"
                >
                  Run
                </button>
              </form>
            </div>

            {/* Interactive Flag Submission Panel */}
            <form
              onSubmit={handleFlagSubmit}
              className="rounded-2xl border border-[#1d3152] bg-[#101a2b] p-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                <p className="text-sm font-semibold text-white">Quick Flag Challenge</p>
                <span className="font-mono text-xs text-slate-400">
                  Format: CYBERARENA{'{...}'}
                </span>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={flagInput}
                  onChange={(e) => {
                    setFlagInput(e.target.value);
                    if (flagState !== 'idle') setFlagState('idle');
                  }}
                  placeholder="CYBERARENA{...}"
                  aria-label="Sample challenge flag input"
                  className="flex-1 min-h-[44px] rounded-xl border border-[#243c64] bg-[#080e1b] px-4 font-mono text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#22d3ee] focus:outline-none focus:ring-2 focus:ring-[#22d3ee]/30"
                />
                <button
                  type="submit"
                  className="min-h-[44px] rounded-xl bg-[#22d3ee] px-6 text-sm font-semibold text-[#080e1b] hover:bg-cyan-300 transition-colors whitespace-nowrap cursor-pointer"
                >
                  Submit Flag
                </button>
              </div>

              {flagState === 'correct' && (
                <div className="mt-3 flex items-center gap-2 text-xs sm:text-sm text-emerald-400">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>Correct flag! You earned +150 preview XP. Ready to tackle real rooms?</span>
                </div>
              )}
              {flagState === 'wrong' && (
                <div className="mt-3 flex items-center gap-2 text-xs sm:text-sm text-rose-400">
                  <XCircle className="h-4 w-4 shrink-0" />
                  <span>Not quite — try running cat .lab_marker in the terminal above.</span>
                </div>
              )}
            </form>
          </div>
        </div>
      </section>

      {/* SECTION 3: YOUR MISSION STARTS HERE */}
      <section className="relative mx-auto max-w-7xl px-5 sm:px-8 py-20 sm:py-24 border-t border-[#162540]">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-semibold tracking-wide text-[#22d3ee]">
            Clear Progression
          </p>
          <h2
            className="mt-2 text-balance text-3xl sm:text-4xl font-bold tracking-tight text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Your Mission Starts Here
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-300">
            Three focused stages guide you from first concepts to confident hands-on problem solving.
          </p>
        </div>

        <div className="relative mt-14 grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {/* Animated data conduit lines between stages (desktop) */}
          <svg
            aria-hidden="true"
            className="pointer-events-none hidden lg:block absolute top-14 left-[22%] right-[22%] h-6 w-[56%]"
            viewBox="0 0 600 24"
            preserveAspectRatio="none"
          >
            <line
              x1="0"
              y1="12"
              x2="260"
              y2="12"
              stroke="rgba(34,211,238,0.2)"
              strokeWidth="2"
            />
            <line
              x1="0"
              y1="12"
              x2="260"
              y2="12"
              stroke="#22d3ee"
              strokeWidth="2"
              className="cyber-data-flow"
            />
            <line
              x1="340"
              y1="12"
              x2="600"
              y2="12"
              stroke="rgba(129,140,248,0.22)"
              strokeWidth="2"
            />
            <line
              x1="340"
              y1="12"
              x2="600"
              y2="12"
              stroke="#818cf8"
              strokeWidth="2"
              className="cyber-data-flow"
            />
          </svg>

          {MISSION_STAGES.map((stage, idx) => {
            const Icon = stage.Icon;
            const handleAction =
              idx === 0 ? onExplorePaths : idx === 1 ? onStartJourney : onExploreArena;

            return (
              <CyberCard3D
                key={stage.title}
                glowColor={stage.glow}
                maxTilt={7}
                className="flex flex-col rounded-2xl border border-[#1d3152] bg-gradient-to-b from-[#101a2b] to-[#0a1220] p-7 hover:border-[#22d3ee]/50"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${stage.accent}`}
                  >
                    <Icon className="h-6 w-6" />
                  </span>
                  <span className="font-mono text-2xl font-bold text-slate-600 tabular-nums">
                    {stage.step}
                  </span>
                </div>

                <h3 className="mt-6 text-2xl font-bold text-white">{stage.title}</h3>
                <p className="mt-1 text-xs font-medium text-[#22d3ee]">{stage.subtitle}</p>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-300">
                  {stage.description}
                </p>

                <button
                  type="button"
                  onClick={handleAction}
                  className="mt-6 inline-flex min-h-[42px] items-center gap-2 text-sm font-semibold text-white hover:text-[#22d3ee] transition-colors self-start cursor-pointer"
                >
                  <span>{stage.actionLabel}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </CyberCard3D>
            );
          })}
        </div>
      </section>

      {/* SECTION 4: CYBERARENA STATISTICS (Explicitly labeled as demo statistics) */}
      <section
        ref={statsRef}
        className="relative mx-auto max-w-7xl px-5 sm:px-8 py-20 sm:py-24 border-t border-[#162540]"
      >
        <div className="rounded-3xl border border-[#1e3559] bg-gradient-to-br from-[#0e192d] via-[#0b1424] to-[#121633] p-8 sm:p-12 arena-panel-shadow">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#1c2f50] pb-7">
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#22d3ee]">
                Platform Snapshot · Demo Statistics
              </p>
              <h2
                className="mt-2 text-2xl sm:text-3xl font-bold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                CyberArena by the Numbers
              </h2>
            </div>
            <p className="max-w-md text-xs sm:text-sm text-slate-400">
              Demo statistics — learning paths, rooms, and CTF challenges reflect the live local
              curriculum; missions completed is a sample metric for preview purposes.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            <div>
              <p className="text-3xl sm:text-5xl font-bold text-[#22d3ee]">
                <AnimatedCounter target={LEARNING_PATHS.length} started={statsVisible} />
              </p>
              <p className="mt-2 text-sm font-medium text-white">Learning Paths</p>
              <p className="mt-1 text-xs text-slate-400">Guided tracks from core to defense</p>
            </div>

            <div>
              <p className="text-3xl sm:text-5xl font-bold text-sky-300">
                <AnimatedCounter target={TRAINING_ROOMS.length} started={statsVisible} />
              </p>
              <p className="mt-2 text-sm font-medium text-white">Training Rooms</p>
              <p className="mt-1 text-xs text-slate-400">Hands-on theory & safe sandboxes</p>
            </div>

            <div>
              <p className="text-3xl sm:text-5xl font-bold text-indigo-300">
                <AnimatedCounter target={CTF_ARENA_CHALLENGES.length} started={statsVisible} />
              </p>
              <p className="mt-2 text-sm font-medium text-white">CTF Challenges</p>
              <p className="mt-1 text-xs text-slate-400">Across five security disciplines</p>
            </div>

            <div>
              <p className="text-3xl sm:text-5xl font-bold text-emerald-300">
                <AnimatedCounter target={2400} suffix="+" started={statsVisible} />
              </p>
              <p className="mt-2 text-sm font-medium text-white">Sample Lab Runs</p>
              <p className="mt-1 text-xs text-slate-400">Demo platform activity counter</p>
            </div>
          </div>

          <div className="mt-10 pt-8 border-t border-[#1c2f50] flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-sm text-slate-300 text-center sm:text-left">
              Ready to personalize your training plan and step inside your first room?
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onStartJourney}
                className="cyber-glow-btn-primary inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#22d3ee] to-sky-400 px-6 text-sm font-semibold text-[#080e1b] cursor-pointer"
              >
                <span>Start Your Journey</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onExploreArena}
                className="cyber-glow-btn-secondary inline-flex min-h-[46px] items-center gap-2 rounded-xl px-5 text-sm font-medium text-white cursor-pointer"
              >
                <span>Explore the Arena</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
