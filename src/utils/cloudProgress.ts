import { COURSES } from '../data/courses';
import { CTF_CHALLENGES, XP_REWARDS } from '../data/arenaData';
import type { ActivityEntry, ArenaProgress } from '../types';
import {
  supabase,
  isSupabaseConfigured,
  type SupabaseProgressItemType,
  type SupabaseProgressRow,
} from './supabase';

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

function toLocalDateKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export async function fetchUserProgressRows(userId: string): Promise<SupabaseProgressRow[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('user_progress')
    .select('id, user_id, item_type, item_id, xp_awarded, completed_at')
    .eq('user_id', userId)
    .order('completed_at', { ascending: false });

  if (error) {
    console.warn('[CyberArena] Could not fetch user_progress from Supabase:', error.message);
    return [];
  }
  return (data ?? []) as SupabaseProgressRow[];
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
  return { ok: true };
}

export async function syncProfileStats(
  userId: string,
  totalXp: number,
  streakDays: number,
): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  const { error } = await supabase
    .from('profiles')
    .update({
      total_xp: Math.max(0, Math.round(totalXp)),
      streak_days: Math.max(0, Math.round(streakDays)),
    })
    .eq('id', userId);
  if (error) {
    console.warn('[CyberArena] Could not sync profile XP/streak:', error.message);
  }
}

export async function importGuestProgressToSupabase(
  userId: string,
  guestProgress: ArenaProgress,
  guestRoomIds: string[] = [],
  guestAcademyLabIds: string[] = [],
): Promise<{ ok: boolean; importedCount: number; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, importedCount: 0, error: 'Supabase is not configured.' };
  }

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
  return { ok: true, importedCount: rows.length };
}

/**
 * Merges Supabase user_progress rows cleanly into local ArenaProgress
 * without discarding non-table fields (terminal missions, daily missions, extra logs).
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
    activeDates: Array.from(activeDates),
    dailyStats,
    activityLog: mergedActivity,
  };
}
