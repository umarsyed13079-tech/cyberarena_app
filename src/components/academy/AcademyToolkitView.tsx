import { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Binary,
  Flame,
  Lock,
  Play,
  Repeat,
  Send,
  ShieldCheck,
  TerminalSquare,
} from 'lucide-react';
import type { SimulatedHttpRecord } from '../../data/academyContentData';

interface AcademyToolkitViewProps {
  trafficLog: SimulatedHttpRecord[];
  repeaterSeed: SimulatedHttpRecord | null;
  onLogTraffic: (record: Omit<SimulatedHttpRecord, 'id' | 'timestamp'>) => SimulatedHttpRecord;
}

type ToolkitTab = 'proxy' | 'repeater' | 'intruder' | 'decoder' | 'comparer';

const INTERNAL_HOSTS = [
  'auth.cyberarena.lab',
  'shop.cyberarena.lab',
  'bank.cyberarena.lab',
  'accounts.cyberarena.lab',
  'search.cyberarena.lab',
  'files.cyberarena.lab',
  'api.cyberarena.lab',
];

const SAFE_PAYLOAD_LIST = [
  'guest',
  'admin',
  'secops_maya',
  "admin' --",
  '<script>probe</script>',
  'debug=true',
  '../../etc/sandbox-passwd',
];

function simulateInternalRequest(
  host: string,
  path: string,
  body: string,
  origin: string,
): {
  statusCode: number;
  statusText: string;
  headers: Record<string, string>;
  body: string;
} {
  const lower = `${path} ${body}`.toLowerCase();
  if (!INTERNAL_HOSTS.includes(host)) {
    return {
      statusCode: 403,
      statusText: 'Blocked',
      headers: { 'Content-Type': 'application/json' },
      body: '{"error":"Toolkit strictly restricted to internal *.cyberarena.lab targets"}',
    };
  }
  if (lower.includes('debug=true')) {
    return {
      statusCode: 200,
      statusText: 'OK',
      headers: { 'Content-Type': 'application/json', 'X-Sim': 'true' },
      body: '{"debugMode":true,"flag":"WSA{client_trust_fails}"}',
    };
  }
  if (origin && origin !== `https://${host}` && host === 'accounts.cyberarena.lab') {
    return {
      statusCode: 200,
      statusText: 'OK',
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Credentials': 'true',
      },
      body: '{"apiKey":"demo_key_redacted","flag":"WSA{cors_origin_reflected}"}',
    };
  }
  if (lower.includes('secops_maya')) {
    return {
      statusCode: 401,
      statusText: 'Unauthorized',
      headers: { 'Content-Type': 'application/json' },
      body: '{"error":"Incorrect password","note":"Valid account found: WSA{enum_found_secops}"}',
    };
  }
  if (lower.includes("admin' --") || lower.includes('or 1=1')) {
    return {
      statusCode: 200,
      statusText: 'OK',
      headers: { 'Content-Type': 'application/json' },
      body: '{"authenticated":true,"flag":"WSA{sql_tautology_bypass}"}',
    };
  }
  if (lower.includes('<script')) {
    return {
      statusCode: 200,
      statusText: 'OK',
      headers: { 'Content-Type': 'text/html' },
      body: 'Reflected HTML probe detected safely: WSA{reflected_xss_detected}',
    };
  }
  if (lower.includes('..')) {
    return {
      statusCode: 200,
      statusText: 'OK',
      headers: { 'Content-Type': 'text/plain' },
      body: 'Sandbox file banner: WSA{canonicalize_file_paths}',
    };
  }
  return {
    statusCode: 200,
    statusText: 'OK',
    headers: { 'Content-Type': 'application/json' },
    body: `{"target":"${host}${path}","status":"normal","note":"No anomaly triggered by this safe probe."}`,
  };
}

export function AcademyToolkitView({
  trafficLog,
  repeaterSeed,
  onLogTraffic,
}: AcademyToolkitViewProps) {
  const [tab, setTab] = useState<ToolkitTab>(repeaterSeed ? 'repeater' : 'proxy');
  const [interceptOn, setInterceptOn] = useState(true);
  const [selectedTxId, setSelectedTxId] = useState<string>(trafficLog[0]?.id ?? '');

  // Repeater state
  const [repMethod, setRepMethod] = useState<'GET' | 'POST' | 'PATCH'>('GET');
  const [repHost, setRepHost] = useState('shop.cyberarena.lab');
  const [repPath, setRepPath] = useState('/api/store/config?debug=true');
  const [repOrigin, setRepOrigin] = useState('https://evil-demo.example');
  const [repBody, setRepBody] = useState('');
  const [repResponse, setRepResponse] = useState<{
    statusCode: number;
    statusText: string;
    headers: Record<string, string>;
    body: string;
  } | null>(null);

  // Intruder state
  const [intruderHost, setIntruderHost] = useState('auth.cyberarena.lab');
  const [intruderPath, setIntruderPath] = useState('/auth/login?user=§PAYLOAD§');
  const [intruderResults, setIntruderResults] = useState<
    Array<{ payload: string; status: number; length: number; match: boolean }>
  >([]);

  // Decoder state
  const [decInput, setDecInput] = useState('WSA{cyberarena_decoder}');
  const [decOutput, setDecOutput] = useState('');

  // Comparer state
  const [cmpLeft, setCmpLeft] = useState('HTTP/1.1 401 Unauthorized\n{"error":"User not found"}');
  const [cmpRight, setCmpRight] = useState('HTTP/1.1 401 Unauthorized\n{"error":"Incorrect password"}');

  useEffect(() => {
    if (repeaterSeed) {
      setRepMethod(repeaterSeed.method === 'DELETE' || repeaterSeed.method === 'PUT' ? 'POST' : repeaterSeed.method);
      setRepHost(repeaterSeed.host);
      setRepPath(repeaterSeed.path);
      setRepBody(repeaterSeed.requestBody);
      setRepOrigin(repeaterSeed.requestHeaders.Origin ?? '');
      setTab('repeater');
    }
  }, [repeaterSeed]);

  const selectedTx = trafficLog.find((t) => t.id === selectedTxId) ?? trafficLog[0];

  const handleSendRepeater = () => {
    const res = simulateInternalRequest(repHost, repPath, repBody, repOrigin);
    setRepResponse(res);
    onLogTraffic({
      method: repMethod,
      host: repHost,
      path: repPath,
      requestHeaders: { Host: repHost, ...(repOrigin ? { Origin: repOrigin } : {}) },
      requestBody: repBody,
      statusCode: res.statusCode,
      statusText: res.statusText,
      responseHeaders: res.headers,
      responseBody: res.body,
      sourceApp: 'Toolkit Repeater',
    });
  };

  const handleRunIntruder = () => {
    const rows = SAFE_PAYLOAD_LIST.map((payload) => {
      const targetPath = intruderPath.replace('§PAYLOAD§', encodeURIComponent(payload));
      const res = simulateInternalRequest(intruderHost, targetPath, payload, '');
      return {
        payload,
        status: res.statusCode,
        length: res.body.length,
        match: res.body.includes('WSA{') || res.body.includes('Incorrect password'),
      };
    });
    setIntruderResults(rows);
  };

  const runDecoder = (mode: string) => {
    try {
      if (mode === 'b64e') setDecOutput(btoa(decInput));
      if (mode === 'b64d') setDecOutput(atob(decInput));
      if (mode === 'urle') setDecOutput(encodeURIComponent(decInput));
      if (mode === 'urld') setDecOutput(decodeURIComponent(decInput));
      if (mode === 'htmle') {
        setDecOutput(
          decInput
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;'),
        );
      }
      if (mode === 'htmld') {
        setDecOutput(
          decInput
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&quot;/g, '"')
            .replace(/&amp;/g, '&'),
        );
      }
      if (mode === 'hexe') {
        setDecOutput(
          Array.from(decInput)
            .map((c) => c.charCodeAt(0).toString(16).padStart(2, '0'))
            .join(' '),
        );
      }
      if (mode === 'hexd') {
        const clean = decInput.replace(/\s+/g, '');
        const bytes = clean.match(/.{1,2}/g) ?? [];
        setDecOutput(bytes.map((b) => String.fromCharCode(parseInt(b, 16))).join(''));
      }
    } catch {
      setDecOutput('Conversion error: check input format for the selected decoder.');
    }
  };

  const leftLines = cmpLeft.split('\n');
  const rightLines = cmpRight.split('\n');
  const maxLines = Math.max(leftLines.length, rightLines.length);

  return (
    <div className="space-y-6">
      {/* Safety Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-500/25 bg-[#0b1424] px-5 py-3.5">
        <div className="flex items-center gap-2.5 text-xs text-slate-300">
          <Lock className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>
            <strong className="text-white">Simulated Security Suite:</strong> Strictly restricted to
            internal <code className="text-cyan-300">*.cyberarena.lab</code> sandbox apps. No external traffic is ever sent.
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          Sandbox Locked
        </span>
      </div>

      {/* Toolkit Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'proxy', label: 'Proxy', Icon: TerminalSquare },
            { id: 'repeater', label: 'Repeater', Icon: Repeat },
            { id: 'intruder', label: 'Intruder', Icon: Flame },
            { id: 'decoder', label: 'Decoder', Icon: Binary },
            { id: 'comparer', label: 'Comparer', Icon: ArrowLeftRight },
          ] as const
        ).map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              tab === id
                ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200 shadow-[0_0_20px_-8px_rgba(34,211,238,0.65)]'
                : 'border-[#1d3356] bg-[#0b1424] text-slate-400 hover:text-white'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* PROXY */}
      {tab === 'proxy' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 rounded-2xl border border-cyan-500/20 bg-[#0b1424] overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
              <span className="text-xs font-bold text-white uppercase tracking-wider">HTTP History</span>
              <button
                type="button"
                onClick={() => setInterceptOn((prev) => !prev)}
                className={`rounded-md px-2.5 py-1 text-[10px] font-bold uppercase cursor-pointer ${
                  interceptOn
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                Intercept: {interceptOn ? 'ON' : 'OFF'}
              </button>
            </div>
            <div className="divide-y divide-white/[0.05] max-h-[380px] overflow-y-auto">
              {trafficLog.map((tx) => (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => setSelectedTxId(tx.id)}
                  className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-xs transition-colors cursor-pointer ${
                    selectedTx?.id === tx.id ? 'bg-cyan-500/12' : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-100 truncate" style={{ fontFamily: 'var(--font-mono)' }}>
                      <span className="text-cyan-300 mr-1.5">{tx.method}</span>
                      {tx.path}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">
                      {tx.host} · {tx.timestamp}
                    </p>
                  </div>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold tabular-nums shrink-0 ${
                      tx.statusCode < 300
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-amber-500/15 text-amber-300'
                    }`}
                  >
                    {tx.statusCode}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-cyan-500/20 bg-[#070f1f] p-5 space-y-4">
            {selectedTx ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white uppercase tracking-wider">
                    Inspect: {selectedTx.sourceApp}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setRepMethod(selectedTx.method === 'DELETE' || selectedTx.method === 'PUT' ? 'POST' : selectedTx.method);
                      setRepHost(selectedTx.host);
                      setRepPath(selectedTx.path);
                      setRepBody(selectedTx.requestBody);
                      setRepOrigin(selectedTx.requestHeaders.Origin ?? '');
                      setTab('repeater');
                    }}
                    className="rounded-lg bg-purple-500/20 border border-purple-400/40 px-3 py-1 text-xs font-bold text-purple-200 hover:bg-purple-500/30 cursor-pointer"
                  >
                    Send to Repeater →
                  </button>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-cyan-300 mb-1.5">Request</p>
                  <pre className="overflow-x-auto rounded-xl bg-[#040812] p-3.5 text-xs text-slate-200 border border-[#1d3356]" style={{ fontFamily: 'var(--font-mono)' }}>
{`${selectedTx.method} ${selectedTx.path} HTTP/1.1\n${Object.entries(selectedTx.requestHeaders)
  .map(([k, v]) => `${k}: ${v}`)
  .join('\n')}${selectedTx.requestBody ? `\n\n${selectedTx.requestBody}` : ''}`}
                  </pre>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-emerald-300 mb-1.5">Response</p>
                  <pre className="overflow-x-auto rounded-xl bg-[#040812] p-3.5 text-xs text-cyan-100 border border-[#1d3356]" style={{ fontFamily: 'var(--font-mono)' }}>
{`HTTP/1.1 ${selectedTx.statusCode} ${selectedTx.statusText}\n${Object.entries(selectedTx.responseHeaders)
  .map(([k, v]) => `${k}: ${v}`)
  .join('\n')}\n\n${selectedTx.responseBody}`}
                  </pre>
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-400">Interact with any simulated app to capture traffic.</p>
            )}
          </div>
        </div>
      )}

      {/* REPEATER */}
      {tab === 'repeater' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-2xl border border-cyan-500/20 bg-[#0b1424] p-5 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">Request Editor</h3>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={repMethod}
                onChange={(e) => setRepMethod(e.target.value as 'GET' | 'POST' | 'PATCH')}
                className="rounded-xl border border-[#1d3356] bg-[#060b16] px-3 py-2 text-xs text-cyan-300 font-bold"
              >
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="PATCH">PATCH</option>
              </select>
              <select
                value={repHost}
                onChange={(e) => setRepHost(e.target.value)}
                className="col-span-2 rounded-xl border border-[#1d3356] bg-[#060b16] px-3 py-2 text-xs text-white"
              >
                {INTERNAL_HOSTS.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              value={repPath}
              onChange={(e) => setRepPath(e.target.value)}
              placeholder="/api/store/config?debug=true"
              className="w-full rounded-xl border border-[#1d3356] bg-[#060b16] px-3.5 py-2 text-xs text-white"
              style={{ fontFamily: 'var(--font-mono)' }}
            />
            <input
              type="text"
              value={repOrigin}
              onChange={(e) => setRepOrigin(e.target.value)}
              placeholder="Origin header (e.g. https://evil-demo.example)"
              className="w-full rounded-xl border border-[#1d3356] bg-[#060b16] px-3.5 py-2 text-xs text-white"
              style={{ fontFamily: 'var(--font-mono)' }}
            />
            <textarea
              value={repBody}
              onChange={(e) => setRepBody(e.target.value)}
              rows={4}
              placeholder='Optional request body (e.g. {"username":"secops_maya"})'
              className="w-full rounded-xl border border-[#1d3356] bg-[#060b16] p-3 text-xs text-white"
              style={{ fontFamily: 'var(--font-mono)' }}
            />
            <button
              type="button"
              onClick={handleSendRepeater}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-2.5 text-xs font-bold text-[#040812] cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              Send Simulated Request
            </button>
          </div>

          <div className="rounded-2xl border border-cyan-500/20 bg-[#070f1f] p-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3">Response</h3>
            {repResponse ? (
              <pre className="overflow-x-auto rounded-xl bg-[#040812] p-4 text-xs text-cyan-100 border border-[#1d3356] min-h-[240px]" style={{ fontFamily: 'var(--font-mono)' }}>
{`HTTP/1.1 ${repResponse.statusCode} ${repResponse.statusText}\n${Object.entries(repResponse.headers)
  .map(([k, v]) => `${k}: ${v}`)
  .join('\n')}\n\n${repResponse.body}`}
              </pre>
            ) : (
              <p className="text-sm text-slate-400">Click Send to inspect simulated status codes, headers, and bodies.</p>
            )}
          </div>
        </div>
      )}

      {/* INTRUDER */}
      {tab === 'intruder' && (
        <div className="rounded-2xl border border-cyan-500/20 bg-[#0b1424] p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={intruderHost}
              onChange={(e) => setIntruderHost(e.target.value)}
              className="rounded-xl border border-[#1d3356] bg-[#060b16] px-3 py-2 text-xs text-white"
            >
              {INTERNAL_HOSTS.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={intruderPath}
              onChange={(e) => setIntruderPath(e.target.value)}
              className="sm:col-span-2 rounded-xl border border-[#1d3356] bg-[#060b16] px-3.5 py-2 text-xs text-white"
              style={{ fontFamily: 'var(--font-mono)' }}
            />
          </div>
          <button
            type="button"
            onClick={handleRunIntruder}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 to-cyan-400 px-5 py-2.5 text-xs font-bold text-[#040812] cursor-pointer"
          >
            <Play className="h-3.5 w-3.5" />
            Run Safe Educational Payload Set ({SAFE_PAYLOAD_LIST.length} variations)
          </button>

          {intruderResults.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-[#1d3356]">
              <table className="w-full text-left text-xs tabular-nums">
                <thead className="bg-[#060b16] text-slate-400 uppercase text-[10px]">
                  <tr>
                    <th className="px-4 py-2.5">Payload</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Length</th>
                    <th className="px-4 py-2.5">Signal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {intruderResults.map((r) => (
                    <tr key={r.payload} className={r.match ? 'bg-emerald-500/[0.08]' : ''}>
                      <td className="px-4 py-2.5 text-cyan-200" style={{ fontFamily: 'var(--font-mono)' }}>
                        {r.payload}
                      </td>
                      <td className="px-4 py-2.5 text-slate-200">{r.status}</td>
                      <td className="px-4 py-2.5 text-slate-300">{r.length} B</td>
                      <td className="px-4 py-2.5">
                        {r.match ? (
                          <span className="font-bold text-emerald-300">Interesting</span>
                        ) : (
                          <span className="text-slate-500">Baseline</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* DECODER */}
      {tab === 'decoder' && (
        <div className="rounded-2xl border border-cyan-500/20 bg-[#0b1424] p-5 space-y-4">
          <textarea
            value={decInput}
            onChange={(e) => setDecInput(e.target.value)}
            rows={3}
            className="w-full rounded-xl border border-[#1d3356] bg-[#060b16] p-3 text-xs text-white"
            style={{ fontFamily: 'var(--font-mono)' }}
          />
          <div className="flex flex-wrap gap-2">
            {[
              ['b64e', 'Base64 Encode'],
              ['b64d', 'Base64 Decode'],
              ['urle', 'URL Encode'],
              ['urld', 'URL Decode'],
              ['htmle', 'HTML Encode'],
              ['htmld', 'HTML Decode'],
              ['hexe', 'Hex Encode'],
              ['hexd', 'Hex Decode'],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => runDecoder(id)}
                className="rounded-lg border border-cyan-400/35 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20 cursor-pointer"
              >
                {label}
              </button>
            ))}
          </div>
          <div className="rounded-xl border border-[#1d3356] bg-[#040812] p-3.5 text-xs text-emerald-200 break-all min-h-[72px]" style={{ fontFamily: 'var(--font-mono)' }}>
            {decOutput || 'Select an encoding or decoding transform above.'}
          </div>
        </div>
      )}

      {/* COMPARER */}
      {tab === 'comparer' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <textarea
              value={cmpLeft}
              onChange={(e) => setCmpLeft(e.target.value)}
              rows={4}
              className="rounded-xl border border-[#1d3356] bg-[#060b16] p-3 text-xs text-white"
              style={{ fontFamily: 'var(--font-mono)' }}
            />
            <textarea
              value={cmpRight}
              onChange={(e) => setCmpRight(e.target.value)}
              rows={4}
              className="rounded-xl border border-[#1d3356] bg-[#060b16] p-3 text-xs text-white"
              style={{ fontFamily: 'var(--font-mono)' }}
            />
          </div>
          <div className="rounded-2xl border border-cyan-500/20 bg-[#040812] p-4 space-y-1.5 text-xs" style={{ fontFamily: 'var(--font-mono)' }}>
            <p className="text-[10px] uppercase tracking-wider text-slate-400 mb-2">Line-by-Line Diff</p>
            {Array.from({ length: maxLines }).map((_, i) => {
              const l = leftLines[i] ?? '';
              const r = rightLines[i] ?? '';
              const same = l === r;
              return (
                <div
                  key={i}
                  className={`grid grid-cols-2 gap-3 rounded px-2 py-1 ${
                    same ? 'text-slate-400' : 'bg-amber-500/15 text-amber-200 border border-amber-400/25'
                  }`}
                >
                  <span className="truncate">{l || '∅'}</span>
                  <span className="truncate">{r || '∅'}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
