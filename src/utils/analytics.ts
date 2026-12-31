import { isSupabaseConfigured, supabase } from './supabase';

export const VISITOR_ID_KEY = 'cyberarena_visitor_id_v1';
export const VISITOR_SEEN_KEY = 'cyberarena_visitor_seen_at_v1';
export const SESSION_ID_KEY = 'cyberarena_session_id_v1';
export const SESSION_LAST_ACTIVE_KEY = 'cyberarena_session_last_active_v1';
export const ANALYTICS_EVENTS_LOCAL_KEY = 'cyberarena_analytics_events_v1';

const SESSION_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
const PAGE_VIEW_DEDUP_MS = 60 * 1000; // 60 seconds per session + path
const MAX_LOCAL_EVENTS = 1500;

export type TrackableEventType =
  | 'visit'
  | 'page_view'
  | 'session_start'
  | 'registration'
  | 'login'
  | 'onboarding_completed'
  | 'lesson_start'
  | 'lesson_complete'
  | 'first_lesson'
  | 'first_lab'
  | 'course_lab_complete'
  | 'room_complete'
  | 'ctf_attempt'
  | 'ctf_flag'
  | 'daily_challenge'
  | 'community_post'
  | 'team_created'
  | 'referral_converted'
  | 'pro_waitlist';

export interface LocalAnalyticsEvent {
  id: string;
  eventType: TrackableEventType;
  actor: string;
  isAuthenticated: boolean;
  meta: Record<string, string | number | boolean>;
  createdAt: string;
}

export interface AnalyticsSummary {
  totalVisitors: number;
  uniqueVisitors: number;
  totalPageViews: number;
  returningVisitors: number;
  newRegistrations: number;
  totalLearners: number;
  dailyActiveLearners: number;
  monthlyActiveLearners: number;
  activeLearnersInRange: number;
  avgLearningActivity: number;
  lessonsCompleted: number;
  lessonsStarted: number;
  courseCompletionRate: number | null;
  roomsCompleted: number;
  ctfAttempts: number;
  ctfFlags: number;
  ctfParticipants: number;
  dailyChallengeSolves: number;
  totalXpAwarded: number;
  avgStreakDays: number;
  visitorToSignupRate: number | null;
}

export interface AnalyticsDailyPoint {
  date: string;
  sessions: number;
  uniqueVisitors: number;
  pageViews: number;
  registrations: number;
  activeLearners: number;
  engagement: number;
}

export interface AnalyticsPeriodPoint {
  period: string;
  visitors: number;
  pageViews: number;
  registrations: number;
}

export interface AnalyticsPopularPage {
  path: string;
  views: number;
  unique_visitors: number;
}

export interface AnalyticsPopularPath {
  track: string;
  learners: number;
  total_xp: number;
}

export interface AnalyticsReferrer {
  source: string;
  visits: number;
}

export interface GrowthAnalyticsSnapshot {
  source: 'supabase' | 'local';
  rangeStart: string;
  rangeEnd: string;
  summary: AnalyticsSummary;
  dailySeries: AnalyticsDailyPoint[];
  weeklySeries: AnalyticsPeriodPoint[];
  monthlySeries: AnalyticsPeriodPoint[];
  popularPages: AnalyticsPopularPage[];
  popularPaths: AnalyticsPopularPath[];
  referrers: AnalyticsReferrer[];
  recentEvents: LocalAnalyticsEvent[];
}

const recentPageViews = new Map<string, number>();

function generateRandomId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
    return `${prefix}_${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

function getSafeStorage(kind: 'local' | 'session'): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return kind === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

export function getOrCreateVisitorContext(): {
  visitorId: string;
  sessionId: string;
  isNewSession: boolean;
  isReturning: boolean;
} {
  const local = getSafeStorage('local');
  const session = getSafeStorage('session');
  const now = Date.now();

  let visitorId = local?.getItem(VISITOR_ID_KEY) ?? '';
  const previouslySeenAt = Number(local?.getItem(VISITOR_SEEN_KEY) ?? '0');
  const hadPriorVisitor = Boolean(visitorId);
  if (!visitorId) {
    visitorId = generateRandomId('v');
    local?.setItem(VISITOR_ID_KEY, visitorId);
  }

  let sessionId = session?.getItem(SESSION_ID_KEY) ?? '';
  const lastActive = Number(session?.getItem(SESSION_LAST_ACTIVE_KEY) ?? '0');
  const expired = !sessionId || !lastActive || now - lastActive > SESSION_TIMEOUT_MS;
  let isNewSession = false;

  if (expired) {
    sessionId = generateRandomId('s');
    session?.setItem(SESSION_ID_KEY, sessionId);
    isNewSession = true;
    local?.setItem(VISITOR_SEEN_KEY, String(now));
  }
  session?.setItem(SESSION_LAST_ACTIVE_KEY, String(now));

  // Returning means the visitor had an earlier session more than 30 minutes ago
  const isReturning =
    hadPriorVisitor && previouslySeenAt > 0 && now - previouslySeenAt > SESSION_TIMEOUT_MS;

  return { visitorId, sessionId, isNewSession, isReturning };
}

export function getSafeReferrerHost(): string {
  if (typeof document === 'undefined' || !document.referrer) return 'Direct';
  try {
    const refUrl = new URL(document.referrer);
    if (typeof window !== 'undefined' && refUrl.hostname === window.location.hostname) {
      return 'Internal';
    }
    return refUrl.hostname.replace(/^www\./i, '').slice(0, 80) || 'Direct';
  } catch {
    return 'Direct';
  }
}

export function normalizeTrackPath(rawPath: string): string {
  const cleaned = rawPath.split('?')[0]?.split('#')[0]?.trim() || '/';
  const normalized = cleaned.replace(/\/+$/, '') || '/';
  return normalized.slice(0, 120);
}

function sanitizeMeta(
  meta: Record<string, string | number | boolean | undefined>,
): Record<string, string | number | boolean> {
  const clean: Record<string, string | number | boolean> = {};
  const blockedKeys = new Set([
    'email',
    'password',
    'token',
    'access_token',
    'refresh_token',
    'ip',
    'ip_address',
  ]);

  for (const [key, value] of Object.entries(meta)) {
    if (value === undefined || blockedKeys.has(key.toLowerCase())) continue;
    if (typeof value === 'string') {
      clean[key.slice(0, 40)] = value.slice(0, 120);
    } else if (typeof value === 'number' && Number.isFinite(value)) {
      clean[key.slice(0, 40)] = value;
    } else if (typeof value === 'boolean') {
      clean[key.slice(0, 40)] = value;
    }
  }
  return clean;
}

export function readLocalAnalyticsEvents(): LocalAnalyticsEvent[] {
  const local = getSafeStorage('local');
  if (!local) return [];
  try {
    const raw = local.getItem(ANALYTICS_EVENTS_LOCAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LocalAnalyticsEvent[]) : [];
  } catch {
    return [];
  }
}

function appendLocalAnalyticsEvent(entry: LocalAnalyticsEvent): void {
  const local = getSafeStorage('local');
  if (!local) return;
  try {
    const existing = readLocalAnalyticsEvents();
    const next = [entry, ...existing].slice(0, MAX_LOCAL_EVENTS);
    local.setItem(ANALYTICS_EVENTS_LOCAL_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota restrictions
  }
}

/**
 * Records a privacy-safe first-party analytics event.
 * Persists locally for instant feedback and sends to Supabase via the validated
 * `track_growth_event` RPC when Supabase is configured (fire-and-forget).
 */
export function trackAnalyticsEvent(
  eventType: TrackableEventType,
  options?: {
    actor?: string;
    isAuthenticated?: boolean;
    meta?: Record<string, string | number | boolean | undefined>;
  },
): void {
  if (typeof window === 'undefined') return;

  const { visitorId, sessionId, isReturning } = getOrCreateVisitorContext();
  const safeMeta = sanitizeMeta({
    visitor_id: visitorId,
    session_id: sessionId,
    is_returning: isReturning,
    ...options?.meta,
  });

  const localEntry: LocalAnalyticsEvent = {
    id: generateRandomId('evt'),
    eventType,
    actor: options?.actor?.slice(0, 40) || 'anonymous',
    isAuthenticated: Boolean(options?.isAuthenticated),
    meta: safeMeta,
    createdAt: new Date().toISOString(),
  };
  appendLocalAnalyticsEvent(localEntry);

  if (isSupabaseConfigured && supabase) {
    void Promise.resolve(
      supabase.rpc('track_growth_event', {
        p_event_type: eventType,
        p_meta: safeMeta,
      }),
    )
      .then(({ error }) => {
        if (error && import.meta.env.DEV) {
          console.warn('[CyberArena Analytics] Could not record event:', error.message);
        }
      })
      .catch(() => {
        // Non-blocking analytics call; never interrupt learner flows or spam production consoles.
      });
  }
}

/**
 * Tracks a first-party page view (and `session_start` on new sessions).
 * Deduplicates repeated views of the same path inside a 60s window per session
 * to prevent React StrictMode or rapid re-renders from inflating counts.
 */
export function trackPageView(
  path: string,
  options?: { actor?: string; isAuthenticated?: boolean },
): void {
  if (typeof window === 'undefined') return;
  const normalizedPath = normalizeTrackPath(path);
  const { sessionId, isNewSession, isReturning } = getOrCreateVisitorContext();
  const referrer = getSafeReferrerHost();

  if (isNewSession) {
    trackAnalyticsEvent('session_start', {
      actor: options?.actor,
      isAuthenticated: options?.isAuthenticated,
      meta: {
        landing_path: normalizedPath,
        referrer,
        is_returning: isReturning,
      },
    });
  }

  const dedupKey = `${sessionId}:${normalizedPath}`;
  const now = Date.now();
  const prev = recentPageViews.get(dedupKey) ?? 0;
  if (now - prev < PAGE_VIEW_DEDUP_MS) return;
  recentPageViews.set(dedupKey, now);

  trackAnalyticsEvent('page_view', {
    actor: options?.actor,
    isAuthenticated: options?.isAuthenticated,
    meta: {
      path: normalizedPath,
      referrer,
      is_returning: isReturning,
    },
  });
}

/** Server-verified admin check via Supabase RPC (never trusts client state). */
export async function checkServerAdminStatus(): Promise<{
  isAdmin: boolean;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { isAdmin: false };
  }
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) {
    return { isAdmin: false, error: 'Sign in with an administrator account to access live analytics.' };
  }
  const { data, error } = await supabase.rpc('get_my_admin_status');
  if (error) {
    return { isAdmin: false, error: error.message };
  }
  return { isAdmin: Boolean(data) };
}

/** Fetches aggregated analytics strictly via admin-only Supabase RPC. */
export async function fetchSupabaseGrowthAnalytics(
  startIso: string,
  endIso: string,
): Promise<
  | { ok: true; data: GrowthAnalyticsSnapshot }
  | { ok: false; error: string; forbidden?: boolean }
> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  const { data, error } = await supabase.rpc('get_growth_analytics', {
    p_start: startIso,
    p_end: endIso,
  });

  if (error) {
    const isForbidden =
      error.code === '42501' || error.message.toLowerCase().includes('admin privileges');
    return {
      ok: false,
      error: isForbidden
        ? 'Your account does not have administrator permissions to view analytics.'
        : error.message.includes('does not exist')
          ? 'Run supabase/migrations/20261229_growth_analytics_production.sql in Supabase SQL Editor first.'
          : error.message,
      forbidden: isForbidden,
    };
  }

  if (!data || typeof data !== 'object') {
    return { ok: false, error: 'Analytics RPC returned an unexpected response.' };
  }

  const raw = data as Omit<GrowthAnalyticsSnapshot, 'source'>;
  return {
    ok: true,
    data: {
      ...raw,
      source: 'supabase',
    },
  };
}

function toDayKey(iso: string): string {
  return iso.slice(0, 10);
}

function getIsoWeekKey(date: Date): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 1 - day);
  return d.toISOString().slice(0, 10);
}

/**
 * Builds an honest, zero-fabrication analytics snapshot purely from recorded
 * local browser events when Supabase is not configured. Cross-user metrics
 * explicitly return null/0 with `source: 'local'` so the UI distinguishes them.
 */
export function buildLocalGrowthAnalytics(
  events: LocalAnalyticsEvent[],
  startDate: Date,
  endDate: Date,
  extra: {
    localAccountsCount: number;
    focusTrack?: string;
    totalXp?: number;
    streakDays?: number;
  },
): GrowthAnalyticsSnapshot {
  const startMs = startDate.getTime();
  const endMs = endDate.getTime();
  const inRange = events.filter((e) => {
    const t = Date.parse(e.createdAt);
    return Number.isFinite(t) && t >= startMs && t <= endMs;
  });

  const uniqueVisitorsSet = new Set<string>();
  const returningVisitorsSet = new Set<string>();
  const activeLearnersRange = new Set<string>();
  const dauSet = new Set<string>();
  const mauSet = new Set<string>();
  const ctfParticipantsSet = new Set<string>();
  const pageViewsMap = new Map<string, { views: number; visitors: Set<string> }>();
  const referrersMap = new Map<string, number>();

  let totalSessions = 0;
  let totalPageViews = 0;
  let newRegistrations = 0;
  let lessonsStarted = 0;
  let lessonsCompleted = 0;
  let roomsCompleted = 0;
  let ctfAttempts = 0;
  let ctfFlags = 0;
  let dailyChallengeSolves = 0;

  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  for (const evt of events) {
    const t = Date.parse(evt.createdAt);
    if (!Number.isFinite(t)) continue;
    if (
      evt.isAuthenticated &&
      ['login', 'lesson_start', 'lesson_complete', 'first_lesson', 'room_complete', 'ctf_attempt', 'ctf_flag', 'daily_challenge'].includes(
        evt.eventType,
      )
    ) {
      if (now - t <= dayMs) dauSet.add(evt.actor);
      if (now - t <= 30 * dayMs) mauSet.add(evt.actor);
    }
  }

  for (const evt of inRange) {
    const visitorId = typeof evt.meta.visitor_id === 'string' ? evt.meta.visitor_id : '';
    const isReturning = evt.meta.is_returning === true;

    if (evt.eventType === 'session_start' || evt.eventType === 'visit') {
      totalSessions += 1;
      if (visitorId) {
        uniqueVisitorsSet.add(visitorId);
        if (isReturning) returningVisitorsSet.add(visitorId);
      }
      const ref = typeof evt.meta.referrer === 'string' && evt.meta.referrer ? evt.meta.referrer : 'Direct';
      referrersMap.set(ref, (referrersMap.get(ref) ?? 0) + 1);
    } else if (evt.eventType === 'page_view') {
      totalPageViews += 1;
      if (visitorId) uniqueVisitorsSet.add(visitorId);
      const path = typeof evt.meta.path === 'string' && evt.meta.path ? evt.meta.path : '/';
      const existing = pageViewsMap.get(path) ?? { views: 0, visitors: new Set<string>() };
      existing.views += 1;
      if (visitorId) existing.visitors.add(visitorId);
      pageViewsMap.set(path, existing);
    } else if (evt.eventType === 'registration') {
      newRegistrations += 1;
    } else if (evt.eventType === 'lesson_start') {
      lessonsStarted += 1;
    } else if (evt.eventType === 'lesson_complete' || evt.eventType === 'first_lesson') {
      lessonsCompleted += 1;
    } else if (evt.eventType === 'room_complete') {
      roomsCompleted += 1;
    } else if (evt.eventType === 'ctf_attempt') {
      ctfAttempts += 1;
      ctfParticipantsSet.add(evt.actor);
    } else if (evt.eventType === 'ctf_flag') {
      ctfFlags += 1;
      ctfParticipantsSet.add(evt.actor);
    } else if (evt.eventType === 'daily_challenge') {
      dailyChallengeSolves += 1;
    }

    if (
      evt.isAuthenticated &&
      ['login', 'lesson_start', 'lesson_complete', 'first_lesson', 'room_complete', 'ctf_attempt', 'ctf_flag', 'daily_challenge'].includes(
        evt.eventType,
      )
    ) {
      activeLearnersRange.add(evt.actor);
    }
  }

  // Daily series
  const dailyMap = new Map<
    string,
    { sessions: number; unique: Set<string>; pageViews: number; registrations: number; learners: Set<string>; engagement: number }
  >();
  const cursor = new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), startDate.getUTCDate()));
  const endDay = new Date(Date.UTC(endDate.getUTCFullYear(), endDate.getUTCMonth(), endDate.getUTCDate()));
  while (cursor <= endDay) {
    dailyMap.set(cursor.toISOString().slice(0, 10), {
      sessions: 0,
      unique: new Set(),
      pageViews: 0,
      registrations: 0,
      learners: new Set(),
      engagement: 0,
    });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  for (const evt of inRange) {
    const key = toDayKey(evt.createdAt);
    const bucket = dailyMap.get(key);
    if (!bucket) continue;
    const visitorId = typeof evt.meta.visitor_id === 'string' ? evt.meta.visitor_id : '';
    if (evt.eventType === 'session_start' || evt.eventType === 'visit') {
      bucket.sessions += 1;
      if (visitorId) bucket.unique.add(visitorId);
    } else if (evt.eventType === 'page_view') {
      bucket.pageViews += 1;
      if (visitorId) bucket.unique.add(visitorId);
    } else if (evt.eventType === 'registration') {
      bucket.registrations += 1;
    } else if (
      ['lesson_start', 'lesson_complete', 'first_lesson', 'room_complete', 'ctf_attempt', 'ctf_flag', 'daily_challenge'].includes(
        evt.eventType,
      )
    ) {
      bucket.engagement += 1;
      if (evt.isAuthenticated) bucket.learners.add(evt.actor);
    }
  }

  const dailySeries: AnalyticsDailyPoint[] = Array.from(dailyMap.entries()).map(([date, b]) => ({
    date,
    sessions: b.sessions,
    uniqueVisitors: b.unique.size,
    pageViews: b.pageViews,
    registrations: b.registrations,
    activeLearners: b.learners.size,
    engagement: b.engagement,
  }));

  // Weekly series (last 12 weeks)
  const weeklyMap = new Map<string, { unique: Set<string>; pageViews: number; registrations: number }>();
  const weekCursor = new Date();
  weekCursor.setUTCDate(weekCursor.getUTCDate() - 77);
  for (let i = 0; i < 12; i += 1) {
    weeklyMap.set(getIsoWeekKey(weekCursor), { unique: new Set(), pageViews: 0, registrations: 0 });
    weekCursor.setUTCDate(weekCursor.getUTCDate() + 7);
  }
  for (const evt of events) {
    const key = getIsoWeekKey(new Date(evt.createdAt));
    const bucket = weeklyMap.get(key);
    if (!bucket) continue;
    const visitorId = typeof evt.meta.visitor_id === 'string' ? evt.meta.visitor_id : '';
    if (evt.eventType === 'page_view') {
      bucket.pageViews += 1;
      if (visitorId) bucket.unique.add(visitorId);
    } else if (evt.eventType === 'session_start' || evt.eventType === 'visit') {
      if (visitorId) bucket.unique.add(visitorId);
    } else if (evt.eventType === 'registration') {
      bucket.registrations += 1;
    }
  }
  const weeklySeries: AnalyticsPeriodPoint[] = Array.from(weeklyMap.entries()).map(([period, b]) => ({
    period,
    visitors: b.unique.size,
    pageViews: b.pageViews,
    registrations: b.registrations,
  }));

  // Monthly series (last 6 months)
  const monthlyMap = new Map<string, { unique: Set<string>; pageViews: number; registrations: number }>();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() - i);
    monthlyMap.set(d.toISOString().slice(0, 7), { unique: new Set(), pageViews: 0, registrations: 0 });
  }
  for (const evt of events) {
    const key = evt.createdAt.slice(0, 7);
    const bucket = monthlyMap.get(key);
    if (!bucket) continue;
    const visitorId = typeof evt.meta.visitor_id === 'string' ? evt.meta.visitor_id : '';
    if (evt.eventType === 'page_view') {
      bucket.pageViews += 1;
      if (visitorId) bucket.unique.add(visitorId);
    } else if (evt.eventType === 'session_start' || evt.eventType === 'visit') {
      if (visitorId) bucket.unique.add(visitorId);
    } else if (evt.eventType === 'registration') {
      bucket.registrations += 1;
    }
  }
  const monthlySeries: AnalyticsPeriodPoint[] = Array.from(monthlyMap.entries()).map(([period, b]) => ({
    period,
    visitors: b.unique.size,
    pageViews: b.pageViews,
    registrations: b.registrations,
  }));

  const popularPages: AnalyticsPopularPage[] = Array.from(pageViewsMap.entries())
    .map(([path, v]) => ({ path, views: v.views, unique_visitors: v.visitors.size }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 10);

  const referrers: AnalyticsReferrer[] = Array.from(referrersMap.entries())
    .map(([source, visits]) => ({ source, visits }))
    .sort((a, b) => b.visits - a.visits)
    .slice(0, 8);

  const popularPaths: AnalyticsPopularPath[] = extra.focusTrack
    ? [{ track: extra.focusTrack, learners: Math.max(1, extra.localAccountsCount), total_xp: extra.totalXp ?? 0 }]
    : [];

  const totalEng = lessonsCompleted + roomsCompleted + ctfFlags + dailyChallengeSolves;

  return {
    source: 'local',
    rangeStart: startDate.toISOString(),
    rangeEnd: endDate.toISOString(),
    summary: {
      totalVisitors: totalSessions,
      uniqueVisitors: uniqueVisitorsSet.size,
      totalPageViews,
      returningVisitors: returningVisitorsSet.size,
      newRegistrations,
      totalLearners: extra.localAccountsCount,
      dailyActiveLearners: dauSet.size,
      monthlyActiveLearners: mauSet.size,
      activeLearnersInRange: activeLearnersRange.size,
      avgLearningActivity:
        activeLearnersRange.size > 0
          ? Number((totalEng / activeLearnersRange.size).toFixed(2))
          : 0,
      lessonsCompleted,
      lessonsStarted,
      courseCompletionRate:
        lessonsStarted > 0
          ? Math.min(100, Number(((lessonsCompleted / lessonsStarted) * 100).toFixed(1)))
          : null,
      roomsCompleted,
      ctfAttempts,
      ctfFlags,
      ctfParticipants: ctfParticipantsSet.size,
      dailyChallengeSolves,
      totalXpAwarded: extra.totalXp ?? 0,
      avgStreakDays: extra.streakDays ?? 0,
      visitorToSignupRate:
        uniqueVisitorsSet.size > 0
          ? Math.min(100, Number(((newRegistrations / uniqueVisitorsSet.size) * 100).toFixed(1)))
          : null,
    },
    dailySeries,
    weeklySeries,
    monthlySeries,
    popularPages,
    popularPaths,
    referrers,
    recentEvents: inRange.slice(0, 40),
  };
}
