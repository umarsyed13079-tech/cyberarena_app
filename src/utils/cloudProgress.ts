import { COURSES } from '../data/courses';
import {
  APPSEC_CHALLENGES,
  CTF_CHALLENGES,
  TERMINAL_MISSIONS,
  XP_REWARDS,
} from '../data/arenaData';
import type { ActivityEntry, ArenaProgress } from '../types';
import {
  formatSupabaseAuthError,
  isSupabaseConfigured,
  supabase,
  type SupabaseProgressItemType,
  type SupabaseProgressRow,
} from './supabase';

const PROGRESS_CACHE_TTL_MS = 8_000;
const progressRowsCache = new Map<
  string,
  { fetchedAt: number; rows: SupabaseProgressRow[] }
>();
const progressInFlight = new Map<string, Promise<SupabaseProgressRow[]>>();

const SECRET_META_KEYS = new Set([
  'email',
  'password',
  'new_password',
  'current_password',
  'token',
  'access_token',
  'refresh_token',
  'secret',
  'api_key',
  'apikey',
  'ip',
  'ip_address',
  'flag',
  'answer',
  'authorization',
  'cookie',
]);

export type ClientSecurityEventType =
  | 'auth_sign_out'
  | 'auth_password_changed'
  | 'auth_link_error'
  | 'auth_session_expired'
  | 'auth_resend_confirmation'
  | 'profile_updated';

export interface VerifiedProgressResult {
  ok: boolean;
  alreadyCompleted?: boolean;
  xpAwarded?: number;
  totalXp?: number;
  serverVerified: boolean;
  rateLimited?: boolean;
  error?: string;
}

export interface AdminSecuritySummary {
  suspiciousAttempts24h: number;
  duplicateRewardsBlocked24h: number;
  rateLimitsTriggered24h: number;
  invalidChallengeAttempts24h: number;
  adminActions7d: number;
  activeCatalogItems: number;
  verifiedAchievementsTotal: number;
}

export interface AdminSecurityLogEntry {
  id: string;
  eventType: string;
  severity: 'info' | 'warning' | 'critical';
  actorUsername: string;
  meta: Record<string, unknown>;
  createdAt: string;
}

export interface AdminUserRow {
  id: string;
  username: string;
  displayName: string;
  role: 'learner' | 'moderator' | 'admin' | string;
  focusTrack: string;
  totalXp: number;
  streakDays: number;
  createdAt: string;
}

export interface AdminRpcResult<T> {
  ok: boolean;
  data?: T;
  migrationRequired?: boolean;
  error?: string;
}

export function encodeLessonItemId(courseId: string, lessonId: string): string {
  return `${courseId}::${lessonId}`;
}

export function decodeLessonItemId(itemId: string): { courseId: string; lessonId: string } | null {
  const parts = itemId.split('::');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  return { courseId: parts[0], lessonId: parts[1] };
}

export function encodeDailyChallengeItemId(dateKey: string, challengeId: string): string {
  return `${dateKey}::${challengeId}`;
}

export function decodeDailyChallengeItemId(
  itemId: string,
): { dateKey: string; challengeId: string } | null {
  const parts = itemId.split('::');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  return { dateKey: parts[0], challengeId: parts[1] };
}

export function sanitizeSecurityMeta(
  meta?: Record<string, unknown>,
): Record<string, string | number | boolean> {
  if (!meta || typeof meta !== 'object') return {};
  const clean: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(meta)) {
    const normalizedKey = key.trim().toLowerCase();
    if (!normalizedKey || SECRET_META_KEYS.has(normalizedKey)) continue;
    if (typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value))) {
      clean[key] = value;
    } else if (typeof value === 'string') {
      clean[key] = value.slice(0, 120);
    }
  }
  return clean;
}

function isMissingRpcError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  const code = (error.code ?? '').toUpperCase();
  const message = (error.message ?? '').toLowerCase();
  return (
    code === '42883' ||
    code === 'PGRST202' ||
    message.includes('could not find the function') ||
    (message.includes('function') && message.includes('does not exist'))
  );
}

function toLocalDateKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function invalidateProgressCache(userId?: string): void {
  if (userId) {
    progressRowsCache.delete(userId);
    progressInFlight.delete(userId);
  } else {
    progressRowsCache.clear();
    progressInFlight.clear();
  }
}

/**
 * Fetches user_progress rows with in-flight request deduplication and a short TTL cache
 * so multiple hooks mounting on sign-in share a single Supabase query.
 */
export async function fetchUserProgressRows(
  userId: string,
  options?: { force?: boolean },
): Promise<SupabaseProgressRow[]> {
  if (!isSupabaseConfigured || !supabase || !userId) return [];

  if (!options?.force) {
    const cached = progressRowsCache.get(userId);
    if (cached && Date.now() - cached.fetchedAt < PROGRESS_CACHE_TTL_MS) {
      return cached.rows;
    }
    const pending = progressInFlight.get(userId);
    if (pending) return pending;
  }

  const request = (async () => {
    const { data, error } = await supabase
      .from('user_progress')
      .select('id, user_id, item_type, item_id, xp_awarded, completed_at')
      .eq('user_id', userId)
      .order('completed_at', { ascending: false });

    if (error) {
      console.warn('[CyberArena] Could not fetch user_progress from Supabase:', error.message);
      return [] as SupabaseProgressRow[];
    }
    const rows = (data ?? []) as SupabaseProgressRow[];
    progressRowsCache.set(userId, { fetchedAt: Date.now(), rows });
    return rows;
  })();

  progressInFlight.set(userId, request);
  try {
    return await request;
  } finally {
    if (progressInFlight.get(userId) === request) {
      progressInFlight.delete(userId);
    }
  }
}

export async function upsertProgressItem(
  userId: string,
  itemType: SupabaseProgressItemType,
  itemId: string,
  xpAwarded: number,
  completedAt?: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { ok: false };
  const { error } = await supabase.from('user_progress').upsert(
    {
      user_id: userId,
      item_type: itemType,
      item_id: itemId,
      xp_awarded: Math.max(0, Math.round(xpAwarded)),
      completed_at: completedAt ?? new Date().toISOString(),
    },
    {
      onConflict: 'user_id,item_type,item_id',
      ignoreDuplicates: true,
    },
  );
  if (error) {
    console.warn(`[CyberArena] Failed to save ${itemType}:${itemId}:`, error.message);
    return { ok: false, error: error.message };
  }
  invalidateProgressCache(userId);
  return { ok: true };
}

export async function deleteProgressItem(
  userId: string,
  itemType: SupabaseProgressItemType,
  itemId: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { ok: false };
  const { error } = await supabase
    .from('user_progress')
    .delete()
    .eq('user_id', userId)
    .eq('item_type', itemType)
    .eq('item_id', itemId);

  if (error) {
    console.warn(`[CyberArena] Failed to delete ${itemType}:${itemId}:`, error.message);
    return { ok: false, error: error.message };
  }
  invalidateProgressCache(userId);
  return { ok: true };
}

/**
 * Claims learning progress atomically and idempotently through the server-side
 * `award_verified_progress` RPC (canonical catalog XP + hashed answer check + audit log).
 * Falls back to legacy direct upsert ONLY when the new migration has not been applied yet.
 */
export async function claimVerifiedProgress(
  userId: string,
  itemType: SupabaseProgressItemType,
  itemId: string,
  fallbackXp: number,
  answer?: string,
): Promise<VerifiedProgressResult> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, serverVerified: false };
  }

  const { data, error } = await supabase.rpc('award_verified_progress', {
    p_item_type: itemType,
    p_item_id: itemId,
    p_answer: answer ?? null,
  });

  if (error) {
    if (isMissingRpcError(error)) {
      const legacy = await upsertProgressItem(userId, itemType, itemId, fallbackXp);
      return {
        ok: legacy.ok,
        serverVerified: false,
        xpAwarded: legacy.ok ? fallbackXp : 0,
        error: legacy.error,
      };
    }
    console.warn(`[CyberArena] Verified reward RPC failed for ${itemType}:${itemId}:`, error.message);
    return {
      ok: false,
      serverVerified: true,
      error: formatSupabaseAuthError(error, 'Could not verify reward with server right now.'),
    };
  }

  const payload = (data ?? {}) as {
    ok?: boolean;
    already_completed?: boolean;
    xp_awarded?: number;
    total_xp?: number;
    rate_limited?: boolean;
    error?: string;
  };

  if (payload.ok) {
    invalidateProgressCache(userId);
  }

  return {
    ok: Boolean(payload.ok),
    alreadyCompleted: Boolean(payload.already_completed),
    xpAwarded: typeof payload.xp_awarded === 'number' ? payload.xp_awarded : 0,
    totalXp: typeof payload.total_xp === 'number' ? payload.total_xp : undefined,
    rateLimited: Boolean(payload.rate_limited),
    serverVerified: true,
    error: typeof payload.error === 'string' ? payload.error : undefined,
  };
}

/**
 * Removes a user's own progress row via server RPC so total_xp and badges recalculate atomically.
 */
export async function removeVerifiedProgress(
  userId: string,
  itemType: SupabaseProgressItemType,
  itemId: string,
): Promise<{ ok: boolean; serverVerified: boolean; totalXp?: number; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { ok: false, serverVerified: false };

  const { data, error } = await supabase.rpc('remove_my_progress_item', {
    p_item_type: itemType,
    p_item_id: itemId,
  });

  if (error) {
    if (isMissingRpcError(error)) {
      const legacy = await deleteProgressItem(userId, itemType, itemId);
      return { ok: legacy.ok, serverVerified: false, error: legacy.error };
    }
    return {
      ok: false,
      serverVerified: true,
      error: formatSupabaseAuthError(error, 'Could not remove progress item.'),
    };
  }

  invalidateProgressCache(userId);
  const payload = (data ?? {}) as { ok?: boolean; total_xp?: number };
  return {
    ok: Boolean(payload.ok),
    serverVerified: true,
    totalXp: typeof payload.total_xp === 'number' ? payload.total_xp : undefined,
  };
}

export async function recalculateServerXp(): Promise<{
  ok: boolean;
  totalXp?: number;
  migrationRequired?: boolean;
}> {
  if (!isSupabaseConfigured || !supabase) return { ok: false };
  const { data, error } = await supabase.rpc('recalculate_my_profile_xp');
  if (error) {
    if (isMissingRpcError(error)) return { ok: false, migrationRequired: true };
    return { ok: false };
  }
  return { ok: true, totalXp: typeof data === 'number' ? data : undefined };
}

/**
 * Syncs streak_days directly and recalculates total_xp on the server whenever
 * the integrity migration is installed (never trusting client XP when protected).
 */
export async function syncProfileStats(
  userId: string,
  totalXp: number,
  streakDays: number,
): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  const safeStreak = Math.max(0, Math.min(3650, Math.round(streakDays)));

  const recalc = await recalculateServerXp();
  if (recalc.ok) {
    const { error } = await supabase
      .from('profiles')
      .update({ streak_days: safeStreak })
      .eq('id', userId);
    if (error) {
      console.warn('[CyberArena] Could not sync streak days:', error.message);
    }
    return;
  }

  if (recalc.migrationRequired) {
    const { error } = await supabase
      .from('profiles')
      .update({
        total_xp: Math.max(0, Math.round(totalXp)),
        streak_days: safeStreak,
      })
      .eq('id', userId);
    if (error) {
      console.warn('[CyberArena] Could not sync profile XP/streak:', error.message);
    }
  }
}

export async function importGuestProgressToSupabase(
  userId: string,
  guestProgress: ArenaProgress,
  guestRoomIds: string[] = [],
  guestAcademyLabIds: string[] = [],
): Promise<{ ok: boolean; importedCount: number; skippedAnswerRequired?: number; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, importedCount: 0, error: 'Supabase is not configured.' };
  }

  const probe = await recalculateServerXp();
  const useVerifiedRpc = !probe.migrationRequired;

  if (useVerifiedRpc) {
    let importedCount = 0;
    let skippedAnswerRequired = 0;

    for (const [courseId, lessonIds] of Object.entries(guestProgress.completedLessons)) {
      for (const lessonId of lessonIds) {
        const res = await claimVerifiedProgress(
          userId,
          'lesson',
          encodeLessonItemId(courseId, lessonId),
          XP_REWARDS.lesson,
        );
        if (res.ok && !res.alreadyCompleted) importedCount += 1;
      }
    }

    for (const missionId of guestProgress.completedTerminalMissions ?? []) {
      const mission = TERMINAL_MISSIONS.find((m) => m.id === missionId);
      const res = await claimVerifiedProgress(
        userId,
        'terminal_mission',
        missionId,
        mission?.xp ?? 150,
      );
      if (res.ok && !res.alreadyCompleted) importedCount += 1;
    }

    for (const challengeId of guestProgress.completedAppSecChallenges ?? []) {
      const challenge = APPSEC_CHALLENGES.find((c) => c.id === challengeId);
      const res = await claimVerifiedProgress(
        userId,
        'appsec_challenge',
        challengeId,
        challenge?.xp ?? 80,
      );
      if (res.ok && !res.alreadyCompleted) importedCount += 1;
    }

    for (const roomId of guestRoomIds) {
      const res = await claimVerifiedProgress(userId, 'room', roomId, 100);
      if (res.ok && !res.alreadyCompleted) importedCount += 1;
    }

    for (const labId of guestAcademyLabIds) {
      const res = await claimVerifiedProgress(userId, 'academy_lab', labId, 120);
      if (res.ok && !res.alreadyCompleted) importedCount += 1;
    }

    // Course labs and CTF challenges require server-side answer verification.
    skippedAnswerRequired =
      guestProgress.completedLabs.length + guestProgress.solvedChallenges.length;

    invalidateProgressCache(userId);
    return { ok: true, importedCount, skippedAnswerRequired };
  }

  // Legacy pre-migration fallback
  const nowIso = new Date().toISOString();
  const rows: SupabaseProgressRow[] = [];

  for (const [courseId, lessonIds] of Object.entries(guestProgress.completedLessons)) {
    for (const lessonId of lessonIds) {
      rows.push({
        user_id: userId,
        item_type: 'lesson',
        item_id: encodeLessonItemId(courseId, lessonId),
        xp_awarded: XP_REWARDS.lesson,
        completed_at: nowIso,
      });
    }
  }

  for (const courseId of guestProgress.completedLabs) {
    rows.push({
      user_id: userId,
      item_type: 'course_lab',
      item_id: courseId,
      xp_awarded: XP_REWARDS.courseLab,
      completed_at: nowIso,
    });
  }

  for (const challengeId of guestProgress.solvedChallenges) {
    const ch = CTF_CHALLENGES.find((c) => c.id === challengeId);
    rows.push({
      user_id: userId,
      item_type: 'ctf',
      item_id: challengeId,
      xp_awarded: ch?.xp ?? 100,
      completed_at: nowIso,
    });
  }

  for (const roomId of guestRoomIds) {
    rows.push({
      user_id: userId,
      item_type: 'room',
      item_id: roomId,
      xp_awarded: 100,
      completed_at: nowIso,
    });
  }

  for (const labId of guestAcademyLabIds) {
    rows.push({
      user_id: userId,
      item_type: 'academy_lab',
      item_id: labId,
      xp_awarded: 120,
      completed_at: nowIso,
    });
  }

  if (rows.length === 0) return { ok: true, importedCount: 0 };

  const { error } = await supabase.from('user_progress').upsert(rows, {
    onConflict: 'user_id,item_type,item_id',
    ignoreDuplicates: true,
  });

  if (error) {
    return { ok: false, importedCount: 0, error: error.message };
  }
  invalidateProgressCache(userId);
  return { ok: true, importedCount: rows.length };
}

/**
 * Merges Supabase user_progress rows cleanly into local ArenaProgress
 * without discarding non-table fields (daily missions, extra logs).
 */
export function mergeCloudProgressIntoArena(
  baseLocal: ArenaProgress,
  rows: SupabaseProgressRow[],
): ArenaProgress {
  if (rows.length === 0) return baseLocal;

  const completedLessons: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(baseLocal.completedLessons)) {
    completedLessons[k] = [...v];
  }
  const completedLabs = new Set<string>(baseLocal.completedLabs);
  const solvedChallenges = new Set<string>(baseLocal.solvedChallenges);
  const completedTerminalMissions = new Set<string>(baseLocal.completedTerminalMissions ?? []);
  const completedAppSecChallenges = new Set<string>(baseLocal.completedAppSecChallenges ?? []);
  const activeDates = new Set<string>(baseLocal.activeDates);
  const dailyStats = { ...baseLocal.dailyStats };
  const extraActivities: ActivityEntry[] = [];

  for (const row of rows) {
    const dateKey = toLocalDateKey(row.completed_at);
    activeDates.add(dateKey);

    if (row.item_type === 'lesson') {
      const decoded = decodeLessonItemId(row.item_id);
      if (decoded) {
        const list = completedLessons[decoded.courseId] ?? [];
        if (!list.includes(decoded.lessonId)) {
          list.push(decoded.lessonId);
          completedLessons[decoded.courseId] = list;
          const course = COURSES.find((c) => c.id === decoded.courseId);
          const lesson = course?.lessons.find((l) => l.id === decoded.lessonId);
          extraActivities.push({
            id: row.id ?? `cloud-lesson-${row.item_id}`,
            label: `Completed lesson: ${lesson?.title ?? decoded.lessonId}`,
            category: 'lesson',
            xpDelta: row.xp_awarded || XP_REWARDS.lesson,
            timestamp: row.completed_at,
          });
          if (!dailyStats[dateKey]) {
            dailyStats[dateKey] = { lessons: 1, challenges: 0, terminalCommands: 0 };
          }
        }
      }
    } else if (row.item_type === 'course_lab') {
      if (!completedLabs.has(row.item_id)) {
        completedLabs.add(row.item_id);
        const course = COURSES.find((c) => c.id === row.item_id);
        extraActivities.push({
          id: row.id ?? `cloud-lab-${row.item_id}`,
          label: `Solved practice lab: ${course?.lab.title ?? row.item_id}`,
          category: 'lab',
          xpDelta: row.xp_awarded || XP_REWARDS.courseLab,
          timestamp: row.completed_at,
        });
      }
    } else if (row.item_type === 'ctf') {
      if (!solvedChallenges.has(row.item_id)) {
        solvedChallenges.add(row.item_id);
        const ch = CTF_CHALLENGES.find((c) => c.id === row.item_id);
        extraActivities.push({
          id: row.id ?? `cloud-ctf-${row.item_id}`,
          label: `Captured flag: ${ch?.title ?? row.item_id}`,
          category: 'challenge',
          xpDelta: row.xp_awarded || ch?.xp || 100,
          timestamp: row.completed_at,
        });
      }
    } else if (row.item_type === 'terminal_mission') {
      const mission = TERMINAL_MISSIONS.find((m) => m.id === row.item_id);
      if (mission && !completedTerminalMissions.has(row.item_id)) {
        completedTerminalMissions.add(row.item_id);
        extraActivities.push({
          id: row.id ?? `cloud-term-${row.item_id}`,
          label: `Completed terminal mission: ${mission.title}`,
          category: 'terminal',
          xpDelta: row.xp_awarded || mission.xp,
          timestamp: row.completed_at,
        });
      }
    } else if (row.item_type === 'appsec_challenge') {
      const appsec = APPSEC_CHALLENGES.find((c) => c.id === row.item_id);
      if (appsec && !completedAppSecChallenges.has(row.item_id)) {
        completedAppSecChallenges.add(row.item_id);
        extraActivities.push({
          id: row.id ?? `cloud-appsec-${row.item_id}`,
          label: `AppSec Lab: ${appsec.title}`,
          category: 'lab',
          xpDelta: row.xp_awarded || appsec.xp,
          timestamp: row.completed_at,
        });
      }
    }
  }

  const existingIds = new Set(baseLocal.activityLog.map((item) => item.id));
  const mergedActivity = [
    ...baseLocal.activityLog,
    ...extraActivities.filter((item) => !existingIds.has(item.id)),
  ]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 30);

  return {
    ...baseLocal,
    completedLessons,
    completedLabs: Array.from(completedLabs),
    solvedChallenges: Array.from(solvedChallenges),
    completedTerminalMissions: Array.from(completedTerminalMissions),
    completedAppSecChallenges: Array.from(completedAppSecChallenges),
    activeDates: Array.from(activeDates),
    dailyStats,
    activityLog: mergedActivity,
  };
}

/**
 * Privacy-safe, fire-and-forget security audit event reporter.
 * Strips sensitive keys (passwords, tokens, emails, flags, answers) before sending.
 */
export function logSecurityEvent(
  eventType: ClientSecurityEventType,
  meta?: Record<string, unknown>,
): void {
  if (!isSupabaseConfigured || !supabase) return;
  const safeMeta = sanitizeSecurityMeta(meta);
  void Promise.resolve(
    supabase.rpc('log_security_event', {
      p_event_type: eventType,
      p_meta: safeMeta,
    }),
  ).catch(() => {
    // Non-blocking audit call; never interrupt learner flows.
  });
}

export async function fetchAdminSecuritySummary(): Promise<AdminRpcResult<AdminSecuritySummary>> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase is not configured.' };
  }
  const { data, error } = await supabase.rpc('admin_get_security_summary');
  if (error) {
    if (isMissingRpcError(error)) {
      return {
        ok: false,
        migrationRequired: true,
        error: 'Security monitoring RPCs are not installed yet.',
      };
    }
    return {
      ok: false,
      error: formatSupabaseAuthError(error, 'Could not load security summary.'),
    };
  }
  return { ok: true, data: data as AdminSecuritySummary };
}

export async function fetchAdminSecurityLogs(
  limit = 40,
): Promise<AdminRpcResult<AdminSecurityLogEntry[]>> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase is not configured.' };
  }
  const safeLimit = Math.max(1, Math.min(150, Math.round(limit)));
  const { data, error } = await supabase.rpc('admin_get_security_audit_logs', {
    p_limit: safeLimit,
  });
  if (error) {
    if (isMissingRpcError(error)) {
      return {
        ok: false,
        migrationRequired: true,
        error: 'Security audit log RPC is not installed yet.',
      };
    }
    return {
      ok: false,
      error: formatSupabaseAuthError(error, 'Could not load security audit logs.'),
    };
  }
  return { ok: true, data: Array.isArray(data) ? (data as AdminSecurityLogEntry[]) : [] };
}

export async function fetchAdminUsers(
  search = '',
  limit = 50,
): Promise<AdminRpcResult<AdminUserRow[]>> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase is not configured.' };
  }
  const safeLimit = Math.max(1, Math.min(100, Math.round(limit)));
  const { data, error } = await supabase.rpc('admin_list_users', {
    p_search: search.trim().slice(0, 64),
    p_limit: safeLimit,
  });
  if (error) {
    if (isMissingRpcError(error)) {
      return {
        ok: false,
        migrationRequired: true,
        error: 'Admin user management RPC is not installed yet.',
      };
    }
    return {
      ok: false,
      error: formatSupabaseAuthError(error, 'Could not load learner accounts.'),
    };
  }
  return { ok: true, data: Array.isArray(data) ? (data as AdminUserRow[]) : [] };
}

export async function setAdminUserRole(
  targetUserId: string,
  newRole: 'learner' | 'moderator' | 'admin',
): Promise<AdminRpcResult<{ role: string }>> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase is not configured.' };
  }
  const { data, error } = await supabase.rpc('admin_set_user_role', {
    p_target_user_id: targetUserId,
    p_new_role: newRole,
  });
  if (error) {
    if (isMissingRpcError(error)) {
      return {
        ok: false,
        migrationRequired: true,
        error: 'Role management RPC is not installed yet.',
      };
    }
    return {
      ok: false,
      error: formatSupabaseAuthError(error, 'Could not update user role.'),
    };
  }
  const payload = (data ?? {}) as { ok?: boolean; role?: string; error?: string };
  if (!payload.ok) {
    return { ok: false, error: payload.error ?? 'Role change was rejected by server policy.' };
  }
  return { ok: true, data: { role: payload.role ?? newRole } };
}
