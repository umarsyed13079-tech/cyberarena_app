import { useRef, useState, type FormEvent } from 'react';
import { CheckCircle2, Circle, HelpCircle, RotateCcw, TerminalSquare } from 'lucide-react';
import { INITIAL_SIMULATED_FILES, TERMINAL_MISSIONS } from '../data/arenaData';

interface SimulatedTerminalProps {
  completedMissions: string[];
  onCommandRun: () => void;
  onMissionComplete: (missionId: string) => void;
}

interface OutputLine {
  id: number;
  kind: 'command' | 'output' | 'success';
  text: string;
}

const DIRECTORIES = new Set([
  '/',
  '/home',
  '/home/analyst',
  '/home/analyst/.ssh',
  '/var',
  '/var/log',
  '/etc',
]);

function normalizePath(cwd: string, rawPath: string): string {
  const expanded = rawPath.replace(/^~(?=\/|$)/, '/home/analyst');
  const combined = expanded.startsWith('/') ? expanded : `${cwd}/${expanded}`;
  const parts = combined.split('/').filter(Boolean);
  const resolved: string[] = [];
  for (const part of parts) {
    if (part === '.') continue;
    if (part === '..') {
      resolved.pop();
    } else {
      resolved.push(part);
    }
  }
  return '/' + resolved.join('/');
}

const INITIAL_LINES: OutputLine[] = [
  {
    id: 1,
    kind: 'output',
    text: 'CyberArena Safe Simulated Shell — runs 100% locally in your browser.',
  },
  {
    id: 2,
    kind: 'output',
    text: 'Type "help" to list commands or pick a mission on the right to start practicing.',
  },
];

export function SimulatedTerminal({
  completedMissions,
  onCommandRun,
  onMissionComplete,
}: SimulatedTerminalProps) {
  const [cwd, setCwd] = useState('/home/analyst');
  const [input, setInput] = useState('');
  const [lines, setLines] = useState<OutputLine[]>(INITIAL_LINES);
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyCursor, setHistoryCursor] = useState<number>(-1);
  const [sshKeyMode, setSshKeyMode] = useState('-rw-r--r--');
  const [showHints, setShowHints] = useState<Record<string, boolean>>({});
  const lineIdRef = useRef(3);
  const outputEndRef = useRef<HTMLDivElement>(null);

  const pushLines = (entries: Array<{ kind: OutputLine['kind']; text: string }>) => {
    setLines((prev) => [
      ...prev,
      ...entries.map((entry) => {
        const nextId = lineIdRef.current++;
        return { id: nextId, ...entry };
      }),
    ]);
    window.requestAnimationFrame(() => {
      outputEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  };

  const executeCommand = (rawInput: string) => {
    const trimmed = rawInput.trim();
    if (!trimmed) return;

    onCommandRun();
    setCommandHistory((prev) => [trimmed, ...prev].slice(0, 30));
    setHistoryCursor(-1);

    const promptPrefix = `analyst@arena:${cwd === '/home/analyst' ? '~' : cwd}$ ${trimmed}`;
    const tokens = trimmed.split(/\s+/);
    const cmd = tokens[0].toLowerCase();
    const args = tokens.slice(1);

    if (cmd === 'clear') {
      setLines([]);
      return;
    }

    const out: Array<{ kind: OutputLine['kind']; text: string }> = [
      { kind: 'command', text: promptPrefix },
    ];

    if (cmd === 'help') {
      out.push({
        kind: 'output',
        text: [
          'Available simulated commands:',
          '  ls [-la] [dir]   List files in a directory',
          '  cd <dir>         Change directory (e.g. cd /var/log, cd ~, cd ..)',
          '  pwd              Show current directory path',
          '  cat <file>       Read a simulated file',
          '  grep <term> <f>  Filter matching lines inside a file',
          '  chmod <m> <file> Update simulated file permissions',
          '  whoami | id      Show current simulated account info',
          '  uname [-a]       Show simulated kernel information',
          '  history          List recently executed commands',
          '  clear            Clear the terminal screen',
        ].join('\n'),
      });
    } else if (cmd === 'pwd') {
      out.push({ kind: 'output', text: cwd });
    } else if (cmd === 'whoami') {
      out.push({ kind: 'output', text: 'analyst' });
    } else if (cmd === 'hostname') {
      out.push({ kind: 'output', text: 'arena-lab' });
    } else if (cmd === 'id') {
      out.push({
        kind: 'output',
        text: 'uid=1000(analyst) gid=1000(analyst) groups=1000(analyst),27(sudo)',
      });
    } else if (cmd === 'uname') {
      out.push({
        kind: 'output',
        text: args.includes('-a')
          ? 'Linux arena-lab 6.8.0-simulated #1 SMP x86_64 CyberArena'
          : 'Linux',
      });
    } else if (cmd === 'history') {
      out.push({
        kind: 'output',
        text: [trimmed, ...commandHistory]
          .slice(0, 12)
          .reverse()
          .map((item, idx) => `  ${idx + 1}  ${item}`)
          .join('\n'),
      });
    } else if (cmd === 'echo') {
      out.push({ kind: 'output', text: args.join(' ') });
    } else if (cmd === 'cd') {
      const target = args[0] ? normalizePath(cwd, args[0]) : '/home/analyst';
      if (DIRECTORIES.has(target)) {
        setCwd(target);
      } else {
        out.push({ kind: 'output', text: `cd: ${args[0]}: No such directory` });
      }
    } else if (cmd === 'ls') {
      const flags = args.filter((a) => a.startsWith('-')).join('');
      const showHidden = flags.includes('a');
      const longFormat = flags.includes('l');
      const pathArg = args.find((a) => !a.startsWith('-'));
      const targetDir = pathArg ? normalizePath(cwd, pathArg) : cwd;

      if (targetDir === '/home/analyst') {
        if (longFormat) {
          const rows = [
            ...(showHidden
              ? [
                  'drwxr-xr-x 3 analyst analyst 4096 Dec 27 08:00 .',
                  'drwxr-xr-x 3 root    root    4096 Dec 27 08:00 ..',
                  '-rw------- 1 analyst analyst   68 Dec 27 08:02 .secret_flag',
                  'drwx------ 2 analyst analyst 4096 Dec 27 08:02 .ssh',
                ]
              : []),
            '-rw-r--r-- 1 analyst analyst  149 Dec 27 08:01 README.txt',
          ];
          out.push({ kind: 'output', text: rows.join('\n') });
        } else {
          out.push({
            kind: 'output',
            text: showHidden ? '.  ..  .secret_flag  .ssh  README.txt' : 'README.txt',
          });
        }
      } else if (targetDir === '/home/analyst/.ssh') {
        const rows = longFormat
          ? [
              `${sshKeyMode} 1 analyst analyst 128 Dec 27 08:02 id_ed25519`,
              '-rw-r--r-- 1 analyst analyst  82 Dec 27 08:02 id_ed25519.pub',
            ]
          : ['id_ed25519  id_ed25519.pub'];
        out.push({ kind: 'output', text: rows.join('\n') });
      } else if (targetDir === '/var/log') {
        out.push({
          kind: 'output',
          text: longFormat
            ? '-rw-r----- 1 root adm 512 Dec 27 08:15 auth.log'
            : 'auth.log',
        });
      } else if (targetDir === '/etc') {
        out.push({
          kind: 'output',
          text: longFormat
            ? '-rw-r--r-- 1 root root 74 Dec 27 08:00 os-release'
            : 'os-release',
        });
      } else if (targetDir === '/') {
        out.push({ kind: 'output', text: 'etc  home  var' });
      } else {
        out.push({ kind: 'output', text: `ls: cannot access '${pathArg ?? targetDir}': No such directory` });
      }
    } else if (cmd === 'cat') {
      if (!args[0]) {
        out.push({ kind: 'output', text: 'cat: missing file operand' });
      } else {
        const targetFile = normalizePath(cwd, args[0]);
        const fileContent = INITIAL_SIMULATED_FILES[targetFile];
        if (fileContent) {
          out.push({ kind: 'output', text: fileContent });
          if (targetFile === '/home/analyst/.secret_flag') {
            if (!completedMissions.includes('term-hidden-flag')) {
              onMissionComplete('term-hidden-flag');
              out.push({
                kind: 'success',
                text: 'Mission Complete: Find the Hidden Config Flag (+150 XP)',
              });
            }
          }
        } else {
          out.push({ kind: 'output', text: `cat: ${args[0]}: No such file` });
        }
      }
    } else if (cmd === 'grep') {
      if (args.length < 2) {
        out.push({ kind: 'output', text: 'Usage: grep <pattern> <file>' });
      } else {
        const pattern = args[0].replace(/^["']|["']$/g, '').toLowerCase();
        const targetFile = normalizePath(cwd, args[1]);
        const fileContent = INITIAL_SIMULATED_FILES[targetFile];
        if (!fileContent) {
          out.push({ kind: 'output', text: `grep: ${args[1]}: No such file` });
        } else {
          const matches = fileContent
            .split('\n')
            .filter((line) => line.toLowerCase().includes(pattern));
          out.push({
            kind: 'output',
            text: matches.length > 0 ? matches.join('\n') : '(no matching lines)',
          });
          if (
            targetFile === '/var/log/auth.log' &&
            matches.some((line) => line.includes('Failed password')) &&
            !completedMissions.includes('term-grep-log')
          ) {
            onMissionComplete('term-grep-log');
            out.push({
              kind: 'success',
              text: 'Mission Complete: Investigate Failed SSH Logins (+150 XP)',
            });
          }
        }
      }
    } else if (cmd === 'chmod') {
      if (args.length < 2) {
        out.push({ kind: 'output', text: 'Usage: chmod <mode> <file>' });
      } else {
        const mode = args[0];
        const targetFile = normalizePath(cwd, args[1]);
        if (targetFile === '/home/analyst/.ssh/id_ed25519') {
          if (mode === '600' || mode === '0600') {
            setSshKeyMode('-rw-------');
            out.push({
              kind: 'output',
              text: 'Updated permissions on ~/.ssh/id_ed25519 to -rw------- (600)',
            });
            if (!completedMissions.includes('term-chmod-key')) {
              onMissionComplete('term-chmod-key');
              out.push({
                kind: 'success',
                text: 'Mission Complete: Harden Private SSH Key (+150 XP)',
              });
            }
          } else {
            out.push({
              kind: 'output',
              text: `Permissions changed to mode ${mode}. Hint: private SSH keys require owner-only read/write (600).`,
            });
          }
        } else {
          out.push({ kind: 'output', text: `chmod: simulated lab only allows modifying ~/.ssh/id_ed25519` });
        }
      }
    } else {
      out.push({
        kind: 'output',
        text: `${cmd}: command not available in simulated shell. Type "help" to see supported commands.`,
      });
    }

    pushLines(out);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    executeCommand(input);
    setInput('');
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowUp' && commandHistory.length > 0) {
      event.preventDefault();
      const nextCursor = Math.min(historyCursor + 1, commandHistory.length - 1);
      setHistoryCursor(nextCursor);
      setInput(commandHistory[nextCursor]);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (historyCursor <= 0) {
        setHistoryCursor(-1);
        setInput('');
      } else {
        const nextCursor = historyCursor - 1;
        setHistoryCursor(nextCursor);
        setInput(commandHistory[nextCursor]);
      }
    }
  };

  const handleReset = () => {
    setCwd('/home/analyst');
    setSshKeyMode('-rw-r--r--');
    setLines(INITIAL_LINES);
    setInput('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Terminal Window */}
      <div className="lg:col-span-7 overflow-hidden rounded-xl border border-[#2E2E2E] bg-[#111111]">
        <div className="flex items-center justify-between border-b border-[#2E2E2E] bg-[#1A1A1A] px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-medium text-[#F5F5F4]">
            <TerminalSquare className="h-4 w-4 text-[#34D399]" />
            <span style={{ fontFamily: 'var(--font-mono)' }}>
              analyst@arena-lab — Simulated Shell
            </span>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 text-xs text-[#A8A29E] hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>

        {/* Output Log */}
        <div
          tabIndex={0}
          role="region"
          aria-label="Simulated terminal output"
          className="h-[320px] sm:h-[360px] overflow-y-auto p-3 sm:p-5 text-xs sm:text-[13px] leading-relaxed space-y-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#34D399]"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          {lines.map((line) => (
            <pre
              key={line.id}
              className={`whitespace-pre-wrap break-words ${
                line.kind === 'command'
                  ? 'text-[#34D399] font-medium'
                  : line.kind === 'success'
                    ? 'text-[#34D399] bg-[#111111]/40 border border-[#34D399]/40 rounded-lg px-3 py-2'
                    : 'text-[#F5F5F4]'
              }`}
            >
              {line.text}
            </pre>
          ))}
          <div ref={outputEndRef} />
        </div>

        {/* Command Input */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-t border-[#2E2E2E] bg-[#111111] px-3 sm:px-4 py-2.5 sm:py-3"
        >
          <span
            className="text-xs sm:text-sm font-semibold text-[#34D399] shrink-0"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {cwd === '/home/analyst' ? '~' : cwd}$
          </span>
          <input
            type="text"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type command (e.g. help, ls -la)"
            aria-label="Simulated Linux command input"
            autoComplete="off"
            spellCheck={false}
            className="min-h-[40px] min-w-0 flex-1 bg-transparent text-xs sm:text-sm text-white placeholder:text-[#A8A29E] focus:outline-none"
            style={{ fontFamily: 'var(--font-mono)' }}
          />
          <button
            type="submit"
            className="min-h-[40px] rounded-lg bg-[#34D399] px-3.5 py-1.5 text-xs font-semibold text-[#111111] hover:bg-[#6EE7B7] transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
          >
            Run
          </button>
        </form>

        {/* Quick-insert example commands */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[#2E2E2E] bg-[#111111] px-3 sm:px-4 py-2.5 text-xs">
          <span className="text-[#A8A29E]">Quick try:</span>
          {['help', 'ls -la', 'cat .secret_flag', 'grep Failed /var/log/auth.log'].map(
            (sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => executeCommand(sample)}
                className="min-h-[34px] max-w-full rounded border border-[#2E2E2E] bg-[#1A1A1A] px-2.5 py-1 text-left break-all text-[#A8A29E] hover:border-[#34D399]/50 hover:text-[#34D399] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {sample}
              </button>
            ),
          )}
        </div>
      </div>

      {/* Missions Checklist */}
      <div className="lg:col-span-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3
            className="text-lg font-semibold text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Terminal Missions
          </h3>
          <span className="text-xs text-[#A8A29E] tabular-nums">
            {completedMissions.length} / {TERMINAL_MISSIONS.length} solved
          </span>
        </div>

        {TERMINAL_MISSIONS.map((mission) => {
          const isDone = completedMissions.includes(mission.id);
          const hintOpen = Boolean(showHints[mission.id]);
          return (
            <div
              key={mission.id}
              className={`rounded-xl border p-5 transition-colors ${
                isDone
                  ? 'border-[#34D399]/45 bg-[#0d1a2e]'
                  : 'border-[#2E2E2E] bg-[#1A1A1A]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#A8A29E] tabular-nums">
                  <span className="font-medium text-[#34D399]">{mission.difficulty}</span>
                  <span aria-hidden="true">·</span>
                  <span>+{mission.xp} XP</span>
                </div>
                {isDone ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#34D399]" />
                ) : (
                  <Circle className="h-5 w-5 shrink-0 text-[#A8A29E]" />
                )}
              </div>

              <h4
                className="mt-2 text-base font-semibold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {mission.title}
              </h4>
              <p className="mt-1.5 text-sm leading-relaxed text-[#A8A29E]">
                {mission.objective}
              </p>

              {isDone ? (
                <p className="mt-3 text-xs text-[#34D399]">{mission.completionDetail}</p>
              ) : (
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() =>
                      setShowHints((prev) => ({ ...prev, [mission.id]: !prev[mission.id] }))
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A8A29E] hover:text-[#34D399] transition-colors cursor-pointer"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                    <span>{hintOpen ? 'Hide hint' : 'Show hint'}</span>
                  </button>
                  {hintOpen && (
                    <p
                      className="mt-2 rounded-lg border border-[#2E2E2E] bg-[#111111] px-3 py-2 text-xs text-[#A8A29E]"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {mission.hint}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
