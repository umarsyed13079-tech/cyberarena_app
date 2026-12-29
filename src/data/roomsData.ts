import { ADDITIONAL_TRAINING_ROOMS } from './additionalRoomsData';

export type RoomPathId = 'networking' | 'linux' | 'python' | 'web-security';

export type RoomDifficulty = 'Beginner' | 'Easy' | 'Intermediate';

export type RoomLabType =
  | 'network-sim'
  | 'ip-exercise'
  | 'dns-lookup'
  | 'linux-terminal'
  | 'web-sandbox';

export type RoomQuestionKind =
  | 'text'
  | 'choice'
  | 'command'
  | 'code'
  | 'match'
  | 'flag';

export interface RoomMatchPair {
  left: string;
  right: string;
}

export interface RoomQuestion {
  id: string;
  prompt: string;
  placeholder: string;
  acceptedAnswers: string[];
  hint: string;
  explanation: string;
  xp: number;
  kind?: RoomQuestionKind;
  choices?: string[];
  codeSnippet?: string;
  matchPairs?: RoomMatchPair[];
}

export interface RoomTask {
  id: string;
  title: string;
  summary: string;
  theory: string[];
  codeExample?: {
    label: string;
    content: string;
  };
  keyTakeaway: string;
  labType?: RoomLabType;
  labConfig?: {
    focusTab?: string;
    initialCommand?: string;
    missionHint?: string;
    targetDomain?: string;
    targetIp?: string;
    scenarioTitle?: string;
  };
  questions: RoomQuestion[];
  xp: number;
}

export interface TrainingRoom {
  id: string;
  slug: string;
  code: string;
  pathId: RoomPathId;
  pathLabel: string;
  title: string;
  difficulty: RoomDifficulty;
  estimatedMinutes: number;
  completionBonusXp: number;
  description: string;
  objectives: string[];
  tags: string[];
  tasks: RoomTask[];
}

export interface LearningPathMeta {
  id: RoomPathId;
  index: string;
  title: string;
  shortTitle: string;
  description: string;
  difficulty: RoomDifficulty;
  estimatedTime: string;
  highlights: string[];
}

export interface RoomBadgeDef {
  id: string;
  title: string;
  description: string;
  requirementLabel: string;
  check: (completedRoomIds: string[], rooms: TrainingRoom[]) => boolean;
}

export const LEARNING_PATHS: LearningPathMeta[] = [
  {
    id: 'networking',
    index: '01',
    title: 'Networking Fundamentals',
    shortTitle: 'Networking',
    description:
      'Trace how packets travel between devices, master IPv4 addressing, query fictional DNS servers, and audit TCP/UDP ports safely.',
    difficulty: 'Beginner',
    estimatedTime: '2.5 hrs',
    highlights: ['LAN & WAN packet flow', 'IPv4 subnets & DNS lookup', 'TCP handshake & port hygiene'],
  },
  {
    id: 'linux',
    index: '02',
    title: 'Linux Fundamentals',
    shortTitle: 'Linux',
    description:
      'Build real shell fluency in our browser-safe Linux terminal—navigating directories, reading logs, and locking down file permissions.',
    difficulty: 'Beginner',
    estimatedTime: '2 hrs',
    highlights: ['Core shell navigation', 'Directory tree & dotfiles', 'chmod octal permissions'],
  },
  {
    id: 'python',
    index: '03',
    title: 'Python for Cybersecurity',
    shortTitle: 'Python',
    description:
      'Learn defensive Python basics for automating repetitive triage, parsing authentication logs, and verifying file integrity safely.',
    difficulty: 'Easy',
    estimatedTime: '1.5 hrs',
    highlights: ['Clean defensive scripts', 'Parsing logs & JSON data', 'Hashing & triage automation'],
  },
  {
    id: 'web-security',
    index: '04',
    title: 'Web Security Fundamentals',
    shortTitle: 'Web Security',
    description:
      'Explore how browsers communicate over HTTP/HTTPS, inspect security headers, and neutralize common flaws inside fictional demo websites.',
    difficulty: 'Easy',
    estimatedTime: '1.8 hrs',
    highlights: ['Browser request lifecycle', 'HTTP headers & cookie flags', 'Input safety & CSRF defense'],
  },
];

export const TRAINING_ROOMS: TrainingRoom[] = [
  // =========================================================================
  // NETWORKING (5 rooms)
  // =========================================================================
  {
    id: 'room-net-fundamentals',
    slug: 'network-fundamentals',
    code: 'NET-R01',
    pathId: 'networking',
    pathLabel: 'Networking Fundamentals',
    title: 'Network Fundamentals',
    difficulty: 'Beginner',
    estimatedMinutes: 25,
    completionBonusXp: 100,
    description:
      'Understand how computers communicate over local networks (LAN) and the internet (WAN) using switches, routers, and layered protocols.',
    objectives: [
      'Differentiate LANs, WANs, switches, and routers.',
      'Understand how data is broken into packets before transmission.',
      'Identify the role of a default gateway in reaching external subnets.',
    ],
    tags: ['LAN/WAN', 'Packets', 'OSI Basics'],
    tasks: [
      {
        id: 't1-intro',
        title: 'How Devices Connect',
        summary: 'Learn the building blocks of home and enterprise networks.',
        theory: [
          'A computer network connects two or more devices so they can share data and services. A Local Area Network (LAN) spans a single room, office, or campus—typically managed by Ethernet switches and Wi-Fi access points.',
          'When a device needs to send traffic outside its own LAN, it hands the packet to a router (its default gateway). Connecting multiple LANs across cities or regions forms a Wide Area Network (WAN), with the internet being the largest WAN in existence.',
          'Think of a switch like a mailroom inside one building (delivering by MAC address) and a router like a postal sorting hub between cities (delivering by IP address).',
        ],
        codeExample: {
          label: 'Local-to-Remote Path',
          content: `[Laptop 10.24.0.15] -> [Office Switch] -> [Router / Gateway 10.24.0.1] -> [WAN / Server]`,
        },
        keyTakeaway: 'Switches move frames inside a LAN; routers forward packets between different networks.',
        questions: [
          {
            id: 'q1',
            prompt: 'Which network device forwards traffic between different networks using IP addresses?',
            placeholder: 'e.g. switch or router',
            acceptedAnswers: ['router', 'a router'],
            hint: 'Switches stay inside a single LAN; this device acts as your default gateway.',
            explanation: 'Routers connect separate IP networks and choose the best path for packets between them.',
            xp: 40,
          },
          {
            id: 'q2',
            prompt: 'What does LAN stand for?',
            placeholder: 'Three words...',
            acceptedAnswers: ['local area network'],
            hint: 'The opposite of Wide Area Network (WAN).',
            explanation: 'A Local Area Network covers a limited area such as a home, classroom, or office floor.',
            xp: 40,
          },
        ],
        xp: 50,
      },
      {
        id: 't2-packets',
        title: 'Packets and Interactive Simulator',
        summary: 'Explore how data moves inside the simulated network lab.',
        theory: [
          'Rather than sending a whole video or webpage in one huge chunk, networks split data into smaller packets. Each packet carries a header (source IP, destination IP, protocol) and a payload (the actual content).',
          'Splitting data into packets allows routers to share links fairly among thousands of users and retransmit only the single packet that drops—not the entire file.',
        ],
        keyTakeaway: 'Every packet combines routing headers with payload data so networks stay fast and resilient.',
        labType: 'network-sim',
        labConfig: {
          focusTab: 'tcp',
          scenarioTitle: 'Explore TCP vs UDP packet flow inside the simulator',
        },
        questions: [
          {
            id: 'q3',
            prompt: 'What part of a packet stores the source and destination addressing metadata?',
            placeholder: 'header or payload',
            acceptedAnswers: ['header', 'packet header', 'headers'],
            hint: 'It sits at the front of every packet, like an envelope address.',
            explanation: 'The header carries metadata needed for delivery; the payload carries the application data.',
            xp: 50,
          },
        ],
        xp: 60,
      },
    ],
  },
  {
    id: 'room-net-ip',
    slug: 'understanding-ip-addresses',
    code: 'NET-R02',
    pathId: 'networking',
    pathLabel: 'Networking Fundamentals',
    title: 'Understanding IP Addresses',
    difficulty: 'Beginner',
    estimatedMinutes: 30,
    completionBonusXp: 100,
    description:
      'Decode IPv4 addresses, distinguish private RFC 1918 ranges from public addresses, and practice CIDR subnet identification safely.',
    objectives: [
      'Read IPv4 dotted-decimal addresses (four 8-bit octets).',
      'Recognize private IPv4 ranges (10.x, 172.16–31.x, 192.168.x).',
      'Calculate usable host counts inside a /24 subnet.',
    ],
    tags: ['IPv4', 'CIDR', 'RFC 1918'],
    tasks: [
      {
        id: 't1-ipv4',
        title: 'Anatomy of an IPv4 Address',
        summary: 'Learn how 32-bit addresses split into network and host bits.',
        theory: [
          'An IPv4 address contains 32 bits displayed as four decimal numbers (octets) separated by dots—each ranging from 0 to 255. Example: 192.168.10.42.',
          'Organizations keep internal hosts on private RFC 1918 ranges: 10.0.0.0/8, 172.16.0.0/12, and 192.168.0.0/16. These addresses cannot be routed directly across the public internet; NAT translates them at the router.',
          'In security documentation and safe training labs, we also use RFC 5737 test ranges such as 192.0.2.0/24, 198.51.100.0/24, and 203.0.113.0/24 so no real person or host is ever targeted.',
        ],
        codeExample: {
          label: 'Common Reserved Ranges',
          content: `10.0.0.0/8      -> Private Enterprise LAN
172.16.0.0/12   -> Private Internal / Containers
192.168.0.0/16  -> Private Home / Office LAN
127.0.0.1       -> Loopback (localhost)
198.51.100.0/24 -> Safe Documentation / Lab Example`,
        },
        keyTakeaway: 'Private ranges isolate internal devices; 127.0.0.1 always refers to the local host itself.',
        questions: [
          {
            id: 'q1',
            prompt: 'Which IPv4 loopback address always points back to the current machine?',
            placeholder: 'e.g. 127.x.x.x',
            acceptedAnswers: ['127.0.0.1', 'localhost'],
            hint: 'It begins with 127 and ends with 1.',
            explanation: '127.0.0.1 (localhost) loops traffic directly inside the operating system without touching a physical card.',
            xp: 40,
          },
          {
            id: 'q2',
            prompt: 'Is 10.24.18.42 a private or public IPv4 address?',
            placeholder: 'private or public',
            acceptedAnswers: ['private', 'private ip', 'rfc 1918'],
            hint: 'Everything inside 10.0.0.0/8 belongs to RFC 1918.',
            explanation: '10.0.0.0/8 is reserved exclusively for private internal networks.',
            xp: 40,
          },
        ],
        xp: 50,
      },
      {
        id: 't2-ip-lab',
        title: 'IP & Subnet Exercise Lab',
        summary: 'Use the interactive IPv4 lab to inspect fictional training addresses.',
        theory: [
          'A CIDR suffix like /24 tells you how many leading bits belong to the network prefix. With 24 network bits, 8 host bits remain (2^8 = 256 total addresses, minus 2 reserved for network and broadcast = 254 usable hosts).',
          'Use the safe simulator below to switch between sample addresses and verify whether each belongs to a private, loopback, or documentation block.',
        ],
        keyTakeaway: 'A /24 IPv4 subnet provides 254 usable host addresses (subnet mask 255.255.255.0).',
        labType: 'ip-exercise',
        labConfig: {
          targetIp: '10.24.0.0/24',
          scenarioTitle: 'Inspect fictional internal & RFC 5737 subnets',
        },
        questions: [
          {
            id: 'q3',
            prompt: 'How many usable host addresses are available in a standard /24 IPv4 subnet?',
            placeholder: 'Enter number',
            acceptedAnswers: ['254'],
            hint: '256 total addresses minus the network ID and broadcast address.',
            explanation: 'A /24 subnet reserves .0 (network) and .255 (broadcast), leaving 254 assignable host IPs.',
            xp: 60,
          },
        ],
        xp: 60,
      },
    ],
  },
  {
    id: 'room-net-dns',
    slug: 'dns-discovery',
    code: 'NET-R03',
    pathId: 'networking',
    pathLabel: 'Networking Fundamentals',
    title: 'DNS Discovery',
    difficulty: 'Beginner',
    estimatedMinutes: 25,
    completionBonusXp: 100,
    description:
      'Discover how the Domain Name System turns memorable names into IP addresses—and run safe queries against fictional .arena.local domains.',
    objectives: [
      'Trace how recursive DNS resolvers translate domains to IPs.',
      'Distinguish A, AAAA, CNAME, MX, and TXT records.',
      'Spot why defenders monitor DNS TXT logs.',
    ],
    tags: ['DNS', 'Records', 'Safe Lookup'],
    tasks: [
      {
        id: 't1-records',
        title: 'DNS Record Types Explained',
        summary: 'Map the five record types every cybersecurity beginner should recognize.',
        theory: [
          'DNS acts like the internet’s directory service so people can type academy.arena.local instead of memorizing numeric IP addresses.',
          'Each DNS zone stores typed records: A (IPv4 address), AAAA (IPv6 address), CNAME (alias to another hostname), MX (mail server destination), and TXT (arbitrary text used for SPF/DKIM email verification and lab checks).',
        ],
        codeExample: {
          label: 'Common DNS Record Types',
          content: `A      -> Maps domain to IPv4 (e.g. 10.24.1.10)
AAAA   -> Maps domain to IPv6 (e.g. 2001:db8::10)
CNAME  -> Alias pointing to another domain name
MX     -> Specifies mail exchange servers
TXT    -> Verification text (SPF, DKIM, domain checks)`,
        },
        keyTakeaway: 'Knowing A, AAAA, CNAME, MX, and TXT records lets you audit traffic and spot unusual queries quickly.',
        questions: [
          {
            id: 'q1',
            prompt: 'Which DNS record type maps a hostname directly to an IPv4 address?',
            placeholder: 'e.g. A, MX, TXT',
            acceptedAnswers: ['a', 'a record'],
            hint: 'It is a single letter—the most common record type.',
            explanation: 'A records resolve domain names to 32-bit IPv4 addresses; AAAA resolves IPv6.',
            xp: 40,
          },
          {
            id: 'q2',
            prompt: 'Which record type directs email traffic to a domain’s mail servers?',
            placeholder: 'e.g. MX',
            acceptedAnswers: ['mx', 'mx record'],
            hint: 'Stands for Mail Exchange.',
            explanation: 'MX records tell sending mail servers which hosts accept mail for a domain.',
            xp: 40,
          },
        ],
        xp: 50,
      },
      {
        id: 't2-dns-lab',
        title: 'Fictional DNS Lookup Lab',
        summary: 'Query fictional internal domains in the simulated DNS resolver.',
        theory: [
          'Use the safe DNS lookup tool below to inspect records for fictional training domains—no real internet requests or external scans ever leave your browser.',
          'Try querying academy.arena.local with record type TXT to uncover the lab verification token.',
        ],
        keyTakeaway: 'TXT records are helpful for email trust checks and security audits—always inspect them carefully.',
        labType: 'dns-lookup',
        labConfig: {
          targetDomain: 'academy.arena.local',
          scenarioTitle: 'Query fictional CyberArena DNS zone records',
        },
        questions: [
          {
            id: 'q3',
            prompt: 'Query academy.arena.local for its TXT record and submit the training flag.',
            placeholder: 'CYBERARENA{...}',
            acceptedAnswers: ['CYBERARENA{dns_txt_verified}'],
            hint: 'Select academy.arena.local, choose TXT, and click Run Query.',
            explanation: 'The TXT record on academy.arena.local returns CYBERARENA{dns_txt_verified}.',
            xp: 60,
          },
        ],
        xp: 60,
      },
    ],
  },
  {
    id: 'room-net-tcp-udp',
    slug: 'tcp-and-udp',
    code: 'NET-R04',
    pathId: 'networking',
    pathLabel: 'Networking Fundamentals',
    title: 'TCP and UDP',
    difficulty: 'Easy',
    estimatedMinutes: 30,
    completionBonusXp: 110,
    description:
      'Compare reliable connection-oriented TCP three-way handshakes with fast connectionless UDP datagrams.',
    objectives: [
      'List the exact order of the TCP three-way handshake (SYN, SYN-ACK, ACK).',
      'Recognize when applications prefer TCP vs. UDP.',
      'Spot why handshake monitoring matters for firewalls.',
    ],
    tags: ['TCP', 'UDP', 'Handshake'],
    tasks: [
      {
        id: 't1-handshake',
        title: 'The TCP Three-Way Handshake',
        summary: 'Understand how reliable connections begin before data flows.',
        theory: [
          'TCP (Transmission Control Protocol) guarantees ordered, error-checked delivery. Before sending HTTP or SSH data, the client and server perform a three-way handshake: SYN -> SYN-ACK -> ACK.',
          'UDP (User Datagram Protocol) skips the handshake entirely for maximum speed and minimal overhead—ideal for DNS queries, streaming audio/video, and live voice calls where minor packet loss beats waiting for retransmissions.',
        ],
        keyTakeaway: 'TCP prioritizes reliability via SYN / SYN-ACK / ACK; UDP prioritizes low latency.',
        labType: 'network-sim',
        labConfig: {
          focusTab: 'tcp',
          scenarioTitle: 'Step through TCP handshake and compare against UDP flow',
        },
        questions: [
          {
            id: 'q1',
            prompt: 'Which TCP flag does the client send FIRST to initiate a three-way handshake?',
            placeholder: 'e.g. SYN',
            acceptedAnswers: ['syn'],
            hint: 'Short for Synchronize.',
            explanation: 'The client starts with SYN, the server answers SYN-ACK, and the client completes with ACK.',
            xp: 50,
          },
          {
            id: 'q2',
            prompt: 'Which protocol skips connection setup for faster, connectionless delivery?',
            placeholder: 'TCP or UDP',
            acceptedAnswers: ['udp'],
            hint: 'Used by DNS lookups and live video calls.',
            explanation: 'UDP sends datagrams without establishing a session handshake.',
            xp: 50,
          },
        ],
        xp: 60,
      },
    ],
  },
  {
    id: 'room-net-ports',
    slug: 'network-ports',
    code: 'NET-R05',
    pathId: 'networking',
    pathLabel: 'Networking Fundamentals',
    title: 'Network Ports',
    difficulty: 'Easy',
    estimatedMinutes: 30,
    completionBonusXp: 120,
    description:
      'Learn well-known service ports (22, 23, 53, 80, 443, 3306) and practice identifying exposed legacy services in a safe audit table.',
    objectives: [
      'Memorize critical service ports used by web, DNS, SSH, and databases.',
      'Spot unencrypted legacy services like Telnet (23) and HTTP (80).',
      'Apply least-exposure firewall hygiene.',
    ],
    tags: ['Ports', 'Firewall', 'Audit'],
    tasks: [
      {
        id: 't1-ports-audit',
        title: 'Auditing Service Ports Safely',
        summary: 'Use the simulated port table to inspect listening services.',
        theory: [
          'While IP addresses locate a computer, port numbers (0–65535) identify which specific application on that computer receives the traffic. Ports 0–1023 are well-known system ports.',
          'During defensive audits, always watch for unencrypted remote admin ports like Telnet (23/TCP) and directly exposed database ports like MySQL (3306/TCP) that should never be open to untrusted networks.',
        ],
        keyTakeaway: 'Close unused ports and replace cleartext protocols (Telnet/HTTP) with encrypted ones (SSH/HTTPS).',
        labType: 'network-sim',
        labConfig: {
          focusTab: 'ports',
          scenarioTitle: 'Inspect the simulated CyberArena service port inventory',
        },
        questions: [
          {
            id: 'q1',
            prompt: 'Which TCP port number is the standard port for encrypted SSH administration?',
            placeholder: 'Port number',
            acceptedAnswers: ['22', '22/tcp'],
            hint: 'It sits one below Telnet (23).',
            explanation: 'SSH runs on port 22/TCP by default and encrypts credentials and terminal traffic.',
            xp: 50,
          },
          {
            id: 'q2',
            prompt: 'Which open legacy port in the simulator sends credentials in plaintext and should be disabled?',
            placeholder: 'Port number',
            acceptedAnswers: ['23', '23/tcp', 'telnet'],
            hint: 'Check the High Risk row in the Ports simulator tab.',
            explanation: 'Port 23 (Telnet) transmits data unencrypted—always replace it with SSH.',
            xp: 60,
          },
        ],
        xp: 70,
      },
    ],
  },

  // =========================================================================
  // LINUX (4 rooms)
  // =========================================================================
  {
    id: 'room-lin-intro',
    slug: 'linux-introduction',
    code: 'LNX-R01',
    pathId: 'linux',
    pathLabel: 'Linux Fundamentals',
    title: 'Linux Introduction',
    difficulty: 'Beginner',
    estimatedMinutes: 20,
    completionBonusXp: 100,
    description:
      'Meet the Linux kernel, distributions, and shell—and run your first safe identity commands inside CyberArena’s browser terminal.',
    objectives: [
      'Understand why Linux powers cloud servers and security tools.',
      'Run basic identity commands (whoami, hostname, pwd) in the simulator.',
      'Recognize the difference between standard users and root.',
    ],
    tags: ['Linux', 'Kernel', 'Shell'],
    tasks: [
      {
        id: 't1-linux-why',
        title: 'Your First Simulated Shell',
        summary: 'Discover the kernel, distributions, and your active simulated user.',
        theory: [
          'Linux is an open-source operating system kernel created in 1991. Combined with system utilities and package managers, it forms distributions like Ubuntu, Debian, Fedora, and Red Hat Enterprise Linux.',
          'Security analysts rely on the Linux shell because it is fast, scriptable, transparent, and runs almost every web server, container, and SOC appliance worldwide.',
        ],
        keyTakeaway: 'The shell gives you direct, scriptable control over files, processes, and logs.',
        labType: 'linux-terminal',
        labConfig: {
          missionHint: 'Try typing: whoami   and   uname -a',
        },
        questions: [
          {
            id: 'q1',
            prompt: 'Run "whoami" in the terminal above. What username is returned?',
            placeholder: 'Enter username',
            acceptedAnswers: ['analyst'],
            hint: 'Click Run after typing whoami in the simulated terminal.',
            explanation: 'Your simulated session runs as the standard non-root user "analyst".',
            xp: 50,
          },
          {
            id: 'q2',
            prompt: 'Which Linux command prints your current working directory?',
            placeholder: '3-letter command',
            acceptedAnswers: ['pwd'],
            hint: 'Short for Print Working Directory.',
            explanation: 'pwd displays the full path of the directory you are currently standing in.',
            xp: 50,
          },
        ],
        xp: 50,
      },
    ],
  },
  {
    id: 'room-lin-commands',
    slug: 'linux-commands',
    code: 'LNX-R02',
    pathId: 'linux',
    pathLabel: 'Linux Fundamentals',
    title: 'Linux Commands',
    difficulty: 'Beginner',
    estimatedMinutes: 25,
    completionBonusXp: 110,
    description:
      'Practice everyday defensive commands—ls, cat, grep, and navigation flags—to inspect files and search simulated authentication logs.',
    objectives: [
      'List normal and hidden files with ls -la.',
      'Read file contents using cat.',
      'Search security log files using grep.',
    ],
    tags: ['ls', 'cat', 'grep'],
    tasks: [
      {
        id: 't1-cmd-grep',
        title: 'Searching Logs with grep',
        summary: 'Filter simulated SSH authentication logs to spot repeated failures.',
        theory: [
          'Combining simple single-purpose commands makes Linux extraordinarily effective during incident triage. Use ls to list files, cat to inspect small files, and grep to filter only matching lines from large logs.',
          'Remember that flags modify behavior: ls -la shows long permissions (-l) plus hidden dotfiles starting with a period (-a).',
        ],
        codeExample: {
          label: 'Log Filtering Example',
          content: `grep Failed /var/log/auth.log
# Returns only lines containing "Failed"`,
        },
        keyTakeaway: 'grep cuts through noise so analysts spot repeated login failures in seconds.',
        labType: 'linux-terminal',
        labConfig: {
          missionHint: 'Run: grep Failed /var/log/auth.log',
        },
        questions: [
          {
            id: 'q1',
            prompt: 'Which simulated IP address generated the repeated "Failed password" alerts in /var/log/auth.log?',
            placeholder: 'e.g. 198.51.100.x',
            acceptedAnswers: ['198.51.100.42'],
            hint: 'Run grep Failed /var/log/auth.log inside the simulated terminal.',
            explanation: '198.51.100.42 (an RFC 5737 test IP) logged three consecutive failed SSH attempts.',
            xp: 60,
          },
          {
            id: 'q2',
            prompt: 'Which command flag makes "ls" include hidden dotfiles?',
            placeholder: 'e.g. -a',
            acceptedAnswers: ['-a', 'a', '-la', '-al'],
            hint: 'Short for "all".',
            explanation: 'Passing -a (or combining it as -la) reveals dotfiles starting with a dot.',
            xp: 40,
          },
        ],
        xp: 60,
      },
    ],
  },
  {
    id: 'room-lin-files',
    slug: 'files-and-directories',
    code: 'LNX-R03',
    pathId: 'linux',
    pathLabel: 'Linux Fundamentals',
    title: 'Files and Directories',
    difficulty: 'Beginner',
    estimatedMinutes: 25,
    completionBonusXp: 110,
    description:
      'Navigate the Linux single-tree filesystem (/etc, /var/log, /home) and uncover hidden configuration files inside the simulated shell.',
    objectives: [
      'Understand core top-level directories (/etc, /var/log, /home).',
      'Move between directories using cd and relative/absolute paths.',
      'Reveal and read hidden dotfiles securely.',
    ],
    tags: ['Filesystem', 'Dotfiles', 'Navigation'],
    tasks: [
      {
        id: 't1-hidden',
        title: 'Exploring the Tree & Dotfiles',
        summary: 'Find where configs, logs, and user files live—then read a hidden file.',
        theory: [
          'Linux uses one unified directory tree starting at root (/). Configuration files usually sit under /etc, system and authentication logs live under /var/log, and user personal folders sit in /home/<username>.',
          'Any filename starting with a dot (.) is hidden from plain ls output—often used for .ssh keys, .bashrc settings, or .env configuration files.',
        ],
        keyTakeaway: 'Never overlook dotfiles during audits; run ls -la to inspect the entire directory.',
        labType: 'linux-terminal',
        labConfig: {
          missionHint: 'Run: ls -la   followed by: cat .secret_flag',
        },
        questions: [
          {
            id: 'q1',
            prompt: 'Which top-level Linux directory holds system configuration files like os-release?',
            placeholder: '/...',
            acceptedAnswers: ['/etc', 'etc'],
            hint: 'It is a 3-letter directory directly under /.',
            explanation: '/etc stores host-level configuration files for Linux services and the OS itself.',
            xp: 40,
          },
          {
            id: 'q2',
            prompt: 'Reveal hidden files in ~ and submit the flag inside .secret_flag.',
            placeholder: 'CYBER{...}',
            acceptedAnswers: ['CYBER{hidden_dotfiles_matter}'],
            hint: 'Use ls -la and then cat .secret_flag in the simulated terminal.',
            explanation: 'Dotfiles like .secret_flag are hidden from plain ls, so ls -la is essential.',
            xp: 60,
          },
        ],
        xp: 60,
      },
    ],
  },
  {
    id: 'room-lin-perms',
    slug: 'linux-permissions',
    code: 'LNX-R04',
    pathId: 'linux',
    pathLabel: 'Linux Fundamentals',
    title: 'Linux Permissions',
    difficulty: 'Easy',
    estimatedMinutes: 30,
    completionBonusXp: 120,
    description:
      'Decode rwx symbolic permissions and octal chmod modes, then harden an exposed simulated SSH private key.',
    objectives: [
      'Convert read (4), write (2), and execute (1) bits into octal modes.',
      'Spot overly permissive world-readable private keys.',
      'Use chmod 600 to enforce owner-only access.',
    ],
    tags: ['chmod', 'Octal', 'SSH Keys'],
    tasks: [
      {
        id: 't1-chmod',
        title: 'Hardening SSH Key Permissions',
        summary: 'Practice least privilege inside the simulated ~/.ssh directory.',
        theory: [
          'Every Linux file stores three permission triplets: Owner (u), Group (g), and Others (o). Each triplet maps to numeric weights: Read = 4, Write = 2, Execute = 1.',
          'Adding the weights gives octal modes: rwx = 7, rw- = 6, r-- = 4, --- = 0. Private SSH keys must always use mode 600 (-rw-------) so no other local user can read or steal them.',
        ],
        codeExample: {
          label: 'Octal Math Cheat Sheet',
          content: `r = 4  |  w = 2  |  x = 1
600  -> -rw-------  (Owner read/write only — safe for SSH keys)
644  -> -rw-r--r--  (World-readable — unsafe for secrets!)
755  -> -rwxr-xr-x  (Standard executable script/dir)`,
        },
        keyTakeaway: 'Private keys and secret backups must use chmod 600 to prevent local exposure.',
        labType: 'linux-terminal',
        labConfig: {
          missionHint: 'Run: ls -la ~/.ssh   and then: chmod 600 ~/.ssh/id_ed25519',
        },
        questions: [
          {
            id: 'q1',
            prompt: 'What single octal digit represents Read (4) + Write (2) with no execute?',
            placeholder: 'Single digit',
            acceptedAnswers: ['6'],
            hint: '4 + 2 = ?',
            explanation: '6 grants read and write permissions without execute.',
            xp: 40,
          },
          {
            id: 'q2',
            prompt: 'What chmod command restricts ~/.ssh/id_ed25519 to owner read/write only?',
            placeholder: 'chmod ...',
            acceptedAnswers: ['chmod 600 ~/.ssh/id_ed25519', 'chmod 0600 ~/.ssh/id_ed25519', '600', 'chmod 600 id_ed25519'],
            hint: 'Use mode 600 on ~/.ssh/id_ed25519 inside the simulator.',
            explanation: 'chmod 600 ~/.ssh/id_ed25519 updates permissions to -rw-------.',
            xp: 60,
          },
        ],
        xp: 60,
      },
    ],
  },

  // =========================================================================
  // PYTHON FOR CYBERSECURITY (2 bonus complete rooms so all 4 paths work!)
  // =========================================================================
  {
    id: 'room-py-basics',
    slug: 'python-security-basics',
    code: 'PYT-R01',
    pathId: 'python',
    pathLabel: 'Python for Cybersecurity',
    title: 'Python Security Basics',
    difficulty: 'Beginner',
    estimatedMinutes: 25,
    completionBonusXp: 100,
    description:
      'Learn how security analysts use Python variables, lists, and functions to inspect structured alert data safely.',
    objectives: [
      'Understand why Python is ideal for blue-team triage automation.',
      'Spot unsafe string handling vs. clean parameterized data.',
      'Use built-in libraries before adding external dependencies.',
    ],
    tags: ['Python', 'Automation', 'Lists'],
    tasks: [
      {
        id: 't1-py-intro',
        title: 'Clean Scripting for Defenders',
        summary: 'Read a minimal defensive Python alert check.',
        theory: [
          'Python’s clear syntax and rich standard library (json, hashlib, collections, csv, pathlib) let defenders write reliable triage scripts in minutes instead of manually scanning thousands of log lines.',
          'Always prefer built-in standard library modules for routine hashing, parsing, and counting—they reduce supply-chain risk and run everywhere.',
        ],
        codeExample: {
          label: 'alert_summary.py (safe snippet)',
          content: `from collections import Counter

failed_ips = ["198.51.100.14", "203.0.113.8", "198.51.100.14"]
print(Counter(failed_ips).most_common(1))
# Output: [('198.51.100.14', 2)]`,
        },
        keyTakeaway: 'Standard library modules like collections.Counter keep security scripts small and dependable.',
        questions: [
          {
            id: 'q1',
            prompt: 'Which Python standard library module provides the Counter class?',
            placeholder: 'Module name',
            acceptedAnswers: ['collections'],
            hint: 'Look at line 1 of alert_summary.py.',
            explanation: 'collections.Counter tallies repeated items like IP addresses or usernames automatically.',
            xp: 50,
          },
          {
            id: 'q2',
            prompt: 'Which built-in Python module computes SHA-256 file integrity hashes?',
            placeholder: 'Module name',
            acceptedAnswers: ['hashlib'],
            hint: 'Combines the words "hash" and "lib".',
            explanation: 'hashlib provides SHA-256, SHA-512, and other secure cryptographic digest functions.',
            xp: 50,
          },
        ],
        xp: 50,
      },
    ],
  },
  {
    id: 'room-py-logs',
    slug: 'log-parsing-with-python',
    code: 'PYT-R02',
    pathId: 'python',
    pathLabel: 'Python for Cybersecurity',
    title: 'Log Parsing with Python',
    difficulty: 'Easy',
    estimatedMinutes: 30,
    completionBonusXp: 120,
    description:
      'Practice reading simulated security logs with Python context managers, extracting source IPs, and ranking repeated failures.',
    objectives: [
      'Use "with open(...)" so file handles always close cleanly.',
      'Spot patterns in authentication logs quickly.',
      'Avoid loading untrusted inputs into eval() or raw shell calls.',
    ],
    tags: ['Logs', 'Parsing', 'Safety'],
    tasks: [
      {
        id: 't1-py-safe-logs',
        title: 'Safe File Reading & Pattern Extraction',
        summary: 'Use context managers and avoid dangerous execution helpers.',
        theory: [
          'Always open log files using a context manager (`with open(path, "r", encoding="utf-8") as handle:`) so files close automatically even if an exception occurs.',
          'Never pass raw log lines into `eval()`, `exec()`, or `os.system()`—an attacker can embed arbitrary characters inside a username or HTTP User-Agent string.',
        ],
        codeExample: {
          label: 'safe_log_check.py',
          content: `with open("auth.log", "r", encoding="utf-8") as f:
    failed = [line for line in f if "Failed password" in line]
print(f"Total failures: {len(failed)}")`,
        },
        keyTakeaway: 'Treat every log line as untrusted data—parse it strictly as text, never execute it.',
        questions: [
          {
            id: 'q1',
            prompt: 'Which Python keyword starts a context manager that closes files automatically?',
            placeholder: '4-letter keyword',
            acceptedAnswers: ['with'],
            hint: 'Seen at the beginning of safe_log_check.py.',
            explanation: 'The "with" statement guarantees cleanup when leaving the block.',
            xp: 50,
          },
          {
            id: 'q2',
            prompt: 'Should untrusted log data ever be passed into Python’s eval() function? (yes/no)',
            placeholder: 'yes or no',
            acceptedAnswers: ['no'],
            hint: 'eval() executes arbitrary Python code.',
            explanation: 'Never pass untrusted input to eval(), exec(), or unsanitized shell commands.',
            xp: 50,
          },
        ],
        xp: 60,
      },
    ],
  },

  // =========================================================================
  // WEB SECURITY (3 rooms)
  // =========================================================================
  {
    id: 'room-web-how',
    slug: 'how-websites-work',
    code: 'WEB-R01',
    pathId: 'web-security',
    pathLabel: 'Web Security Fundamentals',
    title: 'How Websites Work',
    difficulty: 'Beginner',
    estimatedMinutes: 25,
    completionBonusXp: 100,
    description:
      'Trace the full browser-to-server request lifecycle and inspect a fictional CyberArena demo portal safely inside our sandbox.',
    objectives: [
      'Follow the journey from DNS lookup to HTML/JS rendering.',
      'Separate frontend browser code from trusted backend enforcement.',
      'Understand why client-side checks alone are never sufficient security.',
    ],
    tags: ['Browser', 'Backend', 'Trust Boundary'],
    tasks: [
      {
        id: 't1-lifecycle',
        title: 'Client, Server, and Trust Boundaries',
        summary: 'See what runs in the browser versus what the server must protect.',
        theory: [
          'When you visit a site, your browser resolves the domain via DNS, opens a TLS connection on port 443, sends an HTTP request, and renders the HTML, CSS, and JavaScript returned by the server.',
          'Because users control everything executing inside their own browser, frontend validation is for user convenience only. Authentication, permissions, pricing, and input sanitization must always be enforced on the server.',
        ],
        keyTakeaway: 'Never trust the browser to enforce security rules—always verify on the server.',
        labType: 'web-sandbox',
        labConfig: {
          focusTab: 'lifecycle',
          scenarioTitle: 'Explore fictional portal: https://notes.cyberlab.local',
        },
        questions: [
          {
            id: 'q1',
            prompt: 'Where must critical authorization and permission checks always be enforced?',
            placeholder: 'client or server',
            acceptedAnswers: ['server', 'backend', 'on the server'],
            hint: 'Users can modify anything running inside their own browser.',
            explanation: 'Server-side authorization prevents attackers from bypassing client-side UI restrictions.',
            xp: 50,
          },
        ],
        xp: 50,
      },
    ],
  },
  {
    id: 'room-web-http',
    slug: 'http-fundamentals',
    code: 'WEB-R02',
    pathId: 'web-security',
    pathLabel: 'Web Security Fundamentals',
    title: 'HTTP Fundamentals',
    difficulty: 'Beginner',
    estimatedMinutes: 30,
    completionBonusXp: 110,
    description:
      'Inspect HTTP methods, status codes, TLS encryption, and defensive cookie flags inside our fictional web response sandbox.',
    objectives: [
      'Distinguish GET, POST, PUT, and DELETE methods.',
      'Read common status codes (200, 301, 401, 403, 404, 500).',
      'Harden session cookies using Secure, HttpOnly, and SameSite.',
    ],
    tags: ['HTTP', 'HTTPS', 'Cookies'],
    tasks: [
      {
        id: 't1-http-headers',
        title: 'Inspecting Headers & Hardening Cookies',
        summary: 'Toggle cookie flags in the sandbox and see how risk changes immediately.',
        theory: [
          'HTTP transmits structured requests (method, path, headers, body) and responses (status code, headers, body). HTTPS wraps HTTP inside TLS encryption so eavesdroppers cannot read passwords or session tokens.',
          'Three cookie attributes work together for defense-in-depth: Secure (HTTPS only), HttpOnly (blocks JavaScript document.cookie access), and SameSite (protects against cross-site request forgery).',
        ],
        keyTakeaway: 'Always set Secure, HttpOnly, and SameSite attributes on session cookies.',
        labType: 'web-sandbox',
        labConfig: {
          focusTab: 'headers',
          scenarioTitle: 'Harden simulated Set-Cookie headers on notes.cyberlab.local',
        },
        questions: [
          {
            id: 'q1',
            prompt: 'Which HTTP status code means "Unauthorized" (authentication required)?',
            placeholder: '3-digit code',
            acceptedAnswers: ['401'],
            hint: '403 means Forbidden; the one for missing login is 40_.',
            explanation: '401 signals missing or invalid authentication; 403 signals insufficient permissions.',
            xp: 40,
          },
          {
            id: 'q2',
            prompt: 'Which cookie flag stops client-side JavaScript from reading a session cookie?',
            placeholder: 'Cookie attribute',
            acceptedAnswers: ['httponly', 'http-only', 'http only'],
            hint: 'Toggle the defensive switches in the Web Sandbox above.',
            explanation: 'HttpOnly hides session cookies from document.cookie, reducing XSS session-theft impact.',
            xp: 60,
          },
        ],
        xp: 60,
      },
    ],
  },
  {
    id: 'room-web-basics',
    slug: 'web-security-basics',
    code: 'WEB-R03',
    pathId: 'web-security',
    pathLabel: 'Web Security Fundamentals',
    title: 'Web Security Basics',
    difficulty: 'Easy',
    estimatedMinutes: 30,
    completionBonusXp: 120,
    description:
      'Practice spotting the root causes of SQL Injection, XSS, and CSRF—and apply safe defenses inside our fictional web sandbox.',
    objectives: [
      'Explain how parameterized queries stop SQL Injection.',
      'Explain how output escaping and CSP mitigate XSS.',
      'Understand CSRF defense with SameSite cookies and tokens.',
    ],
    tags: ['SQLi', 'XSS', 'CSRF'],
    tasks: [
      {
        id: 't1-owasp-sandbox',
        title: 'Defensive Controls Sandbox',
        summary: 'Compare vulnerable vs. hardened patterns safely inside the fictional demo app.',
        theory: [
          'Most common web flaws share one root cause: treating untrusted user input as executable code (SQL syntax, HTML/JavaScript, or unverified cross-site requests).',
          'Defense is straightforward when built in from day one: parameterized queries for databases, contextual output escaping + CSP for browsers, and SameSite cookies + anti-CSRF tokens for state-changing requests.',
        ],
        keyTakeaway: 'Separate data from code at every layer: SQL, HTML, and shell execution.',
        labType: 'web-sandbox',
        labConfig: {
          focusTab: 'defenses',
          scenarioTitle: 'Toggle SQLi, XSS, and CSRF defenses on shop-demo.arena.local',
        },
        questions: [
          {
            id: 'q1',
            prompt: 'What database query technique safely separates SQL code from user input?',
            placeholder: 'e.g. parameterized queries',
            acceptedAnswers: [
              'parameterized queries',
              'parameterized query',
              'prepared statements',
              'prepared statement',
              'parameterization',
            ],
            hint: 'Also called prepared statements.',
            explanation: 'Parameterized queries bind user data separately so input can never alter SQL structure.',
            xp: 60,
          },
          {
            id: 'q2',
            prompt: 'Which HTTP header restricts which script sources a browser is allowed to execute?',
            placeholder: 'Header name or acronym',
            acceptedAnswers: ['csp', 'content-security-policy', 'content security policy'],
            hint: 'Abbreviated as CSP.',
            explanation: 'Content-Security-Policy (CSP) helps block unauthorized injected scripts in the browser.',
            xp: 50,
          },
        ],
        xp: 60,
      },
    ],
  },
  ...ADDITIONAL_TRAINING_ROOMS,
];

export const ROOM_BADGES: RoomBadgeDef[] = [
  {
    id: 'rb-first-room',
    title: 'Academy Recruit',
    description: 'Complete your first CyberArena training room.',
    requirementLabel: '1 room completed',
    check: (ids) => ids.length >= 1,
  },
  {
    id: 'rb-net-path',
    title: 'Packet Pathfinder',
    description: 'Complete all 5 Networking Fundamentals rooms.',
    requirementLabel: '5/5 Networking rooms',
    check: (ids, rooms) => {
      const target = rooms.filter((r) => r.pathId === 'networking').map((r) => r.id);
      return target.every((id) => ids.includes(id));
    },
  },
  {
    id: 'rb-linux-path',
    title: 'Shell Operator',
    description: 'Complete all 5 Linux Fundamentals rooms.',
    requirementLabel: '5/5 Linux rooms',
    check: (ids, rooms) => {
      const target = rooms.filter((r) => r.pathId === 'linux').map((r) => r.id);
      return target.every((id) => ids.includes(id));
    },
  },
  {
    id: 'rb-web-path',
    title: 'Web Sentinel',
    description: 'Complete all 5 Web Security Fundamentals rooms.',
    requirementLabel: '5/5 Web Security rooms',
    check: (ids, rooms) => {
      const target = rooms.filter((r) => r.pathId === 'web-security').map((r) => r.id);
      return target.every((id) => ids.includes(id));
    },
  },
  {
    id: 'rb-python-path',
    title: 'Script Defender',
    description: 'Complete all 5 Python for Cybersecurity rooms.',
    requirementLabel: '5/5 Python rooms',
    check: (ids, rooms) => {
      const target = rooms.filter((r) => r.pathId === 'python').map((r) => r.id);
      return target.every((id) => ids.includes(id));
    },
  },
  {
    id: 'rb-all-rooms',
    title: 'Virtual Academy Master',
    description: 'Finish every training room inside CyberArena.',
    requirementLabel: '20/20 rooms',
    check: (ids, rooms) => ids.length >= rooms.length,
  },
];

export function getRoomBySlug(slug?: string): TrainingRoom | null {
  if (!slug) return null;
  return TRAINING_ROOMS.find((room) => room.slug === slug) ?? null;
}

export function getRoomTotalXp(room: TrainingRoom): number {
  const tasksXp = room.tasks.reduce(
    (sum, task) => sum + task.xp + task.questions.reduce((qs, q) => qs + q.xp, 0),
    0,
  );
  return tasksXp + room.completionBonusXp;
}

export function getRoomsForPath(pathId: RoomPathId): TrainingRoom[] {
  return TRAINING_ROOMS.filter((room) => room.pathId === pathId);
}
