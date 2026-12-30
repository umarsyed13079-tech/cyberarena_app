import { COURSES } from '../data/courses';
import { APPSEC_CHALLENGES, CTF_CHALLENGES, TERMINAL_MISSIONS } from '../data/arenaData';
import {
  CTF_ARENA_CHALLENGES,
  DEFAULT_CTF_ARENA_STATE,
  type CtfArenaStorageState,
} from '../data/ctfArenaData';
import type { ActivityEntry, ArenaProgress } from '../types';

export const BACKUP_SCHEMA_VERSION = 1;
export const BACKUP_APP_NAME = 'CyberArena';
const MAX_BACKUP_BYTES = 2 * 1024 * 1024; // 2 MB hard limit to prevent UI freezes
const MAX_ACTIVITY_ENTRIES = 30;
const MAX_DAILY_ENTRIES = 730;
const MAX_ACTIVE_DATES = 730;

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const VALID_ACTIVITY_CATEGORIES = new Set<ActivityEntry['category']>([
  'lesson',
  'lab',
  'challenge',
  'terminal',
  'mission',
]);
const VALID_MISSION_IDS = new Set([
  'daily-lesson',
  'daily-challenge',
  'daily-xp',
  'daily-terminal',
]);

const VALID_LESSON_IDS = new Map<string, Set<string>>(
  COURSES.map((course) => [course.id, new Set(course.lessons.map((lesson) => lesson.id))]),
);
const VALID_COURSE_IDS = new Set<string>(COURSES.map((course) => course.id));
const VALID_CHALLENGE_IDS = new Set<string>(CTF_CHALLENGES.map((c) => c.id));
const VALID_TERMINAL_IDS = new Set<string>(TERMINAL_MISSIONS.map((m) => m.id));
const VALID_APPSEC_IDS = new Set<string>(APPSEC_CHALLENGES.map((c) => c.id));
const VALID_CTF_ARENA_IDS = new Set<string>(CTF_ARENA_CHALLENGES.map((c) => c.id));

export interface CyberArenaBackupPayload {
  app: typeof BACKUP_APP_NAME;
  schemaVersion: typeof BACKUP_SCHEMA_VERSION;
  exportedAt: string;
  progress: ArenaProgress;
  ctfArena: CtfArenaStorageState;
}

export interface BackupSummary {
  lessonsCount: number;
  labsCount: number;
  challengesCount: number;
  terminalMissionsCount: number;
  appsecChallengesCount: number;
  ctfFlagsCount: number;
  activeDaysCount: number;
}

export type BackupParseResult =
  | { ok: true; data: CyberArenaBackupPayload; summary: BackupSummary }
  | { ok: false; error: string };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasForbiddenKey(value: unknown, depth = 0): boolean {
  if (depth > 8 || typeof value !== 'object' || value === null) return false;
  if (Array.isArray(value)) {
    return value.some((item) => hasForbiddenKey(item, depth + 1));
  }
  for (const key of Object.keys(value)) {
    if (FORBIDDEN_KEYS.has(key)) return true;
    if (hasForbiddenKey((value as Record<string, unknown>)[key], depth + 1)) return true;
  }
  return false;
}

function clampNonNegativeInt(value: unknown, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(max, Math.floor(value)));
}

function isValidIsoTimestamp(value: unknown): value is string {
  if (typeof value !== 'string' || value.length < 10 || value.length > 40) return false;
  return !Number.isNaN(Date.parse(value));
}

function sanitizeStringArray(value: unknown, allowlist: Set<string>): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    if (typeof item === 'string' && allowlist.has(item) && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

function sanitizeProgress(raw: unknown): ArenaProgress | null {
  if (!isPlainObject(raw)) return null;

  const completedLessons: Record<string, string[]> = {};
  if (raw.completedLessons !== undefined) {
    if (!isPlainObject(raw.completedLessons)) return null;
    for (const [courseId, lessonIds] of Object.entries(raw.completedLessons)) {
      const validSet = VALID_LESSON_IDS.get(courseId);
      if (validSet && Array.isArray(lessonIds)) {
        const cleaned = sanitizeStringArray(lessonIds, validSet);
        if (cleaned.length > 0) completedLessons[courseId] = cleaned;
      }
    }
  }

  const claimedDailyMissions: Record<string, string[]> = {};
  if (raw.claimedDailyMissions !== undefined) {
    if (!isPlainObject(raw.claimedDailyMissions)) return null;
    let count = 0;
    for (const [dateKey, ids] of Object.entries(raw.claimedDailyMissions)) {
      if (count >= MAX_DAILY_ENTRIES) break;
      if (!DATE_KEY_PATTERN.test(dateKey) || !Array.isArray(ids)) continue;
      const cleaned = sanitizeStringArray(ids, VALID_MISSION_IDS);
      if (cleaned.length > 0) {
        claimedDailyMissions[dateKey] = cleaned;
        count += 1;
      }
    }
  }

  const dailyStats: ArenaProgress['dailyStats'] = {};
  if (raw.dailyStats !== undefined) {
    if (!isPlainObject(raw.dailyStats)) return null;
    let count = 0;
    for (const [dateKey, entry] of Object.entries(raw.dailyStats)) {
      if (count >= MAX_DAILY_ENTRIES) break;
      if (!DATE_KEY_PATTERN.test(dateKey) || !isPlainObject(entry)) continue;
      dailyStats[dateKey] = {
        lessons: clampNonNegativeInt(entry.lessons, 1000),
        challenges: clampNonNegativeInt(entry.challenges, 1000),
        terminalCommands: clampNonNegativeInt(entry.terminalCommands, 10000),
      };
      count += 1;
    }
  }

  const activeDatesSet = new Set<string>();
  if (Array.isArray(raw.activeDates)) {
    for (const item of raw.activeDates) {
      if (activeDatesSet.size >= MAX_ACTIVE_DATES) break;
      if (typeof item === 'string' && DATE_KEY_PATTERN.test(item)) {
        activeDatesSet.add(item);
      }
    }
  }

  const activityLog: ActivityEntry[] = [];
  if (Array.isArray(raw.activityLog)) {
    for (const item of raw.activityLog) {
      if (activityLog.length >= MAX_ACTIVITY_ENTRIES) break;
      if (!isPlainObject(item)) continue;
      const label = typeof item.label === 'string' ? item.label.trim().slice(0, 140) : '';
      const category = item.category as ActivityEntry['category'];
      const id = typeof item.id === 'string' ? item.id.slice(0, 80) : `act_${activityLog.length}`;
      if (!label || !VALID_ACTIVITY_CATEGORIES.has(category)) continue;
      activityLog.push({
        id,
        label,
        category,
        xpDelta: clampNonNegativeInt(item.xpDelta, 10000),
        timestamp: isValidIsoTimestamp(item.timestamp) ? item.timestamp : new Date().toISOString(),
      });
    }
  }

  const activeCourseId =
    typeof raw.activeCourseId === 'string' && VALID_COURSE_IDS.has(raw.activeCourseId)
      ? raw.activeCourseId
      : null;

  return {
    completedLessons,
    completedLabs: sanitizeStringArray(raw.completedLabs, VALID_COURSE_IDS),
    solvedChallenges: sanitizeStringArray(raw.solvedChallenges, VALID_CHALLENGE_IDS),
    completedTerminalMissions: sanitizeStringArray(raw.completedTerminalMissions, VALID_TERMINAL_IDS),
    completedAppSecChallenges: sanitizeStringArray(raw.completedAppSecChallenges, VALID_APPSEC_IDS),
    claimedDailyMissions,
    dailyStats,
    activeDates: Array.from(activeDatesSet).sort(),
    activityLog,
    activeCourseId,
  };
}

function sanitizeCtfArena(raw: unknown): CtfArenaStorageState {
  if (!isPlainObject(raw)) return DEFAULT_CTF_ARENA_STATE;

  const solvedIds = sanitizeStringArray(raw.solvedIds, VALID_CTF_ARENA_IDS);

  const attemptsByChallenge: Record<string, number> = {};
  if (isPlainObject(raw.attemptsByChallenge)) {
    for (const [id, count] of Object.entries(raw.attemptsByChallenge)) {
      if (VALID_CTF_ARENA_IDS.has(id)) {
        attemptsByChallenge[id] = clampNonNegativeInt(count, 10000);
      }
    }
  }

  const hintsUsedByChallenge: Record<string, number> = {};
  if (isPlainObject(raw.hintsUsedByChallenge)) {
    for (const [id, count] of Object.entries(raw.hintsUsedByChallenge)) {
      if (VALID_CTF_ARENA_IDS.has(id)) {
        hintsUsedByChallenge[id] = clampNonNegativeInt(count, 20);
      }
    }
  }

  const solvedTimestamps: Record<string, string> = {};
  if (isPlainObject(raw.solvedTimestamps)) {
    for (const [id, ts] of Object.entries(raw.solvedTimestamps)) {
      if (VALID_CTF_ARENA_IDS.has(id) && isValidIsoTimestamp(ts)) {
        solvedTimestamps[id] = ts;
      }
    }
  }

  return {
    solvedIds,
    attemptsByChallenge,
    hintsUsedByChallenge,
    solvedTimestamps,
  };
}

export function buildProgressBackup(
  progress: ArenaProgress,
  ctfArena: CtfArenaStorageState,
): CyberArenaBackupPayload {
  return {
    app: BACKUP_APP_NAME,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    progress: sanitizeProgress(progress) ?? progress,
    ctfArena: sanitizeCtfArena(ctfArena),
  };
}

export function downloadProgressBackup(
  progress: ArenaProgress,
  ctfArena: CtfArenaStorageState,
): { ok: true; filename: string } | { ok: false; error: string } {
  try {
    const payload = buildProgressBackup(progress, ctfArena);
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const dateStamp = new Date().toISOString().slice(0, 10);
    const filename = `cyberarena-backup-${dateStamp}.json`;

    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);

    return { ok: true, filename };
  } catch {
    return {
      ok: false,
      error: 'Unable to export backup in this browser. Try allowing downloads and retry.',
    };
  }
}

export function validateAndParseProgressBackup(rawText: string): BackupParseResult {
  if (typeof rawText !== 'string' || rawText.trim().length === 0) {
    return { ok: false, error: 'The selected file is empty. Please choose a valid CyberArena JSON backup.' };
  }

  if (rawText.length > MAX_BACKUP_BYTES) {
    return { ok: false, error: 'Backup file exceeds the 2 MB safety limit and was not imported.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      error: 'Invalid JSON format. Check that the file is unmodified and try importing again.',
    };
  }

  if (!isPlainObject(parsed)) {
    return {
      ok: false,
      error: 'Invalid backup structure. Expected a CyberArena JSON object, not a list or primitive value.',
    };
  }

  if (hasForbiddenKey(parsed)) {
    return {
      ok: false,
      error: 'Backup rejected because it contains unsafe object keys.',
    };
  }

  if (parsed.app !== BACKUP_APP_NAME) {
    return {
      ok: false,
      error: 'This JSON file does not appear to be a CyberArena backup (missing app: "CyberArena").',
    };
  }

  if (parsed.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Unsupported backup schema version (${String(parsed.schemaVersion)}). Expected version ${BACKUP_SCHEMA_VERSION}.`,
    };
  }

  const progress = sanitizeProgress(parsed.progress);
  if (!progress) {
    return {
      ok: false,
      error: 'Backup is missing a valid "progress" section. Your existing XP was left untouched.',
    };
  }

  const ctfArena =
    parsed.ctfArena === undefined ? DEFAULT_CTF_ARENA_STATE : sanitizeCtfArena(parsed.ctfArena);

  const lessonsCount = Object.values(progress.completedLessons).reduce(
    (sum, ids) => sum + ids.length,
    0,
  );

  const data: CyberArenaBackupPayload = {
    app: BACKUP_APP_NAME,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: isValidIsoTimestamp(parsed.exportedAt)
      ? parsed.exportedAt
      : new Date().toISOString(),
    progress,
    ctfArena,
  };

  return {
    ok: true,
    data,
    summary: {
      lessonsCount,
      labsCount: progress.completedLabs.length,
      challengesCount: progress.solvedChallenges.length,
      terminalMissionsCount: progress.completedTerminalMissions.length,
      appsecChallengesCount: progress.completedAppSecChallenges.length,
      ctfFlagsCount: ctfArena.solvedIds.length,
      activeDaysCount: progress.activeDates.length,
    },
  };
}
