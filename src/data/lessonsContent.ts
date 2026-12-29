import type { LessonContent } from '../types';

export const LESSON_CONTENT: Record<string, LessonContent> = {
  // Networking Fundamentals
  'net-intro': {
    overview:
      'A computer network connects two or more devices so they can share data, services, and resources reliably. Security engineers understand network architecture first because every attack and defense happens across a network boundary.',
    keyPoints: [
      'Local Area Networks (LANs) connect devices inside an office, lab, or home router boundary.',
      'Wide Area Networks (WANs) link separate LANs across cities or cloud regions.',
      'The OSI and TCP/IP models divide communication into layers—physical, link, network, transport, and application.',
      'Routers forward packets between different networks; switches deliver frames within the same LAN.',
    ],
    exampleLabel: 'Request Path Snapshot',
    exampleCode: `[Laptop] -> [Switch (LAN)] -> [Router / Gateway] -> [Internet] -> [Web Server]
Layer 7: HTTP GET /login
Layer 4: TCP port 443 (TLS encrypted)
Layer 3: IP packet (src -> dst)`,
    takeaway:
      'Mapping how devices connect helps you place firewalls, monitoring sensors, and access rules at the exact right chokepoints.',
  },
  'net-ip': {
    overview:
      'Every device communicating on an IP network needs a logical address. IPv4 addresses are 32-bit values written as four octets (for example, 192.168.10.25), and CIDR notation defines how large a subnet is.',
    keyPoints: [
      'Private IPv4 ranges (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16) are reserved for internal networks.',
      'Public IPv4 addresses are globally routable across the internet.',
      'A /24 subnet mask (255.255.255.0) holds 256 total addresses, with 254 usable host addresses.',
      'The default gateway forwards packets destined outside the local subnet.',
    ],
    exampleLabel: 'Common CIDR Subnets',
    exampleCode: `10.10.1.0/24   -> 254 usable hosts  (255.255.255.0)
10.10.0.0/16   -> 65,534 hosts      (255.255.0.0)
192.168.1.1    -> Typical gateway   (local router)`,
    takeaway:
      'Segmenting servers and user laptops into separate subnets limits how far an attacker can move inside a network.',
  },
  'net-dns': {
    overview:
      'The Domain Name System (DNS) translates human-friendly domain names like example.org into numeric IP addresses so applications know where to connect.',
    keyPoints: [
      'A records map hostnames to IPv4 addresses; AAAA records map to IPv6 addresses.',
      'CNAME records alias one domain name to another canonical name.',
      'MX records direct email traffic to the domain mail servers.',
      'DNS query logs are one of the highest-signal sources for spotting suspicious outbound traffic.',
    ],
    exampleLabel: 'Inspecting a DNS Record',
    exampleCode: `$ dig +short example.org A
93.184.216.34

$ dig +short example.org MX
0 .`,
    takeaway:
      'Monitoring unusual newly registered domains or sudden spikes in DNS queries helps defenders catch malware callbacks early.',
  },
  'net-tcp-udp': {
    overview:
      'At the transport layer, TCP and UDP control how data travels between applications. TCP guarantees ordered, reliable delivery while UDP favors speed and low overhead.',
    keyPoints: [
      'TCP establishes a session with a three-way handshake: SYN, SYN-ACK, ACK.',
      'TCP tracks sequence numbers and retransmits lost packets automatically.',
      'UDP sends connectionless datagrams with minimal header overhead.',
      'HTTPS, SSH, and SMTP rely on TCP; DNS lookups, DHCP, and streaming media commonly use UDP.',
    ],
    exampleLabel: 'TCP Three-Way Handshake',
    exampleCode: `Client  --- [SYN]      seq=100          --->  Server
Client  <-- [SYN-ACK]  seq=300 ack=101  ----  Server
Client  --- [ACK]      seq=101 ack=301  --->  Server
[Connection Established]`,
    takeaway:
      'Recognizing incomplete SYN floods or unexpected UDP traffic bursts makes network anomalies easier to diagnose quickly.',
  },
  'net-ports': {
    overview:
      'Network ports (0 to 65535) identify specific services listening on a single IP address. Combining an IP address with a port number creates a socket endpoint.',
    keyPoints: [
      'Well-known ports range from 0 to 1023 and map to standard system services.',
      'Port 22 is SSH (encrypted remote shell); Port 23 is Telnet (unencrypted legacy shell).',
      'Port 80 serves HTTP traffic; Port 443 serves TLS-encrypted HTTPS traffic.',
      'Port 53 handles DNS queries; Port 3389 handles Windows Remote Desktop (RDP).',
    ],
    exampleLabel: 'Service Port Audit',
    exampleCode: `PORT     STATE   SERVICE   SECURITY NOTE
22/tcp   open    ssh       Prefer key-only auth
23/tcp   open    telnet    Disable (plaintext)
443/tcp  open    https     Required TLS encryption
3389/tcp closed  rdp       Keep off public internet`,
    takeaway:
      'Every open port widens your attack surface. Close unused services and restrict administrative ports to trusted subnets.',
  },
  'net-security': {
    overview:
      'Network security layers controls across perimeter, internal segments, and endpoints so no single failure compromises the whole environment.',
    keyPoints: [
      'Stateful firewalls allow only explicitly approved inbound and outbound connections.',
      'VLANs and subnets isolate databases, guest devices, and employee workstations.',
      'Encrypted protocols (TLS, SSH, WireGuard) protect credentials and payloads in transit.',
      'Baseline traffic captures let defenders spot abnormal connections quickly.',
    ],
    exampleLabel: 'Least-Privilege Firewall Policy',
    exampleCode: `ALLOW  tcp  any          -> 10.20.1.10:443  (Public HTTPS)
ALLOW  tcp  10.20.0.0/24 -> 10.20.2.5:5432  (App to DB)
DENY   any  any          -> any             (Default deny)`,
    takeaway:
      'Default-deny policies paired with strong encryption turn flat, fragile networks into defensible environments.',
  },

  // Linux Fundamentals (10 lessons)
  'lin-intro': {
    overview:
      'Linux is an open-source operating system built around the Linux kernel. Because it is stable, transparent, and scriptable, most production servers, firewalls, and security analysis environments run Linux.',
    keyPoints: [
      'The kernel manages hardware, memory, storage, and running processes.',
      'User-space tools and shells sit on top of the kernel so you can control the system.',
      'Open-source visibility makes Linux easier to inspect, customize, and harden.',
    ],
    exampleLabel: 'Check system identity',
    exampleCode: `$ whoami
analyst
$ uname -sr
Linux 6.8.0-generic`,
    takeaway:
      'Understanding Linux gives you direct visibility into the systems defenders protect every day.',
  },
  'lin-distros': {
    overview:
      'A Linux distribution bundles the Linux kernel with a package manager, default system utilities, and security update policies tailored to different workloads.',
    keyPoints: [
      'Debian and Ubuntu use APT (.deb packages) and are widely chosen for beginners and cloud servers.',
      'Fedora and Red Hat Enterprise Linux use DNF (.rpm packages) in many enterprise environments.',
      'Always prefer actively supported Long-Term Support (LTS) releases for production infrastructure.',
    ],
    exampleLabel: 'Inspect distribution details',
    exampleCode: `$ cat /etc/os-release
NAME="Ubuntu"
VERSION="24.04 LTS (Noble Numbat)"`,
    takeaway:
      'Knowing which distribution family you are using tells you which package manager and config paths to expect.',
  },
  'lin-terminal': {
    overview:
      'The terminal connects you to a command interpreter called a shell (commonly bash or zsh). Mastering command syntax helps you work quickly on remote servers without a graphical interface.',
    keyPoints: [
      'Commands follow the pattern: command [options] [arguments].',
      'Press Tab to autocomplete paths and use the Up arrow to recall previous commands.',
      'Use man <command> or --help to verify flags directly inside the terminal.',
    ],
    exampleLabel: 'Explore shell context',
    exampleCode: `$ echo "$SHELL"
/bin/bash
$ pwd
/home/analyst
$ man ls`,
    takeaway:
      'Tab completion and manual pages reduce typos and make learning new commands effortless.',
  },
  'lin-fs': {
    overview:
      'Linux organizes every disk and virtual resource beneath a single root directory written as /. Knowing where configuration files and audit logs reside speeds up troubleshooting and investigations.',
    keyPoints: [
      '/etc stores system-wide configuration files such as SSH and firewall rules.',
      '/var/log holds authentication, web server, and kernel audit logs.',
      '/tmp is world-writable temporary storage worth checking during incident triage.',
    ],
    exampleLabel: 'Core directory layout',
    exampleCode: `/
├── etc/        System configuration files
├── home/       Standard user home directories
├── opt/        Optional third-party software
├── tmp/        Temporary writable workspace
└── var/log/    System and service audit logs`,
    takeaway:
      'A clear mental map of the Linux directory tree helps you find critical security artifacts fast.',
  },
  'lin-commands': {
    overview:
      'Linux favors small single-purpose tools that work together. Combining text filters with pipes lets you turn massive log files into concise answers in seconds.',
    keyPoints: [
      'Use ls -la to view hidden dotfiles alongside permissions and ownership.',
      'Use cat, head, tail, and less to read log files safely without editing them.',
      'Chain commands with | (pipe) to filter output using grep, sort, and wc.',
    ],
    exampleLabel: 'Filter authentication logs',
    exampleCode: `$ ls -la /var/log
$ grep "Failed password" /var/log/auth.log | tail -n 5
$ wc -l /var/log/auth.log`,
    takeaway:
      'Pipes and grep are essential daily tools for extracting useful clues from noisy system logs.',
  },
  'lin-perms': {
    overview:
      'Every file and directory defines access rights for three classes: Owner, Group, and Others. Properly scoped permissions prevent unauthorized users from reading credentials or altering scripts.',
    keyPoints: [
      'Permission values map to read (r = 4), write (w = 2), and execute (x = 1).',
      'chmod 600 restricts a private file to owner read and write access only.',
      'Avoid granting world-writable (777) permissions on scripts or configuration files.',
    ],
    exampleLabel: 'Secure a private SSH key',
    exampleCode: `$ ls -l ~/.ssh/id_ed25519
-rw-r--r-- 1 analyst analyst 419 id_ed25519

$ chmod 600 ~/.ssh/id_ed25519
-rw------- 1 analyst analyst 419 id_ed25519`,
    takeaway:
      'Always apply least-privilege permissions to secrets, private keys, and executable scripts.',
  },
  'lin-users': {
    overview:
      'Separating user accounts and service accounts limits damage if one account is compromised. Administrators should work from standard accounts and invoke sudo strictly when elevated privileges are needed.',
    keyPoints: [
      'Account metadata lives in /etc/passwd while group memberships live in /etc/group.',
      'Use chown user:group file to update ownership cleanly.',
      'Review sudo access regularly so only trusted accounts can run administrative commands.',
    ],
    exampleLabel: 'Inspect current user and groups',
    exampleCode: `$ id
uid=1000(analyst) gid=1000(analyst) groups=1000(analyst),27(sudo)
$ sudo chown analyst:analyst notes.txt`,
    takeaway:
      'Never stay logged in as root for routine tasks—standard accounts paired with sudo keep systems accountable.',
  },
  'lin-processes': {
    overview:
      'Every running application in Linux executes as a process with a unique Process ID (PID). Monitoring processes and listening sockets helps defenders verify what software is actually running on a host.',
    keyPoints: [
      'ps aux lists running processes, their owners, and CPU or memory consumption.',
      'systemctl status checks managed background services and startup states.',
      'ss -tulnp connects open network ports directly to the processes listening on them.',
    ],
    exampleLabel: 'Audit active processes and sockets',
    exampleCode: `$ ps aux | grep sshd
$ systemctl status ssh --no-pager
$ ss -tulnp`,
    takeaway:
      'Pair process inspection with listening-port checks to quickly spot unexpected services.',
  },
  'lin-packages': {
    overview:
      'Package managers fetch signed software bundles from verified repositories and handle dependencies automatically. Keeping packages patched is one of the highest-impact security practices available.',
    keyPoints: [
      'Update repository metadata and install security patches regularly.',
      'Prefer official distribution repositories over unverified download scripts.',
      'Remove unused packages to shrink the system attack surface.',
    ],
    exampleLabel: 'Update packages on Ubuntu/Debian',
    exampleCode: `$ sudo apt update
$ sudo apt upgrade -y
$ sudo apt remove unused-package`,
    takeaway:
      'Timely patching through verified repositories closes known vulnerabilities before attackers exploit them.',
  },
  'lin-security': {
    overview:
      'Baseline Linux hardening combines simple, repeatable controls: disable unused access paths, require cryptographic authentication, filter inbound traffic, and watch authentication logs for abuse.',
    keyPoints: [
      'Disable direct root SSH login and enforce key-based authentication.',
      'Enable a host firewall with a default-deny policy for incoming traffic.',
      'Check auth logs and scheduled cron jobs periodically for suspicious changes.',
    ],
    exampleLabel: 'Baseline SSH and firewall policy',
    exampleCode: `# /etc/ssh/sshd_config
PermitRootLogin no
PasswordAuthentication no

$ sudo ufw default deny incoming
$ sudo ufw allow 22/tcp
$ sudo ufw enable`,
    takeaway:
      'Consistent baseline hardening blocks the vast majority of automated attacks against Linux servers.',
  },

  // Python for Cybersecurity (10 lessons)
  'py-intro': {
    overview:
      'Python is a readable, versatile programming language widely used across cybersecurity for parsing logs, checking configurations, validating network services, and automating repetitive analysis.',
    keyPoints: [
      'Clean syntax makes security scripts easy to write, read, and audit.',
      'The standard library includes networking, file, JSON, regex, and hashing tools out of the box.',
      'Small defensive scripts often save hours of manual log review.',
    ],
    exampleLabel: 'hello_cyberarena.py',
    exampleCode: `platform = "CyberArena"
print(f"Welcome to {platform} — Learn. Practice. Defend.")`,
    takeaway:
      'Starting with small, clear Python scripts builds real automation skills from day one.',
  },
  'py-install': {
    overview:
      'Running Python cleanly starts with confirming your version, using a dedicated virtual environment per project, and executing scripts directly from the command line.',
    keyPoints: [
      'Use python3 --version to verify that a modern Python 3 release is installed.',
      'Create isolated environments with python3 -m venv .venv to avoid package conflicts.',
      'Keep scripts organized in dedicated project folders.',
    ],
    exampleLabel: 'Terminal setup',
    exampleCode: `$ python3 --version
Python 3.12.3

$ python3 -m venv .venv
$ source .venv/bin/activate
$ python3 check_host.py`,
    takeaway:
      'Virtual environments keep security tooling predictable and prevent dependency breakages.',
  },
  'py-vars': {
    overview:
      'Variables label values in memory while data types tell Python how to compare, combine, and validate them safely when processing logs or security configurations.',
    keyPoints: [
      'Use str for IP addresses, hostnames, usernames, and raw log lines.',
      'Use int for TCP/UDP port numbers, HTTP status codes, and event counters.',
      'Use bool (True/False) for clear checks such as is_encrypted or is_blocked.',
    ],
    exampleLabel: 'variables_example.py',
    exampleCode: `host = "198.51.100.14"
port = 443
failed_attempts = 4
uses_tls = True

print(host, port, failed_attempts, uses_tls)`,
    takeaway:
      'Choosing accurate types prevents subtle comparison bugs in alert thresholds and parsers.',
  },
  'py-control': {
    overview:
      'Control flow turns static scripts into useful analyzers. Conditions decide whether an event needs review, and loops let your script examine thousands of entries consistently.',
    keyPoints: [
      'Use if, elif, and else to classify ports, status codes, or login counts.',
      'Iterate over lists or log lines using readable for loops.',
      'Combine comparison operators carefully to avoid missing edge cases.',
    ],
    exampleLabel: 'threshold_check.py',
    exampleCode: `ports = [22, 23, 80, 443]

for port in ports:
    if port == 23:
        print(f"Port {port}: review legacy unencrypted Telnet")
    else:
        print(f"Port {port}: recorded")`,
    takeaway:
      'Simple conditions and loops form the backbone of automated log triage and policy checks.',
  },
  'py-functions': {
    overview:
      'Functions break complex scripts into small, focused building blocks. Giving each check its own function makes scripts easier to test, read, and reuse across future projects.',
    keyPoints: [
      'Define functions with def and descriptive snake_case names.',
      'Return structured values (booleans, lists, dicts) instead of only printing text.',
      'Keep each function focused on a single job such as parsing or validating.',
    ],
    exampleLabel: 'port_helper.py',
    exampleCode: `def is_secure_port(port: int) -> bool:
    secure_ports = {22, 443, 636, 993}
    return port in secure_ports

print(is_secure_port(23))   # False
print(is_secure_port(443))  # True`,
    takeaway:
      'Small, well-named functions turn one-off snippets into reliable defensive utilities.',
  },
  'py-collections': {
    overview:
      'Security data arrives as collections of events and structured records. Lists preserve order, sets track unique indicators quickly, and dictionaries map keys to counts or metadata.',
    keyPoints: [
      'Use lists to collect ordered log entries or detected findings.',
      'Use sets to deduplicate indicators such as IP addresses or domains.',
      'Use dictionaries to associate usernames or IPs with event counts.',
    ],
    exampleLabel: 'indicators.py',
    exampleCode: `failed_ips = ["198.51.100.14", "203.0.113.8", "198.51.100.14"]
unique_ips = set(failed_ips)

counts = {}
for ip in failed_ips:
    counts[ip] = counts.get(ip, 0) + 1

print("Unique:", unique_ips)
print("Counts:", counts)`,
    takeaway:
      'Dictionaries and sets make deduplicating and counting security events fast and concise.',
  },
  'py-files': {
    overview:
      'Most investigative workflows start with files—plain-text logs, CSV exports, or JSON feeds. Using context managers ensures file handles close automatically even when errors occur.',
    keyPoints: [
      'Always open files with the with statement to prevent leaked file handles.',
      'Iterate line by line when reading large logs instead of loading everything into memory.',
      'Use Python’s built-in json module to inspect and export structured findings.',
    ],
    exampleLabel: 'read_auth_log.py',
    exampleCode: `with open("auth.log", "r", encoding="utf-8") as log_file:
    matches = [
        line.strip()
        for line in log_file
        if "Failed password" in line
    ]

print(f"Found {len(matches)} failed login lines")`,
    takeaway:
      'Safe streaming reads keep your scripts responsive even on multi-gigabyte log files.',
  },
  'py-networking': {
    overview:
      'Python’s standard socket library lets you resolve DNS names and verify whether authorized services are reachable. Always use short timeouts and test strictly on systems you own or have permission to check.',
    keyPoints: [
      'Use socket.gethostbyname() to resolve a domain name to an IPv4 address.',
      'Always set explicit timeouts so unresponsive hosts never hang your script.',
      'Only run network checks against authorized lab or internal targets.',
    ],
    exampleLabel: 'connectivity_check.py',
    exampleCode: `import socket

def check_port(host: str, port: int, timeout: float = 1.5) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.settimeout(timeout)
        return sock.connect_ex((host, port)) == 0

print("Local SSH open:", check_port("127.0.0.1", 22))`,
    takeaway:
      'Combining context managers and timeouts keeps network checks safe, clean, and reliable.',
  },
  'py-automation': {
    overview:
      'Automation shines on consistent, repeatable tasks: confirming downloads match published hashes, tallying noisy IP addresses, and writing concise shift summaries for review.',
    keyPoints: [
      'Use hashlib.sha256() to verify whether a file has been altered.',
      'Use collections.Counter to surface the most frequent alert sources instantly.',
      'Keep scripts dependency-free where possible so they run easily on clean hosts.',
    ],
    exampleLabel: 'hash_and_tally.py',
    exampleCode: `from collections import Counter
import hashlib

sample_bytes = b"cyberarena-baseline-config"
digest = hashlib.sha256(sample_bytes).hexdigest()
print("SHA-256:", digest)

ips = ["198.51.100.14", "203.0.113.8", "198.51.100.14"]
print("Top source:", Counter(ips).most_common(1))`,
    takeaway:
      'Automating integrity checks and log tallies frees analysts to focus on real investigations.',
  },
  'py-projects': {
    overview:
      'The best way to lock in your skills is to assemble clean end-to-end tools. Start with small, well-scoped defensive utilities that solve a real everyday problem.',
    keyPoints: [
      'Log Summary CLI: read auth logs and export the top failed source IPs as JSON.',
      'File Integrity Monitor: record SHA-256 baselines and flag unexpected edits.',
      'HTTP Header Checker: verify HTTPS, HSTS, and cookie flags on authorized apps.',
    ],
    exampleLabel: 'project_outline.py',
    exampleCode: `from pathlib import Path
import hashlib, json

def build_baseline(folder: str) -> dict[str, str]:
    baseline: dict[str, str] = {}
    for path in Path(folder).glob("*"):
        if path.is_file():
            baseline[path.name] = hashlib.sha256(path.read_bytes()).hexdigest()
    return baseline

print(json.dumps(build_baseline("."), indent=2))`,
    takeaway:
      'Shipping small, well-documented defensive tools turns foundational syntax into lasting cybersecurity skill.',
  },

  // Web Security Fundamentals (10 lessons)
  'web-intro': {
    overview:
      'Web applications sit directly on the public internet and manage accounts, private records, and business logic. Strong web security starts by assuming every incoming request from a browser can be modified or abused.',
    keyPoints: [
      'Never rely solely on client-side form validation or hidden fields for security.',
      'Separate untrusted user input from executable queries, templates, and commands.',
      'Apply defense in depth so no single mistake exposes user data.',
    ],
    exampleLabel: 'Core trust boundary',
    exampleCode: `[Browser / Untrusted Client]
        |  (HTTP Request: validate & authorize!)
        v
[Application Server]  --->  [Database (Parameterized)]`,
    takeaway:
      'Treat every value arriving from the client as untrusted until validated and authorized on the server.',
  },
  'web-how': {
    overview:
      'Understanding how browsers, web servers, APIs, and databases cooperate reveals exactly where vulnerabilities appear and where defensive checks belong.',
    keyPoints: [
      'The browser resolves the domain via DNS, connects over TLS, and sends an HTTP request.',
      'The server executes business logic, queries storage, and returns HTML or JSON.',
      'Frontend code handles presentation; backend code enforces security rules.',
    ],
    exampleLabel: 'Typical page request',
    exampleCode: `1. Browser resolves example.org via DNS
2. TLS handshake encrypts the connection
3. GET /dashboard HTTP/1.1 -> Server
4. Server verifies session -> Queries DB -> Returns HTML/JSON`,
    takeaway:
      'Knowing every hop between browser and database makes it clear where each security control must live.',
  },
  'web-http': {
    overview:
      'HTTP defines how browsers and servers exchange requests and responses. HTTPS wraps HTTP in TLS encryption so third parties cannot inspect or tamper with sensitive data in transit.',
    keyPoints: [
      'Common methods include GET, POST, PUT, PATCH, and DELETE.',
      'Cookies storing sessions should include Secure, HttpOnly, and SameSite flags.',
      'Strict-Transport-Security (HSTS) forces browsers to always use HTTPS.',
    ],
    exampleLabel: 'Hardened HTTP response headers',
    exampleCode: `HTTP/1.1 200 OK
Strict-Transport-Security: max-age=31536000; includeSubDomains
Set-Cookie: session_id=9f2a4c8d; Path=/; Secure; HttpOnly; SameSite=Lax
X-Content-Type-Options: nosniff`,
    takeaway:
      'HTTPS combined with hardened cookie flags closes off eavesdropping and common session theft paths.',
  },
  'web-auth': {
    overview:
      'Authentication verifies who a user is, while authorization decides what that user may read or modify. Broken access control occurs whenever a server forgets to verify ownership before returning data.',
    keyPoints: [
      'Enforce authorization checks on every protected API endpoint and server action.',
      'Check both role (admin vs. member) and record ownership on user-specific objects.',
      'Return generic login errors and rate-limit repeated failed sign-in attempts.',
    ],
    exampleLabel: 'Server-side ownership check',
    exampleCode: `// Verify both authentication and ownership on the server
if (!session.user) {
  return new Response('Unauthorized', { status: 401 });
}
if (record.ownerId !== session.user.id) {
  return new Response('Forbidden', { status: 403 });
}`,
    takeaway:
      'A signed-in user should only ever access records the server explicitly confirms they own.',
  },
  'web-sqli': {
    overview:
      'SQL injection happens when untrusted input is glued directly into a database query string, allowing attackers to change query meaning and expose or modify unintended records.',
    keyPoints: [
      'String concatenation blurs the boundary between SQL commands and user data.',
      'Parameterized queries (prepared statements) keep SQL structure strictly separated from values.',
      'Use least-privilege database accounts so apps only hold the permissions they need.',
    ],
    exampleLabel: 'Safe parameterized query',
    exampleCode: `-- Unsafe: builds SQL with raw string concatenation
SELECT id, email FROM users WHERE email = '<untrusted input>';

-- Safe: placeholder binds user input strictly as data
SELECT id, email FROM users WHERE email = ?;`,
    takeaway:
      'Always use parameterized queries or vetted ORM bindings—never concatenate user input into SQL.',
  },
  'web-xss': {
    overview:
      'Cross-Site Scripting occurs when a browser executes untrusted user content as JavaScript inside a web page, enabling session hijacking, defacement, or unauthorized actions.',
    keyPoints: [
      'Reflected XSS echoes untrusted request values directly back in the response.',
      'Stored XSS persists untrusted markup inside a database viewed by other users.',
      'Render untrusted text with safe escaping and deploy a strict Content-Security-Policy.',
    ],
    exampleLabel: 'Safe vs. unsafe DOM rendering',
    exampleCode: `// Unsafe: parses user text as executable HTML
commentEl.innerHTML = userComment;

// Safe: renders user input strictly as plain text
commentEl.textContent = userComment;`,
    takeaway:
      'Contextual output encoding, HttpOnly cookies, and CSP work together to stop injected browser scripts.',
  },
  'web-csrf': {
    overview:
      'CSRF tricks a signed-in user’s browser into submitting an unintended state-changing request—such as updating an email or changing settings—to a site where they already hold an active session cookie.',
    keyPoints: [
      'Set SameSite=Lax or SameSite=Strict on session cookies.',
      'Require unpredictable anti-CSRF tokens on state-changing POST, PUT, and DELETE routes.',
      'Never perform account or data mutations inside GET requests.',
    ],
    exampleLabel: 'CSRF-resistant cookie header',
    exampleCode: `Set-Cookie: session_id=9f2a4c8d; Path=/; Secure; HttpOnly; SameSite=Lax

# Plus verify a server-issued CSRF token on form submissions`,
    takeaway:
      'Combining SameSite cookies with server-verified CSRF tokens stops cross-site forged requests.',
  },
  'web-passwords': {
    overview:
      'Passwords should never be stored in plain text or with fast hashes like MD5 or bare SHA-256. Slow salted password hashing keeps breached databases dramatically harder to crack.',
    keyPoints: [
      'Hash passwords with Argon2id, bcrypt, or scrypt using unique per-user salts.',
      'Support long passphrases and avoid forcing fragile composition rules.',
      'Offer Multi-Factor Authentication (MFA) to protect high-value accounts.',
    ],
    exampleLabel: 'Password storage guidance',
    exampleCode: `Avoid:  plain text, MD5, SHA-1, unsalted SHA-256
Prefer: Argon2id (recommended) or bcrypt with strong cost factor
Bonus:  Add passkeys or TOTP multi-factor authentication`,
    takeaway:
      'Slow adaptive salted hashing paired with MFA dramatically reduces credential-theft impact.',
  },
  'web-secure-dev': {
    overview:
      'Fixing vulnerabilities during design and coding is far cheaper than responding to breaches later. Small repeatable engineering habits eliminate the most common web flaws before deployment.',
    keyPoints: [
      'Validate incoming JSON payloads and form inputs against strict allow-lists on the server.',
      'Keep API keys, database URLs, and signing secrets in server-side environment variables.',
      'Return friendly errors to users while keeping stack traces strictly in private server logs.',
    ],
    exampleLabel: 'Environment secret hygiene',
    exampleCode: `# Good: read private keys only on the server
const dbUrl = process.env.DATABASE_URL;

# Bad: never hardcode secrets in client code or Git commits`,
    takeaway:
      'Strict server validation, clean secret management, and regular updates prevent most routine incidents.',
  },
  'web-best': {
    overview:
      'Strong web security comes from verifying essentials consistently before every release and monitoring applications continuously after launch.',
    keyPoints: [
      'Enable HTTPS everywhere with HSTS, X-Content-Type-Options, and Content-Security-Policy.',
      'Audit third-party packages frequently and remove unused dependencies.',
      'Test security controls strictly on apps you own or have written permission to assess.',
    ],
    exampleLabel: 'Pre-launch security checklist',
    exampleCode: `[x] HTTPS and HSTS configured
[x] Parameterized database queries on every route
[x] Secure, HttpOnly, SameSite session cookies
[x] Server-side auth and ownership checks verified
[x] Secrets stored in server environment variables
[x] Dependencies audited and patched`,
    takeaway:
      'Consistent security checklists catch high-impact risks long before real users ever encounter them.',
  },
};
