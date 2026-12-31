import { memo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Code2,
  Flag,
  FlaskConical,
  Globe,
  Layers,
  LockKeyhole,
  Network,
  RotateCcw,
  ShieldCheck,
  TerminalSquare,
  XCircle,
} from 'lucide-react';
import { AcademyReveal } from './AcademyReveal';
import { CyberCard3D } from './CyberCard3D';
import {
  LEARNING_PATHS,
  TRAINING_ROOMS,
  getRoomsForPath,
  type RoomPathId,
} from '../data/roomsData';
import { CTF_ARENA_CHALLENGES } from '../data/ctfArenaData';
import { ACADEMY_LABS } from '../data/academyData';

const SOC_FACILITY_IMAGE = '/src/assets/images/academy_soc_facility_1798697032413.webp';

interface WelcomeShowcaseSectionsProps {
  onStartJourney: () => void;
  onExploreArena: () => void;
  onSelectTrack: (pathId: RoomPathId) => void;
  onExplorePaths: () => void;
  onOpenRooms?: () => void;
  onOpenPractice?: () => void;
  onOpenAcademy?: () => void;
  onOpenAppSecLab?: () => void;
  onOpenDashboard?: () => void;
}

interface DivisionConfig {
  id: RoomPathId;
  code: string;
  title: string;
  description: string;
  topics: string;
  image: string;
  imageAlt: string;
  Icon: typeof Network;
  glow: string;
  accentText: string;
  accentBorder: string;
}

const TRAINING_DIVISIONS: DivisionConfig[] = [
  {
    id: 'networking',
    code: '01',
    title: 'NETWORKING',
    description: 'Understand networks, protocols, infrastructure and communication.',
    topics: 'IP addressing · DNS · TCP/UDP · Packet flow',
    image: '/src/assets/images/division_networking_1798697031076.webp',
    imageAlt: 'Enterprise dark-navy network data center corridor with illuminated fiber-optic racks',
    Icon: Network,
    glow: 'rgba(34, 211, 238, 0.2)',
    accentText: 'text-cyan-300',
    accentBorder: 'hover:border-cyan-400/55',
  },
  {
    id: 'linux',
    code: '02',
    title: 'LINUX',
    description: 'Master Linux fundamentals, commands and system administration.',
    topics: 'Shell navigation · Permissions · Processes · Logs',
    image: '/src/assets/images/division_linux_1798697030453.webp',
    imageAlt: 'Systems engineering dual-monitor Linux workstation inside a dark cybersecurity lab',
    Icon: TerminalSquare,
    glow: 'rgba(56, 189, 248, 0.2)',
    accentText: 'text-sky-300',
    accentBorder: 'hover:border-sky-400/55',
  },
  {
    id: 'python',
    code: '03',
    title: 'PYTHON',
    description: 'Develop programming skills and cybersecurity automation knowledge.',
    topics: 'Scripting · Parsing · Tooling · Automation',
    image: '/src/assets/images/division_python_1798697031738.webp',
    imageAlt: 'Cybersecurity automation engineering desk with subtle abstract data-flow schematics',
    Icon: Code2,
    glow: 'rgba(129, 140, 248, 0.22)',
    accentText: 'text-indigo-300',
    accentBorder: 'hover:border-indigo-400/55',
  },
  {
    id: 'web-security',
    code: '04',
    title: 'WEB SECURITY',
    description: 'Learn web vulnerabilities, application security and defensive techniques.',
    topics: 'HTTP · Authentication · Injection defense · Headers',
    image: '/src/assets/images/division_web_security_1798697032079.webp',
    imageAlt: 'Glass-walled application security briefing room with abstract shield geometry display',
    Icon: Globe,
    glow: 'rgba(167, 139, 250, 0.2)',
    accentText: 'text-violet-300',
    accentBorder: 'hover:border-violet-400/55',
  },
];

const ACADEMY_PILLARS = [
  {
    number: '01',
    title: 'Structured Core Foundations',
    body: 'Progress sequentially from network architecture and operating systems into automation and web defense.',
  },
  {
    number: '02',
    title: 'Controlled Practice Sandboxes',
    body: 'Run commands, trace simulated services, and examine payloads directly in your browser without local VMs.',
  },
  {
    number: '03',
    title: 'Verified Hands-On Progression',
    body: 'Confirm understanding with practical lab checks, CTF flags, XP milestones, and saved cloud progress.',
  },
];

const SIMULATED_COMMANDS: Record<string, string[]> = {
  help: [
    'Available simulated commands:',
    '  whoami            Show active sandbox identity',
    '  ls -la            List files including hidden lab notes',
    '  cat .lab_marker   Read the academy welcome marker',
    '  nmap --sim        Preview a fictional service map',
    '  dig academy.local Inspect a fictional DNS record',
    '  clear             Clear the console output',
  ],
  whoami: ['cadet-sandbox (isolated browser simulation)'],
  'ls -la': [
    'total 16',
    'drwxr-x--- 2 cadet cadet 4096 briefing',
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

export const WelcomeShowcaseSections = memo(function WelcomeShowcaseSections({
  onStartJourney,
  onExploreArena,
  onSelectTrack,
  onExplorePaths,
  onOpenRooms,
  onOpenPractice,
  onOpenAcademy,
  onOpenAppSecLab,
  onOpenDashboard,
}: WelcomeShowcaseSectionsProps) {
  const [facilityFailed, setFacilityFailed] = useState(false);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [terminalInput, setTerminalInput] = useState('');
  const [terminalHistory, setTerminalHistory] = useState<Array<{ cmd: string; output: string[] }>>([
    {
      cmd: 'welcome',
      output: [
        'CyberArena Training Console — isolated browser simulation',
        'Select a command below or type "help" to begin reconnaissance.',
      ],
    },
  ]);
  const [flagInput, setFlagInput] = useState('');
  const [flagState, setFlagState] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [previewXp, setPreviewXp] = useState(50);

  const runSimulatedCommand = (rawCmd: string) => {
    const cmd = rawCmd.trim().toLowerCase();
    if (!cmd) return;
    if (cmd === 'clear') {
      setTerminalHistory([]);
      setTerminalInput('');
      return;
    }
    const output = SIMULATED_COMMANDS[cmd] ?? [
      `Unknown simulated command: "${cmd}".`,
      'Type "help" to view supported sandbox commands.',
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
      setPreviewXp(250);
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
          'CyberArena Training Console — isolated browser simulation',
          'Select a command below or type "help" to begin reconnaissance.',
        ],
      },
    ]);
  };

  const environmentModules = [
    {
      title: 'Interactive Training Rooms',
      meta: `${TRAINING_ROOMS.length} guided rooms`,
      description:
        'Step-by-step briefings paired with practical tasks, contextual hints, and immediate answer verification.',
      actionLabel: 'Open Rooms',
      Icon: Layers,
      accent: 'text-cyan-300',
      onClick: onOpenRooms ?? onExplorePaths,
    },
    {
      title: 'Hands-On Cybersecurity Labs',
      meta: 'Browser-isolated drills',
      description:
        'Practice terminal workflows, simulated port reconnaissance, and defensive checks with zero local setup.',
      actionLabel: 'Open Practice Labs',
      Icon: FlaskConical,
      accent: 'text-sky-300',
      onClick: onOpenPractice ?? onStartJourney,
    },
    {
      title: 'Capture The Flag Challenges',
      meta: `${CTF_ARENA_CHALLENGES.length} arena challenges`,
      description:
        'Investigate artifacts, analyze traffic clues, spot misconfigurations, and capture verified flags across tracks.',
      actionLabel: 'Enter CTF Arena',
      Icon: Flag,
      accent: 'text-indigo-300',
      onClick: onExploreArena,
    },
    {
      title: 'Web Security Academy',
      meta: `${ACADEMY_LABS.length} defense labs`,
      description:
        'Study real-world HTTP security, authentication weaknesses, access controls, and modern mitigation patterns.',
      actionLabel: 'Open Web Academy',
      Icon: BookOpen,
      accent: 'text-violet-300',
      onClick: onOpenAcademy ?? onExplorePaths,
    },
    {
      title: 'AppSec Defense Lab',
      meta: 'Interactive workbench',
      description:
        'Inspect XSS output escaping safely alongside live password entropy and brute-force resistance modeling.',
      actionLabel: 'Launch AppSec Lab',
      Icon: LockKeyhole,
      accent: 'text-cyan-300',
      onClick: onOpenAppSecLab ?? onExplorePaths,
    },
    {
      title: 'Progress & Achievements',
      meta: 'XP · Streaks · Ranks',
      description:
        'Track completed lessons, room mastery, unlocked defender badges, and cloud-synced learning momentum.',
      actionLabel: 'View Dashboard',
      Icon: Award,
      accent: 'text-sky-300',
      onClick: onOpenDashboard ?? onStartJourney,
    },
  ];

  const missionProgress = Math.min(Math.round((previewXp / 250) * 100), 100);

  return (
    <div className="relative bg-[#050a14]">
      {/* SECTION A: WELCOME TO THE ACADEMY */}
      <section
        id="academy-intro"
        className="cv-section relative border-t border-white/[0.07] bg-gradient-to-b from-[#050a14] via-[#070f1d] to-[#050a14] scroll-mt-16"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8 py-20 sm:py-28">
          <AcademyReveal>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-semibold tracking-[0.2em] text-cyan-300">
                    WELCOME TO THE ACADEMY
                  </p>
                  <h2
                    className="mt-4 text-balance text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-white leading-[1.12]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Built for disciplined, practice-first cyber defense education.
                  </h2>
                  <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300">
                    CyberArena is an interactive training environment designed to move you beyond
                    passive theory. Every concept is paired with hands-on investigation, safe
                    simulated systems, and measurable progression modelled on how real security
                    teams train.
                  </p>
                </div>

                <div className="mt-10 divide-y divide-white/[0.08] border-t border-b border-white/[0.08]">
                  {ACADEMY_PILLARS.map((pillar) => (
                    <div key={pillar.number} className="grid grid-cols-12 gap-4 py-5">
                      <span
                        className="col-span-2 sm:col-span-1 text-xs font-semibold text-cyan-300 tabular-nums pt-0.5"
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {pillar.number}
                      </span>
                      <div className="col-span-10 sm:col-span-11">
                        <h3 className="text-sm sm:text-base font-semibold text-white">
                          {pillar.title}
                        </h3>
                        <p className="mt-1 text-xs sm:text-sm leading-relaxed text-slate-400">
                          {pillar.body}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-6 flex flex-col justify-between gap-6">
                <div className="relative h-full min-h-[280px] sm:min-h-[380px] overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0a1322] shadow-[0_32px_80px_-28px_rgba(0,0,0,0.9)]">
                  {!facilityFailed ? (
                    <img
                      src={SOC_FACILITY_IMAGE}
                      alt="Elevated architectural view of a modern cybersecurity operations training floor with analyst workstations and glass briefing rooms"
                      width={1280}
                      height={714}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => setFacilityFailed(true)}
                      className="h-full w-full object-cover object-center"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0b1b33] via-[#070f1d] to-[#11152c] p-8">
                      <ShieldCheck className="h-20 w-20 text-cyan-300/40" strokeWidth={1.25} />
                    </div>
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050a14]/90 via-[#050a14]/20 to-transparent"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-6 sm:p-7">
                    <p className="text-xs font-medium text-cyan-300">
                      Operations-inspired learning architecture
                    </p>
                    <p className="mt-1 text-sm text-slate-200 max-w-md">
                      Structured rooms, simulated consoles, and defensive labs organized like a
                      modern security training facility.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </AcademyReveal>

          {/* Real curriculum figures row (zero fabricated vanity counters) */}
          <AcademyReveal delayMs={100}>
            <div className="mt-14 grid grid-cols-2 lg:grid-cols-4 gap-8 border-t border-white/[0.08] pt-10 tabular-nums">
              <div>
                <p
                  className="text-3xl sm:text-4xl font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {LEARNING_PATHS.length}
                </p>
                <p className="mt-1.5 text-sm font-medium text-slate-200">Training Divisions</p>
                <p className="mt-0.5 text-xs text-slate-400">
                  Networking, Linux, Python, Web Security
                </p>
              </div>
              <div>
                <p
                  className="text-3xl sm:text-4xl font-bold text-cyan-300"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {TRAINING_ROOMS.length}
                </p>
                <p className="mt-1.5 text-sm font-medium text-slate-200">Interactive Rooms</p>
                <p className="mt-0.5 text-xs text-slate-400">Guided tasks &amp; lab verification</p>
              </div>
              <div>
                <p
                  className="text-3xl sm:text-4xl font-bold text-sky-300"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {CTF_ARENA_CHALLENGES.length}
                </p>
                <p className="mt-1.5 text-sm font-medium text-slate-200">CTF Challenges</p>
                <p className="mt-0.5 text-xs text-slate-400">Across core security disciplines</p>
              </div>
              <div>
                <p
                  className="text-3xl sm:text-4xl font-bold text-indigo-300"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {ACADEMY_LABS.length}
                </p>
                <p className="mt-1.5 text-sm font-medium text-slate-200">Web Academy Labs</p>
                <p className="mt-0.5 text-xs text-slate-400">Defensive application security drills</p>
              </div>
            </div>
          </AcademyReveal>
        </div>
      </section>

      {/* SECTION B: CHOOSE YOUR TRAINING DIVISION */}
      <section
        id="training-divisions"
        className="cv-section relative border-t border-white/[0.07] bg-[#060c18] scroll-mt-16"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/3 h-80 w-[40rem] rounded-full bg-cyan-500/[0.05] blur-3xl"
        />

        <div className="relative mx-auto max-w-7xl px-5 sm:px-8 py-20 sm:py-28">
          <AcademyReveal>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold tracking-[0.2em] text-cyan-300">
                  CHOOSE YOUR TRAINING DIVISION
                </p>
                <h2
                  className="mt-4 text-balance text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-white leading-[1.12]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Four core disciplines. One unified defense foundation.
                </h2>
                <p className="mt-4 text-base leading-relaxed text-slate-300">
                  Select a division to step directly into its structured learning path, interactive
                  rooms, and practical labs.
                </p>
              </div>
              <button
                type="button"
                onClick={onExplorePaths}
                className="inline-flex min-h-[44px] items-center gap-2 self-start md:self-auto rounded-lg border border-white/[0.14] bg-[#0b1526] px-5 text-sm font-medium text-slate-100 hover:border-cyan-400/55 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <span>View All Learning Paths</span>
                <ArrowRight className="h-4 w-4 text-cyan-300" />
              </button>
            </div>
          </AcademyReveal>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
            {TRAINING_DIVISIONS.map((division, idx) => {
              const Icon = division.Icon;
              const roomsCount = getRoomsForPath(division.id).length;
              const imgFailed = brokenImages[division.id];

              return (
                <AcademyReveal key={division.id} delayMs={idx * 70}>
                  <CyberCard3D
                    glowColor={division.glow}
                    maxTilt={5}
                    className={`group flex h-full flex-col rounded-2xl border border-white/[0.09] bg-[#091220] shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] ${division.accentBorder}`}
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-white/[0.07]">
                      {!imgFailed ? (
                        <img
                          src={division.image}
                          alt={division.imageAlt}
                          width={960}
                          height={717}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [division.id]: true }))
                          }
                          className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0e203d] via-[#091220] to-[#171636]">
                          <Icon className={`h-16 w-16 opacity-50 ${division.accentText}`} />
                        </div>
                      )}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#091220] via-[#091220]/30 to-transparent"
                      />
                      <div className="absolute bottom-4 left-6 right-6 flex items-end justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#060c18]/90 ${division.accentText}`}
                          >
                            <Icon className="h-5 w-5" strokeWidth={1.75} />
                          </span>
                          <div>
                            <p className="text-xs font-medium text-slate-300 tabular-nums">
                              Division {division.code} · {roomsCount} rooms
                            </p>
                            <h3
                              className="text-xl sm:text-2xl font-bold tracking-[0.04em] text-white"
                              style={{ fontFamily: 'var(--font-display)' }}
                            >
                              {division.title}
                            </h3>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                      <div>
                        <p className="text-sm sm:text-base leading-relaxed text-slate-200">
                          {division.description}
                        </p>
                        <p className="mt-3 text-xs text-slate-400">{division.topics}</p>
                      </div>

                      <div className="mt-6 pt-5 border-t border-white/[0.08]">
                        <button
                          type="button"
                          onClick={() => onSelectTrack(division.id)}
                          className={`inline-flex w-full min-h-[44px] items-center justify-between text-sm font-semibold ${division.accentText} hover:text-white transition-colors cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400`}
                        >
                          <span>Explore Division</span>
                          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                        </button>
                      </div>
                    </div>
                  </CyberCard3D>
                </AcademyReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION C: ENTER THE TRAINING ENVIRONMENT */}
      <section
        id="training-environment"
        className="cv-section relative border-t border-white/[0.07] bg-[#050a14] scroll-mt-16"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8 py-20 sm:py-28">
          <AcademyReveal>
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-[0.2em] text-cyan-300">
                ENTER THE TRAINING ENVIRONMENT
              </p>
              <h2
                className="mt-4 text-balance text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-white leading-[1.12]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Every tool you need to study, simulate, and verify defense skills.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-300">
                Explore six integrated modules across CyberArena—all safely sandboxed in your
                browser and connected to your learner profile.
              </p>
            </div>
          </AcademyReveal>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {environmentModules.map((mod, idx) => {
              const Icon = mod.Icon;
              return (
                <AcademyReveal key={mod.title} delayMs={(idx % 3) * 60}>
                  <button
                    type="button"
                    onClick={mod.onClick}
                    className="group flex h-full w-full flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#091220] p-6 sm:p-7 text-left transition-[transform,border-color,background-color] duration-200 hover:-translate-y-0.5 hover:border-cyan-400/45 hover:bg-[#0c172a] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <span className={`flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.1] bg-[#050a14] ${mod.accent}`}>
                          <Icon className="h-5 w-5" strokeWidth={1.75} />
                        </span>
                        <span className="text-xs text-slate-400 tabular-nums">{mod.meta}</span>
                      </div>
                      <h3
                        className="mt-5 text-lg font-bold text-white"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {mod.title}
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
                        {mod.description}
                      </p>
                    </div>

                    <span
                      className={`mt-6 inline-flex items-center gap-2 text-xs sm:text-sm font-semibold ${mod.accent} group-hover:text-white transition-colors`}
                    >
                      <span>{mod.actionLabel}</span>
                      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                    </span>
                  </button>
                </AcademyReveal>
              );
            })}
          </div>

          {/* Interactive Workstation Preview */}
          <AcademyReveal delayMs={80}>
            <div className="mt-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start border-t border-white/[0.08] pt-14">
              <div className="lg:col-span-5 space-y-5">
                <p className="text-xs font-semibold tracking-[0.18em] text-cyan-300">
                  LIVE SANDBOX PREVIEW
                </p>
                <h3
                  className="text-balance text-2xl sm:text-3xl font-bold tracking-tight text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Test the training console before you enlist.
                </h3>
                <p className="text-sm sm:text-base leading-relaxed text-slate-300">
                  Run safe simulated commands on the right, inspect the hidden welcome marker, and
                  verify the flag to experience CyberArena&apos;s hands-on workflow.
                </p>

                <div className="rounded-xl border border-white/[0.09] bg-[#091220] p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-white">Briefing Progress</p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {flagState === 'correct'
                          ? 'Verification complete — ready for full rooms.'
                          : 'Read .lab_marker and submit the flag.'}
                      </p>
                    </div>
                    <span
                      className="text-lg font-bold text-cyan-300 tabular-nums"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {previewXp} XP
                    </span>
                  </div>

                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#050a14]">
                    <div
                      className="h-full origin-left rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-400 transition-transform duration-500 ease-out"
                      style={{ transform: `scaleX(${Math.max(missionProgress / 100, 0.04)})` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Local browser simulation · Zero real commands</span>
                    <button
                      type="button"
                      onClick={handleResetPreview}
                      className="inline-flex items-center gap-1.5 text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reset</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-4">
                <div className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#060c18] shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)]">
                  <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#0a1322] px-4 py-3">
                    <div className="flex items-center gap-2">
                      <TerminalSquare className="h-4 w-4 text-cyan-300" />
                      <span
                        className="text-xs text-slate-200"
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        cadet@cyberarena:~/briefing
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400">Isolated Shell</span>
                  </div>

                  <div
                    className="p-4 sm:p-5 text-xs sm:text-[13px] space-y-3 min-h-[210px] max-h-[250px] overflow-y-auto"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {terminalHistory.length === 0 ? (
                      <p className="text-slate-400">Console cleared. Select a command below.</p>
                    ) : (
                      terminalHistory.map((entry, idx) => (
                        <div key={`${entry.cmd}-${idx}`} className="space-y-1">
                          <p className="text-cyan-300">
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

                  <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.07] bg-[#08101e] px-4 py-3">
                    {QUICK_COMMANDS.map((cmd) => (
                      <button
                        key={cmd}
                        type="button"
                        onClick={() => runSimulatedCommand(cmd)}
                        className="rounded-md border border-white/[0.1] bg-[#0d182b] px-2.5 py-1.5 text-[11px] text-slate-200 hover:border-cyan-400/50 hover:text-cyan-300 transition-colors cursor-pointer"
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {cmd}
                      </button>
                    ))}
                  </div>

                  <form
                    onSubmit={handleTerminalSubmit}
                    className="flex items-center gap-2 border-t border-white/[0.07] bg-[#060c18] px-4 py-3"
                  >
                    <span
                      className="text-sm text-emerald-400"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      $
                    </span>
                    <input
                      type="text"
                      value={terminalInput}
                      onChange={(e) => setTerminalInput(e.target.value)}
                      placeholder="Type help, ls -la, or cat .lab_marker"
                      aria-label="Simulated terminal command input"
                      className="flex-1 bg-transparent text-xs sm:text-sm text-white placeholder:text-slate-400 focus:outline-none"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    />
                    <button
                      type="submit"
                      className="min-h-[36px] rounded-md border border-cyan-400/40 bg-cyan-400/12 px-4 text-xs font-semibold text-cyan-200 hover:bg-cyan-400 hover:text-[#050a14] transition-colors cursor-pointer"
                    >
                      Run
                    </button>
                  </form>
                </div>

                <form
                  onSubmit={handleFlagSubmit}
                  className="rounded-2xl border border-white/[0.09] bg-[#091220] p-5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                    <p className="text-sm font-semibold text-white">Verify Welcome Flag</p>
                    <span
                      className="text-xs text-slate-400"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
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
                      className="flex-1 min-h-[44px] rounded-lg border border-white/[0.12] bg-[#050a14] px-4 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/25"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    />
                    <button
                      type="submit"
                      className="min-h-[44px] rounded-lg bg-cyan-400 px-6 text-sm font-semibold text-[#050a14] hover:bg-cyan-300 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Submit Flag
                    </button>
                  </div>

                  {flagState === 'correct' && (
                    <div className="mt-3 flex items-center gap-2 text-xs sm:text-sm text-emerald-300">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>Correct flag verified. You are ready to enter the full arena.</span>
                    </div>
                  )}
                  {flagState === 'wrong' && (
                    <div className="mt-3 flex items-center gap-2 text-xs sm:text-sm text-rose-300">
                      <XCircle className="h-4 w-4 shrink-0" />
                      <span>Try running cat .lab_marker in the console above to reveal the marker.</span>
                    </div>
                  )}
                </form>
              </div>
            </div>
          </AcademyReveal>
        </div>
      </section>

      {/* SECTION D: YOUR MISSION STARTS HERE */}
      <section className="cv-section relative border-t border-white/[0.08] bg-[#060c18] overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_55%_at_50%_100%,rgba(34,211,238,0.14),rgba(59,130,246,0.06)_45%,transparent_75%)]"
        />

        <div className="relative mx-auto max-w-5xl px-5 sm:px-8 py-24 sm:py-32 text-center">
          <AcademyReveal>
            <p className="text-xs font-semibold tracking-[0.22em] text-cyan-300">
              YOUR MISSION STARTS HERE
            </p>
            <h2
              className="mt-4 text-balance text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.08]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              YOUR CYBERSECURITY JOURNEY STARTS NOW.
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-base sm:text-lg leading-relaxed text-slate-300">
              Choose your starting division, personalize your training track, and launch directly
              into your first hands-on room.
            </p>

            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                type="button"
                onClick={onStartJourney}
                className="cyber-glow-btn-primary inline-flex min-h-[54px] w-full sm:w-auto items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-500 px-8 text-sm font-bold tracking-[0.06em] text-[#050a14] whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 focus-visible:ring-offset-2 focus-visible:ring-offset-[#060c18]"
              >
                <span>START YOUR FIRST MISSION</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onExplorePaths}
                className="inline-flex min-h-[54px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-white/[0.16] bg-[#0a1322] px-7 text-sm font-semibold text-white hover:border-cyan-400/55 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <span>Explore Training Paths</span>
              </button>
            </div>

            <p className="mt-7 text-xs text-slate-400">
              Controlled, authorized educational environment · Zero real-world targets · Free to start
            </p>
          </AcademyReveal>
        </div>
      </section>
    </div>
  );
});
