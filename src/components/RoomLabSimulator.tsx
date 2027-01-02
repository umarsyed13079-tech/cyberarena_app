import { useRef, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Globe,
  Network,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  TerminalSquare,
} from 'lucide-react';
import { INITIAL_SIMULATED_FILES } from '../data/arenaData';
import type { RoomLabType } from '../data/roomsData';

interface RoomLabSimulatorProps {
  labType: RoomLabType;
  config?: {
    focusTab?: string;
    missionHint?: string;
    targetDomain?: string;
    targetIp?: string;
    scenarioTitle?: string;
  };
}

// ============================================================================
// 1. SIMULATED LINUX TERMINAL (pure browser state — zero real shell execution)
// ============================================================================
const SIM_DIRS = new Set(['/', '/home', '/home/analyst', '/home/analyst/.ssh', '/var', '/var/log', '/etc']);

function resolveSimPath(cwd: string, target: string): string {
  const expanded = target.replace(/^~(?=\/|$)/, '/home/analyst');
  const combined = expanded.startsWith('/') ? expanded : `${cwd}/${expanded}`;
  const parts = combined.split('/').filter(Boolean);
  const out: string[] = [];
  for (const part of parts) {
    if (part === '.') continue;
    if (part === '..') out.pop();
    else out.push(part);
  }
  return '/' + out.join('/');
}

function MiniLinuxTerminal({ hint }: { hint?: string }) {
  const [cwd, setCwd] = useState('/home/analyst');
  const [input, setInput] = useState('');
  const [sshMode, setSshMode] = useState('-rw-r--r--');
  const [history, setHistory] = useState<string[]>([]);
  const [lines, setLines] = useState<Array<{ id: number; kind: 'cmd' | 'out'; text: string }>>([
    { id: 1, kind: 'out', text: 'CyberArena Browser Shell (safe simulation). Type "help" to start.' },
  ]);
  const nextIdRef = useRef(2);

  const runCmd = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    setHistory((prev) => [...prev.slice(-19), trimmed]);
    const tokens = trimmed.split(/\s+/);
    const cmd = tokens[0].toLowerCase();
    const args = tokens.slice(1);
    const prompt = `analyst@arena:${cwd === '/home/analyst' ? '~' : cwd}$ ${trimmed}`;

    if (cmd === 'clear') {
      setLines([]);
      return;
    }

    let output = '';
    if (cmd === 'help') {
      output =
        'Available safe commands:\n' +
        '  help                  Show this command list\n' +
        '  ls [-la] [dir]        List directory contents\n' +
        '  cd <dir>              Change simulated directory (~, .., /var/log, /etc, ~/.ssh)\n' +
        '  pwd                   Print current directory\n' +
        '  whoami                Print current user identity\n' +
        '  cat <file>            Display simulated file contents\n' +
        '  grep <term> <file>    Search lines inside a simulated file\n' +
        '  chmod <mode> <file>   Update simulated SSH key permissions\n' +
        '  ps [aux]              List simulated running processes\n' +
        '  ipconfig              Show simulated network interface details\n' +
        '  ping <host>           Send simulated ICMP echo requests (lab hosts only)\n' +
        '  hostname | uname [-a] | echo <text> | date | history | clear';
    } else if (cmd === 'whoami') {
      output = 'analyst';
    } else if (cmd === 'hostname') {
      output = 'arena-lab';
    } else if (cmd === 'pwd') {
      output = cwd;
    } else if (cmd === 'echo') {
      output = args.join(' ').replace(/^["']|["']$/g, '');
    } else if (cmd === 'date') {
      output = new Date().toUTCString();
    } else if (cmd === 'history') {
      output = history.length
        ? history.map((h, i) => `  ${i + 1}  ${h}`).join('\n')
        : '  1  (run a few commands to build history)';
    } else if (cmd === 'ipconfig' || cmd === 'ifconfig') {
      output =
        'Ethernet adapter eth0 (Simulated Lab NIC):\n' +
        '   IPv4 Address . . . . . : 10.24.1.15\n' +
        '   Subnet Mask  . . . . . : 255.255.255.0 (/24)\n' +
        '   Default Gateway  . . . : 10.24.1.1\n' +
        '   DNS Server . . . . . . : 10.24.1.2 (arena.local)\n' +
        '   Status . . . . . . . . : Connected (isolated sandbox)';
    } else if (cmd === 'ping') {
      const targetHost = (args[0] ?? '127.0.0.1').toLowerCase();
      const allowed: Record<string, string> = {
        '127.0.0.1': '127.0.0.1',
        localhost: '127.0.0.1',
        '10.24.1.10': '10.24.1.10',
        '10.24.1.1': '10.24.1.1',
        '198.51.100.14': '198.51.100.14',
        'academy.arena.local': '10.24.1.10',
        'gateway.local': '10.24.1.1',
      };
      const resolvedIp = allowed[targetHost];
      if (!resolvedIp) {
        output =
          `Simulated ping safety guard: "${targetHost}" is not in the offline lab range.\n` +
          'Try: ping 127.0.0.1, ping 10.24.1.10, or ping academy.arena.local';
      } else {
        output =
          `PING ${targetHost} (${resolvedIp}) 56(84) bytes of data [SIMULATED]:\n` +
          `64 bytes from ${resolvedIp}: icmp_seq=1 ttl=64 time=1.2 ms\n` +
          `64 bytes from ${resolvedIp}: icmp_seq=2 ttl=64 time=1.1 ms\n` +
          `64 bytes from ${resolvedIp}: icmp_seq=3 ttl=64 time=1.3 ms\n` +
          `--- ${targetHost} ping statistics ---\n` +
          '3 packets transmitted, 3 received, 0% packet loss';
      }
    } else if (cmd === 'ps') {
      output =
        'USER       PID   %CPU  %MEM  COMMAND\n' +
        'root         1    0.1   0.2  /sbin/init\n' +
        'root       244    0.0   0.3  /usr/sbin/sshd -D\n' +
        'www-data   412    0.3   0.8  nginx: worker process\n' +
        'analyst    884    0.0   0.4  sim-shell --isolated\n' +
        'svc_demo   991    4.2   1.1  /tmp/.beacon.sh  # CYBERARENA{spot_rogue_pid}';
    } else if (cmd === 'uname') {
      output = args.includes('-a') ? 'Linux arena-lab 6.8.0-simulated #1 x86_64 CyberArena' : 'Linux';
    } else if (cmd === 'cd') {
      const target = args[0] ? resolveSimPath(cwd, args[0]) : '/home/analyst';
      if (SIM_DIRS.has(target)) {
        setCwd(target);
      } else {
        output = `cd: ${args[0]}: No such directory`;
      }
    } else if (cmd === 'ls') {
      const flags = args.filter((a) => a.startsWith('-')).join('');
      const showAll = flags.includes('a');
      const longFmt = flags.includes('l');
      const pathArg = args.find((a) => !a.startsWith('-'));
      const target = pathArg ? resolveSimPath(cwd, pathArg) : cwd;

      if (target === '/home/analyst') {
        output = longFmt
          ? [
              ...(showAll
                ? [
                    'drwxr-xr-x 3 analyst analyst 4096 Dec 28 08:00 .',
                    'drwxr-xr-x 3 root    root    4096 Dec 28 08:00 ..',
                    '-rw------- 1 analyst analyst   68 Dec 28 08:02 .secret_flag',
                    'drwx------ 2 analyst analyst 4096 Dec 28 08:02 .ssh',
                  ]
                : []),
              '-rw-r--r-- 1 analyst analyst  149 Dec 28 08:01 README.txt',
            ].join('\n')
          : showAll
            ? '.  ..  .secret_flag  .ssh  README.txt'
            : 'README.txt';
      } else if (target === '/home/analyst/.ssh') {
        output = longFmt
          ? `${sshMode} 1 analyst analyst 128 Dec 28 08:02 id_ed25519\n-rw-r--r-- 1 analyst analyst  82 Dec 28 08:02 id_ed25519.pub`
          : 'id_ed25519  id_ed25519.pub';
      } else if (target === '/var/log') {
        output = longFmt ? '-rw-r----- 1 root adm 512 Dec 28 08:15 auth.log' : 'auth.log';
      } else if (target === '/etc') {
        output = longFmt ? '-rw-r--r-- 1 root root 74 Dec 28 08:00 os-release' : 'os-release';
      } else if (target === '/') {
        output = 'etc  home  var';
      } else {
        output = `ls: cannot access '${pathArg ?? target}': No such directory`;
      }
    } else if (cmd === 'cat') {
      const target = args[0] ? resolveSimPath(cwd, args[0]) : '';
      output = INITIAL_SIMULATED_FILES[target] ?? `cat: ${args[0] ?? ''}: No such file`;
    } else if (cmd === 'grep') {
      if (args.length < 2) {
        output = 'Usage: grep <pattern> <file>';
      } else {
        const pattern = args[0].replace(/^["']|["']$/g, '').toLowerCase();
        const target = resolveSimPath(cwd, args[1]);
        const content = INITIAL_SIMULATED_FILES[target];
        if (!content) output = `grep: ${args[1]}: No such file`;
        else {
          const matches = content.split('\n').filter((line) => line.toLowerCase().includes(pattern));
          output = matches.length ? matches.join('\n') : '(no matching lines)';
        }
      }
    } else if (cmd === 'chmod') {
      if (args.length < 2) {
        output = 'Usage: chmod <mode> <file>';
      } else if (resolveSimPath(cwd, args[1]) === '/home/analyst/.ssh/id_ed25519') {
        if (args[0] === '600' || args[0] === '0600') {
          setSshMode('-rw-------');
          output = 'Updated ~/.ssh/id_ed25519 permissions to -rw------- (600) — owner read/write only.';
        } else {
          output = `Set mode ${args[0]} on id_ed25519. Try 600 for private SSH keys.`;
        }
      } else {
        output = 'Simulated shell allows chmod on ~/.ssh/id_ed25519 only.';
      }
    } else {
      output = `${cmd}: command not in simulated shell. Type "help" for available commands.`;
    }

    setLines((prev) => [
      ...prev,
      { id: nextIdRef.current++, kind: 'cmd', text: prompt },
      ...(output ? [{ id: nextIdRef.current++, kind: 'out' as const, text: output }] : []),
    ]);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    runCmd(input);
    setInput('');
  };

  const quickCommands = [
    'help',
    'whoami',
    'ls -la',
    'ipconfig',
    'ping 10.24.1.10',
    'ps aux',
    'cat .secret_flag',
    'grep Failed /var/log/auth.log',
    'chmod 600 ~/.ssh/id_ed25519',
  ];

  return (
    <div className="overflow-hidden rounded-xl border border-[#2E2E2E] bg-[#111111]">
      <div className="flex items-center justify-between border-b border-[#2E2E2E] bg-[#1A1A1A] px-4 py-2.5 text-xs">
        <span className="inline-flex items-center gap-2 text-[#F5F5F4] font-medium" style={{ fontFamily: 'var(--font-mono)' }}>
          <TerminalSquare className="h-4 w-4 text-[#34D399]" />
          <span>analyst@arena-lab (Simulated Terminal)</span>
        </span>
        <button
          type="button"
          onClick={() => {
            setCwd('/home/analyst');
            setSshMode('-rw-r--r--');
            setLines([{ id: nextIdRef.current++, kind: 'out', text: 'Shell reset. Type "help" to start.' }]);
          }}
          className="inline-flex items-center gap-1 text-[#A8A29E] hover:text-white cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset</span>
        </button>
      </div>

      {hint && (
        <div className="border-b border-[#2E2E2E] bg-[#111111] px-4 py-2 text-xs text-[#A8A29E]">
          Suggested try: <span className="text-[#34D399]" style={{ fontFamily: 'var(--font-mono)' }}>{hint}</span>
        </div>
      )}

      <div
        tabIndex={0}
        role="region"
        aria-label="Room terminal output"
        className="h-56 overflow-y-auto p-3 sm:p-4 space-y-2 text-xs leading-relaxed focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#34D399]"
        style={{ fontFamily: 'var(--font-mono)' }}
      >
        {lines.map((line) => (
          <pre
            key={line.id}
            className={`whitespace-pre-wrap break-words ${line.kind === 'cmd' ? 'text-[#34D399] font-medium' : 'text-[#F5F5F4]'}`}
          >
            {line.text}
          </pre>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-[#2E2E2E] bg-[#111111] px-3 sm:px-4 py-2.5">
        <span className="inline-flex items-center text-xs font-semibold text-[#34D399] shrink-0" style={{ fontFamily: 'var(--font-mono)' }}>
          <span>{cwd === '/home/analyst' ? '~' : cwd}$</span>
        </span>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type command (e.g. help, ls -la)"
          aria-label="Room simulated terminal input"
          autoComplete="off"
          spellCheck={false}
          className="min-h-[38px] min-w-0 flex-1 bg-transparent text-xs text-white placeholder:text-[#A8A29E] focus:outline-none"
          style={{ fontFamily: 'var(--font-mono)' }}
        />
        <button
          type="submit"
          className="min-h-[38px] shrink-0 rounded-md bg-[#34D399] px-3.5 py-1.5 text-xs font-semibold text-[#111111] hover:bg-[#6EE7B7] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
        >
          Run
        </button>
      </form>

      <div className="flex flex-wrap gap-1.5 border-t border-[#2E2E2E] bg-[#111111] px-3 sm:px-4 py-2">
        {quickCommands.map((cmd) => (
          <button
            key={cmd}
            type="button"
            onClick={() => runCmd(cmd)}
            className="min-h-[32px] max-w-full rounded border border-[#2E2E2E] bg-[#1A1A1A] px-2 py-1 text-[11px] break-all text-[#A8A29E] hover:border-[#34D399]/50 hover:text-[#34D399] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {cmd}
          </button>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// 2. FICTIONAL DNS LOOKUP SIMULATOR
// ============================================================================
const FICTIONAL_DNS_ZONES: Record<string, Record<string, string[]>> = {
  'academy.arena.local': {
    A: ['10.24.1.10 (TTL 300s)'],
    AAAA: ['2001:db8::10 (TTL 300s)'],
    CNAME: ['portal.arena.local (TTL 600s)'],
    MX: ['10 mail.arena.local (TTL 3600s)'],
    TXT: ['"v=spf1 -all"', '"CYBERARENA{dns_txt_verified}"'],
  },
  'mail.cyberlab.local': {
    A: ['10.24.2.25 (TTL 300s)'],
    AAAA: ['2001:db8::25 (TTL 300s)'],
    MX: ['10 mx1.cyberlab.local'],
    TXT: ['"v=spf1 include:cyberlab.local -all"'],
  },
  'docs.sentinel.local': {
    A: ['198.51.100.14 (RFC 5737 test IP)'],
    CNAME: ['cdn.sentinel.local'],
    TXT: ['"docs-verify=ok-sandbox"'],
  },
  'portal.training.local': {
    A: ['203.0.113.8 (RFC 5737 test IP)'],
    AAAA: ['2001:db8:1::8'],
    TXT: ['"env=training-sandbox"'],
  },
};

function DnsLookupSimulator({ defaultDomain = 'academy.arena.local' }: { defaultDomain?: string }) {
  const [domain, setDomain] = useState(defaultDomain);
  const [recordType, setRecordType] = useState<'A' | 'AAAA' | 'CNAME' | 'MX' | 'TXT'>('A');
  const [lastResult, setLastResult] = useState<{ domain: string; type: string; values: string[] } | null>(null);

  const runQuery = () => {
    const clean = domain.trim().toLowerCase();
    const zone = FICTIONAL_DNS_ZONES[clean];
    const values = zone?.[recordType] ?? [`NXDOMAIN / No ${recordType} record found for ${clean} in simulated zone.`];
    setLastResult({ domain: clean, type: recordType, values });
  };

  return (
    <div className="rounded-xl border border-[#2E2E2E] bg-[#111111] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-2 font-semibold text-white">
          <Globe className="h-4 w-4 text-[#34D399]" />
          <span>Simulated DNS Resolver (fictional .local zones only)</span>
        </span>
        <span className="text-[#A8A29E]">Zero external queries</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
        <select
          value={domain}
          onChange={(e) => setDomain(e.target.value)}
          aria-label="Select fictional domain"
          className="sm:col-span-6 rounded-lg border border-[#2E2E2E] bg-[#1A1A1A] px-3 py-2 text-xs text-white focus:border-[#34D399] focus:outline-none"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          {Object.keys(FICTIONAL_DNS_ZONES).map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <select
          value={recordType}
          onChange={(e) => setRecordType(e.target.value as typeof recordType)}
          aria-label="Select DNS record type"
          className="sm:col-span-3 rounded-lg border border-[#2E2E2E] bg-[#1A1A1A] px-3 py-2 text-xs text-white focus:border-[#34D399] focus:outline-none"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          {['A', 'AAAA', 'CNAME', 'MX', 'TXT'].map((rt) => (
            <option key={rt} value={rt}>
              {rt}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={runQuery}
          className="sm:col-span-3 rounded-lg bg-[#34D399] px-4 py-2 text-xs font-semibold text-[#111111] hover:bg-[#6EE7B7] transition-colors cursor-pointer"
        >
          Run Query
        </button>
      </div>

      <div
        className="rounded-lg border border-[#2E2E2E] bg-[#111111] p-3.5 text-xs leading-relaxed min-h-[84px]"
        style={{ fontFamily: 'var(--font-mono)' }}
      >
        {lastResult ? (
          <>
            <p className="text-[#A8A29E]">
              ;; SIMULATED QUERY: {lastResult.domain} IN {lastResult.type}
            </p>
            <div className="mt-2 space-y-1 text-[#34D399]">
              {lastResult.values.map((val, idx) => (
                <p key={idx}>
                  {lastResult.domain}.  IN  {lastResult.type}  <span className="text-[#F5F5F4]">{val}</span>
                </p>
              ))}
            </div>
          </>
        ) : (
          <p className="text-[#A8A29E]">
            Select a fictional domain and record type, then click <span className="text-white">Run Query</span> to inspect DNS records.
          </p>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 3. IPv4 & SUBNET EXERCISE SIMULATOR
// ============================================================================
const SAMPLE_SUBNETS = [
  {
    cidr: '10.24.0.0/24',
    classification: 'Private (RFC 1918)',
    mask: '255.255.255.0',
    usableHosts: 254,
    range: '10.24.0.1 – 10.24.0.254',
    broadcast: '10.24.0.255',
    note: 'Internal corporate lab segment. Not directly routable on the public internet.',
  },
  {
    cidr: '192.168.10.0/24',
    classification: 'Private (RFC 1918)',
    mask: '255.255.255.0',
    usableHosts: 254,
    range: '192.168.10.1 – 192.168.10.254',
    broadcast: '192.168.10.255',
    note: 'Classic home or office LAN subnet behind a NAT router.',
  },
  {
    cidr: '198.51.100.0/24',
    classification: 'Documentation / Lab (RFC 5737)',
    mask: '255.255.255.0',
    usableHosts: 254,
    range: '198.51.100.1 – 198.51.100.254',
    broadcast: '198.51.100.255',
    note: 'Reserved strictly for safe examples, textbooks, and training simulations.',
  },
  {
    cidr: '127.0.0.1/8',
    classification: 'Loopback (localhost)',
    mask: '255.0.0.0',
    usableHosts: 16777214,
    range: '127.0.0.1 – 127.255.255.254',
    broadcast: 'Internal OS stack only',
    note: 'Traffic sent to 127.0.0.1 stays inside your own machine.',
  },
];

function IpExerciseSimulator() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const current = SAMPLE_SUBNETS[selectedIdx];

  return (
    <div className="rounded-xl border border-[#2E2E2E] bg-[#111111] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-2 font-semibold text-white">
          <Network className="h-4 w-4 text-[#34D399]" />
          <span>IPv4 Address & Subnet Inspector</span>
        </span>
        <span className="text-[#A8A29E]">Safe RFC 1918 & RFC 5737 blocks</span>
      </div>

      <div className="flex flex-wrap gap-2">
        {SAMPLE_SUBNETS.map((item, idx) => (
          <button
            key={item.cidr}
            type="button"
            onClick={() => setSelectedIdx(idx)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              idx === selectedIdx
                ? 'bg-[#34D399] text-[#111111] font-semibold'
                : 'border border-[#2E2E2E] bg-[#1A1A1A] text-[#A8A29E] hover:border-[#34D399]/50 hover:text-white'
            }`}
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {item.cidr}
          </button>
        ))}
      </div>

      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs tabular-nums">
        <div className="rounded-lg border border-[#2E2E2E] bg-[#1A1A1A] p-3">
          <dt className="text-[#A8A29E]">Classification</dt>
          <dd className="mt-1 font-semibold text-[#34D399]">{current.classification}</dd>
        </div>
        <div className="rounded-lg border border-[#2E2E2E] bg-[#1A1A1A] p-3">
          <dt className="text-[#A8A29E]">Subnet Mask</dt>
          <dd className="mt-1 font-semibold text-white" style={{ fontFamily: 'var(--font-mono)' }}>
            {current.mask}
          </dd>
        </div>
        <div className="rounded-lg border border-[#2E2E2E] bg-[#1A1A1A] p-3">
          <dt className="text-[#A8A29E]">Usable Host Range</dt>
          <dd className="mt-1 font-semibold text-white" style={{ fontFamily: 'var(--font-mono)' }}>
            {current.range}
          </dd>
        </div>
        <div className="rounded-lg border border-[#2E2E2E] bg-[#1A1A1A] p-3">
          <dt className="text-[#A8A29E]">Usable Host Count</dt>
          <dd className="mt-1 font-semibold text-[#34D399]">
            {current.usableHosts.toLocaleString()} hosts
          </dd>
        </div>
      </dl>

      <p className="text-xs leading-relaxed text-[#A8A29E]">{current.note}</p>
    </div>
  );
}

// ============================================================================
// 4. NETWORKING KNOWLEDGE SIMULATOR (TCP / UDP / Service Ports)
// ============================================================================
const SIM_PORTS = [
  { port: '22/TCP', service: 'SSH', status: 'OPEN', risk: 'Low', note: 'Encrypted remote admin shell.' },
  { port: '23/TCP', service: 'Telnet', status: 'OPEN', risk: 'High Risk', note: 'Unencrypted credentials — disable immediately.' },
  { port: '53/UDP', service: 'DNS', status: 'OPEN', risk: 'Low', note: 'Domain name resolution.' },
  { port: '80/TCP', service: 'HTTP', status: 'OPEN', risk: 'Medium', note: 'Plaintext web — redirect to HTTPS (443).' },
  { port: '443/TCP', service: 'HTTPS', status: 'OPEN', risk: 'Low', note: 'TLS-encrypted web traffic.' },
  { port: '3306/TCP', service: 'MySQL', status: 'FILTERED', risk: 'Low', note: 'Database properly blocked from untrusted VLANs.' },
];

function NetworkSimulator({ initialTab = 'tcp' }: { initialTab?: string }) {
  const [tab, setTab] = useState<'tcp' | 'udp' | 'ports'>(
    initialTab === 'ports' ? 'ports' : initialTab === 'udp' ? 'udp' : 'tcp',
  );
  const [handshakeStep, setHandshakeStep] = useState(1);

  return (
    <div className="rounded-xl border border-[#2E2E2E] bg-[#111111] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-xs font-semibold text-white">
          <Network className="h-4 w-4 text-[#34D399]" />
          <span>Networking Protocol & Port Simulator</span>
        </span>
        <div className="inline-flex items-center gap-1 rounded-lg border border-[#2E2E2E] bg-[#1A1A1A] p-0.5">
          {(['tcp', 'udp', 'ports'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                tab === t ? 'bg-[#34D399] text-[#111111] font-semibold' : 'text-[#A8A29E] hover:text-white'
              }`}
            >
              {t === 'tcp' ? 'TCP' : t === 'udp' ? 'UDP' : 'Ports'}
            </button>
          ))}
        </div>
      </div>

      {tab === 'tcp' && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2 text-center text-xs tabular-nums">
            {[
              { step: 1, label: '1. SYN', desc: 'Client requests session' },
              { step: 2, label: '2. SYN-ACK', desc: 'Server accepts & syncs' },
              { step: 3, label: '3. ACK', desc: 'Connection established' },
            ].map((s) => (
              <button
                key={s.step}
                type="button"
                onClick={() => setHandshakeStep(s.step)}
                className={`rounded-lg border p-3 transition-colors cursor-pointer ${
                  handshakeStep >= s.step
                    ? 'border-[#34D399]/60 bg-[#34D399]/10 text-white'
                    : 'border-[#2E2E2E] bg-[#1A1A1A] text-[#A8A29E]'
                }`}
              >
                <p className="font-semibold" style={{ fontFamily: 'var(--font-mono)' }}>
                  {s.label}
                </p>
                <p className="mt-1 text-[11px] text-[#A8A29E]">{s.desc}</p>
              </button>
            ))}
          </div>
          <p className="text-xs text-[#A8A29E]">
            Active stage: <span className="text-[#34D399] font-semibold">Step {handshakeStep} of 3</span>. Click each packet stage to walk through the TCP handshake.
          </p>
        </div>
      )}

      {tab === 'udp' && (
        <div className="rounded-lg border border-[#2E2E2E] bg-[#1A1A1A] p-4 space-y-2 text-xs">
          <p className="font-semibold text-white" style={{ fontFamily: 'var(--font-mono)' }}>
            Client  ----[ DNS / Voice Datagram ]----&gt;  Server
          </p>
          <p className="text-[#A8A29E] leading-relaxed">
            No handshake, no delivery acknowledgments, and smaller headers. Perfect for real-time audio/video streaming and fast DNS lookups.
          </p>
        </div>
      )}

      {tab === 'ports' && (
        <div className="overflow-x-auto rounded-lg border border-[#2E2E2E]">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="border-b border-[#2E2E2E] bg-[#1A1A1A] text-[#A8A29E]">
              <tr>
                <th className="py-2 px-3 font-medium">Port</th>
                <th className="py-2 px-3 font-medium">Service</th>
                <th className="py-2 px-3 font-medium">State</th>
                <th className="py-2 px-3 font-medium">Risk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E2E2E] bg-[#111111]">
              {SIM_PORTS.map((row) => (
                <tr key={row.port} title={row.note}>
                  <td className="py-2 px-3 font-semibold text-[#34D399]" style={{ fontFamily: 'var(--font-mono)' }}>
                    {row.port}
                  </td>
                  <td className="py-2 px-3 text-white">{row.service}</td>
                  <td className="py-2 px-3 text-[#A8A29E]">{row.status}</td>
                  <td
                    className={`py-2 px-3 font-semibold ${
                      row.risk === 'High Risk'
                        ? 'text-[#F87171]'
                        : row.risk === 'Medium'
                          ? 'text-[#FBBF24]'
                          : 'text-[#34D399]'
                    }`}
                  >
                    {row.risk}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 5. WEB SECURITY PRACTICE SANDBOX (fictional demo websites only)
// ============================================================================
function WebSecuritySandbox({ initialTab = 'headers' }: { initialTab?: string }) {
  const [tab, setTab] = useState<'lifecycle' | 'headers' | 'defenses'>(
    initialTab === 'lifecycle' ? 'lifecycle' : initialTab === 'defenses' ? 'defenses' : 'headers',
  );
  const [httpOnly, setHttpOnly] = useState(false);
  const [secure, setSecure] = useState(true);
  const [sameSite, setSameSite] = useState(false);
  const [paramQueries, setParamQueries] = useState(false);
  const [cspEnabled, setCspEnabled] = useState(false);

  const cookieFlags = [
    'Path=/',
    ...(secure ? ['Secure'] : []),
    ...(httpOnly ? ['HttpOnly'] : []),
    ...(sameSite ? ['SameSite=Lax'] : []),
  ].join('; ');

  const isCookieHardened = httpOnly && secure && sameSite;

  return (
    <div className="rounded-xl border border-[#2E2E2E] bg-[#111111] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-xs font-semibold text-white">
          <Globe className="h-4 w-4 text-[#34D399]" />
          <span>Web Sandbox — https://notes.cyberlab.local</span>
        </span>
        <div className="inline-flex items-center gap-1 rounded-lg border border-[#2E2E2E] bg-[#1A1A1A] p-0.5">
          {(['lifecycle', 'headers', 'defenses'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                tab === t ? 'bg-[#34D399] text-[#111111] font-semibold' : 'text-[#A8A29E] hover:text-white'
              }`}
            >
              {t === 'lifecycle' ? 'Lifecycle' : t === 'headers' ? 'Cookies' : 'Defenses'}
            </button>
          ))}
        </div>
      </div>

      {tab === 'lifecycle' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          {[
            { n: '1', t: 'DNS Lookup', d: 'Resolves notes.cyberlab.local' },
            { n: '2', t: 'TLS Handshake', d: 'Encrypts channel on 443' },
            { n: '3', t: 'HTTP Request', d: 'GET /dashboard + cookies' },
            { n: '4', t: 'Server Auth', d: 'Checks session before data' },
          ].map((step) => (
            <div key={step.n} className="rounded-lg border border-[#2E2E2E] bg-[#1A1A1A] p-3">
              <span className="text-[#34D399] font-bold">Step {step.n}</span>
              <p className="mt-1 font-semibold text-white">{step.t}</p>
              <p className="mt-1 text-[11px] text-[#A8A29E]">{step.d}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'headers' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2 text-xs">
            {[
              { label: 'Secure', value: secure, toggle: () => setSecure((v) => !v) },
              { label: 'HttpOnly', value: httpOnly, toggle: () => setHttpOnly((v) => !v) },
              { label: 'SameSite=Lax', value: sameSite, toggle: () => setSameSite((v) => !v) },
            ].map((flag) => (
              <button
                key={flag.label}
                type="button"
                onClick={flag.toggle}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-medium cursor-pointer transition-colors ${
                  flag.value
                    ? 'border-[#34D399]/60 bg-[#34D399]/15 text-[#34D399]'
                    : 'border-[#2E2E2E] bg-[#1A1A1A] text-[#A8A29E] hover:border-[#34D399]/50'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{flag.label}</span>
              </button>
            ))}
          </div>

          <pre
            tabIndex={0}
            aria-label="Simulated Set-Cookie header"
            className="rounded-lg border border-[#2E2E2E] bg-[#111111] p-3 text-xs text-[#34D399] overflow-x-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {`Set-Cookie: session_id=demo_8a9f2; ${cookieFlags}`}
          </pre>

          <p className={`inline-flex items-center gap-1.5 text-xs font-medium ${isCookieHardened ? 'text-[#34D399]' : 'text-[#FBBF24]'}`}>
            {isCookieHardened ? <ShieldCheck className="h-4 w-4" /> : <ShieldAlert className="h-4 w-4" />}
            <span>
              {isCookieHardened
                ? 'Hardened: Protected against plaintext interception, JS theft, and basic CSRF.'
                : 'Enable all 3 flags above to fully harden this simulated session cookie.'}
            </span>
          </p>
        </div>
      )}

      {tab === 'defenses' && (
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setParamQueries((v) => !v)}
              className={`rounded-lg border px-3 py-1.5 font-medium cursor-pointer transition-colors ${
                paramQueries
                  ? 'border-[#34D399]/60 bg-[#34D399]/15 text-[#34D399]'
                  : 'border-[#2E2E2E] bg-[#1A1A1A] text-[#A8A29E]'
              }`}
            >
              Parameterized Queries: {paramQueries ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={() => setCspEnabled((v) => !v)}
              className={`rounded-lg border px-3 py-1.5 font-medium cursor-pointer transition-colors ${
                cspEnabled
                  ? 'border-[#34D399]/60 bg-[#34D399]/15 text-[#34D399]'
                  : 'border-[#2E2E2E] bg-[#1A1A1A] text-[#A8A29E]'
              }`}
            >
              Content-Security-Policy (CSP): {cspEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
          <pre
            tabIndex={0}
            aria-label="Simulated SQL query and CSP header"
            className="rounded-lg border border-[#2E2E2E] bg-[#111111] p-3 text-[#F5F5F4] overflow-x-auto leading-relaxed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {paramQueries
              ? `// SAFE: Input is bound as data\ndb.execute("SELECT id FROM users WHERE email = ?", [userInput]);`
              : `// VULNERABLE: Raw concatenation lets input alter SQL\ndb.execute("SELECT id FROM users WHERE email = '" + userInput + "'");`}
            {'\n\n'}
            {cspEnabled
              ? `Content-Security-Policy: default-src 'self'; script-src 'self'`
              : `Content-Security-Policy: (missing — untrusted inline scripts allowed)`}
          </pre>
        </div>
      )}
    </div>
  );
}

export function RoomLabSimulator({ labType, config }: RoomLabSimulatorProps) {
  switch (labType) {
    case 'linux-terminal':
      return <MiniLinuxTerminal hint={config?.missionHint} />;
    case 'dns-lookup':
      return <DnsLookupSimulator defaultDomain={config?.targetDomain} />;
    case 'ip-exercise':
      return <IpExerciseSimulator />;
    case 'network-sim':
      return <NetworkSimulator initialTab={config?.focusTab} />;
    case 'web-sandbox':
      return <WebSecuritySandbox initialTab={config?.focusTab} />;
  }
}
