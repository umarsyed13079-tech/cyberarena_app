export type CtfArenaCategory =
  | 'Linux'
  | 'Networking'
  | 'Web Security'
  | 'Cryptography'
  | 'Digital Forensics';

export type CtfArenaDifficulty = 'Easy' | 'Medium' | 'Hard';

export interface CtfArenaChallenge {
  id: string;
  code: string;
  title: string;
  category: CtfArenaCategory;
  difficulty: CtfArenaDifficulty;
  xp: number;
  estimatedMinutes: number;
  description: string;
  learningObjectives: string[];
  artifactLabel: string;
  artifactContent: string;
  question: string;
  placeholder: string;
  acceptedFlags: string[];
  hints: string[];
  explanation: string;
  flagFormatNote?: string;
}

export interface CtfArenaBadge {
  id: string;
  title: string;
  description: string;
  requirementLabel: string;
  category?: CtfArenaCategory;
  checkUnlocked: (solvedChallenges: CtfArenaChallenge[]) => boolean;
}

export interface DemoLeaderboardProfile {
  id: string;
  handle: string;
  name: string;
  role: string;
  xp: number;
  solvedCount: number;
  streakDays: number;
  specialty: CtfArenaCategory;
}

export interface CtfArenaStorageState {
  solvedIds: string[];
  attemptsByChallenge: Record<string, number>;
  hintsUsedByChallenge: Record<string, number>;
  solvedTimestamps: Record<string, string>;
}

export const CTF_ARENA_CATEGORIES: CtfArenaCategory[] = [
  'Linux',
  'Networking',
  'Web Security',
  'Cryptography',
  'Digital Forensics',
];

export const CTF_ARENA_DIFFICULTIES: CtfArenaDifficulty[] = ['Easy', 'Medium', 'Hard'];

export const CTF_ARENA_CHALLENGES: CtfArenaChallenge[] = [
  // --- LINUX (3) ---
  {
    id: 'arena-linux-dotfiles',
    code: 'LNX-101',
    title: 'Hidden Configuration Marker',
    category: 'Linux',
    difficulty: 'Easy',
    xp: 100,
    estimatedMinutes: 5,
    description:
      'On Linux systems, filenames starting with a dot are hidden from standard directory listings. Review this simulated home directory listing to locate the hidden flag file name and content.',
    learningObjectives: [
      'Understand why dotfiles are hidden in standard ls output.',
      'Recognize simulated ls -la output including permissions and ownership.',
      'Identify sensitive configuration files that require restricted access.',
    ],
    artifactLabel: 'ls -la /home/cadet (simulated output)',
    artifactContent: `total 24
drwxr-x--- 4 cadet cadet 4096 Dec 28 08:10 .
drwxr-xr-x 3 root  root  4096 Dec 20 09:00 ..
-rw-r--r-- 1 cadet cadet  220 Dec 20 09:00 .bash_logout
-rw------- 1 cadet cadet  142 Dec 28 08:09 .env.training
-rw-r--r-- 1 cadet cadet  412 Dec 28 08:02 notes.txt

$ cat /home/cadet/.env.training
APP_ENV=training_sandbox
LAB_MARKER=CYBERARENA{dotfiles_hold_secrets}`,
    question: 'Submit the flag found inside the hidden training environment file.',
    placeholder: 'CYBERARENA{...}',
    acceptedFlags: ['CYBERARENA{dotfiles_hold_secrets}'],
    hints: [
      'Notice the file starting with a leading dot that has 600 (-rw-------) permissions.',
      'Read the LAB_MARKER line at the bottom of the simulated file output.',
    ],
    explanation:
      'Dotfiles commonly store environment settings, SSH keys, and shell histories. Auditing them with ls -la and enforcing strict permissions prevents accidental exposure.',
  },
  {
    id: 'arena-linux-perms',
    code: 'LNX-204',
    title: 'Overly Permissive Backup',
    category: 'Linux',
    difficulty: 'Medium',
    xp: 175,
    estimatedMinutes: 8,
    description:
      'During a simulated hardening check, one backup archive shows world-readable permissions (-rw-r--r-- or 0644) instead of owner-only access. Identify the insecure filename and submit the corresponding audit flag.',
    learningObjectives: [
      'Interpret symbolic Linux file permission strings (rwx for user, group, others).',
      'Spot world-readable sensitive backups during a defensive audit.',
      'Apply least-privilege numeric modes such as 600 for private files.',
    ],
    artifactLabel: 'ls -l /var/backups/arena (simulated audit)',
    artifactContent: `-rw------- 1 root root  18432 Dec 27 02:00 db_users_mon.bak   # ok
-rw------- 1 root root  18910 Dec 28 02:00 db_users_tue.bak   # ok
-rw-r--r-- 1 root root  21044 Dec 28 02:15 vault_export.bak   # flagged: CYBERARENA{least_privilege_600}
-rw-r----- 1 root adm    8192 Dec 28 02:20 audit_summary.log  # restricted to adm group`,
    question: 'Submit the audit flag attached to the world-readable backup file.',
    placeholder: 'CYBERARENA{...}',
    acceptedFlags: ['CYBERARENA{least_privilege_600}'],
    hints: [
      'Look for the line where the last three permission characters include "r--" for other users.',
      'Inspect the comment on vault_export.bak.',
    ],
    explanation:
      'Mode 644 grants read access to every local user on the host. Sensitive backups should be restricted to 600 (owner read/write only) or encrypted at rest.',
  },
  {
    id: 'arena-linux-service',
    code: 'LNX-308',
    title: 'Rogue Scheduled Task Audit',
    category: 'Linux',
    difficulty: 'Hard',
    xp: 275,
    estimatedMinutes: 12,
    description:
      'A simulated Linux server experienced unusual outbound traffic every 10 minutes. Review the scheduled cron summary and isolate the unauthorized maintenance entry.',
    learningObjectives: [
      'Distinguish standard Linux system maintenance cron entries from anomalies.',
      'Understand how service accounts should be scoped for scheduled jobs.',
      'Recognize the importance of integrity monitoring on /etc/crontab.',
    ],
    artifactLabel: '/etc/crontab (simulated snapshot)',
    artifactContent: `0 3 * * *    root     /usr/local/bin/daily_backup.sh
30 4 * * 0   root     /usr/sbin/logrotate /etc/logrotate.conf
*/15 * * * * www-data /usr/bin/php /srv/portal/schedule.php
*/10 * * * * guestsvc /bin/sh -c "logger health_ping # CYBERARENA{monitor_cron_integrity}"
5 * * * *    root     /usr/bin/apt-check --quiet`,
    question: 'Enter the training flag embedded inside the unauthorized scheduled entry.',
    placeholder: 'CYBERARENA{...}',
    acceptedFlags: ['CYBERARENA{monitor_cron_integrity}'],
    hints: [
      'Compare the accounts running each job—four are standard roles, while one is an unexpected guest service account.',
      'Check the comment on the entry scheduled every 10 minutes (*/10).',
    ],
    explanation:
      'Scheduled tasks running under unexpected accounts are a common sign of unauthorized configuration drift. Defenders regularly baseline crontabs and systemd timers.',
  },

  // --- NETWORKING (3) ---
  {
    id: 'arena-net-ports',
    code: 'NET-102',
    title: 'Service Port Identification',
    category: 'Networking',
    difficulty: 'Easy',
    xp: 100,
    estimatedMinutes: 5,
    description:
      'Defenders map open ports to expected services so unapproved listeners stand out immediately. Inspect this simulated internal port inventory and find the flag attached to the encrypted HTTPS service.',
    learningObjectives: [
      'Recognize well-known TCP service ports (22, 53, 80, 443, 3306).',
      'Distinguish plaintext web traffic (HTTP) from encrypted traffic (HTTPS).',
      'Review listening services inside a safe simulated inventory.',
    ],
    artifactLabel: 'internal-services.table (simulated)',
    artifactContent: `PORT   PROTO  STATE   SERVICE    NOTE
22     TCP    OPEN    ssh        admin-bastion          -> tag: remote_shell
53     UDP    OPEN    dns        internal-resolver      -> tag: name_lookup
80     TCP    OPEN    http       redirect-only          -> tag: plaintext_web
443    TCP    OPEN    https      student-portal         -> CYBERARENA{https_uses_port_443}
3306   TCP    CLOSED  mysql      blocked-at-firewall    -> tag: database_local`,
    question: 'Submit the flag tied to the encrypted HTTPS listener.',
    placeholder: 'CYBERARENA{...}',
    acceptedFlags: ['CYBERARENA{https_uses_port_443}'],
    hints: [
      'HTTPS encrypts web traffic using TLS on a standard port above 400.',
      'Check row 443/TCP in the simulated service table.',
    ],
    explanation:
      'Port 443/TCP is the standard port for HTTPS (HTTP over TLS). Keeping non-essential ports closed at the firewall reduces exposed attack surface.',
  },
  {
    id: 'arena-net-dns',
    code: 'NET-205',
    title: 'Resolver TXT Record Mystery',
    category: 'Networking',
    difficulty: 'Medium',
    xp: 175,
    estimatedMinutes: 8,
    description:
      'DNS resolvers store multiple record types including A, AAAA, MX, and TXT. Examine this simulated query log from an internal training subnet (RFC 5737 test range) to recover the embedded marker.',
    learningObjectives: [
      'Read basic DNS query logs and distinguish A, AAAA, MX, and TXT records.',
      'Explain why DNS visibility helps SOC analysts spot abnormal traffic.',
      'Differentiate expected verification records from unusual TXT values.',
    ],
    artifactLabel: 'resolver-capture.log (simulated)',
    artifactContent: `10:04:11  10.10.5.14  A     docs.arena.local        -> 10.10.1.20
10:04:14  10.10.5.14  MX    mail.arena.local        -> 10.10.1.25
10:04:18  10.10.5.22  AAAA  status.arena.local      -> 2001:db8::44
10:04:22  10.10.5.31  TXT   verify.arena.local      -> "v=spf1 -all"
10:04:29  10.10.5.48  TXT   telemetry.arena.local   -> "CYBERARENA{inspect_dns_logs}"`,
    question: 'Extract and submit the training flag from the unusual TXT record.',
    placeholder: 'CYBERARENA{...}',
    acceptedFlags: ['CYBERARENA{inspect_dns_logs}'],
    hints: [
      'Standard SPF records start with "v=spf1". Look at the second TXT entry.',
      'Check the final line logged at 10:04:29.',
    ],
    explanation:
      'Monitoring DNS TXT records helps defenders notice unusual domain verification entries or covert data transport attempts inside enterprise networks.',
  },
  {
    id: 'arena-net-subnet',
    code: 'NET-301',
    title: 'CIDR Segment Boundary Check',
    category: 'Networking',
    difficulty: 'Hard',
    xp: 250,
    estimatedMinutes: 10,
    description:
      'Network segmentation keeps guest devices separated from internal lab servers. Review the simulated firewall rule table and determine which rule properly isolates the 10.40.2.0/24 lab segment.',
    learningObjectives: [
      'Understand basic /24 subnet ranges (10.40.2.0 through 10.40.2.255).',
      'Compare default-deny vs overly broad allow-any firewall policies.',
      'Select the rule aligned with Zero Trust network segmentation.',
    ],
    artifactLabel: 'firewall-policy.review (simulated)',
    artifactContent: `Rule A: ALLOW  ANY         -> 10.40.2.0/24  PORT ANY   # CYBERARENA{never_allow_any}
Rule B: DENY   10.40.99.0/24 -> 10.40.2.0/24 PORT ANY  # CYBERARENA{segment_guest_vlan}
Rule C: ALLOW  0.0.0.0/0   -> 10.40.2.15   PORT 22    # CYBERARENA{exposed_ssh_bad}

Context: 10.40.99.0/24 is the Guest Wi-Fi VLAN; 10.40.2.0/24 hosts internal lab servers.`,
    question: 'Submit the flag tied to the firewall rule that correctly enforces segmentation.',
    placeholder: 'CYBERARENA{...}',
    acceptedFlags: ['CYBERARENA{segment_guest_vlan}'],
    hints: [
      'Guest Wi-Fi should never reach internal lab servers directly.',
      'Choose the rule that explicitly blocks 10.40.99.0/24 from accessing 10.40.2.0/24.',
    ],
    explanation:
      'Blocking lateral paths between untrusted VLANs (like guest Wi-Fi) and sensitive server subnets is a foundational network defense control.',
  },

  // --- WEB SECURITY (2) ---
  {
    id: 'arena-web-headers',
    code: 'WEB-103',
    title: 'HTTP Security Header Review',
    category: 'Web Security',
    difficulty: 'Easy',
    xp: 125,
    estimatedMinutes: 6,
    description:
      'Modern web applications rely on HTTP response headers to instruct browsers on safe behavior. Review this simulated staging HTTP response and retrieve the diagnostic training flag.',
    learningObjectives: [
      'Recognize core defensive headers such as X-Content-Type-Options and CSP.',
      'Spot insecure cookie configurations missing HttpOnly or SameSite flags.',
      'Understand why debug or diagnostic headers must be stripped before release.',
    ],
    artifactLabel: 'staging-headers.http (simulated)',
    artifactContent: `HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8
X-Content-Type-Options: nosniff
Content-Security-Policy: default-src 'self'
Set-Cookie: session=lab_98ab; Path=/; Secure; HttpOnly; SameSite=Lax
X-Training-Flag: CYBERARENA{harden_http_headers}`,
    question: 'Enter the flag returned in the simulated X-Training-Flag header.',
    placeholder: 'CYBERARENA{...}',
    acceptedFlags: ['CYBERARENA{harden_http_headers}'],
    hints: [
      'Read down the response header list from top to bottom.',
      'The final custom header directly contains the flag.',
    ],
    explanation:
      'Pairing CSP, X-Content-Type-Options: nosniff, and HttpOnly/SameSite/Secure cookies drastically lowers client-side browser risk.',
  },
  {
    id: 'arena-web-defense',
    code: 'WEB-209',
    title: 'Secure Query Design Check',
    category: 'Web Security',
    difficulty: 'Medium',
    xp: 200,
    estimatedMinutes: 9,
    description:
      'A code review highlighted a conceptual database lookup flaw where raw input could be combined with query syntax. Identify the safe engineering pattern from the three options below.',
    learningObjectives: [
      'Distinguish unsafe string concatenation from parameterized queries.',
      'Recognize why hiding error messages alone does not fix input handling.',
      'Select defense-in-depth database access patterns.',
    ],
    artifactLabel: 'auth_query_review.py (conceptual pseudocode)',
    artifactContent: `# Option 1: Raw string building
#   -> CYBERARENA{concat_is_unsafe}
#
# Option 2: Parameterized prepared statement (binds input as data)
#   -> CYBERARENA{parameterize_all_queries}
#
# Option 3: Suppressing database errors only
#   -> CYBERARENA{silence_is_not_a_fix}`,
    question: 'Submit the flag representing the recommended defensive query pattern.',
    placeholder: 'CYBERARENA{...}',
    acceptedFlags: ['CYBERARENA{parameterize_all_queries}'],
    hints: [
      'The safest approach separates SQL command structure from user-supplied values at the driver level.',
      'Check Option 2 in the conceptual review comments.',
    ],
    explanation:
      'Parameterized queries ensure untrusted input is always treated strictly as data, preventing user input from altering query structure.',
  },

  // --- CRYPTOGRAPHY (2) ---
  {
    id: 'arena-crypto-base64',
    code: 'CRY-104',
    title: 'Base64 Is Encoding, Not Crypto',
    category: 'Cryptography',
    difficulty: 'Easy',
    xp: 125,
    estimatedMinutes: 6,
    description:
      'Many beginners confuse Base64 encoding with encryption. Decode the simulated Base64 token below to verify why encoding alone never protects secrets.',
    learningObjectives: [
      'Distinguish reversible encoding (Base64) from cryptographic encryption.',
      'Recognize common Base64 character sets and trailing = padding.',
      'Understand why secrets must never be stored only in Base64.',
    ],
    artifactLabel: 'encoded_ticket.txt (simulated)',
    artifactContent: `Q1lCRVJBUkVOQXtlaXRoZXJfZW5jb2RlX29yX2VuY3J5cHR9`,
    question: 'Decode the Base64 string and submit the resulting flag.',
    placeholder: 'CYBERARENA{...}',
    acceptedFlags: ['CYBERARENA{either_encode_or_encrypt}'],
    hints: [
      'Base64 uses A-Z, a-z, 0-9, +, /, and optional = padding at the end.',
      'In browser DevTools console you can safely test: atob("Q1lCRVJBUkVOQXtlaXRoZXJfZW5jb2RlX29yX2VuY3J5cHR9").',
    ],
    explanation:
      'Base64 translates binary data into ASCII text for transport—anyone can decode it instantaneously without a key. Always use strong encryption or salted hashing for sensitive values.',
  },
  {
    id: 'arena-crypto-caesar',
    code: 'CRY-208',
    title: 'Caesar Shift Message Recovery',
    category: 'Cryptography',
    difficulty: 'Medium',
    xp: 200,
    estimatedMinutes: 10,
    description:
      'An educational script applied a fixed rotation of +3 to every letter inside a training flag (A→D, B→E, C→F). Reverse the rotation to recover the plaintext flag.',
    learningObjectives: [
      'Understand how classical substitution ciphers transform letter positions.',
      'Explain why small keyspaces (25 shifts) make classical ciphers trivial to break.',
      'Contrast legacy ciphers with modern authenticated encryption (AES-GCM).',
    ],
    artifactLabel: 'shifted_flag.txt (simulated)',
    artifactContent: `Ciphertext: FBEHUDUHQD{flskhu_vkliw_3}
Shift rule: Each letter moved forward by +3 in the English alphabet.
Non-letters ({, }, _, 3) remain unchanged.`,
    question: 'Shift every letter back by 3 places to submit the original flag.',
    placeholder: 'CYBERARENA{...}',
    acceptedFlags: ['CYBERARENA{cipher_shift_3}'],
    hints: [
      'F - 3 = C, B - 3 = Y, E - 3 = B, H - 3 = E, U - 3 = R, D - 3 = A.',
      'Apply the same -3 shift to flskhu (c-i-p-h-e-r) and vkliw (s-h-i-f-t).',
    ],
    explanation:
      'Classical Caesar ciphers have only 25 meaningful keys and provide zero confidentiality. Modern systems rely on vetted algorithms like AES-256-GCM and ChaCha20-Poly1305.',
  },

  // --- DIGITAL FORENSICS (2) ---
  {
    id: 'arena-for-metadata',
    code: 'FOR-105',
    title: 'Document Metadata Leak',
    category: 'Digital Forensics',
    difficulty: 'Easy',
    xp: 125,
    estimatedMinutes: 6,
    description:
      'Exported images and PDFs frequently retain hidden metadata fields like author name, software version, and internal notes. Inspect this simulated metadata summary to find the forgotten lab note.',
    learningObjectives: [
      'Identify hidden metadata attributes stored inside documents and media files.',
      'Recognize operational privacy risks before publishing files publicly.',
      'Practice scrubbing metadata before external document sharing.',
    ],
    artifactLabel: 'quarterly-report.pdf (simulated metadata dump)',
    artifactContent: `FileName        : quarterly-report.pdf
Author          : training_editor
Producer        : ArenaDocs Export 4.2
CreatedDate     : 2026-12-27 14:22:09 UTC
InternalComment : CYBERARENA{scrub_file_metadata}
PageCount       : 6`,
    question: 'Submit the flag left behind inside the simulated document metadata.',
    placeholder: 'CYBERARENA{...}',
    acceptedFlags: ['CYBERARENA{scrub_file_metadata}'],
    hints: [
      'Review every key-value pair in the metadata output.',
      'Check the InternalComment field near the bottom.',
    ],
    explanation:
      'Metadata often leaks usernames, internal hostnames, GPS coordinates, or draft comments. Always strip metadata before releasing documents externally.',
  },
  {
    id: 'arena-for-timeline',
    code: 'FOR-302',
    title: 'Auth Log Timeline Reconstruction',
    category: 'Digital Forensics',
    difficulty: 'Hard',
    xp: 275,
    estimatedMinutes: 12,
    description:
      'Reconstruct the sequence of events from a simulated authentication log. Notice three repeated failed logins from a test-range IP followed immediately by a flagged recovery notice.',
    learningObjectives: [
      'Correlate log timestamps across authentication events to build a timeline.',
      'Spot repeated failed login bursts indicating password guessing.',
      'Identify the protective response (rate limiting and account alerts).',
    ],
    artifactLabel: 'auth-timeline.log (simulated)',
    artifactContent: `2026-12-28 06:01:02  INFO  user=cadet_01  src=10.10.1.8      status=OK       method=passkey
2026-12-28 06:08:11  WARN  user=admin     src=198.51.100.77  status=FAILED   reason=bad_password
2026-12-28 06:08:13  WARN  user=admin     src=198.51.100.77  status=FAILED   reason=bad_password
2026-12-28 06:08:16  WARN  user=admin     src=198.51.100.77  status=FAILED   reason=bad_password
2026-12-28 06:08:17  ALERT user=admin     src=198.51.100.77  status=LOCKED   note=CYBERARENA{timelines_reveal_truth}`,
    question: 'Enter the training flag recorded in the final security alert entry.',
    placeholder: 'CYBERARENA{...}',
    acceptedFlags: ['CYBERARENA{timelines_reveal_truth}'],
    hints: [
      'Follow the timestamps from 06:08:11 through 06:08:17.',
      'Inspect the note= field on the ALERT line generated after repeated failures.',
    ],
    explanation:
      'Timeline correlation lets forensic analysts pinpoint when suspicious activity started, which accounts were targeted, and whether automated lockout controls triggered correctly.',
  },
];

export const CTF_ARENA_BADGES: CtfArenaBadge[] = [
  {
    id: 'badge-first-flag',
    title: 'First Blood',
    description: 'Capture your very first flag inside the CTF Arena.',
    requirementLabel: '1 challenge solved',
    checkUnlocked: (solved) => solved.length >= 1,
  },
  {
    id: 'badge-linux',
    title: 'Linux Tactician',
    description: 'Solve every challenge in the Linux category.',
    requirementLabel: 'All 3 Linux flags',
    category: 'Linux',
    checkUnlocked: (solved) => solved.filter((c) => c.category === 'Linux').length >= 3,
  },
  {
    id: 'badge-networking',
    title: 'Packet Scout',
    description: 'Solve every challenge in the Networking category.',
    requirementLabel: 'All 3 Networking flags',
    category: 'Networking',
    checkUnlocked: (solved) => solved.filter((c) => c.category === 'Networking').length >= 3,
  },
  {
    id: 'badge-web',
    title: 'Web Defender',
    description: 'Solve every challenge in the Web Security category.',
    requirementLabel: 'All 2 Web Security flags',
    category: 'Web Security',
    checkUnlocked: (solved) => solved.filter((c) => c.category === 'Web Security').length >= 2,
  },
  {
    id: 'badge-crypto',
    title: 'Cipher Breaker',
    description: 'Solve every challenge in the Cryptography category.',
    requirementLabel: 'All 2 Cryptography flags',
    category: 'Cryptography',
    checkUnlocked: (solved) => solved.filter((c) => c.category === 'Cryptography').length >= 2,
  },
  {
    id: 'badge-forensics',
    title: 'Forensic Analyst',
    description: 'Solve every challenge in the Digital Forensics category.',
    requirementLabel: 'All 2 Digital Forensics flags',
    category: 'Digital Forensics',
    checkUnlocked: (solved) => solved.filter((c) => c.category === 'Digital Forensics').length >= 2,
  },
  {
    id: 'badge-hard-solver',
    title: 'Hard Mode Cleared',
    description: 'Successfully complete any Hard-difficulty arena room.',
    requirementLabel: '1 Hard challenge',
    checkUnlocked: (solved) => solved.some((c) => c.difficulty === 'Hard'),
  },
  {
    id: 'badge-arena-master',
    title: 'Arena Champion',
    description: 'Conquer every single room in the CyberArena CTF Challenge Arena.',
    requirementLabel: 'All 12 flags solved',
    checkUnlocked: (solved) => solved.length >= CTF_ARENA_CHALLENGES.length,
  },
];

export const DEMO_LEADERBOARD_STUDENTS: DemoLeaderboardProfile[] = [
  {
    id: 'demo-s1',
    handle: 'maya_soc',
    name: 'Maya Lin',
    role: 'SOC Trainee',
    xp: 1850,
    solvedCount: 11,
    streakDays: 14,
    specialty: 'Digital Forensics',
  },
  {
    id: 'demo-s2',
    handle: 'kieran_net',
    name: 'Kieran Patel',
    role: 'Network Analyst',
    xp: 1475,
    solvedCount: 9,
    streakDays: 11,
    specialty: 'Networking',
  },
  {
    id: 'demo-s3',
    handle: 'sofia_sec',
    name: 'Sofia Alvarez',
    role: 'AppSec Student',
    xp: 1150,
    solvedCount: 7,
    streakDays: 8,
    specialty: 'Web Security',
  },
  {
    id: 'demo-s4',
    handle: 'tomas_lnx',
    name: 'Tomas Novak',
    role: 'SysAdmin Learner',
    xp: 825,
    solvedCount: 5,
    streakDays: 6,
    specialty: 'Linux',
  },
  {
    id: 'demo-s5',
    handle: 'hana_cry',
    name: 'Hana Sato',
    role: 'Crypto Enthusiast',
    xp: 550,
    solvedCount: 4,
    streakDays: 5,
    specialty: 'Cryptography',
  },
  {
    id: 'demo-s6',
    handle: 'devon_ops',
    name: 'Devon Brooks',
    role: 'Blue Team Cadet',
    xp: 350,
    solvedCount: 3,
    streakDays: 3,
    specialty: 'Linux',
  },
  {
    id: 'demo-s7',
    handle: 'amira_lab',
    name: 'Amira Hassan',
    role: 'CS Undergraduate',
    xp: 175,
    solvedCount: 1,
    streakDays: 2,
    specialty: 'Networking',
  },
];

export const DEFAULT_CTF_ARENA_STATE: CtfArenaStorageState = {
  solvedIds: [],
  attemptsByChallenge: {},
  hintsUsedByChallenge: {},
  solvedTimestamps: {},
};

export const TOTAL_CTF_ARENA_XP = CTF_ARENA_CHALLENGES.reduce((sum, c) => sum + c.xp, 0);

export const CTF_ARENA_STORAGE_BASE_KEY = 'cyberarena_ctf_arena_v1';

const VALID_CTF_ARENA_IDS = new Set(CTF_ARENA_CHALLENGES.map((c) => c.id));

export function getCtfArenaStorageKey(user: { id: string; isDemo?: boolean } | null): string {
  if (!user || user.isDemo) return CTF_ARENA_STORAGE_BASE_KEY;
  return `${CTF_ARENA_STORAGE_BASE_KEY}:${user.id}`;
}

export function readCtfArenaState(storageKey: string): CtfArenaStorageState {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return DEFAULT_CTF_ARENA_STATE;
    const parsed = JSON.parse(raw) as Partial<CtfArenaStorageState>;
    return {
      solvedIds: Array.isArray(parsed.solvedIds)
        ? parsed.solvedIds.filter(
            (id): id is string => typeof id === 'string' && VALID_CTF_ARENA_IDS.has(id),
          )
        : [],
      attemptsByChallenge:
        parsed.attemptsByChallenge && typeof parsed.attemptsByChallenge === 'object'
          ? parsed.attemptsByChallenge
          : {},
      hintsUsedByChallenge:
        parsed.hintsUsedByChallenge && typeof parsed.hintsUsedByChallenge === 'object'
          ? parsed.hintsUsedByChallenge
          : {},
      solvedTimestamps:
        parsed.solvedTimestamps && typeof parsed.solvedTimestamps === 'object'
          ? parsed.solvedTimestamps
          : {},
    };
  } catch {
    return DEFAULT_CTF_ARENA_STATE;
  }
}

