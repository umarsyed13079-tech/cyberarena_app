import type { RoomPathId } from './roomsData';

export type CommandZoneId = RoomPathId;

export interface ZoneDrillChallenge {
  id: string;
  title: string;
  prompt: string;
  artifactLabel: string;
  artifactLines: string[];
  mode: 'terminal' | 'choice' | 'input';
  choices?: string[];
  quickCommands?: string[];
  commandResponses?: Record<string, string[]>;
  acceptedAnswers: string[];
  hint: string;
  explanation: string;
  xpReward: number;
  successMessage: string;
}

export interface TrainingZoneConfig {
  id: CommandZoneId;
  code: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  accentHex: string;
  accentTextClass: string;
  accentBorderClass: string;
  accentBgClass: string;
  glowRgba: string;
  position: [number, number, number];
  cameraPos: [number, number, number];
  cameraLookAt: [number, number, number];
  unlockRequirementLabel: string;
  unlockMinRooms: number;
  unlockMinXp: number;
  topics: string[];
  drill: ZoneDrillChallenge;
}

export interface WorldAchievementBadge {
  id: string;
  title: string;
  description: string;
  requirementLabel: string;
  check: (ctx: {
    completedDrills: CommandZoneId[];
    completedRoomsCount: number;
    unlockedZonesCount: number;
    totalXp: number;
  }) => boolean;
}

export const TRAINING_ZONES: TrainingZoneConfig[] = [
  {
    id: 'networking',
    code: 'ZONE-01',
    name: 'Networking Zone',
    shortName: 'Networking',
    tagline: 'Global Packet Routing & Nodes',
    description:
      'Step inside the connected node array. Trace packets across virtual computers, inspect DNS records, analyze ports, and master IP addressing and subnetting.',
    accentHex: '#22d3ee',
    accentTextClass: 'text-[#22d3ee]',
    accentBorderClass: 'border-[#22d3ee]/50',
    accentBgClass: 'bg-[#22d3ee]/12',
    glowRgba: 'rgba(34, 211, 238, 0.28)',
    position: [-5.1, 0.25, 2.2],
    cameraPos: [-6.4, 2.45, 7.6],
    cameraLookAt: [-4.6, 0.45, 1.8],
    unlockRequirementLabel: 'Unlocked by default',
    unlockMinRooms: 0,
    unlockMinXp: 0,
    topics: ['IP Addressing', 'DNS Discovery', 'Ports & Protocols', 'Subnetting'],
    drill: {
      id: 'drill-networking',
      title: 'Port Inspection Drill',
      prompt: 'Which TCP port handles encrypted HTTPS web traffic in this simulated node table?',
      artifactLabel: 'Simulated Service Table · 10.10.14.8',
      artifactLines: [
        'PORT     PROTO   SERVICE   STATE',
        '22/tcp   TCP     ssh       open',
        '53/udp   UDP     dns       open',
        '80/tcp   TCP     http      open',
        '443/tcp  TCP     https     open  <-- encrypted web',
      ],
      mode: 'choice',
      choices: ['22', '53', '80', '443'],
      acceptedAnswers: ['443', '443/tcp'],
      hint: 'Look at the row marked "https" with encrypted web traffic.',
      explanation:
        'Port 443 carries HTTPS traffic encrypted with TLS, protecting credentials and session data in transit.',
      xpReward: 75,
      successMessage: 'Networking node verified! +75 XP earned.',
    },
  },
  {
    id: 'linux',
    code: 'ZONE-02',
    name: 'Linux Zone',
    shortName: 'Linux',
    tagline: 'Command Shell & Filesystem',
    description:
      'Operate inside a simulated Linux terminal hub. Learn filesystem navigation, hidden dotfiles, file permissions, running processes, and essential defensive commands.',
    accentHex: '#38bdf8',
    accentTextClass: 'text-sky-300',
    accentBorderClass: 'border-sky-400/50',
    accentBgClass: 'bg-sky-400/12',
    glowRgba: 'rgba(56, 189, 248, 0.28)',
    position: [-3.5, 0.25, -4.3],
    cameraPos: [-3.2, 2.55, 0.9],
    cameraLookAt: [-3.4, 0.65, -4.2],
    unlockRequirementLabel: 'Unlocked by default',
    unlockMinRooms: 0,
    unlockMinXp: 0,
    topics: ['Filesystem', 'Permissions', 'Processes', 'Shell Commands'],
    drill: {
      id: 'drill-linux',
      title: 'Simulated Shell Mission',
      prompt: 'Run ls -la or inspect .directive inside this safe terminal, then enter the code word.',
      artifactLabel: 'Simulated Shell · cadet@linux-zone',
      artifactLines: [
        'Safe browser terminal — no real OS commands run.',
        'Click a command below to inspect the lab directory.',
      ],
      mode: 'terminal',
      quickCommands: ['pwd', 'ls -la', 'cat .directive', 'ps aux'],
      commandResponses: {
        pwd: ['/home/cadet/linux-zone'],
        'ls -la': [
          'drwxr-x--- 2 cadet cadet 4096 .',
          '-rw------- 1 cadet cadet   44 .directive',
          '-rw-r--r-- 1 cadet cadet  182 readme.txt',
        ],
        'cat .directive': ['ACCESS_KEY=PERMISSIONS_FIRST'],
        'ps aux': [
          'USER   PID   CMD',
          'cadet  101   sim-shell --isolated',
          'cadet  142   log-watcher --demo',
        ],
      },
      acceptedAnswers: ['permissions_first'],
      hint: 'Run "cat .directive" to reveal the ACCESS_KEY value.',
      explanation:
        'Using ls -la exposes hidden dotfiles, and enforcing strict chmod 600 permissions keeps private files readable only by the owner.',
      xpReward: 75,
      successMessage: 'Shell directive captured! +75 XP earned.',
    },
  },
  {
    id: 'python',
    code: 'ZONE-03',
    name: 'Python Zone',
    shortName: 'Python',
    tagline: 'Automation & Security Scripting',
    description:
      'Enter the floating holographic code bay. Practice variables, loops, functions, and defensive Python scripts for parsing security logs and automating triage.',
    accentHex: '#a78bfa',
    accentTextClass: 'text-violet-300',
    accentBorderClass: 'border-violet-400/50',
    accentBgClass: 'bg-violet-400/12',
    glowRgba: 'rgba(167, 139, 250, 0.3)',
    position: [3.5, 0.25, -4.3],
    cameraPos: [3.2, 2.55, 0.9],
    cameraLookAt: [3.4, 0.65, -4.2],
    unlockRequirementLabel: 'Unlocks at 1 cleared room or 150 XP',
    unlockMinRooms: 1,
    unlockMinXp: 150,
    topics: ['Variables', 'Loops', 'Functions', 'Log Parsing'],
    drill: {
      id: 'drill-python',
      title: 'Log Counter Snippet',
      prompt: 'What integer will this simulated Python script print after counting failed logins?',
      artifactLabel: 'auth_check.py (safe read-only snippet)',
      artifactLines: [
        'statuses = ["OK", "FAIL", "OK", "FAIL", "FAIL"]',
        'failed = 0',
        'for status in statuses:',
        '    if status == "FAIL":',
        '        failed += 1',
        'print(failed)',
      ],
      mode: 'choice',
      choices: ['1', '2', '3', '5'],
      acceptedAnswers: ['3'],
      hint: 'Count how many items inside the statuses list equal "FAIL".',
      explanation:
        'A simple loop with a conditional counter is a foundational cybersecurity scripting pattern for spotting brute-force attempts in authentication logs.',
      xpReward: 90,
      successMessage: 'Script analyzed cleanly! +90 XP earned.',
    },
  },
  {
    id: 'web-security',
    code: 'ZONE-04',
    name: 'Web Security Zone',
    shortName: 'Web Security',
    tagline: 'Shields, Headers & Safe Defense',
    description:
      'Step into the shielded web architecture hub. Explore HTTP requests, authentication defenses, input validation, and safe mitigations against common web flaws.',
    accentHex: '#34d399',
    accentTextClass: 'text-emerald-300',
    accentBorderClass: 'border-emerald-400/50',
    accentBgClass: 'bg-emerald-400/12',
    glowRgba: 'rgba(52, 211, 153, 0.28)',
    position: [5.1, 0.25, 2.2],
    cameraPos: [6.4, 2.45, 7.6],
    cameraLookAt: [4.6, 0.45, 1.8],
    unlockRequirementLabel: 'Unlocks at 2 cleared rooms or 300 XP',
    unlockMinRooms: 2,
    unlockMinXp: 300,
    topics: ['HTTP / HTTPS', 'Authentication', 'Input Validation', 'Web Defenses'],
    drill: {
      id: 'drill-web-security',
      title: 'Cookie Defense Check',
      prompt: 'Which cookie flag prevents client-side JavaScript from reading a session token?',
      artifactLabel: 'Simulated Response Header',
      artifactLines: [
        'HTTP/1.1 200 OK',
        'Set-Cookie: session=demo_tok_982; Secure; SameSite=Lax; _______',
        'Content-Security-Policy: default-src \'self\'',
      ],
      mode: 'choice',
      choices: ['HttpOnly', 'Cache-Control', 'Allow-Origin', 'No-Referrer'],
      acceptedAnswers: ['httponly'],
      hint: 'It instructs the browser to send the cookie over HTTP requests only, hiding it from document.cookie.',
      explanation:
        'Marking session cookies HttpOnly significantly limits session hijacking if an attacker ever manages to inject script into a page.',
      xpReward: 90,
      successMessage: 'Web shield reinforced! +90 XP earned.',
    },
  },
];

export const WORLD_ACHIEVEMENT_BADGES: WorldAchievementBadge[] = [
  {
    id: 'wb-first-drill',
    title: 'Command Initiated',
    description: 'Complete your first interactive zone drill in the 3D Training World.',
    requirementLabel: '1 zone drill cleared',
    check: ({ completedDrills }) => completedDrills.length >= 1,
  },
  {
    id: 'wb-zone-explorer',
    title: 'Zone Unlock',
    description: 'Gain access to all four CyberArena training zones.',
    requirementLabel: '4/4 zones unlocked',
    check: ({ unlockedZonesCount }) => unlockedZonesCount >= 4,
  },
  {
    id: 'wb-all-drills',
    title: 'Sector Specialist',
    description: 'Clear the interactive quick drill inside every mission zone.',
    requirementLabel: '4/4 zone drills',
    check: ({ completedDrills }) => completedDrills.length >= 4,
  },
  {
    id: 'wb-field-ready',
    title: 'Field Ready',
    description: 'Clear 3 training rooms or earn 500+ total XP across CyberArena.',
    requirementLabel: '3 rooms or 500 XP',
    check: ({ completedRoomsCount, totalXp }) => completedRoomsCount >= 3 || totalXp >= 500,
  },
];

export function getZoneConfig(id: CommandZoneId): TrainingZoneConfig {
  return TRAINING_ZONES.find((z) => z.id === id) ?? TRAINING_ZONES[0];
}
