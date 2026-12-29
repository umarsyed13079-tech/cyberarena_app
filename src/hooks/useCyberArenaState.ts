import { useCallback, useEffect, useMemo, useState } from 'react';
import { COURSES } from '../data/courses';
import {
  BADGES,
  CTF_CHALLENGES,
  TERMINAL_MISSIONS,
  XP_REWARDS,
  getLevelForXp,
} from '../data/arenaData';
import type {
  ActivityEntry,
  ArenaProgress,
  AuthResult,
  AvatarAccent,
  CourseTopic,
  LocalAccountRecord,
  UserProfile,
} from '../types';
import {
  EMAIL_PATTERN,
  USERNAME_PATTERN,
  clearFailedAttempts,
  deriveDefaultUsername,
  deriveSecretHash,
  evaluatePasswordStrength,
  generateAccountId,
  generateRecoveryCode,
  generateSaltHex,
  getLockoutRemainingSeconds,
  normalizeEmail,
  normalizeUsername,
  readStoredAccounts,
  recordFailedAttempt,
  verifySecretHash,
  writeStoredAccounts,
} from '../utils/localAuth';

const PROGRESS_STORAGE_KEY = 'cyberarena_progress_v1';
const USER_STORAGE_KEY = 'cyberarena_user_v1';
const SESSION_USER_KEY = 'cyberarena_session_user_v1';

const VALID_LESSON_IDS = new Map<string, Set<string>>(
  COURSES.map((course) => [course.id, new Set(course.lessons.map((lesson) => lesson.id))]),
);
const VALID_COURSE_IDS = new Set<string>(COURSES.map((course) => course.id));
const VALID_CHALLENGE_IDS = new Set<string>(CTF_CHALLENGES.map((c) => c.id));
const VALID_TERMINAL_IDS = new Set<string>(TERMINAL_MISSIONS.map((m) => m.id));
const VALID_ACCENTS: AvatarAccent[] = ['cyan', 'blue', 'emerald', 'indigo', 'amber'];
const VALID_TOPICS: CourseTopic[] = ['networking', 'linux', 'python', 'web-security'];

function progressKeyForUser(user: UserProfile | null): string {
  if (!user || user.isDemo) return PROGRESS_STORAGE_KEY;
  return `${PROGRESS_STORAGE_KEY}:${user.id}`;
}

export function getTodayKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getDateOffsetKey(daysAgo: number): string {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function calculateStreak(activeDates: string[]): number {
  if (activeDates.length === 0) return 0;
  const dateSet = new Set(activeDates);
  const today = getDateOffsetKey(0);
  const yesterday = getDateOffsetKey(1);

  let startOffset = 0;
  if (dateSet.has(today)) {
    startOffset = 0;
  } else if (dateSet.has(yesterday)) {
    startOffset = 1;
  } else {
    return 0;
  }

  let streak = 0;
  for (let i = startOffset; i < 3650; i++) {
    if (dateSet.has(getDateOffsetKey(i))) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

function appendActivity(
  existing: ActivityEntry[],
  label: string,
  category: ActivityEntry['category'],
  xpDelta: number,
): ActivityEntry[] {
  const entry: ActivityEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    label,
    category,
    xpDelta,
    timestamp: new Date().toISOString(),
  };
  return [entry, ...existing].slice(0, 20);
}

const DEFAULT_PROGRESS: ArenaProgress = {
  completedLessons: {},
  completedLabs: [],
  solvedChallenges: [],
  completedTerminalMissions: [],
  claimedDailyMissions: {},
  dailyStats: {},
  activeDates: [],
  activityLog: [],
  activeCourseId: null,
};

function hasAnyProgress(progress: ArenaProgress): boolean {
  const lessonsCount = Object.values(progress.completedLessons).reduce(
    (sum, ids) => sum + ids.length,
    0,
  );
  return (
    lessonsCount > 0 ||
    progress.completedLabs.length > 0 ||
    progress.solvedChallenges.length > 0 ||
    progress.completedTerminalMissions.length > 0
  );
}

function readStoredProgressByKey(storageKey: string): ArenaProgress {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<ArenaProgress>;
    const completedLessons: Record<string, string[]> = {};
    if (parsed.completedLessons && typeof parsed.completedLessons === 'object') {
      for (const [courseId, ids] of Object.entries(parsed.completedLessons)) {
        const validIds = VALID_LESSON_IDS.get(courseId);
        if (validIds && Array.isArray(ids)) {
          completedLessons[courseId] = ids.filter(
            (id): id is string => typeof id === 'string' && validIds.has(id),
          );
        }
      }
    }
    return {
      completedLessons,
      completedLabs: Array.isArray(parsed.completedLabs)
        ? parsed.completedLabs.filter(
            (id): id is string => typeof id === 'string' && VALID_COURSE_IDS.has(id),
          )
        : [],
      solvedChallenges: Array.isArray(parsed.solvedChallenges)
        ? parsed.solvedChallenges.filter(
            (id): id is string => typeof id === 'string' && VALID_CHALLENGE_IDS.has(id),
          )
        : [],
      completedTerminalMissions: Array.isArray(parsed.completedTerminalMissions)
        ? parsed.completedTerminalMissions.filter(
            (id): id is string => typeof id === 'string' && VALID_TERMINAL_IDS.has(id),
          )
        : [],
      claimedDailyMissions:
        parsed.claimedDailyMissions && typeof parsed.claimedDailyMissions === 'object'
          ? parsed.claimedDailyMissions
          : {},
      dailyStats:
        parsed.dailyStats && typeof parsed.dailyStats === 'object' ? parsed.dailyStats : {},
      activeDates: Array.isArray(parsed.activeDates)
        ? parsed.activeDates.filter((d): d is string => typeof d === 'string')
        : [],
      activityLog: Array.isArray(parsed.activityLog) ? parsed.activityLog.slice(0, 20) : [],
      activeCourseId:
        typeof parsed.activeCourseId === 'string' && VALID_COURSE_IDS.has(parsed.activeCourseId)
          ? parsed.activeCourseId
          : null,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

function writeStoredProgressByKey(storageKey: string, progress: ArenaProgress): void {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors in restricted browser environments.
  }
}

function parseUserProfile(raw: string | null): UserProfile | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    if (typeof parsed.name !== 'string' || typeof parsed.email !== 'string') {
      return null;
    }
    const accent =
      typeof parsed.avatarAccent === 'string' &&
      VALID_ACCENTS.includes(parsed.avatarAccent as AvatarAccent)
        ? (parsed.avatarAccent as AvatarAccent)
        : 'cyan';
    const focusTrack =
      typeof parsed.focusTrack === 'string' &&
      VALID_TOPICS.includes(parsed.focusTrack as CourseTopic)
        ? (parsed.focusTrack as CourseTopic)
        : 'networking';
    const nowIso = new Date().toISOString();
    return {
      id: typeof parsed.id === 'string' ? parsed.id : 'legacy_local',
      name: parsed.name,
      username:
        typeof parsed.username === 'string' && parsed.username.length >= 3
          ? parsed.username
          : deriveDefaultUsername(parsed.name, parsed.email),
      email: parsed.email,
      role: typeof parsed.role === 'string' ? parsed.role : 'Cybersecurity Learner',
      bio: typeof parsed.bio === 'string' ? parsed.bio : '',
      focusTrack,
      avatarAccent: accent,
      joinedAt: typeof parsed.joinedAt === 'string' ? parsed.joinedAt : nowIso,
      lastLoginAt: typeof parsed.lastLoginAt === 'string' ? parsed.lastLoginAt : nowIso,
      isDemo: Boolean(parsed.isDemo),
    };
  } catch {
    return null;
  }
}

function readStoredUser(): { user: UserProfile | null; remembered: boolean } {
  try {
    const sessionRaw = window.sessionStorage.getItem(SESSION_USER_KEY);
    if (sessionRaw) {
      const parsed = parseUserProfile(sessionRaw);
      if (parsed) return { user: parsed, remembered: false };
    }
    const localRaw = window.localStorage.getItem(USER_STORAGE_KEY);
    if (localRaw) {
      const parsed = parseUserProfile(localRaw);
      if (parsed) return { user: parsed, remembered: true };
    }
  } catch {
    // Ignore storage access errors.
  }
  return { user: null, remembered: true };
}

function accountToProfile(account: LocalAccountRecord): UserProfile {
  return {
    id: account.id,
    name: account.name,
    username: account.username,
    email: account.email,
    role: account.role,
    bio: account.bio,
    focusTrack: account.focusTrack,
    avatarAccent: account.avatarAccent,
    joinedAt: account.joinedAt,
    lastLoginAt: account.lastLoginAt,
    isDemo: false,
  };
}

export interface RegisterPayload {
  name: string;
  username: string;
  email: string;
  password: string;
  focusTrack: CourseTopic;
  rememberMe: boolean;
  importGuestProgress: boolean;
}

export interface LoginPayload {
  identifier: string;
  password: string;
  rememberMe: boolean;
}

export interface UpdateProfilePayload {
  name: string;
  username: string;
  role: string;
  bio: string;
  focusTrack: CourseTopic;
  avatarAccent: AvatarAccent;
}

export function useCyberArenaState() {
  const initialSession = useMemo(
    () => (typeof window !== 'undefined' ? readStoredUser() : { user: null, remembered: true }),
    [],
  );

  const [user, setUser] = useState<UserProfile | null>(initialSession.user);
  const [rememberSession, setRememberSession] = useState<boolean>(initialSession.remembered);
  const [progress, setProgress] = useState<ArenaProgress>(() =>
    typeof window !== 'undefined'
      ? readStoredProgressByKey(progressKeyForUser(initialSession.user))
      : DEFAULT_PROGRESS,
  );
  const [localAccountsCount, setLocalAccountsCount] = useState<number>(() =>
    typeof window !== 'undefined' ? readStoredAccounts().length : 0,
  );

  // Persist active progress under the active user's storage key
  useEffect(() => {
    writeStoredProgressByKey(progressKeyForUser(user), progress);
  }, [progress, user]);

  // Persist non-secret user display profile according to Remember Me choice
  useEffect(() => {
    try {
      if (!user) {
        window.localStorage.removeItem(USER_STORAGE_KEY);
        window.sessionStorage.removeItem(SESSION_USER_KEY);
        return;
      }
      const serialized = JSON.stringify(user);
      if (rememberSession) {
        window.localStorage.setItem(USER_STORAGE_KEY, serialized);
        window.sessionStorage.removeItem(SESSION_USER_KEY);
      } else {
        window.sessionStorage.setItem(SESSION_USER_KEY, serialized);
        window.localStorage.removeItem(USER_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors in restricted browser environments.
    }
  }, [user, rememberSession]);

  const hasGuestProgress = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return hasAnyProgress(readStoredProgressByKey(PROGRESS_STORAGE_KEY));
  }, [progress, user]);

  const toggleLesson = useCallback((courseId: string, lessonId: string) => {
    setProgress((prev) => {
      const existing = prev.completedLessons[courseId] ?? [];
      const isDone = existing.includes(lessonId);
      const updated = isDone ? existing.filter((id) => id !== lessonId) : [...existing, lessonId];
      const today = getTodayKey();
      const course = COURSES.find((c) => c.id === courseId);
      const lesson = course?.lessons.find((l) => l.id === lessonId);

      const nextActiveDates =
        !isDone && !prev.activeDates.includes(today)
          ? [...prev.activeDates, today]
          : prev.activeDates;

      const currentDaily = prev.dailyStats[today] ?? {
        lessons: 0,
        challenges: 0,
        terminalCommands: 0,
      };
      const nextDailyStats = !isDone
        ? {
            ...prev.dailyStats,
            [today]: {
              ...currentDaily,
              lessons: currentDaily.lessons + 1,
            },
          }
        : prev.dailyStats;

      const nextLog =
        !isDone && lesson
          ? appendActivity(
              prev.activityLog,
              `Completed lesson: ${lesson.title}`,
              'lesson',
              XP_REWARDS.lesson,
            )
          : prev.activityLog;

      return {
        ...prev,
        activeCourseId: courseId,
        completedLessons: {
          ...prev.completedLessons,
          [courseId]: updated,
        },
        activeDates: nextActiveDates,
        dailyStats: nextDailyStats,
        activityLog: nextLog,
      };
    });
  }, []);

  const markLabCompleted = useCallback((courseId: string) => {
    setProgress((prev) => {
      if (prev.completedLabs.includes(courseId)) return prev;
      const today = getTodayKey();
      const course = COURSES.find((c) => c.id === courseId);
      const currentDaily = prev.dailyStats[today] ?? {
        lessons: 0,
        challenges: 0,
        terminalCommands: 0,
      };
      return {
        ...prev,
        activeCourseId: courseId,
        completedLabs: [...prev.completedLabs, courseId],
        activeDates: prev.activeDates.includes(today)
          ? prev.activeDates
          : [...prev.activeDates, today],
        dailyStats: {
          ...prev.dailyStats,
          [today]: {
            ...currentDaily,
            challenges: currentDaily.challenges + 1,
          },
        },
        activityLog: appendActivity(
          prev.activityLog,
          `Solved practice lab: ${course?.lab.title ?? courseId}`,
          'lab',
          XP_REWARDS.courseLab,
        ),
      };
    });
  }, []);

  const markChallengeSolved = useCallback((challengeId: string) => {
    setProgress((prev) => {
      if (prev.solvedChallenges.includes(challengeId)) return prev;
      const challenge = CTF_CHALLENGES.find((c) => c.id === challengeId);
      if (!challenge) return prev;
      const today = getTodayKey();
      const currentDaily = prev.dailyStats[today] ?? {
        lessons: 0,
        challenges: 0,
        terminalCommands: 0,
      };
      return {
        ...prev,
        solvedChallenges: [...prev.solvedChallenges, challengeId],
        activeDates: prev.activeDates.includes(today)
          ? prev.activeDates
          : [...prev.activeDates, today],
        dailyStats: {
          ...prev.dailyStats,
          [today]: {
            ...currentDaily,
            challenges: currentDaily.challenges + 1,
          },
        },
        activityLog: appendActivity(
          prev.activityLog,
          `Captured flag: ${challenge.title}`,
          'challenge',
          challenge.xp,
        ),
      };
    });
  }, []);

  const recordTerminalCommand = useCallback(() => {
    setProgress((prev) => {
      const today = getTodayKey();
      const currentDaily = prev.dailyStats[today] ?? {
        lessons: 0,
        challenges: 0,
        terminalCommands: 0,
      };
      return {
        ...prev,
        dailyStats: {
          ...prev.dailyStats,
          [today]: {
            ...currentDaily,
            terminalCommands: currentDaily.terminalCommands + 1,
          },
        },
      };
    });
  }, []);

  const markTerminalMissionCompleted = useCallback((missionId: string) => {
    setProgress((prev) => {
      if (prev.completedTerminalMissions.includes(missionId)) return prev;
      const mission = TERMINAL_MISSIONS.find((m) => m.id === missionId);
      if (!mission) return prev;
      const today = getTodayKey();
      return {
        ...prev,
        completedTerminalMissions: [...prev.completedTerminalMissions, missionId],
        activeDates: prev.activeDates.includes(today)
          ? prev.activeDates
          : [...prev.activeDates, today],
        activityLog: appendActivity(
          prev.activityLog,
          `Completed terminal mission: ${mission.title}`,
          'terminal',
          mission.xp,
        ),
      };
    });
  }, []);

  const claimDailyMission = useCallback((missionId: string, label: string, xpReward: number) => {
    setProgress((prev) => {
      const today = getTodayKey();
      const claimedToday = prev.claimedDailyMissions[today] ?? [];
      if (claimedToday.includes(missionId)) return prev;
      return {
        ...prev,
        claimedDailyMissions: {
          ...prev.claimedDailyMissions,
          [today]: [...claimedToday, missionId],
        },
        activeDates: prev.activeDates.includes(today)
          ? prev.activeDates
          : [...prev.activeDates, today],
        activityLog: appendActivity(prev.activityLog, `Daily mission: ${label}`, 'mission', xpReward),
      };
    });
  }, []);

  const resetCourseProgress = useCallback((courseId: string) => {
    setProgress((prev) => {
      const nextLessons = { ...prev.completedLessons };
      delete nextLessons[courseId];
      return {
        ...prev,
        completedLessons: nextLessons,
        completedLabs: prev.completedLabs.filter((id) => id !== courseId),
      };
    });
  }, []);

  const registerAccount = useCallback(async (payload: RegisterPayload): Promise<AuthResult> => {
    const cleanName = payload.name.trim();
    const cleanEmail = normalizeEmail(payload.email);
    const cleanUsername = normalizeUsername(payload.username);

    if (cleanName.length < 2) {
      return { ok: false, error: 'Please enter your full name (at least 2 characters).' };
    }
    if (!USERNAME_PATTERN.test(cleanUsername)) {
      return {
        ok: false,
        error: 'Username must be 3–24 characters using letters, numbers, dots, underscores, or hyphens.',
      };
    }
    if (!EMAIL_PATTERN.test(cleanEmail)) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }

    const strength = evaluatePasswordStrength(payload.password);
    if (!strength.checks.length || strength.score < 2) {
      return {
        ok: false,
        error: 'Choose a stronger password (at least 8 characters with mixed case or numbers).',
      };
    }

    const accounts = readStoredAccounts();
    if (accounts.some((acc) => acc.email === cleanEmail)) {
      return { ok: false, error: 'An account with this email already exists in this browser.' };
    }
    if (accounts.some((acc) => acc.username === cleanUsername)) {
      return { ok: false, error: 'That username is already taken on this device.' };
    }

    try {
      const passwordSalt = generateSaltHex();
      const recoverySalt = generateSaltHex();
      const recoveryCode = generateRecoveryCode();
      const [passwordHash, recoveryHash] = await Promise.all([
        deriveSecretHash(payload.password, passwordSalt),
        deriveSecretHash(recoveryCode.replace(/[^A-Z0-9]/g, '').toUpperCase(), recoverySalt),
      ]);

      const nowIso = new Date().toISOString();
      const account: LocalAccountRecord = {
        id: generateAccountId(),
        name: cleanName,
        username: cleanUsername,
        email: cleanEmail,
        role: 'Cybersecurity Learner',
        bio: '',
        focusTrack: payload.focusTrack,
        avatarAccent: 'cyan',
        passwordSalt,
        passwordHash,
        recoverySalt,
        recoveryHash,
        joinedAt: nowIso,
        lastLoginAt: nowIso,
      };

      const nextAccounts = [...accounts, account];
      writeStoredAccounts(nextAccounts);
      setLocalAccountsCount(nextAccounts.length);

      const guestProgress = readStoredProgressByKey(PROGRESS_STORAGE_KEY);
      const nextProgress =
        payload.importGuestProgress && hasAnyProgress(guestProgress)
          ? guestProgress
          : DEFAULT_PROGRESS;
      const profile = accountToProfile(account);
      writeStoredProgressByKey(progressKeyForUser(profile), nextProgress);

      setRememberSession(payload.rememberMe);
      setUser(profile);
      setProgress(nextProgress);

      return { ok: true, recoveryCode };
    } catch {
      return {
        ok: false,
        error: 'Unable to secure your password in this browser. Please try a modern browser context.',
      };
    }
  }, []);

  const loginWithPassword = useCallback(async (payload: LoginPayload): Promise<AuthResult> => {
    const rawIdentifier = payload.identifier.trim().toLowerCase().replace(/^@+/, '');
    if (!rawIdentifier) {
      return { ok: false, error: 'Enter your email address or username.' };
    }
    if (!payload.password) {
      return { ok: false, error: 'Enter your password.' };
    }

    const lockout = getLockoutRemainingSeconds(rawIdentifier);
    if (lockout > 0) {
      return {
        ok: false,
        lockedSeconds: lockout,
        error: `Too many failed attempts. Try again in ${lockout}s.`,
      };
    }

    const accounts = readStoredAccounts();
    const account = accounts.find(
      (acc) => acc.email === rawIdentifier || acc.username === rawIdentifier,
    );

    if (!account) {
      const attempt = recordFailedAttempt(rawIdentifier);
      if (attempt.lockedSeconds > 0) {
        return {
          ok: false,
          lockedSeconds: attempt.lockedSeconds,
          error: `Too many failed attempts. Try again in ${attempt.lockedSeconds}s.`,
        };
      }
      return {
        ok: false,
        error: `Invalid credentials. ${attempt.attemptsLeft} attempt${attempt.attemptsLeft === 1 ? '' : 's'} remaining before temporary cooldown.`,
      };
    }

    try {
      const matches = await verifySecretHash(
        payload.password,
        account.passwordSalt,
        account.passwordHash,
      );
      if (!matches) {
        const attempt = recordFailedAttempt(rawIdentifier);
        if (attempt.lockedSeconds > 0) {
          return {
            ok: false,
            lockedSeconds: attempt.lockedSeconds,
            error: `Too many failed attempts. Try again in ${attempt.lockedSeconds}s.`,
          };
        }
        return {
          ok: false,
          error: `Invalid credentials. ${attempt.attemptsLeft} attempt${attempt.attemptsLeft === 1 ? '' : 's'} remaining before temporary cooldown.`,
        };
      }

      clearFailedAttempts(rawIdentifier);
      const updatedAccount: LocalAccountRecord = {
        ...account,
        lastLoginAt: new Date().toISOString(),
      };
      const updatedAccounts = accounts.map((acc) => (acc.id === account.id ? updatedAccount : acc));
      writeStoredAccounts(updatedAccounts);

      const profile = accountToProfile(updatedAccount);
      const accountProgress = readStoredProgressByKey(progressKeyForUser(profile));
      setRememberSession(payload.rememberMe);
      setUser(profile);
      setProgress(accountProgress);

      return { ok: true };
    } catch {
      return {
        ok: false,
        error: 'Unable to verify credentials in this browser context.',
      };
    }
  }, []);

  const resetPasswordWithRecoveryCode = useCallback(
    async (payload: {
      identifier: string;
      recoveryCode: string;
      newPassword: string;
    }): Promise<AuthResult> => {
      const rawIdentifier = payload.identifier.trim().toLowerCase().replace(/^@+/, '');
      const normalizedCode = payload.recoveryCode.replace(/[^A-Za-z0-9]/g, '').toUpperCase();

      if (!rawIdentifier) {
        return { ok: false, error: 'Enter your email address or username.' };
      }
      if (normalizedCode.length < 10) {
        return { ok: false, error: 'Enter your full recovery code (format: CA-XXXX-XXXX-XXXX).' };
      }

      const strength = evaluatePasswordStrength(payload.newPassword);
      if (!strength.checks.length || strength.score < 2) {
        return {
          ok: false,
          error: 'New password must be at least 8 characters with mixed case or numbers.',
        };
      }

      const lockout = getLockoutRemainingSeconds(rawIdentifier);
      if (lockout > 0) {
        return {
          ok: false,
          lockedSeconds: lockout,
          error: `Too many failed attempts. Try again in ${lockout}s.`,
        };
      }

      const accounts = readStoredAccounts();
      const account = accounts.find(
        (acc) => acc.email === rawIdentifier || acc.username === rawIdentifier,
      );
      if (!account) {
        recordFailedAttempt(rawIdentifier);
        return { ok: false, error: 'No matching account or invalid recovery code.' };
      }

      try {
        const matches = await verifySecretHash(
          normalizedCode,
          account.recoverySalt,
          account.recoveryHash,
        );
        if (!matches) {
          recordFailedAttempt(rawIdentifier);
          return { ok: false, error: 'No matching account or invalid recovery code.' };
        }

        const newPasswordSalt = generateSaltHex();
        const newRecoverySalt = generateSaltHex();
        const newRecoveryCode = generateRecoveryCode();
        const [newPasswordHash, newRecoveryHash] = await Promise.all([
          deriveSecretHash(payload.newPassword, newPasswordSalt),
          deriveSecretHash(newRecoveryCode.replace(/[^A-Z0-9]/g, '').toUpperCase(), newRecoverySalt),
        ]);

        const updatedAccount: LocalAccountRecord = {
          ...account,
          passwordSalt: newPasswordSalt,
          passwordHash: newPasswordHash,
          recoverySalt: newRecoverySalt,
          recoveryHash: newRecoveryHash,
          lastLoginAt: new Date().toISOString(),
        };

        writeStoredAccounts(accounts.map((acc) => (acc.id === account.id ? updatedAccount : acc)));
        clearFailedAttempts(rawIdentifier);

        return { ok: true, recoveryCode: newRecoveryCode };
      } catch {
        return { ok: false, error: 'Unable to reset password in this browser context.' };
      }
    },
    [],
  );

  const signInAsDemo = useCallback(() => {
    const nowIso = new Date().toISOString();
    const demoUser: UserProfile = {
      id: 'demo_cadet',
      name: 'Demo Cadet',
      username: 'demo_cadet',
      email: 'demo@cyberarena.local',
      role: 'Guest Explorer',
      bio: 'Exploring CyberArena paths and simulated labs locally.',
      focusTrack: 'linux',
      avatarAccent: 'blue',
      joinedAt: nowIso,
      lastLoginAt: nowIso,
      isDemo: true,
    };
    setRememberSession(false);
    setUser(demoUser);
    setProgress(readStoredProgressByKey(PROGRESS_STORAGE_KEY));
  }, []);

  const updateProfile = useCallback(
    (payload: UpdateProfilePayload): AuthResult => {
      if (!user) return { ok: false, error: 'No active session.' };

      const cleanName = payload.name.trim();
      const cleanUsername = normalizeUsername(payload.username);
      const cleanRole = payload.role.trim().slice(0, 48) || 'Cybersecurity Learner';
      const cleanBio = payload.bio.trim().slice(0, 180);

      if (cleanName.length < 2) {
        return { ok: false, error: 'Display name must be at least 2 characters.' };
      }
      if (!USERNAME_PATTERN.test(cleanUsername)) {
        return {
          ok: false,
          error: 'Username must be 3–24 characters using letters, numbers, dots, underscores, or hyphens.',
        };
      }

      if (!user.isDemo) {
        const accounts = readStoredAccounts();
        const conflict = accounts.find(
          (acc) => acc.username === cleanUsername && acc.id !== user.id,
        );
        if (conflict) {
          return { ok: false, error: 'That username is already used by another local profile.' };
        }
        const nextAccounts = accounts.map((acc) =>
          acc.id === user.id
            ? {
                ...acc,
                name: cleanName,
                username: cleanUsername,
                role: cleanRole,
                bio: cleanBio,
                focusTrack: payload.focusTrack,
                avatarAccent: payload.avatarAccent,
              }
            : acc,
        );
        writeStoredAccounts(nextAccounts);
      }

      setUser({
        ...user,
        name: cleanName,
        username: cleanUsername,
        role: cleanRole,
        bio: cleanBio,
        focusTrack: payload.focusTrack,
        avatarAccent: payload.avatarAccent,
      });
      return { ok: true };
    },
    [user],
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<AuthResult> => {
      if (!user || user.isDemo) {
        return { ok: false, error: 'Password changes are only available for registered local accounts.' };
      }
      const strength = evaluatePasswordStrength(newPassword);
      if (!strength.checks.length || strength.score < 2) {
        return {
          ok: false,
          error: 'New password must be at least 8 characters with mixed case or numbers.',
        };
      }

      const accounts = readStoredAccounts();
      const account = accounts.find((acc) => acc.id === user.id);
      if (!account) {
        return { ok: false, error: 'Local account record could not be found.' };
      }

      try {
        const ok = await verifySecretHash(
          currentPassword,
          account.passwordSalt,
          account.passwordHash,
        );
        if (!ok) {
          return { ok: false, error: 'Current password is incorrect.' };
        }

        const newSalt = generateSaltHex();
        const newHash = await deriveSecretHash(newPassword, newSalt);
        writeStoredAccounts(
          accounts.map((acc) =>
            acc.id === user.id
              ? { ...acc, passwordSalt: newSalt, passwordHash: newHash }
              : acc,
          ),
        );
        return { ok: true };
      } catch {
        return { ok: false, error: 'Unable to update password in this browser context.' };
      }
    },
    [user],
  );

  const regenerateRecoveryCode = useCallback(async (): Promise<AuthResult> => {
    if (!user || user.isDemo) {
      return { ok: false, error: 'Recovery codes are only available for registered local accounts.' };
    }
    const accounts = readStoredAccounts();
    const account = accounts.find((acc) => acc.id === user.id);
    if (!account) {
      return { ok: false, error: 'Local account record could not be found.' };
    }

    try {
      const recoveryCode = generateRecoveryCode();
      const recoverySalt = generateSaltHex();
      const recoveryHash = await deriveSecretHash(
        recoveryCode.replace(/[^A-Z0-9]/g, '').toUpperCase(),
        recoverySalt,
      );
      writeStoredAccounts(
        accounts.map((acc) =>
          acc.id === user.id ? { ...acc, recoverySalt, recoveryHash } : acc,
        ),
      );
      return { ok: true, recoveryCode };
    } catch {
      return { ok: false, error: 'Unable to generate recovery code right now.' };
    }
  }, [user]);

  const deleteAccount = useCallback(
    async (password: string): Promise<AuthResult> => {
      if (!user) return { ok: false, error: 'No active session.' };
      if (!user.isDemo) {
        const accounts = readStoredAccounts();
        const account = accounts.find((acc) => acc.id === user.id);
        if (account) {
          const valid = await verifySecretHash(password, account.passwordSalt, account.passwordHash);
          if (!valid) {
            return { ok: false, error: 'Incorrect password. Account was not deleted.' };
          }
        }
        const remaining = accounts.filter((acc) => acc.id !== user.id);
        writeStoredAccounts(remaining);
        setLocalAccountsCount(remaining.length);
        try {
          window.localStorage.removeItem(progressKeyForUser(user));
        } catch {
          // Ignore storage removal errors.
        }
      }

      setUser(null);
      setProgress(readStoredProgressByKey(PROGRESS_STORAGE_KEY));
      return { ok: true };
    },
    [user],
  );

  const signOut = useCallback(() => {
    setUser(null);
    setProgress(readStoredProgressByKey(PROGRESS_STORAGE_KEY));
  }, []);

  // Derived real metrics computed strictly from saved state
  const derived = useMemo(() => {
    const completedLessonsCount = Object.values(progress.completedLessons).reduce(
      (sum, ids) => sum + ids.length,
      0,
    );
    const lessonsXp = completedLessonsCount * XP_REWARDS.lesson;
    const labsXp = progress.completedLabs.length * XP_REWARDS.courseLab;
    const challengesXp = progress.solvedChallenges.reduce((sum, id) => {
      const challenge = CTF_CHALLENGES.find((c) => c.id === id);
      return sum + (challenge?.xp ?? 0);
    }, 0);
    const terminalXp = progress.completedTerminalMissions.reduce((sum, id) => {
      const mission = TERMINAL_MISSIONS.find((m) => m.id === id);
      return sum + (mission?.xp ?? 0);
    }, 0);

    let claimedMissionXp = 0;
    for (const ids of Object.values(progress.claimedDailyMissions)) {
      for (const id of ids) {
        if (id === 'daily-lesson') claimedMissionXp += XP_REWARDS.dailyLessonMission;
        if (id === 'daily-challenge') claimedMissionXp += XP_REWARDS.dailyChallengeMission;
        if (id === 'daily-xp') claimedMissionXp += XP_REWARDS.dailyXpMission;
        if (id === 'daily-terminal') claimedMissionXp += XP_REWARDS.dailyTerminalMission;
      }
    }

    const totalXp = lessonsXp + labsXp + challengesXp + terminalXp + claimedMissionXp;
    const levelInfo = getLevelForXp(totalXp);
    const levelProgressPercent = levelInfo.nextXp
      ? Math.min(
          100,
          Math.round(((totalXp - levelInfo.minXp) / (levelInfo.nextXp - levelInfo.minXp)) * 100),
        )
      : 100;

    const streak = calculateStreak(progress.activeDates);
    const completedAnyCourse = COURSES.some(
      (course) => (progress.completedLessons[course.id]?.length ?? 0) >= course.lessons.length,
    );

    const networkingDone =
      (progress.completedLessons['networking-fundamentals']?.length ?? 0) >= 1 ||
      progress.completedLabs.includes('networking-fundamentals');
    const linuxDone =
      (progress.completedLessons['linux-fundamentals']?.length ?? 0) >= 1 ||
      progress.completedLabs.includes('linux-fundamentals') ||
      progress.completedTerminalMissions.length >= 1;

    const unlockedBadgeIds = new Set<string>();
    if (completedLessonsCount >= 1) unlockedBadgeIds.add('first-lesson');
    if (networkingDone) unlockedBadgeIds.add('networking-explorer');
    if (linuxDone) unlockedBadgeIds.add('linux-beginner');
    if (progress.solvedChallenges.length >= 1) unlockedBadgeIds.add('ctf-starter');
    if (progress.completedLabs.length >= 2 || totalXp >= 600) {
      unlockedBadgeIds.add('cyber-defender');
    }
    if (progress.completedTerminalMissions.length >= 1) unlockedBadgeIds.add('shell-navigator');
    if (completedAnyCourse) unlockedBadgeIds.add('track-finisher');
    if (streak >= 1) unlockedBadgeIds.add('streak-starter');

    const badges = BADGES.map((badge) => ({
      ...badge,
      unlocked: unlockedBadgeIds.has(badge.id),
    }));

    const today = getTodayKey();
    const todayStats = progress.dailyStats[today] ?? {
      lessons: 0,
      challenges: 0,
      terminalCommands: 0,
    };
    const claimedToday = progress.claimedDailyMissions[today] ?? [];

    const xpEarnedToday = progress.activityLog.reduce((sum, entry) => {
      if (entry.category === 'mission' && entry.label.toLowerCase().includes('earn 50 xp')) {
        return sum;
      }
      const d = new Date(entry.timestamp);
      if (Number.isNaN(d.getTime())) return sum;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      return key === today ? sum + entry.xpDelta : sum;
    }, 0);

    const dailyMissions = [
      {
        id: 'daily-lesson',
        title: 'Complete one lesson',
        current: Math.min(todayStats.lessons, 1),
        target: 1,
        xp: XP_REWARDS.dailyLessonMission,
        completed: todayStats.lessons >= 1,
        claimed: claimedToday.includes('daily-lesson'),
      },
      {
        id: 'daily-challenge',
        title: 'Solve one challenge',
        current: Math.min(todayStats.challenges, 1),
        target: 1,
        xp: XP_REWARDS.dailyChallengeMission,
        completed: todayStats.challenges >= 1,
        claimed: claimedToday.includes('daily-challenge'),
      },
      {
        id: 'daily-xp',
        title: 'Earn 50 XP',
        current: Math.min(xpEarnedToday, 50),
        target: 50,
        xp: XP_REWARDS.dailyXpMission,
        completed: xpEarnedToday >= 50,
        claimed: claimedToday.includes('daily-xp'),
      },
      {
        id: 'daily-terminal',
        title: 'Run 3 commands in the simulated terminal',
        current: Math.min(todayStats.terminalCommands, 3),
        target: 3,
        xp: XP_REWARDS.dailyTerminalMission,
        completed: todayStats.terminalCommands >= 3,
        claimed: claimedToday.includes('daily-terminal'),
      },
    ];

    return {
      completedLessonsCount,
      totalXp,
      xpEarnedToday,
      levelInfo,
      levelProgressPercent,
      streak,
      badges,
      dailyMissions,
    };
  }, [progress]);

  return {
    progress,
    user,
    rememberSession,
    hasGuestProgress,
    localAccountsCount,
    derived,
    toggleLesson,
    markLabCompleted,
    markChallengeSolved,
    recordTerminalCommand,
    markTerminalMissionCompleted,
    claimDailyMission,
    resetCourseProgress,
    registerAccount,
    loginWithPassword,
    resetPasswordWithRecoveryCode,
    signInAsDemo,
    updateProfile,
    changePassword,
    regenerateRecoveryCode,
    deleteAccount,
    signOut,
  };
}
