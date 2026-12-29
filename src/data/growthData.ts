import type { CourseTopic, DifficultyLevel } from '../types';

export interface DailyChallengeItem {
  id: string;
  title: string;
  category: 'Networking' | 'Linux' | 'Python' | 'Web Security' | 'Crypto' | 'Defense';
  difficulty: DifficultyLevel;
  xp: number;
  prompt: string;
  snippet?: string;
  inputPlaceholder: string;
  acceptedAnswers: string[];
  hint: string;
  explanation: string;
}

export const DAILY_CHALLENGES: DailyChallengeItem[] = [
  {
    id: 'dc-dns-port',
    title: 'DNS Lookup Port Check',
    category: 'Networking',
    difficulty: 'Beginner',
    xp: 45,
    prompt: 'Which standard UDP/TCP port number handles classic unencrypted DNS queries?',
    snippet: 'query: cyberarena.lab  type: A  transport: UDP',
    inputPlaceholder: 'Enter port number (e.g. 80)',
    acceptedAnswers: ['53'],
    hint: 'It is below port 100 and sits right after SMTP (25) and before HTTP (80).',
    explanation: 'Port 53 handles classic DNS queries (UDP for standard lookups, TCP for large responses and zone transfers).',
  },
  {
    id: 'dc-linux-hidden',
    title: 'Spot Hidden Files',
    category: 'Linux',
    difficulty: 'Beginner',
    xp: 45,
    prompt: 'Which single flag passed to `ls` reveals dotfiles (hidden files starting with a period)?',
    snippet: '$ ls ___ /home/cadet',
    inputPlaceholder: 'Enter flag (e.g. -l)',
    acceptedAnswers: ['-a', '-la', '-al', '--all'],
    hint: 'Think of the flag meaning "all".',
    explanation: 'Using `ls -a` (or `ls -la` for long listing) displays hidden files prefixed with `.` such as `.bashrc` or `.ssh`.',
  },
  {
    id: 'dc-http-status',
    title: 'Unauthorized vs Forbidden',
    category: 'Web Security',
    difficulty: 'Beginner',
    xp: 50,
    prompt: 'A server understands your identity, yet refuses access to `/admin`. Which HTTP status code should it return?',
    snippet: 'GET /admin HTTP/1.1\nAuthorization: Bearer <valid-user-token>',
    inputPlaceholder: 'Enter 3-digit status code',
    acceptedAnswers: ['403'],
    hint: '401 means unauthenticated. What code means Forbidden?',
    explanation: 'HTTP 403 Forbidden indicates the server authenticated the client but denies authorization for the requested resource.',
  },
  {
    id: 'dc-python-hash',
    title: 'Safe Equality Comparison',
    category: 'Python',
    difficulty: 'Intermediate',
    xp: 60,
    prompt: 'Which Python standard library module provides `compare_digest()` to prevent timing attacks when checking tokens?',
    snippet: 'import ____\nis_valid = ____.compare_digest(user_tok, expected_tok)',
    inputPlaceholder: 'Enter module name',
    acceptedAnswers: ['hmac', 'secrets'],
    hint: 'Used for keyed hashing and constant-time comparison in Python.',
    explanation: 'Both `hmac.compare_digest` and `secrets.compare_digest` run in constant time so attackers cannot infer matching prefix bytes.',
  },
  {
    id: 'dc-ssh-port',
    title: 'Secure Shell Default',
    category: 'Networking',
    difficulty: 'Beginner',
    xp: 45,
    prompt: 'Which default TCP port is used by OpenSSH for encrypted remote administration?',
    snippet: '$ ssh cadet@10.24.1.10 -p __',
    inputPlaceholder: 'Enter port number',
    acceptedAnswers: ['22'],
    hint: 'It sits immediately above FTP (21) and below Telnet (23).',
    explanation: 'SSH defaults to TCP port 22 and replaces plaintext protocols like Telnet with encrypted sessions.',
  },
  {
    id: 'dc-sqli-defense',
    title: 'Stop SQL Injection Properly',
    category: 'Web Security',
    difficulty: 'Beginner',
    xp: 55,
    prompt: 'What is the primary secure coding technique that separates SQL query logic from user-supplied data?',
    snippet: 'SELECT id FROM users WHERE email = ?',
    inputPlaceholder: 'Two words (e.g. input masking)',
    acceptedAnswers: [
      'parameterized queries',
      'prepared statements',
      'parameterized query',
      'prepared statement',
      'bind parameters',
    ],
    hint: 'Often written with `?` or `$1` placeholders instead of string concatenation.',
    explanation: 'Parameterized queries (prepared statements) ensure user input is treated strictly as data rather than executable SQL syntax.',
  },
  {
    id: 'dc-linux-perms',
    title: 'Private Key Permissions',
    category: 'Linux',
    difficulty: 'Beginner',
    xp: 50,
    prompt: 'What 3-digit `chmod` octal mode gives the file owner read/write access and blocks group and others completely?',
    snippet: '$ chmod ___ ~/.ssh/id_ed25519',
    inputPlaceholder: 'Enter 3 digits (e.g. 644)',
    acceptedAnswers: ['600', '0600'],
    hint: 'Read = 4, Write = 2, Execute = 0 → Owner gets 6, everyone else gets 0.',
    explanation: 'Mode `600` (`-rw-------`) protects SSH private keys; OpenSSH refuses keys readable by group or world users.',
  },
];

export function getDailyChallengeForDate(date = new Date()): DailyChallengeItem {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  const dayOfYear = Math.floor(diff / 86_400_000);
  return DAILY_CHALLENGES[Math.abs(dayOfYear) % DAILY_CHALLENGES.length];
}

export interface SkillTreeNode {
  id: string;
  title: string;
  track: 'networking' | 'linux' | 'python' | 'web-security' | 'ctf' | 'capstone';
  description: string;
  column: number; // 0..4
  row: number; // 0..3
  requires: string[];
  targetView: 'course-detail' | 'rooms' | 'academy' | 'ctf' | 'practice';
  targetSlug?: string;
  xpHint: string;
  check: (stats: SkillProgressSnapshot) => { unlocked: boolean; done: boolean; progress: number };
}

export interface SkillProgressSnapshot {
  courseLessons: Record<string, number>;
  courseTotals: Record<string, number>;
  completedLabs: string[];
  roomsCompleted: number;
  roomsByPath: Record<CourseTopic, number>;
  academyLabsCompleted: number;
  ctfSolvedCount: number;
  terminalMissionsCompleted: number;
  dailyChallengesCompleted: number;
}

export const SKILL_TREE_NODES: SkillTreeNode[] = [
  {
    id: 'net-core',
    title: 'IP & Packet Basics',
    track: 'networking',
    description: 'Understand IPv4, subnets, ports, and how requests cross the internet.',
    column: 0,
    row: 0,
    requires: [],
    targetView: 'course-detail',
    targetSlug: 'networking',
    xpHint: '+120 XP',
    check: (s) => {
      const done = s.courseLessons['networking-fundamentals'] ?? 0;
      const total = Math.max(1, s.courseTotals['networking-fundamentals'] ?? 1);
      const progress = Math.min(100, Math.round((done / total) * 100));
      return { unlocked: true, done: done >= 1, progress };
    },
  },
  {
    id: 'net-rooms',
    title: 'DNS & Protocol Rooms',
    track: 'networking',
    description: 'Complete hands-on networking rooms with ping, ports, and DNS lookups.',
    column: 1,
    row: 0,
    requires: ['net-core'],
    targetView: 'rooms',
    targetSlug: 'networking',
    xpHint: '+400 XP',
    check: (s) => {
      const count = s.roomsByPath.networking ?? 0;
      const progress = Math.min(100, Math.round((count / 5) * 100));
      return {
        unlocked: (s.courseLessons['networking-fundamentals'] ?? 0) >= 1 || count > 0,
        done: count >= 2,
        progress,
      };
    },
  },
  {
    id: 'linux-core',
    title: 'Shell Essentials',
    track: 'linux',
    description: 'Navigate directories, inspect logs, and read file permissions safely.',
    column: 0,
    row: 1,
    requires: [],
    targetView: 'course-detail',
    targetSlug: 'linux',
    xpHint: '+120 XP',
    check: (s) => {
      const done = s.courseLessons['linux-fundamentals'] ?? 0;
      const total = Math.max(1, s.courseTotals['linux-fundamentals'] ?? 1);
      const progress = Math.min(100, Math.round((done / total) * 100));
      return { unlocked: true, done: done >= 1, progress };
    },
  },
  {
    id: 'linux-term',
    title: 'Terminal Operator',
    track: 'linux',
    description: 'Finish simulated terminal missions and Linux training rooms.',
    column: 1,
    row: 1,
    requires: ['linux-core'],
    targetView: 'practice',
    xpHint: '+250 XP',
    check: (s) => {
      const done = s.terminalMissionsCompleted + (s.roomsByPath.linux ?? 0);
      return {
        unlocked: (s.courseLessons['linux-fundamentals'] ?? 0) >= 1 || done > 0,
        done: done >= 2,
        progress: Math.min(100, Math.round((done / 5) * 100)),
      };
    },
  },
  {
    id: 'py-core',
    title: 'Python Security Scripts',
    track: 'python',
    description: 'Automate log parsing, HTTP checks, and indicator extraction.',
    column: 0,
    row: 2,
    requires: [],
    targetView: 'course-detail',
    targetSlug: 'python',
    xpHint: '+150 XP',
    check: (s) => {
      const done = s.courseLessons['python-for-cybersecurity'] ?? 0;
      const total = Math.max(1, s.courseTotals['python-for-cybersecurity'] ?? 1);
      return { unlocked: true, done: done >= 1, progress: Math.min(100, Math.round((done / total) * 100)) };
    },
  },
  {
    id: 'py-rooms',
    title: 'Automation Analyst',
    track: 'python',
    description: 'Solve hands-on Python scripting rooms for defenders.',
    column: 1,
    row: 2,
    requires: ['py-core'],
    targetView: 'rooms',
    targetSlug: 'python',
    xpHint: '+400 XP',
    check: (s) => {
      const count = s.roomsByPath.python ?? 0;
      return {
        unlocked: (s.courseLessons['python-for-cybersecurity'] ?? 0) >= 1 || count > 0,
        done: count >= 2,
        progress: Math.min(100, Math.round((count / 5) * 100)),
      };
    },
  },
  {
    id: 'web-core',
    title: 'HTTP & Web Basics',
    track: 'web-security',
    description: 'Master requests, cookies, authentication, and OWASP Top 10 concepts.',
    column: 2,
    row: 0.5,
    requires: ['net-rooms'],
    targetView: 'course-detail',
    targetSlug: 'web-security',
    xpHint: '+150 XP',
    check: (s) => {
      const done = s.courseLessons['web-security-fundamentals'] ?? 0;
      const total = Math.max(1, s.courseTotals['web-security-fundamentals'] ?? 1);
      return {
        unlocked: (s.roomsByPath.networking ?? 0) >= 1 || (s.courseLessons['networking-fundamentals'] ?? 0) >= 1 || done > 0,
        done: done >= 1,
        progress: Math.min(100, Math.round((done / total) * 100)),
      };
    },
  },
  {
    id: 'web-academy',
    title: 'Apprentice Lab Hacker',
    track: 'web-security',
    description: 'Solve simulated SQLi, XSS, CSRF, and access control labs in Web Academy.',
    column: 3,
    row: 0.5,
    requires: ['web-core'],
    targetView: 'academy',
    xpHint: '+600 XP',
    check: (s) => {
      const done = s.academyLabsCompleted;
      return {
        unlocked: (s.courseLessons['web-security-fundamentals'] ?? 0) >= 1 || done > 0,
        done: done >= 3,
        progress: Math.min(100, Math.round((done / 10) * 100)),
      };
    },
  },
  {
    id: 'ctf-hunter',
    title: 'CTF Flag Hunter',
    track: 'ctf',
    description: 'Apply recon, decoding, and exploitation skills to capture arena flags.',
    column: 2,
    row: 2,
    requires: ['linux-term', 'py-rooms'],
    targetView: 'ctf',
    xpHint: '+500 XP',
    check: (s) => {
      const done = s.ctfSolvedCount;
      return {
        unlocked: s.terminalMissionsCompleted >= 1 || s.roomsCompleted >= 1 || done > 0,
        done: done >= 2,
        progress: Math.min(100, Math.round((done / 6) * 100)),
      };
    },
  },
  {
    id: 'defender-capstone',
    title: 'Cyber Defender Rank',
    track: 'capstone',
    description: 'Prove well-rounded mastery across courses, labs, daily drills, and CTF.',
    column: 4,
    row: 1.25,
    requires: ['web-academy', 'ctf-hunter'],
    targetView: 'academy',
    xpHint: 'Certificate Ready',
    check: (s) => {
      const pillars = [
        (s.courseLessons['networking-fundamentals'] ?? 0) >= 1,
        (s.courseLessons['linux-fundamentals'] ?? 0) >= 1,
        s.academyLabsCompleted >= 1,
        s.ctfSolvedCount >= 1,
        s.dailyChallengesCompleted >= 1,
      ];
      const count = pillars.filter(Boolean).length;
      return {
        unlocked: count >= 2,
        done: count === pillars.length,
        progress: Math.round((count / pillars.length) * 100),
      };
    },
  },
];

export interface BeginnerGuideArticle {
  slug: string;
  title: string;
  category: 'Networking' | 'Linux' | 'Python' | 'Web Security' | 'Career';
  readTime: string;
  summary: string;
  keyTakeaways: string[];
  snippet: string;
  ctaLabel: string;
  ctaView: 'course-detail' | 'rooms' | 'academy' | 'ctf';
  ctaSlug?: string;
}

export const BEGINNER_GUIDES: BeginnerGuideArticle[] = [
  {
    slug: 'networking-ports-cheat-sheet',
    title: 'Essential Networking Ports Every Beginner Defender Should Memorize',
    category: 'Networking',
    readTime: '4 min read',
    summary: 'Learn the 8 ports that show up constantly in packet captures, firewalls, and CTF challenges.',
    keyTakeaways: [
      'Port 22 (SSH) replaces plaintext Telnet (23) for secure remote logins.',
      'Port 53 (DNS) resolves domains to IP addresses over UDP and TCP.',
      'Ports 80 (HTTP) and 443 (HTTPS) carry web traffic; check TLS before trusting payloads.',
      'Ports 3306 (MySQL) and 5432 (PostgreSQL) should never be exposed directly to the public internet.',
    ],
    snippet: `22   TCP  SSH     Encrypted remote shell
53   UDP  DNS     Domain name lookup
80   TCP  HTTP    Unencrypted web traffic
443  TCP  HTTPS   TLS-encrypted web traffic
5432 TCP  Postgres Internal database only`,
    ctaLabel: 'Start Networking Course',
    ctaView: 'course-detail',
    ctaSlug: 'networking',
  },
  {
    slug: 'linux-commands-first-day',
    title: 'First 10 Linux Commands for Incident Response & Labs',
    category: 'Linux',
    readTime: '5 min read',
    summary: 'Stop memorizing flags blindly—learn the exact commands security analysts run in the first five minutes.',
    keyTakeaways: [
      'Use `pwd`, `ls -la`, and `cat` to inspect directories and hidden configuration files.',
      'Use `grep -rn "ERROR" /var/log` to surface suspicious authentication spikes quickly.',
      'Check `chmod` permissions on SSH keys and service scripts to avoid privilege escalation.',
    ],
    snippet: `$ whoami && pwd
$ ls -la ~/.ssh
$ grep -i "failed" auth.log | tail -n 10
$ chmod 600 ~/.ssh/id_ed25519`,
    ctaLabel: 'Practice in Linux Rooms',
    ctaView: 'rooms',
    ctaSlug: 'linux',
  },
  {
    slug: 'python-security-automation-intro',
    title: 'How Beginners Use Python to Automate Security Tasks',
    category: 'Python',
    readTime: '5 min read',
    summary: 'Simple Python loops can scan thousands of log lines for brute-force attempts in milliseconds.',
    keyTakeaways: [
      'Read logs line-by-line instead of loading massive files into memory at once.',
      'Use Python `collections.Counter` to spot the top offending source IP addresses.',
      'Always compare secrets or API tokens with `hmac.compare_digest` to resist timing attacks.',
    ],
    snippet: `from collections import Counter

failed_ips = Counter()
for line in open("auth.log"):
    if "Failed password" in line:
        failed_ips[line.split()[-4]] += 1

print(failed_ips.most_common(3))`,
    ctaLabel: 'Open Python Track',
    ctaView: 'course-detail',
    ctaSlug: 'python',
  },
  {
    slug: 'owasp-top-10-starter-map',
    title: 'OWASP Top 10 Explained Simply for Your First Web Security Lab',
    category: 'Web Security',
    readTime: '6 min read',
    summary: 'Understand Broken Access Control, SQL Injection, and XSS with safe mental models before touching a lab.',
    keyTakeaways: [
      'Broken Access Control happens when a server forgets to verify who owns the requested record ID.',
      'SQL Injection occurs when raw user input is glued straight into database commands.',
      'Cross-Site Scripting (XSS) executes untrusted scripts when HTML output is not context-encoded.',
    ],
    snippet: `// Vulnerable (never do this)
"SELECT * FROM users WHERE name = '" + input + "'"

// Safe (parameterized query)
db.execute("SELECT * FROM users WHERE name = ?", [input])`,
    ctaLabel: 'Enter Web Security Academy',
    ctaView: 'academy',
  },
  {
    slug: 'first-ctf-playbook',
    title: 'A 4-Step Playbook for Solving Your Very First CTF Challenge',
    category: 'Career',
    readTime: '3 min read',
    summary: 'Avoid getting stuck by following a calm, repeatable checklist on every Capture The Flag prompt.',
    keyTakeaways: [
      'Read the challenge title and category first—they often hint at the exact tool or concept.',
      'Inspect raw strings, headers, and comments before jumping to complex exploits.',
      'Keep notes of every dead end so you never re-test the same hypothesis twice.',
    ],
    snippet: `1. Recon     -> Inspect headers, files, source
2. Decode    -> Base64, hex, URL, JWT payloads
3. Hypothesize -> Test one change at a time
4. Capture   -> Verify flag format & document fix`,
    ctaLabel: 'Try CTF Arena',
    ctaView: 'ctf',
  },
];

export interface PricingTier {
  id: 'free' | 'pro';
  name: string;
  priceLabel: string;
  cadence: string;
  description: string;
  badge: string;
  features: string[];
  ctaLabel: string;
}

export const PRICING_TIERS: PricingTier[] = [
  {
    id: 'free',
    name: 'Beginner Free',
    priceLabel: '$0',
    cadence: 'forever',
    description: 'Everything you need to go from curious beginner to confident junior defender.',
    badge: 'Active Now',
    features: [
      'All 4 beginner courses (Networking, Linux, Python, Web Security)',
      '20 guided TryHackMe-inspired training rooms',
      'Apprentice Web Security Academy labs & simulated browser tools',
      'Daily cybersecurity challenges, XP, ranks & learning streaks',
      'Community Q&A forum, teams & shareable starter certificates',
    ],
    ctaLabel: 'Start Learning Free',
  },
  {
    id: 'pro',
    name: 'CyberArena Pro',
    priceLabel: '$12',
    cadence: 'planned / month',
    description: 'Designed for learners pushing into Practitioner/Expert labs, deep analytics, and team tournaments.',
    badge: 'Billing Not Connected Yet',
    features: [
      'Full Practitioner & Expert Web Security Academy lab tracks',
      'Advanced multi-stage CTF competitions & mystery scenarios',
      'Personalized AI Mentor study plans & lab walkthrough feedback',
      'Detailed skill gap analytics & verified cloud certificates',
      'Private team workspaces & cohort scoreboards',
    ],
    ctaLabel: 'Join Pro Waitlist',
  },
];

export interface WeeklyChallengeItem {
  id: string;
  weekLabel: string;
  title: string;
  category: string;
  difficulty: DifficultyLevel;
  xp: number;
  description: string;
  targetView: 'academy' | 'ctf' | 'rooms';
  targetSlug?: string;
}

export const WEEKLY_COMMUNITY_CHALLENGES: WeeklyChallengeItem[] = [
  {
    id: 'wk-http-headers',
    weekLabel: 'This Week',
    title: 'Web Recon Sprint',
    category: 'Web Security',
    difficulty: 'Beginner',
    xp: 150,
    description: 'Inspect simulated HTTP requests and solve at least 1 Apprentice lab in Web Security Academy.',
    targetView: 'academy',
  },
  {
    id: 'wk-linux-sweep',
    weekLabel: 'This Week',
    title: 'Linux Log Detective',
    category: 'Linux',
    difficulty: 'Beginner',
    xp: 120,
    description: 'Complete a simulated Linux training room task using safe terminal inspection commands.',
    targetView: 'rooms',
    targetSlug: 'linux',
  },
  {
    id: 'wk-ctf-opener',
    weekLabel: 'This Week',
    title: 'Flag Capture Blitz',
    category: 'CTF Arena',
    difficulty: 'Intermediate',
    xp: 200,
    description: 'Capture one flag inside the CTF Arena and share your result link with your team.',
    targetView: 'ctf',
  },
];
