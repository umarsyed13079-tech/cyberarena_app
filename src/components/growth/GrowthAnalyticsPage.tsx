import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Calendar,
  Flag,
  Flame,
  Globe,
  Layers,
  Lock,
  MousePointerClick,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { UserProfile } from '../../types';
import {
  buildLocalGrowthAnalytics,
  checkServerAdminStatus,
  fetchSupabaseGrowthAnalytics,
  readLocalAnalyticsEvents,
  type GrowthAnalyticsSnapshot,
} from '../../utils/analytics';
import { AdminSecurityPanel } from './AdminSecurityPanel';

type RangePreset = 'today' | '7d' | '30d' | '90d' | 'custom';
type TrendGrain = 'weekly' | 'monthly';
type EventScopeFilter = 'all' | 'authenticated' | 'anonymous';

interface GrowthAnalyticsPageProps {
  user: UserProfile | null;
  isSupabaseMode: boolean;
  localAccountsCount: number;
  postsCount: number;
  teamsCount: number;
  reportsOpenCount: number;
  referralsCount: number;
  proWaitlistSaved: boolean;
  focusTrack?: string;
  totalXp?: number;
  streakDays?: number;
  onOpenLogin?: () => void;
}

const RANGE_OPTIONS: Array<{ id: RangePreset; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: '7 days' },
  { id: '30d', label: '30 days' },
  { id: '90d', label: '90 days' },
  { id: 'custom', label: 'Custom' },
];

const TRACK_LABELS: Record<string, string> = {
  networking: 'Networking',
  linux: 'Linux',
  python: 'Python',
  'web-security': 'Web Security',
};

function formatDateInput(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function resolveRangeDates(
  preset: RangePreset,
  customStart: string,
  customEnd: string,
): { start: Date; end: Date } {
  const now = new Date();
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999));

  if (preset === 'today') {
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0));
    return { start, end };
  }
  if (preset === '7d') {
    const start = new Date(end.getTime() - 6 * 24 * 60 * 60 * 1000);
    start.setUTCHours(0, 0, 0, 0);
    return { start, end };
  }
  if (preset === '90d') {
    const start = new Date(end.getTime() - 89 * 24 * 60 * 60 * 1000);
    start.setUTCHours(0, 0, 0, 0);
    return { start, end };
  }
  if (preset === 'custom' && customStart && customEnd) {
    const s = new Date(`${customStart}T00:00:00.000Z`);
    const e = new Date(`${customEnd}T23:59:59.999Z`);
    if (!Number.isNaN(s.getTime()) && !Number.isNaN(e.getTime()) && s <= e) {
      return { start: s, end: e };
    }
  }
  const start = new Date(end.getTime() - 29 * 24 * 60 * 60 * 1000);
  start.setUTCHours(0, 0, 0, 0);
  return { start, end };
}

function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length < 3) return isoDate;
  return `${parts[1]}/${parts[2]}`;
}

function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatEventMeta(meta: Record<string, unknown> | null | undefined): string {
  if (!meta || typeof meta !== 'object') return '—';
  const parts: string[] = [];
  if (typeof meta.path === 'string') parts.push(meta.path);
  else if (typeof meta.landing_path === 'string') parts.push(meta.landing_path);
  if (typeof meta.referrer === 'string' && meta.referrer !== 'Direct') {
    parts.push(`via ${meta.referrer}`);
  }
  if (typeof meta.challenge_id === 'string') parts.push(meta.challenge_id);
  if (typeof meta.room_id === 'string') parts.push(meta.room_id);
  if (typeof meta.lesson_id === 'string') parts.push(meta.lesson_id);
  if (typeof meta.course_id === 'string') parts.push(meta.course_id);
  if (typeof meta.detail === 'string') parts.push(meta.detail);
  return parts.length > 0 ? parts.join(' · ') : '—';
}

function DarkChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string }>;
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-cyan-500/30 bg-[#060c1a]/95 px-3.5 py-2.5 text-xs shadow-2xl shadow-black/80 backdrop-blur-md">
      <p className="mb-1.5 font-semibold text-white tabular-nums">{label}</p>
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={`${entry.name ?? idx}`} className="flex items-center justify-between gap-4 tabular-nums">
            <span className="flex items-center gap-1.5 text-slate-300">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color ?? '#22d3ee' }}
              />
              {entry.name}
            </span>
            <span className="font-bold text-white">{entry.value ?? 0}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function EmptyChartNotice({ message }: { message: string }) {
  return (
    <div className="flex h-60 flex-col items-center justify-center rounded-2xl border border-dashed border-[#1d3356] bg-[#060b16]/60 px-6 text-center">
      <BarChart3 className="h-6 w-6 text-slate-600 mb-2" aria-hidden="true" />
      <p className="text-xs text-slate-400 max-w-xs">{message}</p>
    </div>
  );
}

export function GrowthAnalyticsPage({
  user,
  isSupabaseMode,
  localAccountsCount,
  postsCount,
  teamsCount,
  reportsOpenCount,
  referralsCount,
  proWaitlistSaved,
  focusTrack,
  totalXp,
  streakDays,
  onOpenLogin,
}: GrowthAnalyticsPageProps) {
  const [rangePreset, setRangePreset] = useState<RangePreset>('30d');
  const [customStart, setCustomStart] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 29);
    return formatDateInput(d);
  });
  const [customEnd, setCustomEnd] = useState(() => formatDateInput(new Date()));
  const [trendGrain, setTrendGrain] = useState<TrendGrain>('weekly');
  const [eventFilter, setEventFilter] = useState<EventScopeFilter>('all');

  const [localPreviewAllowed, setLocalPreviewAllowed] = useState(false);
  const [authState, setAuthState] = useState<'checking' | 'authorized' | 'unauthenticated' | 'forbidden'>(
    isSupabaseMode ? 'checking' : 'authorized',
  );
  const [authError, setAuthError] = useState<string | null>(null);

  const [snapshot, setSnapshot] = useState<GrowthAnalyticsSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const { start, end } = useMemo(
    () => resolveRangeDates(rangePreset, customStart, customEnd),
    [rangePreset, customStart, customEnd],
  );

  // Verify admin role server-side whenever Supabase is configured
  useEffect(() => {
    if (!isSupabaseMode) {
      setAuthState('authorized');
      setAuthError(null);
      return;
    }

    if (!user || user.isDemo) {
      setAuthState('unauthenticated');
      setAuthError('Sign in with an administrator Supabase account to access live Growth Analytics.');
      return;
    }

    let cancelled = false;
    setAuthState('checking');
    setAuthError(null);

    void checkServerAdminStatus().then((res) => {
      if (cancelled) return;
      if (res.isAdmin) {
        setAuthState('authorized');
      } else {
        setAuthState('forbidden');
        setAuthError(
          res.error ??
            'Your account does not have role = "admin" in public.profiles. Only authorized administrators can view Growth Analytics.',
        );
      }
    });

    return () => {
      cancelled = true;
    };
  }, [isSupabaseMode, user]);

  const loadData = useCallback(async () => {
    if (isSupabaseMode && authState !== 'authorized') return;
    if (!isSupabaseMode && !localPreviewAllowed) return;

    setLoading(true);
    setLoadError(null);

    if (isSupabaseMode) {
      const result = await fetchSupabaseGrowthAnalytics(start.toISOString(), end.toISOString());
      if (result.ok) {
        setSnapshot(result.data);
      } else {
        setLoadError(result.error);
        if (result.forbidden) {
          setAuthState('forbidden');
        }
      }
      setLoading(false);
      return;
    }

    const events = readLocalAnalyticsEvents();
    const localSnap = buildLocalGrowthAnalytics(events, start, end, {
      localAccountsCount,
      focusTrack,
      totalXp,
      streakDays,
    });
    setSnapshot(localSnap);
    setLoading(false);
  }, [
    isSupabaseMode,
    authState,
    localPreviewAllowed,
    start,
    end,
    localAccountsCount,
    focusTrack,
    totalXp,
    streakDays,
  ]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Supabase Auth Gate (never bypassable client-side)
  if (isSupabaseMode && authState !== 'authorized') {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-[#060b16] text-slate-100 flex items-center justify-center px-5 py-16">
        <div className="max-w-lg w-full rounded-3xl border border-cyan-500/25 bg-[#0b1424] p-8 text-center space-y-4">
          <span
            className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border ${
              authState === 'checking'
                ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-300'
                : 'border-rose-400/40 bg-rose-500/15 text-rose-300'
            }`}
          >
            {authState === 'checking' ? (
              <RefreshCw className="h-5 w-5 animate-spin" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            )}
          </span>
          <h1
            className="text-2xl font-bold text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {authState === 'checking'
              ? 'Verifying Administrator Access...'
              : authState === 'unauthenticated'
                ? 'Administrator Sign-In Required'
                : 'Access Restricted'}
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            {authState === 'checking'
              ? 'Checking your role securely against Supabase.'
              : authError}
          </p>
          {authState === 'unauthenticated' && onOpenLogin && (
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 text-sm font-bold text-[#040812] hover:brightness-110 transition-all cursor-pointer"
            >
              Sign In as Admin
            </button>
          )}
          {authState === 'forbidden' && (
            <div className="rounded-xl border border-[#1d3356] bg-[#060b16] p-4 text-left text-xs text-slate-400 space-y-1.5">
              <p className="font-semibold text-slate-200">Administrator permissions required</p>
              <p>
                This dashboard is restricted to authorized CyberArena administrators. Permissions
                are verified securely by the server on every request.
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Local Preview Gate when Supabase env vars are not configured
  if (!isSupabaseMode && !localPreviewAllowed) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-[#060b16] text-slate-100 flex items-center justify-center px-5 py-16">
        <div className="max-w-lg w-full rounded-3xl border border-amber-400/30 bg-[#0b1424] p-8 text-center space-y-4">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/40 bg-amber-500/15 text-amber-300">
            <Lock className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1
            className="text-2xl font-bold text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Admin Growth Analytics
          </h1>
          <p className="text-xs sm:text-sm leading-relaxed text-slate-300">
            Supabase environment variables (<code className="text-cyan-300">VITE_SUPABASE_URL</code>{' '}
            &amp; <code className="text-cyan-300">VITE_SUPABASE_PUBLISHABLE_KEY</code>) are not
            configured in this build. You can preview <strong>real events recorded on this browser only</strong>{' '}
            — zero invented stats. Server-enforced admin RBAC activates automatically once Supabase is connected.
          </p>
          <button
            type="button"
            onClick={() => setLocalPreviewAllowed(true)}
            className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 text-sm font-bold text-[#040812] hover:brightness-110 transition-all cursor-pointer"
          >
            Open Local Browser Preview
          </button>
        </div>
      </div>
    );
  }

  const s = snapshot?.summary;
  const isLocal = !isSupabaseMode;
  const trendData =
    trendGrain === 'weekly' ? snapshot?.weeklySeries ?? [] : snapshot?.monthlySeries ?? [];
  const hasDailyTraffic = (snapshot?.dailySeries ?? []).some(
    (d) => d.pageViews > 0 || d.uniqueVisitors > 0 || d.sessions > 0,
  );
  const hasRegistrationData = (snapshot?.dailySeries ?? []).some((d) => d.registrations > 0);
  const hasEngagementData = (snapshot?.dailySeries ?? []).some(
    (d) => d.engagement > 0 || d.activeLearners > 0,
  );
  const hasTrendData = trendData.some((d) => d.visitors > 0 || d.pageViews > 0 || d.registrations > 0);

  const popularPathTop = snapshot?.popularPaths[0];
  const filteredEvents = (snapshot?.recentEvents ?? []).filter((evt) => {
    if (eventFilter === 'authenticated') return evt.isAuthenticated;
    if (eventFilter === 'anonymous') return !evt.isAuthenticated;
    return true;
  });

  const funnelRows = s
    ? [
        { label: 'Unique Website Visitors', value: s.uniqueVisitors, color: 'bg-cyan-400' },
        { label: 'Website Sessions', value: s.totalVisitors, color: 'bg-sky-400' },
        { label: 'New Registrations', value: s.newRegistrations, color: 'bg-blue-400' },
        { label: 'Lessons Completed', value: s.lessonsCompleted, color: 'bg-indigo-400' },
        { label: 'Training Rooms Cleared', value: s.roomsCompleted, color: 'bg-purple-400' },
        { label: 'CTF Flags Captured', value: s.ctfFlags, color: 'bg-emerald-400' },
      ]
    : [];
  const maxFunnel = Math.max(1, ...funnelRows.map((r) => r.value));

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#060b16] text-slate-100 pb-20">
      {/* Header */}
      <section className="border-b border-cyan-500/15 bg-gradient-to-b from-[#0b162c] to-[#060b16]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 py-9 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">
                {isLocal
                  ? 'Local Browser Preview · Not Global Traffic'
                  : 'Admin Verified · Live Supabase Analytics'}
              </p>
              <h1
                className="mt-1.5 text-3xl sm:text-4xl font-bold text-white tracking-tight"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Growth Analytics
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                First-party anonymous visitor tracking separated from authenticated learner activity. Zero synthetic data.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium ${
                  isLocal
                    ? 'border-amber-400/35 bg-amber-500/10 text-amber-200'
                    : 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200'
                }`}
              >
                {isLocal ? (
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{isLocal ? 'Local events only' : 'RLS admin verified'}</span>
              </span>
              <button
                type="button"
                onClick={() => void loadData()}
                disabled={loading}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-[#1d3356] bg-[#0d1628] px-3.5 text-xs font-medium text-slate-200 hover:border-cyan-400/50 hover:text-white disabled:opacity-50 transition-colors cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {/* Date Range Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-400 mr-1">
              <Calendar className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
              Range:
            </span>
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRangePreset(opt.id)}
                className={`min-h-[34px] rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer ${
                  rangePreset === opt.id
                    ? 'border-cyan-400/70 bg-cyan-500/15 text-cyan-200'
                    : 'border-[#1d3356] bg-[#0b1424] text-slate-300 hover:text-white hover:border-cyan-400/35'
                }`}
              >
                {opt.label}
              </button>
            ))}
            {rangePreset === 'custom' && (
              <div className="flex flex-wrap items-center gap-2 ml-1">
                <input
                  type="date"
                  value={customStart}
                  max={customEnd}
                  onChange={(e) => setCustomStart(e.target.value)}
                  aria-label="Custom start date"
                  className="min-h-[34px] rounded-lg border border-[#1d3356] bg-[#0b1424] px-2.5 text-xs text-slate-100"
                />
                <span className="text-xs text-slate-500">to</span>
                <input
                  type="date"
                  value={customEnd}
                  min={customStart}
                  max={formatDateInput(new Date())}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  aria-label="Custom end date"
                  className="min-h-[34px] rounded-lg border border-[#1d3356] bg-[#0b1424] px-2.5 text-xs text-slate-100"
                />
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-5 sm:px-8 pt-8 space-y-8">
        {loadError && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-rose-400/45 bg-rose-950/25 px-5 py-4 text-sm text-rose-100"
          >
            <AlertCircle className="h-5 w-5 text-rose-300 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">Unable to load Supabase analytics</p>
              <p className="text-xs text-rose-200/90 mt-0.5">{loadError}</p>
            </div>
          </div>
        )}

        {loading && !snapshot ? (
          <div className="space-y-8" aria-busy="true" aria-label="Loading analytics data">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-28 rounded-2xl border border-[#1d3356] bg-[#0b1424] animate-pulse"
                />
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 h-80 rounded-3xl border border-[#1d3356] bg-[#0b1424] animate-pulse" />
              <div className="lg:col-span-5 h-80 rounded-3xl border border-[#1d3356] bg-[#0b1424] animate-pulse" />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 h-72 rounded-3xl border border-[#1d3356] bg-[#0b1424] animate-pulse" />
              <div className="lg:col-span-6 h-72 rounded-3xl border border-[#1d3356] bg-[#0b1424] animate-pulse" />
            </div>
          </div>
        ) : s ? (
          <>
            {/* Section A: Anonymous Website Visitors */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-cyan-300 flex items-center gap-2">
                  <Globe className="h-4 w-4" aria-hidden="true" />
                  <span>Website Visitors (Anonymous First-Party)</span>
                </h2>
                {isLocal && (
                  <span className="text-[11px] text-amber-300">
                    Counts reflect this browser only
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
                {[
                  {
                    label: 'Total Website Visitors',
                    value: s.totalVisitors.toLocaleString(),
                    note: 'Sessions in selected range',
                    icon: Users,
                  },
                  {
                    label: 'Unique Visitors',
                    value: s.uniqueVisitors.toLocaleString(),
                    note: 'Distinct anonymous IDs',
                    icon: MousePointerClick,
                  },
                  {
                    label: 'Total Page Views',
                    value: s.totalPageViews.toLocaleString(),
                    note: 'Deduplicated per 60s/path',
                    icon: Activity,
                  },
                  {
                    label: 'Returning Visitors',
                    value: s.returningVisitors.toLocaleString(),
                    note:
                      s.uniqueVisitors > 0
                        ? `${Math.round((s.returningVisitors / s.uniqueVisitors) * 100)}% of unique visitors`
                        : 'No visitor sessions yet',
                    icon: RefreshCw,
                  },
                ].map((card) => {
                  const Icon = card.icon;
                  return (
                    <div
                      key={card.label}
                      className="rounded-2xl border border-[#1d3356] bg-[#0b1424] p-5"
                    >
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>{card.label}</span>
                        <Icon className="h-4 w-4 text-cyan-300 shrink-0" aria-hidden="true" />
                      </div>
                      <p className="mt-2 text-2xl sm:text-3xl font-bold text-white">{card.value}</p>
                      <p className="mt-1 text-[11px] text-slate-400">{card.note}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Section B: Authenticated Learners */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-300 flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Authenticated Learners &amp; Engagement</span>
                </h2>
                <span className="text-[11px] text-slate-400">
                  {isLocal ? 'Local profiles only' : `${s.totalLearners} total cloud profiles`}
                </span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 tabular-nums">
                {[
                  {
                    label: 'New Registrations',
                    value: s.newRegistrations.toLocaleString(),
                    note:
                      s.visitorToSignupRate === null
                        ? 'Conversion: — (no visitors yet)'
                        : `Conversion: ${s.visitorToSignupRate}%`,
                    icon: UserPlus,
                    accent: 'text-sky-300',
                  },
                  {
                    label: 'Daily Active Learners',
                    value: s.dailyActiveLearners.toLocaleString(),
                    note: 'Active in past 24 hours',
                    icon: Flame,
                    accent: 'text-amber-300',
                  },
                  {
                    label: 'Monthly Active Learners',
                    value: s.monthlyActiveLearners.toLocaleString(),
                    note: 'Active in past 30 days',
                    icon: TrendingUp,
                    accent: 'text-cyan-300',
                  },
                  {
                    label: 'Avg Learning Activity',
                    value: s.activeLearnersInRange > 0 ? s.avgLearningActivity.toString() : '—',
                    note:
                      s.activeLearnersInRange > 0
                        ? 'Events per active learner'
                        : 'Unavailable until learners are active',
                    icon: Zap,
                    accent: 'text-emerald-300',
                  },
                  {
                    label: 'Course Completion Rate',
                    value: s.courseCompletionRate === null ? '—' : `${s.courseCompletionRate}%`,
                    note:
                      s.lessonsStarted > 0
                        ? `${s.lessonsCompleted} completed / ${s.lessonsStarted} started`
                        : 'Unavailable until lesson_start tracked',
                    icon: BookOpen,
                    accent: 'text-indigo-300',
                  },
                  {
                    label: 'CTF Participation',
                    value: s.ctfParticipants.toLocaleString(),
                    note: `${s.ctfAttempts} attempts · ${s.ctfFlags} flags`,
                    icon: Flag,
                    accent: 'text-rose-300',
                  },
                  {
                    label: 'Top Learning Path',
                    value: popularPathTop
                      ? TRACK_LABELS[popularPathTop.track] ?? popularPathTop.track
                      : '—',
                    note: popularPathTop
                      ? `${popularPathTop.learners} learner(s) · ${popularPathTop.total_xp} XP`
                      : 'No learner profiles yet',
                    icon: Layers,
                    accent: 'text-cyan-300',
                  },
                  {
                    label: 'Community & Streaks',
                    value: `${s.avgStreakDays}d avg`,
                    note: `${postsCount} posts · ${teamsCount} teams · ${referralsCount} refs`,
                    icon: ArrowUpRight,
                    accent: 'text-emerald-300',
                  },
                ].map((card) => {
                  const Icon = card.icon;
                  return (
                    <div
                      key={card.label}
                      className="rounded-2xl border border-[#1d3356] bg-[#0b1424] p-5"
                    >
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>{card.label}</span>
                        <Icon className={`h-4 w-4 shrink-0 ${card.accent}`} aria-hidden="true" />
                      </div>
                      <p className="mt-2 text-2xl font-bold text-white truncate">{card.value}</p>
                      <p className="mt-1 text-[11px] text-slate-400">{card.note}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Charts Row 1: Daily Visitors & Weekly/Monthly Trends */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 rounded-3xl border border-[#1d3356] bg-[#0b1424] p-6">
                <div className="flex items-start justify-between gap-3 mb-5">
                  <div>
                    <h3
                      className="text-lg font-bold text-white"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      Daily Visitors &amp; Page Views
                    </h3>
                    <p className="text-xs text-slate-400">
                      Unique anonymous visitors compared against deduplicated page views.
                    </p>
                  </div>
                </div>
                {hasDailyTraffic ? (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={snapshot.dailySeries}>
                        <defs>
                          <linearGradient id="caViews" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="caUnique" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1c2e4d" />
                        <XAxis
                          dataKey="date"
                          tickFormatter={formatShortDate}
                          stroke="#64748b"
                          fontSize={11}
                        />
                        <YAxis allowDecimals={false} stroke="#64748b" fontSize={11} />
                        <Tooltip content={<DarkChartTooltip />} />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Area
                          type="monotone"
                          dataKey="pageViews"
                          name="Page Views"
                          stroke="#22d3ee"
                          fill="url(#caViews)"
                          strokeWidth={2}
                        />
                        <Area
                          type="monotone"
                          dataKey="uniqueVisitors"
                          name="Unique Visitors"
                          stroke="#3b82f6"
                          fill="url(#caUnique)"
                          strokeWidth={2}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <EmptyChartNotice message="No page views recorded in this date range yet. Browse CyberArena pages to start recording real first-party events." />
                )}
              </div>

              <div className="lg:col-span-5 rounded-3xl border border-[#1d3356] bg-[#0b1424] p-6">
                <div className="flex items-start justify-between gap-3 mb-5">
                  <div>
                    <h3
                      className="text-lg font-bold text-white"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      Traffic Trends
                    </h3>
                    <p className="text-xs text-slate-400">
                      {trendGrain === 'weekly' ? 'Last 12 weeks' : 'Last 6 months'} rollup
                    </p>
                  </div>
                  <div className="inline-flex rounded-lg border border-[#1d3356] bg-[#060b16] p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setTrendGrain('weekly')}
                      className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                        trendGrain === 'weekly' ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-400'
                      }`}
                    >
                      Weekly
                    </button>
                    <button
                      type="button"
                      onClick={() => setTrendGrain('monthly')}
                      className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                        trendGrain === 'monthly' ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-400'
                      }`}
                    >
                      Monthly
                    </button>
                  </div>
                </div>
                {hasTrendData ? (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={trendData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1c2e4d" />
                        <XAxis dataKey="period" stroke="#64748b" fontSize={10} />
                        <YAxis allowDecimals={false} stroke="#64748b" fontSize={11} />
                        <Tooltip content={<DarkChartTooltip />} />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Bar dataKey="visitors" name="Visitors" fill="#22d3ee" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="registrations" name="Signups" fill="#10b981" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <EmptyChartNotice message="Weekly and monthly traffic bars will appear once visitor or signup events are recorded." />
                )}
              </div>
            </div>

            {/* Charts Row 2: Registration Growth & Engagement Trends */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 rounded-3xl border border-[#1d3356] bg-[#0b1424] p-6">
                <h3
                  className="text-lg font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Registration Growth
                </h3>
                <p className="text-xs text-slate-400 mb-5">
                  Daily account signups in the selected period.
                </p>
                {hasRegistrationData ? (
                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={snapshot.dailySeries}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1c2e4d" />
                        <XAxis
                          dataKey="date"
                          tickFormatter={formatShortDate}
                          stroke="#64748b"
                          fontSize={11}
                        />
                        <YAxis allowDecimals={false} stroke="#64748b" fontSize={11} />
                        <Tooltip content={<DarkChartTooltip />} />
                        <Line
                          type="monotone"
                          dataKey="registrations"
                          name="New Registrations"
                          stroke="#38bdf8"
                          strokeWidth={2.5}
                          dot={{ r: 3, fill: '#38bdf8' }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <EmptyChartNotice message="No new registrations logged in this date range." />
                )}
              </div>

              <div className="lg:col-span-6 rounded-3xl border border-[#1d3356] bg-[#0b1424] p-6">
                <h3
                  className="text-lg font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  User Engagement Trends
                </h3>
                <p className="text-xs text-slate-400 mb-5">
                  Authenticated active learners alongside lesson, room, CTF, and daily events.
                </p>
                {hasEngagementData ? (
                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={snapshot.dailySeries}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1c2e4d" />
                        <XAxis
                          dataKey="date"
                          tickFormatter={formatShortDate}
                          stroke="#64748b"
                          fontSize={11}
                        />
                        <YAxis allowDecimals={false} stroke="#64748b" fontSize={11} />
                        <Tooltip content={<DarkChartTooltip />} />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Bar
                          dataKey="activeLearners"
                          name="Active Learners"
                          fill="#2563eb"
                          radius={[6, 6, 0, 0]}
                        />
                        <Line
                          type="monotone"
                          dataKey="engagement"
                          name="Learning Events"
                          stroke="#10b981"
                          strokeWidth={2.5}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <EmptyChartNotice message="No learning activity events recorded in this date range yet." />
                )}
              </div>
            </div>

            {/* Row 3: Conversion Funnel, Popular Pages, Learning Path Popularity */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-4 rounded-3xl border border-[#1d3356] bg-[#0b1424] p-6">
                <h3
                  className="text-lg font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Visitor → Signup Funnel
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Conversion rate:{' '}
                  <span className="font-semibold text-cyan-300 tabular-nums">
                    {s.visitorToSignupRate === null ? 'Unavailable (0 visitors)' : `${s.visitorToSignupRate}%`}
                  </span>
                </p>
                <div className="mt-5 space-y-3.5 tabular-nums">
                  {funnelRows.map((row) => (
                    <div key={row.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-300">{row.label}</span>
                        <span className="font-bold text-white">{row.value}</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#13223b] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${row.color}`}
                          style={{
                            width: `${row.value > 0 ? Math.max(6, (row.value / maxFunnel) * 100) : 0}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-4 rounded-3xl border border-[#1d3356] bg-[#0b1424] p-6">
                <h3
                  className="text-lg font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Most Popular Pages
                </h3>
                <p className="text-xs text-slate-400 mt-0.5 mb-4">
                  Top routes by deduplicated page views.
                </p>
                {snapshot.popularPages.length === 0 ? (
                  <EmptyChartNotice message="No page views tracked yet." />
                ) : (
                  <div className="min-h-[240px] overflow-x-auto">
                    <table className="w-full text-left text-xs tabular-nums">
                      <thead className="border-b border-[#1d3356] text-slate-400">
                        <tr>
                          <th className="py-2 pr-2 font-medium">Page</th>
                          <th className="py-2 px-2 font-medium text-right">Views</th>
                          <th className="py-2 pl-2 font-medium text-right">Unique</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1d3356]/60">
                        {snapshot.popularPages.map((p) => (
                          <tr key={p.path}>
                            <td className="py-2.5 pr-2 font-mono text-cyan-300 truncate max-w-[140px]">
                              {p.path}
                            </td>
                            <td className="py-2.5 px-2 text-right font-semibold text-white">
                              {p.views}
                            </td>
                            <td className="py-2.5 pl-2 text-right text-slate-400">
                              {p.unique_visitors}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="lg:col-span-4 rounded-3xl border border-[#1d3356] bg-[#0b1424] p-6 flex flex-col gap-5">
                <div>
                  <h3
                    className="text-lg font-bold text-white"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Learning Path Popularity
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Learner focus tracks &amp; cumulative XP.
                  </p>
                  {snapshot.popularPaths.length === 0 ? (
                    <p className="mt-4 min-h-[160px] text-xs text-slate-400">
                      No learner profiles found yet.
                    </p>
                  ) : (
                    <div className="mt-4 h-40 min-h-[160px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={snapshot.popularPaths.map((p) => ({
                            ...p,
                            label: TRACK_LABELS[p.track] ?? p.track,
                          }))}
                          layout="vertical"
                          margin={{ left: 8 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#1c2e4d" />
                          <XAxis type="number" allowDecimals={false} stroke="#64748b" fontSize={11} />
                          <YAxis type="category" dataKey="label" width={88} stroke="#94a3b8" fontSize={11} />
                          <Tooltip content={<DarkChartTooltip />} />
                          <Bar dataKey="learners" name="Learners" fill="#22d3ee" radius={[0, 6, 6, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                <div className="border-t border-[#1d3356] pt-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                    Referral Sources (Hostname Only)
                  </h4>
                  {snapshot.referrers.length === 0 ? (
                    <p className="text-xs text-slate-500">No session referrers tracked yet.</p>
                  ) : (
                    <ul className="space-y-1.5 text-xs tabular-nums">
                      {snapshot.referrers.map((r) => (
                        <li key={r.source} className="flex items-center justify-between">
                          <span className="text-slate-300 truncate">{r.source}</span>
                          <span className="font-semibold text-white">{r.visits}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>

            {/* Extra Community / Unavailable Metrics Notice */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs tabular-nums">
              <div className="rounded-2xl border border-[#1d3356] bg-[#0b1424]/70 px-4 py-3.5 flex items-center justify-between">
                <span className="text-slate-400">Open Mod Reports</span>
                <span className="font-bold text-white">{reportsOpenCount}</span>
              </div>
              <div className="rounded-2xl border border-[#1d3356] bg-[#0b1424]/70 px-4 py-3.5 flex items-center justify-between">
                <span className="text-slate-400">Daily Challenges Solved</span>
                <span className="font-bold text-emerald-300">{s.dailyChallengeSolves}</span>
              </div>
              <div className="rounded-2xl border border-[#1d3356] bg-[#0b1424]/70 px-4 py-3.5 flex items-center justify-between">
                <span className="text-slate-400">XP Awarded (Range)</span>
                <span className="font-bold text-cyan-300">{s.totalXpAwarded.toLocaleString()}</span>
              </div>
              <div className="rounded-2xl border border-[#1d3356] bg-[#0b1424]/70 px-4 py-3.5 flex items-center justify-between">
                <span className="text-slate-400">Platform Billing</span>
                <span className="font-medium text-emerald-300">
                  {proWaitlistSaved ? 'Free launch · Waitlist (local)' : 'Free launch · No billing'}
                </span>
              </div>
            </div>

            {/* Recent Events Table */}
            <div className="rounded-3xl border border-[#1d3356] bg-[#0b1424] p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3
                    className="text-lg font-bold text-white"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Recent Recorded Events ({filteredEvents.length})
                  </h3>
                  <p className="text-xs text-slate-400">
                    Sanitized first-party event stream (no emails, passwords, IPs, or fingerprints).
                  </p>
                </div>
                <div className="inline-flex rounded-lg border border-[#1d3356] bg-[#060b16] p-0.5 text-[11px]">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'anonymous', label: 'Anonymous' },
                      { id: 'authenticated', label: 'Learners' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setEventFilter(opt.id)}
                      className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                        eventFilter === opt.id ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-400'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredEvents.length === 0 ? (
                <p className="mt-4 text-xs text-slate-400">
                  No matching events recorded in the selected date range.
                </p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#1d3356] text-slate-400">
                      <tr>
                        <th className="py-2 pr-4 font-medium">Event</th>
                        <th className="py-2 px-4 font-medium">Source</th>
                        <th className="py-2 px-4 font-medium">Actor</th>
                        <th className="py-2 px-4 font-medium">Detail</th>
                        <th className="py-2 pl-4 font-medium text-right">Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1d3356]/60">
                      {filteredEvents.map((evt) => (
                        <tr key={evt.id}>
                          <td className="py-2.5 pr-4 font-mono text-cyan-300 whitespace-nowrap">
                            {evt.eventType}
                          </td>
                          <td className="py-2.5 px-4 whitespace-nowrap">
                            <span
                              className={`text-[11px] font-medium ${
                                evt.isAuthenticated ? 'text-emerald-300' : 'text-slate-400'
                              }`}
                            >
                              {evt.isAuthenticated ? 'Learner' : 'Anonymous'}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-slate-200 whitespace-nowrap">
                            {evt.actor}
                          </td>
                          <td className="py-2.5 px-4 text-slate-400 max-w-[260px] truncate">
                            {formatEventMeta(evt.meta)}
                          </td>
                          <td className="py-2.5 pl-4 text-right text-slate-500 tabular-nums whitespace-nowrap">
                            {formatRelativeTime(evt.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {isSupabaseMode && authState === 'authorized' && user && !user.isDemo && (
              <AdminSecurityPanel currentAdminUserId={user.id} />
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}
