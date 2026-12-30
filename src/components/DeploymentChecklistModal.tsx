import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  RefreshCw,
  Rocket,
  RotateCcw,
  ShieldCheck,
  TerminalSquare,
  X,
} from 'lucide-react';
import { COURSES } from '../data/courses';
import { TRAINING_ROOMS } from '../data/roomsData';
import { ACADEMY_LABS } from '../data/academyData';
import { CTF_ARENA_CHALLENGES } from '../data/ctfArenaData';
import { isSupabaseConfigured, supabaseConfigError } from '../utils/supabase';

interface DeploymentChecklistModalProps {
  open: boolean;
  onClose: () => void;
}

type AutoCheckStatus = 'idle' | 'running' | 'pass' | 'warn' | 'fail';

interface AutoCheckResult {
  id: string;
  label: string;
  detail: string;
  status: AutoCheckStatus;
}

interface ManualCheckItem {
  id: string;
  group: 'build' | 'github' | 'cloudflare' | 'post';
  title: string;
  description: string;
  command?: string;
}

const STORAGE_KEY = 'cyberarena_deploy_checklist_v1';

const MANUAL_ITEMS: ManualCheckItem[] = [
  {
    id: 'cli-install',
    group: 'build',
    title: 'Install & lock dependencies',
    description: 'Confirm clean installation with zero missing packages.',
    command: 'npm install',
  },
  {
    id: 'cli-ts',
    group: 'build',
    title: 'Verify TypeScript compilation (0 errors)',
    description: 'Run the strict TypeScript checker before pushing to GitHub.',
    command: 'npm run lint',
  },
  {
    id: 'cli-build',
    group: 'build',
    title: 'Run Vite production build',
    description: 'Confirm the optimized bundle outputs cleanly into dist/.',
    command: 'npm run build',
  },
  {
    id: 'cli-preview',
    group: 'build',
    title: 'Smoke-test production preview locally',
    description: 'Open the preview URL and test navigation, labs, and refresh behavior.',
    command: 'npm run preview',
  },
  {
    id: 'gh-config',
    group: 'github',
    title: 'Confirm wrangler.toml, _redirects, _headers & .gitignore are committed',
    description: 'Ensure Cloudflare Pages SPA fallback, security headers, and dist/node_modules exclusions are in Git.',
  },
  {
    id: 'gh-push',
    group: 'github',
    title: 'Push repository to GitHub main branch',
    description: 'Sync via AI Studio GitHub integration or git push origin main.',
    command: 'git push -u origin main',
  },
  {
    id: 'cf-import',
    group: 'cloudflare',
    title: 'Connect repo in Cloudflare Pages (Preset: Vite)',
    description: 'Build: bun run build (or npm run build) · Output: dist · Deploy: wrangler pages deploy (never wrangler deploy).',
    command: 'npx wrangler pages deploy dist --project-name=cyberarena-app',
  },
  {
    id: 'cf-env',
    group: 'cloudflare',
    title: 'Set VITE_SUPABASE_URL & VITE_SUPABASE_PUBLISHABLE_KEY in Cloudflare Pages',
    description: 'Add both public build-time vars in Production & Preview, and keep GEMINI_API_KEY, APP_URL, and SUPABASE_SERVICE_ROLE_KEY server-only.',
  },
  {
    id: 'post-routes',
    group: 'post',
    title: 'Test deep-link refreshes on live URL',
    description: 'Hard-refresh /academy, /rooms, /learn, /ctf, /dashboard, and /login (no 404s).',
  },
  {
    id: 'post-assets',
    group: 'post',
    title: 'Verify images, 3D fallback & localStorage persistence',
    description: 'Confirm course thumbnails load and progress survives page refresh.',
  },
];

const GROUP_LABELS: Record<ManualCheckItem['group'], string> = {
  build: 'Build & TypeScript Verification (Run Locally)',
  github: 'GitHub Repository Readiness',
  cloudflare: 'Cloudflare Pages Configuration',
  post: 'Post-Deploy Live Smoke Tests',
};

function readSavedChecks(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

export function DeploymentChecklistModal({ open, onClose }: DeploymentChecklistModalProps) {
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>(() =>
    typeof window !== 'undefined' ? readSavedChecks() : {},
  );
  const [autoChecks, setAutoChecks] = useState<AutoCheckResult[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(checkedMap));
    } catch {
      // Ignore storage quota restrictions
    }
  }, [checkedMap]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const runLiveBrowserChecks = useCallback(() => {
    setIsScanning(true);
    setAutoChecks([
      { id: 'meta', label: 'HTML Title & Meta Description', detail: 'Scanning...', status: 'running' },
      { id: 'supabase-env', label: 'Supabase Public Env Variables', detail: 'Scanning...', status: 'running' },
      { id: 'catalog', label: 'Curriculum & Lab Integrity', detail: 'Scanning...', status: 'running' },
      { id: 'storage', label: 'Browser localStorage Persistence', detail: 'Scanning...', status: 'running' },
      { id: 'webgl', label: '3D Graphics / Fallback Support', detail: 'Scanning...', status: 'running' },
      { id: 'origin', label: 'Secure Transport (HTTPS)', detail: 'Scanning...', status: 'running' },
      { id: 'images', label: 'Static Asset URL Format', detail: 'Scanning...', status: 'running' },
    ]);

    window.setTimeout(() => {
      const results: AutoCheckResult[] = [];

      // 1. HTML Title & Meta Description
      const title = document.title.trim();
      const metaDesc =
        document.querySelector('meta[name="description"]')?.getAttribute('content')?.trim() ?? '';
      results.push({
        id: 'meta',
        label: 'HTML Title & Meta Description',
        detail:
          title && metaDesc
            ? `"${title}" with SEO description present.`
            : 'Missing document title or meta description in index.html.',
        status: title && metaDesc ? 'pass' : 'warn',
      });

      // 1b. Supabase public env configuration
      results.push({
        id: 'supabase-env',
        label: 'Supabase Public Env Variables',
        detail: isSupabaseConfigured
          ? 'VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY are set for this build.'
          : (supabaseConfigError ?? 'Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY.'),
        status: isSupabaseConfigured ? 'pass' : 'warn',
      });

      // 2. Curriculum & Lab Counts
      const okCatalog =
        COURSES.length >= 4 &&
        TRAINING_ROOMS.length >= 20 &&
        ACADEMY_LABS.length >= 20 &&
        CTF_ARENA_CHALLENGES.length >= 10;
      results.push({
        id: 'catalog',
        label: 'Curriculum & Lab Integrity',
        detail: `${COURSES.length} courses · ${TRAINING_ROOMS.length} rooms · ${ACADEMY_LABS.length} academy labs · ${CTF_ARENA_CHALLENGES.length} CTF rooms loaded.`,
        status: okCatalog ? 'pass' : 'warn',
      });

      // 3. localStorage read/write probe
      let storageOk = false;
      try {
        const probeKey = '__ca_preflight_probe__';
        window.localStorage.setItem(probeKey, '1');
        storageOk = window.localStorage.getItem(probeKey) === '1';
        window.localStorage.removeItem(probeKey);
      } catch {
        storageOk = false;
      }
      results.push({
        id: 'storage',
        label: 'Browser localStorage Persistence',
        detail: storageOk
          ? 'Read/write probe succeeded for demo account & progress persistence.'
          : 'Storage blocked or unavailable in this browser context.',
        status: storageOk ? 'pass' : 'fail',
      });

      // 4. WebGL capability probe (non-blocking — CSS 3D fallback handles software/missing GL)
      let webglAvailable = false;
      try {
        const canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
        webglAvailable = Boolean(gl);
        if (gl) {
          gl.getExtension('WEBGL_lose_context')?.loseContext();
        }
      } catch {
        webglAvailable = false;
      }
      results.push({
        id: 'webgl',
        label: '3D Graphics / Fallback Support',
        detail: webglAvailable
          ? 'WebGL context available for interactive 3D hero and training world.'
          : 'WebGL unavailable — automatic CSS 3D fallback will render safely.',
        status: webglAvailable ? 'pass' : 'warn',
      });

      // 5. HTTPS / origin check
      const isSecure =
        window.location.protocol === 'https:' ||
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1';
      results.push({
        id: 'origin',
        label: 'Secure Transport (HTTPS)',
        detail: isSecure
          ? `Protocol OK (${window.location.protocol}//${window.location.host}). Cloudflare enforces HTTPS automatically.`
          : 'Non-HTTPS origin detected. Deploy on Cloudflare Pages for automatic SSL/TLS.',
        status: isSecure ? 'pass' : 'warn',
      });

      // 6. Course image path sanity check
      const validPaths = COURSES.every(
        (c) => c.image.startsWith('/src/assets/') || c.image.startsWith('http'),
      );
      results.push({
        id: 'images',
        label: 'Static Asset URL Format',
        detail: validPaths
          ? 'All course artwork paths match vite.config.ts asset copy & Cloudflare _redirects rules.'
          : 'One or more course image paths may need review before production deploy.',
        status: validPaths ? 'pass' : 'warn',
      });

      setAutoChecks(results);
      setIsScanning(false);
    }, 320);
  }, []);

  useEffect(() => {
    if (open) {
      runLiveBrowserChecks();
    }
  }, [open, runLiveBrowserChecks]);

  const manualDoneCount = useMemo(
    () => MANUAL_ITEMS.filter((item) => Boolean(checkedMap[item.id])).length,
    [checkedMap],
  );
  const autoPassCount = useMemo(
    () => autoChecks.filter((c) => c.status === 'pass').length,
    [autoChecks],
  );
  const totalCount = MANUAL_ITEMS.length + Math.max(autoChecks.length, 7);
  const overallPercent = Math.round(((manualDoneCount + autoPassCount) / totalCount) * 100);

  const toggleManual = (id: string) => {
    setCheckedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const resetChecklist = () => {
    setCheckedMap({});
  };

  const copyText = (key: string, text: string) => {
    try {
      void navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const copyMarkdownReport = () => {
    const lines = [
      '# CyberArena Pre-Flight Deployment Checklist',
      `Progress: ${overallPercent}% (${manualDoneCount}/${MANUAL_ITEMS.length} manual · ${autoPassCount}/${autoChecks.length} live browser checks passed)`,
      '',
      '## Live Browser Diagnostics',
      ...autoChecks.map(
        (c) => `- [${c.status === 'pass' ? 'x' : ' '}] ${c.label} (${c.status.toUpperCase()}): ${c.detail}`,
      ),
      '',
      '## Build, TypeScript & Cloudflare Pages Checklist',
      ...MANUAL_ITEMS.map(
        (item) =>
          `- [${checkedMap[item.id] ? 'x' : ' '}] ${item.title}${item.command ? ` (\`${item.command}\`)` : ''}`,
      ),
    ];
    copyText('report', lines.join('\n'));
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="deploy-checklist-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-cyan-500/30 bg-[#070f1f] shadow-[0_32px_90px_-20px_rgba(0,0,0,0.95)]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-cyan-500/20 bg-[#050b16] px-6 py-5">
          <div>
            <p
              className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-cyan-300"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              <Rocket className="h-3.5 w-3.5" />
              Cloudflare Pages · Pre-Flight
            </p>
            <h2
              id="deploy-checklist-title"
              className="mt-1 text-xl sm:text-2xl font-bold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Deployment Readiness Checklist
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Combines live browser diagnostics with copyable local TypeScript &amp; Vite build checks.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close deployment checklist"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#1d3356] bg-[#0b1424] text-slate-300 hover:border-cyan-400/60 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="border-b border-white/[0.06] bg-[#081224] px-6 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2 tabular-nums">
            <span className="font-semibold text-white">
              Overall Readiness: <span className="text-cyan-300">{overallPercent}%</span>
            </span>
            <span className="text-slate-400">
              {autoPassCount}/{autoChecks.length} browser checks · {manualDoneCount}/{MANUAL_ITEMS.length} manual steps
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#13223b]">
            <div
              className={`h-full rounded-full transition-transform duration-500 ease-out origin-left ${
                overallPercent === 100
                  ? 'bg-emerald-400'
                  : 'bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500'
              }`}
              style={{ transform: `scaleX(${Math.max(overallPercent / 100, 0.02)})` }}
            />
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Live Automated Browser Diagnostics */}
          <section>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4" />
                Live Browser Diagnostics
              </h3>
              <button
                type="button"
                onClick={runLiveBrowserChecks}
                disabled={isScanning}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#1d3356] bg-[#0b1424] px-3 py-1 text-[11px] font-semibold text-slate-200 hover:border-cyan-400/60 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`h-3 w-3 ${isScanning ? 'animate-spin' : ''}`} />
                Re-run
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {autoChecks.map((check) => (
                <div
                  key={check.id}
                  className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs ${
                    check.status === 'pass'
                      ? 'border-emerald-500/35 bg-emerald-500/[0.07]'
                      : check.status === 'fail'
                        ? 'border-rose-500/40 bg-rose-500/[0.08]'
                        : 'border-amber-500/30 bg-amber-500/[0.06]'
                  }`}
                >
                  {check.status === 'pass' ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle
                      className={`h-4 w-4 shrink-0 mt-0.5 ${
                        check.status === 'fail' ? 'text-rose-400' : 'text-amber-300'
                      }`}
                    />
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-white">{check.label}</p>
                    <p className="mt-0.5 text-[11px] text-slate-300 leading-relaxed">{check.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Honest CLI Note */}
          <div className="rounded-xl border border-cyan-500/20 bg-[#0b1424] p-3.5 text-xs text-slate-300 flex items-start gap-2.5">
            <TerminalSquare className="h-4 w-4 text-cyan-300 shrink-0 mt-0.5" />
            <span>
              Browser apps cannot execute shell commands directly. Run the copyable CLI commands below
              in your terminal (or confirm they passed in AI Studio / Cloudflare build logs) and check each
              item as you verify it.
            </span>
          </div>

          {/* Grouped Interactive Manual Verification */}
          {(['build', 'github', 'cloudflare', 'post'] as const).map((group) => {
            const items = MANUAL_ITEMS.filter((i) => i.group === group);
            return (
              <section key={group}>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-2.5">
                  {GROUP_LABELS[group]}
                </h3>
                <div className="space-y-2">
                  {items.map((item) => {
                    const checked = Boolean(checkedMap[item.id]);
                    return (
                      <div
                        key={item.id}
                        className={`flex flex-wrap items-start justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                          checked
                            ? 'border-emerald-500/35 bg-emerald-500/[0.06]'
                            : 'border-[#1d3356] bg-[#0b1424]'
                        }`}
                      >
                        <label className="flex items-start gap-3 flex-1 min-w-[200px] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleManual(item.id)}
                            className="mt-0.5 h-4 w-4 rounded accent-cyan-400 cursor-pointer shrink-0"
                          />
                          <div>
                            <p
                              className={`text-xs font-bold ${
                                checked ? 'text-emerald-200 line-through opacity-85' : 'text-white'
                              }`}
                            >
                              {item.title}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-400 leading-relaxed">
                              {item.description}
                            </p>
                          </div>
                        </label>

                        {item.command && (
                          <button
                            type="button"
                            onClick={() => copyText(item.id, item.command!)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/30 bg-[#050b16] px-2.5 py-1.5 text-[11px] font-medium text-cyan-200 hover:border-cyan-300 cursor-pointer shrink-0"
                            style={{ fontFamily: 'var(--font-mono)' }}
                          >
                            <span>{item.command}</span>
                            {copiedKey === item.id ? (
                              <Check className="h-3 w-3 text-emerald-400" />
                            ) : (
                              <Copy className="h-3 w-3 text-slate-400" />
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] bg-[#050b16] px-6 py-4">
          <button
            type="button"
            onClick={resetChecklist}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#1d3356] bg-[#0b1424] px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Checks
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={copyMarkdownReport}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/10 px-4 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-500/20 cursor-pointer"
            >
              {copiedKey === 'report' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-300" />
                  Report Copied
                </>
              ) : (
                <>
                  <ClipboardCheck className="h-3.5 w-3.5" />
                  Copy Markdown Report
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-2 text-xs font-bold text-[#040812] cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
