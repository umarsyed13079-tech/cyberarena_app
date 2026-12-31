import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { COURSES } from '../data/courses';
import {
  APPSEC_CHALLENGES,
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
  UserProfile,
} from '../types';
import {
  EMAIL_PATTERN,
  USERNAME_PATTERN,
  deriveDefaultUsername,
  evaluatePasswordStrength,
  normalizeEmail,
  normalizeUsername,
} from '../utils/localAuth';
import {
  clearSupabaseAuthStorage,
  formatSupabaseAuthError,
  isSupabaseConfigured,
  mapProfileRowToUser,
  missingSupabaseEnvVars,
  normalizeFocusTrack,
  parseAuthCallbackErrorFromLocation,
  setSupabaseAuthPersistence,
  supabase,
  supabaseConfigError,
  type SupabaseProfileRow,
} from '../utils/supabase';
import {
  claimVerifiedProgress,
  encodeLessonItemId,
  fetchUserProgressRows,
  importGuestProgressToSupabase,
  invalidateProgressCache,
  logSecurityEvent,
  mergeCloudProgressIntoArena,
  removeVerifiedProgress,
  syncProfileStats,
} from '../utils/cloudProgress';
import { trackAnalyticsEvent } from '../utils/analytics';
import {
  captureProductEvent,
  identifyPostHogUser,
  resetPostHogUser,
} from '../utils/posthog';

const PROGRESS_STORAGE_KEY = 'cyberarena_progress_v1';
const USER_STORAGE_KEY = 'cyberarena_user_v1';
const SESSION_USER_KEY = 'cyberarena_session_user_v1';
const USER_PREFS_KEY = 'cyberarena_profile_prefs_v1';

const VALID_LESSON_IDS = new Map<string, Set<string>>(
  COURSES.map((course) => [course.id, new Set(course.lessons.map((lesson) => lesson.id))]),
);
const VALID_COURSE_IDS = new Set<string>(COURSES.map((course) => course.id));
const VALID_CHALLENGE_IDS = new Set<string>(CTF_CHALLENGES.map((c) => c.id));
const VALID_TERMINAL_IDS = new Set<string>(TERMINAL_MISSIONS.map((m) => m.id));
const VALID_APPSEC_IDS = new Set<string>(APPSEC_CHALLENGES.map((c) => c.id));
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
  return [entry, ...existing].slice(0, 30);
}

const DEFAULT_PROGRESS: ArenaProgress = {
  completedLessons: {},
  completedLabs: [],
  solvedChallenges: [],
  completedTerminalMissions: [],
  completedAppSecChallenges: [],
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
    progress.completedTerminalMissions.length > 0 ||
    (progress.completedAppSecChallenges?.length ?? 0) > 0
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
      completedAppSecChallenges: Array.isArray(parsed.completedAppSecChallenges)
        ? Array.from(
            new Set(
              parsed.completedAppSecChallenges.filter(
                (id): id is string => typeof id === 'string' && VALID_APPSEC_IDS.has(id),
              ),
            ),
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
      activityLog: Array.isArray(parsed.activityLog) ? parsed.activityLog.slice(0, 30) : [],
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

function readUserPrefs(userId: string): { bio?: string; avatarAccent?: AvatarAccent } {
  try {
    const raw = window.localStorage.getItem(`${USER_PREFS_KEY}:${userId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as { bio?: string; avatarAccent?: AvatarAccent };
    return {
      bio: typeof parsed.bio === 'string' ? parsed.bio : undefined,
      avatarAccent:
        parsed.avatarAccent && VALID_ACCENTS.includes(parsed.avatarAccent)
          ? parsed.avatarAccent
          : undefined,
    };
  } catch {
    return {};
  }
}

function writeUserPrefs(userId: string, prefs: { bio?: string; avatarAccent?: AvatarAccent }) {
  try {
    window.localStorage.setItem(`${USER_PREFS_KEY}:${userId}`, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors.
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
      referralCode: typeof parsed.referralCode === 'string' ? parsed.referralCode : undefined,
      totalXp: typeof parsed.totalXp === 'number' ? parsed.totalXp : undefined,
      streakDays: typeof parsed.streakDays === 'number' ? parsed.streakDays : undefined,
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
      if (parsed?.isDemo) return { user: parsed, remembered: false };
    }
    const localRaw = window.localStorage.getItem(USER_STORAGE_KEY);
    if (localRaw) {
      const parsed = parseUserProfile(localRaw);
      if (parsed?.isDemo) return { user: parsed, remembered: true };
    }
  } catch {
    // Ignore storage access errors.
  }
  return { user: null, remembered: true };
}

async function fetchOrBuildProfile(authUser: User): Promise<UserProfile> {
  const email = authUser.email ?? '';
  const meta = (authUser.user_metadata ?? {}) as Record<string, unknown>;
  const prefs = readUserPrefs(authUser.id);

  if (supabase) {
    // Brief retry in case the auth.users -> public.profiles trigger is still committing
    for (let attempt = 0; attempt < 3; attempt++) {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, display_name, role, focus_track, referral_code, referred_by, total_xp, streak_days, created_at')
        .eq('id', authUser.id)
        .maybeSingle();

      if (data && !error) {
        return mapProfileRowToUser(data as SupabaseProfileRow, email, prefs);
      }
      if (attempt < 2) {
        await new Promise((resolve) => window.setTimeout(resolve, 250));
      }
    }
  }

  // Fallback mapping from Auth metadata if profile row is temporarily delayed
  const fallbackName =
    (typeof meta.display_name === 'string' && meta.display_name.trim()) ||
    email.split('@')[0] ||
    'Cyber Learner';
  const fallbackUsername =
    (typeof meta.username === 'string' && meta.username.trim()) ||
    deriveDefaultUsername(fallbackName, email);

  return {
    id: authUser.id,
    name: fallbackName,
    username: fallbackUsername,
    email,
    role: 'Cybersecurity Learner',
    bio: prefs.bio ?? '',
    focusTrack: normalizeFocusTrack(typeof meta.focus_track === 'string' ? meta.focus_track : null),
    avatarAccent: prefs.avatarAccent ?? 'cyan',
    joinedAt: authUser.created_at ?? new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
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
  const initialSession = useMemo(() => {
    if (typeof window === 'undefined') return { user: null, remembered: true };
    // Only restore Demo Cadet from local storage; real authenticated accounts ALWAYS come from Supabase Auth.
    return readStoredUser();
  }, []);

  const [user, setUser] = useState<UserProfile | null>(initialSession.user);
  const [rememberSession, setRememberSession] = useState<boolean>(initialSession.remembered);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState<boolean>(false);
  const [authErrorBanner, setAuthErrorBanner] = useState<string | null>(null);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [progress, setProgress] = useState<ArenaProgress>(() =>
    typeof window !== 'undefined'
      ? readStoredProgressByKey(progressKeyForUser(initialSession.user))
      : DEFAULT_PROGRESS,
  );
  const localAccountsCount = 0;

  const pendingImportRef = useRef<boolean>(false);
  const activeSupabaseUserIdRef = useRef<string | null>(null);
  const hydratingPromiseRef = useRef<{ key: string; promise: Promise<void> } | null>(null);
  const cloudSyncStatusRef = useRef<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const lastSyncedRef = useRef<string>('');
  const pendingProgressWriteRef = useRef<{ key: string; progress: ArenaProgress } | null>(null);
  const progressWriteTimerRef = useRef<number | null>(null);

  useEffect(() => {
    cloudSyncStatusRef.current = cloudSyncStatus;
  }, [cloudSyncStatus]);

  const hydrateCloudSession = useCallback(async (session: Session | null) => {
    if (!session?.user) {
      activeSupabaseUserIdRef.current = null;
      hydratingPromiseRef.current = null;
      setUser((prev) => (prev?.isDemo ? prev : null));
      setProgress(readStoredProgressByKey(PROGRESS_STORAGE_KEY));
      setCloudSyncStatus('idle');
      return;
    }

    const sessionKey = `${session.user.id}:${session.access_token.slice(-12)}`;
    if (hydratingPromiseRef.current?.key === sessionKey) {
      return hydratingPromiseRef.current.promise;
    }

    const runHydration = (async () => {
      activeSupabaseUserIdRef.current = session.user.id;
      setCloudSyncStatus('syncing');

      try {
        const profile = await fetchOrBuildProfile(session.user);
        setUser(profile);

        // Optional safe guest progress import right after a fresh registration
        if (pendingImportRef.current) {
          pendingImportRef.current = false;
          const guestProgress = readStoredProgressByKey(PROGRESS_STORAGE_KEY);
          if (hasAnyProgress(guestProgress)) {
            await importGuestProgressToSupabase(session.user.id, guestProgress);
          }
        }

        const baseLocal = readStoredProgressByKey(progressKeyForUser(profile));
        const cloudRows = await fetchUserProgressRows(session.user.id, { force: true });
        const merged = mergeCloudProgressIntoArena(baseLocal, cloudRows);
        setProgress(merged);
        writeStoredProgressByKey(progressKeyForUser(profile), merged);
        setCloudSyncStatus('synced');
      } catch (err) {
        console.warn('[CyberArena] Cloud session hydration failed:', err);
        setCloudSyncStatus('error');
      } finally {
        if (hydratingPromiseRef.current?.key === sessionKey) {
          hydratingPromiseRef.current = null;
        }
      }
    })();

    hydratingPromiseRef.current = { key: sessionKey, promise: runHydration };
    return runHydration;
  }, []);

  // Initialize Supabase Auth session restoration + listener
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const callbackError = parseAuthCallbackErrorFromLocation(
        window.location.search,
        window.location.hash,
      );
      if (callbackError.hasError && callbackError.message) {
        setAuthErrorBanner(callbackError.message);
        logSecurityEvent('auth_link_error', { source: 'url_callback' });
        // Remove stale auth error params from the address bar/history
        window.history.replaceState({}, '', window.location.pathname || '/');
      }
    }

    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return;
    }

    let active = true;

    supabase.auth
      .getSession()
      .then(async ({ data, error }) => {
        if (!active) return;
        if (error) {
          console.warn('[CyberArena] getSession error:', error.message);
          logSecurityEvent('auth_session_expired', { source: 'session_restore' });
          setAuthErrorBanner(
            formatSupabaseAuthError(error, 'Your previous session expired. Please sign in again.'),
          );
          setAuthLoading(false);
          return;
        }
        await hydrateCloudSession(data.session);
        if (active) setAuthLoading(false);
      })
      .catch(() => {
        if (active) setAuthLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY') {
        setAuthErrorBanner(null);
        setIsPasswordRecovery(true);
      }
      if (event === 'SIGNED_OUT') {
        activeSupabaseUserIdRef.current = null;
        hydratingPromiseRef.current = null;
        pendingImportRef.current = false;
        lastSyncedRef.current = '';
        setIsPasswordRecovery(false);
        setUser((prev) => (prev?.isDemo ? prev : null));
        setProgress(readStoredProgressByKey(PROGRESS_STORAGE_KEY));
        setCloudSyncStatus('idle');
        return;
      }
      if (event === 'TOKEN_REFRESHED') {
        if (
          session?.user &&
          activeSupabaseUserIdRef.current === session.user.id &&
          cloudSyncStatusRef.current === 'synced'
        ) {
          return;
        }
      }
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        if (session?.user) {
          void hydrateCloudSession(session);
        }
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [hydrateCloudSession]);

  // Flush any pending debounced progress write immediately (safe across unload, tab hide, and account switches)
  const flushPendingProgressWrite = useCallback(() => {
    if (progressWriteTimerRef.current !== null) {
      window.clearTimeout(progressWriteTimerRef.current);
      progressWriteTimerRef.current = null;
    }
    const pending = pendingProgressWriteRef.current;
    if (pending) {
      pendingProgressWriteRef.current = null;
      writeStoredProgressByKey(pending.key, pending.progress);
    }
  }, []);

  // Persist active progress locally with a short trailing debounce so rapid clicks/commands stay snappy
  useEffect(() => {
    const storageKey = progressKeyForUser(user);
    if (
      pendingProgressWriteRef.current &&
      pendingProgressWriteRef.current.key !== storageKey
    ) {
      flushPendingProgressWrite();
    }
    pendingProgressWriteRef.current = { key: storageKey, progress };
    if (progressWriteTimerRef.current !== null) {
      window.clearTimeout(progressWriteTimerRef.current);
    }
    progressWriteTimerRef.current = window.setTimeout(() => {
      flushPendingProgressWrite();
    }, 120);
  }, [progress, user, flushPendingProgressWrite]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushPendingProgressWrite();
      }
    };
    window.addEventListener('beforeunload', flushPendingProgressWrite);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('beforeunload', flushPendingProgressWrite);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      flushPendingProgressWrite();
    };
  }, [flushPendingProgressWrite]);

  // Persist non-secret display profile for Demo Cadet preview ONLY
  useEffect(() => {
    try {
      if (!user || !user.isDemo) {
        window.localStorage.removeItem(USER_STORAGE_KEY);
        window.sessionStorage.removeItem(SESSION_USER_KEY);
        return;
      }
      const serialized = JSON.stringify(user);
      window.sessionStorage.setItem(SESSION_USER_KEY, serialized);
      window.localStorage.removeItem(USER_STORAGE_KEY);
    } catch {
      // Ignore storage quota errors in restricted browser environments.
    }
  }, [user, rememberSession]);

  const storedGuestHasProgress = useMemo(() => {
    if (typeof window === 'undefined') return false;
    if (!user || user.isDemo) return false;
    return hasAnyProgress(readStoredProgressByKey(PROGRESS_STORAGE_KEY));
  }, [user?.id, user?.isDemo]);

  const hasGuestProgress = !user || user.isDemo ? hasAnyProgress(progress) : storedGuestHasProgress;

  const toggleLesson = useCallback(
    (courseId: string, lessonId: string) => {
      let willBeDone = false;
      setProgress((prev) => {
        const existing = prev.completedLessons[courseId] ?? [];
        const isDone = existing.includes(lessonId);
        willBeDone = !isDone;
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

      const cloudUserId = user && !user.isDemo ? user.id : null;
      if (isSupabaseConfigured && cloudUserId) {
        const itemId = encodeLessonItemId(courseId, lessonId);
        if (willBeDone) {
          void claimVerifiedProgress(cloudUserId, 'lesson', itemId, XP_REWARDS.lesson);
        } else {
          void removeVerifiedProgress(cloudUserId, 'lesson', itemId);
        }
      }
    },
    [user],
  );

  const markLabCompleted = useCallback(
    (courseId: string, submittedAnswer?: string) => {
      let inserted = false;
      setProgress((prev) => {
        if (prev.completedLabs.includes(courseId)) return prev;
        inserted = true;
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

      if (inserted && isSupabaseConfigured && user && !user.isDemo) {
        void claimVerifiedProgress(
          user.id,
          'course_lab',
          courseId,
          XP_REWARDS.courseLab,
          submittedAnswer,
        );
      }
    },
    [user],
  );

  const markChallengeSolved = useCallback(
    (challengeId: string, submittedAnswer?: string) => {
      const challenge = CTF_CHALLENGES.find((c) => c.id === challengeId);
      if (!challenge) return;
      let inserted = false;
      setProgress((prev) => {
        if (prev.solvedChallenges.includes(challengeId)) return prev;
        inserted = true;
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

      if (inserted && isSupabaseConfigured && user && !user.isDemo) {
        void claimVerifiedProgress(
          user.id,
          'ctf',
          challengeId,
          challenge.xp,
          submittedAnswer,
        );
      }
    },
    [user],
  );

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

  const markTerminalMissionCompleted = useCallback(
    (missionId: string) => {
      const mission = TERMINAL_MISSIONS.find((m) => m.id === missionId);
      if (!mission) return;
      let inserted = false;
      setProgress((prev) => {
        if (prev.completedTerminalMissions.includes(missionId)) return prev;
        inserted = true;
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
      if (inserted && isSupabaseConfigured && user && !user.isDemo) {
        void claimVerifiedProgress(user.id, 'terminal_mission', missionId, mission.xp);
      }
    },
    [user],
  );

  const markAppSecChallengeCompleted = useCallback(
    (challengeId: 'appsec-xss-defense' | 'appsec-password-entropy'): boolean => {
      const challenge = APPSEC_CHALLENGES.find((c) => c.id === challengeId);
      if (!challenge) return false;
      if ((progress.completedAppSecChallenges ?? []).includes(challengeId)) {
        return false;
      }
      setProgress((prev) => {
        const existing = prev.completedAppSecChallenges ?? [];
        if (existing.includes(challengeId)) return prev;
        const today = getTodayKey();
        const currentDaily = prev.dailyStats[today] ?? {
          lessons: 0,
          challenges: 0,
          terminalCommands: 0,
        };
        return {
          ...prev,
          completedAppSecChallenges: [...existing, challengeId],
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
            `AppSec Lab: ${challenge.title}`,
            'lab',
            challenge.xp,
          ),
        };
      });
      if (isSupabaseConfigured && user && !user.isDemo) {
        void claimVerifiedProgress(user.id, 'appsec_challenge', challengeId, challenge.xp);
      }
      return true;
    },
    [progress.completedAppSecChallenges, user],
  );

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

  const resetCourseProgress = useCallback(
    (courseId: string) => {
      const course = COURSES.find((c) => c.id === courseId);
      setProgress((prev) => {
        const nextLessons = { ...prev.completedLessons };
        delete nextLessons[courseId];
        return {
          ...prev,
          completedLessons: nextLessons,
          completedLabs: prev.completedLabs.filter((id) => id !== courseId),
        };
      });

      if (isSupabaseConfigured && user && !user.isDemo && course) {
        void removeVerifiedProgress(user.id, 'course_lab', courseId);
        for (const lesson of course.lessons) {
          void removeVerifiedProgress(user.id, 'lesson', encodeLessonItemId(courseId, lesson.id));
        }
      }
    },
    [user],
  );

  const replaceProgress = useCallback((next: ArenaProgress) => {
    setProgress(next);
  }, []);

  const resetAllProgress = useCallback(() => {
    setProgress(DEFAULT_PROGRESS);
  }, []);

  const registerAccount = useCallback(
    async (payload: RegisterPayload): Promise<AuthResult> => {
      if (!isSupabaseConfigured || !supabase) {
        return {
          ok: false,
          error:
            supabaseConfigError ??
            'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to enable account registration.',
        };
      }

      const cleanName = payload.name.trim();
      const cleanEmail = normalizeEmail(payload.email);
      const cleanUsername = normalizeUsername(payload.username);

      if (cleanName.length < 2) {
        return { ok: false, error: 'Please enter your full name (at least 2 characters).' };
      }
      if (!USERNAME_PATTERN.test(cleanUsername)) {
        return {
          ok: false,
          error:
            'Username must be 3–24 characters using letters, numbers, dots, underscores, or hyphens.',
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

      try {
        // Prefer privacy-safe is_username_available RPC (avoids enumerating profile rows);
        // fall back to legacy profiles lookup only if the hardening migration is not yet applied.
        let isAvailable: boolean | null = null;
        const { data: rpcAvailable, error: rpcErr } = await supabase.rpc('is_username_available', {
          p_username: cleanUsername,
        });

        if (!rpcErr && typeof rpcAvailable === 'boolean') {
          isAvailable = rpcAvailable;
        } else if (
          !rpcErr ||
          rpcErr.code === '42883' ||
          rpcErr.code === 'PGRST202' ||
          rpcErr.message.toLowerCase().includes('does not exist')
        ) {
          const { data: existingProfile, error: checkError } = await supabase
            .from('profiles')
            .select('id')
            .eq('username', cleanUsername)
            .maybeSingle();

          if (checkError) {
            return {
              ok: false,
              error: formatSupabaseAuthError(
                checkError,
                'Could not verify username availability right now. Please try again.',
              ),
            };
          }
          isAvailable = !existingProfile;
        } else {
          return {
            ok: false,
            error: formatSupabaseAuthError(
              rpcErr,
              'Could not verify username availability right now. Please try again.',
            ),
          };
        }

        if (isAvailable === false) {
          return {
            ok: false,
            error: `The username @${cleanUsername} is already taken. Choose another handle.`,
          };
        }

        setSupabaseAuthPersistence(payload.rememberMe);
        setRememberSession(payload.rememberMe);
        setAuthErrorBanner(null);
        pendingImportRef.current = payload.importGuestProgress;
        const redirectTo = `${window.location.origin}/login`;
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password: payload.password,
          options: {
            emailRedirectTo: redirectTo,
            data: {
              display_name: cleanName,
              username: cleanUsername,
              focus_track: payload.focusTrack,
            },
          },
        });

        if (error) {
          pendingImportRef.current = false;
          return { ok: false, error: formatSupabaseAuthError(error, 'Could not create account.') };
        }

        // Supabase returns user with empty identities if email is already registered under confirmation mode
        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          pendingImportRef.current = false;
          return {
            ok: false,
            error: 'An account with this email already exists. Try signing in instead.',
          };
        }

        if (data.session?.user) {
          await hydrateCloudSession(data.session);
          return {
            ok: true,
            message: payload.importGuestProgress
              ? 'Account created and guest progress synced to your cloud profile.'
              : 'Account created! Welcome to CyberArena.',
          };
        }

        // Email confirmation is enabled in Supabase
        return {
          ok: true,
          requiresEmailConfirmation: true,
          message: `Check your inbox (${cleanEmail}) and click the confirmation link to activate your CyberArena account.`,
        };
      } catch (err) {
        pendingImportRef.current = false;
        return { ok: false, error: formatSupabaseAuthError(err, 'Network error during signup.') };
      }
    },
    [hydrateCloudSession],
  );

  const loginWithPassword = useCallback(
    async (payload: LoginPayload): Promise<AuthResult> => {
      if (!isSupabaseConfigured || !supabase) {
        return {
          ok: false,
          error:
            supabaseConfigError ??
            'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to sign in.',
        };
      }

      const rawIdentifier = payload.identifier.trim().toLowerCase().replace(/^@+/, '');
      if (!rawIdentifier) {
        return { ok: false, error: 'Enter your email address.' };
      }
      if (!payload.password) {
        return { ok: false, error: 'Enter your password.' };
      }
      if (!EMAIL_PATTERN.test(rawIdentifier)) {
        return {
          ok: false,
          error: 'Please enter the email address associated with your CyberArena account.',
        };
      }

      try {
        setSupabaseAuthPersistence(payload.rememberMe);
        setRememberSession(payload.rememberMe);
        setAuthErrorBanner(null);
        const { data, error } = await supabase.auth.signInWithPassword({
          email: rawIdentifier,
          password: payload.password,
        });
        if (error) {
          const isUnconfirmed = error.message.toLowerCase().includes('email not confirmed');
          return {
            ok: false,
            requiresEmailConfirmation: isUnconfirmed,
            error: formatSupabaseAuthError(error, 'Sign in failed.'),
          };
        }
        await hydrateCloudSession(data.session);
        if (data.session?.user?.id) {
          identifyPostHogUser(data.session.user.id);
        }
        trackAnalyticsEvent('login', {
          actor: 'learner',
          isAuthenticated: true,
          meta: { method: 'supabase_password' },
        });
        captureProductEvent('user_logged_in', {
          event_category: 'auth',
          method: 'supabase_password',
        });
        return { ok: true };
      } catch (err) {
        return { ok: false, error: formatSupabaseAuthError(err, 'Network error during sign in.') };
      }
    },
    [hydrateCloudSession],
  );

  const resendConfirmationEmail = useCallback(async (emailInput: string): Promise<AuthResult> => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        ok: false,
        error:
          supabaseConfigError ??
          'Supabase is not configured. Cannot resend confirmation email right now.',
      };
    }
    const cleanEmail = normalizeEmail(emailInput);
    if (!EMAIL_PATTERN.test(cleanEmail)) {
      return { ok: false, error: 'Enter a valid email address to resend your confirmation link.' };
    }
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: cleanEmail,
        options: {
          emailRedirectTo: `${window.location.origin}/login`,
        },
      });
      if (error) {
        return {
          ok: false,
          error: formatSupabaseAuthError(error, 'Could not resend confirmation email.'),
        };
      }
      logSecurityEvent('auth_resend_confirmation', { flow: 'signup_verify' });
      return {
        ok: true,
        message: `If an unconfirmed account exists for ${cleanEmail}, a fresh confirmation link has been sent. Check your inbox and spam folder.`,
      };
    } catch (err) {
      return {
        ok: false,
        error: formatSupabaseAuthError(err, 'Network error resending confirmation email.'),
      };
    }
  }, []);

  const requestPasswordReset = useCallback(async (emailInput: string): Promise<AuthResult> => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        ok: false,
        error:
          supabaseConfigError ??
          'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to reset your password.',
      };
    }
    const cleanEmail = normalizeEmail(emailInput);
    if (!EMAIL_PATTERN.test(cleanEmail)) {
      return { ok: false, error: 'Enter a valid email address to receive a reset link.' };
    }
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/login`,
      });
      if (error) {
        return { ok: false, error: formatSupabaseAuthError(error, 'Could not send reset email.') };
      }
      return {
        ok: true,
        message: `If an account exists for ${cleanEmail}, a password reset link has been sent. Open the link in your inbox or spam folder to set a new password.`,
      };
    } catch (err) {
      return { ok: false, error: formatSupabaseAuthError(err, 'Network error sending reset email.') };
    }
  }, []);

  const updateRecoveredPassword = useCallback(async (newPassword: string): Promise<AuthResult> => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        ok: false,
        error:
          supabaseConfigError ??
          'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to update your password.',
      };
    }
    const strength = evaluatePasswordStrength(newPassword);
    if (!strength.checks.length || strength.score < 2) {
      return {
        ok: false,
        error: 'New password must be at least 8 characters with mixed case or numbers.',
      };
    }
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        return { ok: false, error: formatSupabaseAuthError(error, 'Could not update password.') };
      }
      logSecurityEvent('auth_password_changed', { flow: 'recovery' });
      setIsPasswordRecovery(false);
      return { ok: true, message: 'Password updated successfully! You are now signed in.' };
    } catch (err) {
      return { ok: false, error: formatSupabaseAuthError(err, 'Network error updating password.') };
    }
  }, []);

  const resetPasswordWithRecoveryCode = useCallback(
    async (payload: {
      identifier: string;
      recoveryCode: string;
      newPassword: string;
    }): Promise<AuthResult> => {
      if (!isSupabaseConfigured || !supabase) {
        return {
          ok: false,
          error:
            supabaseConfigError ??
            'Supabase is not configured. Local recovery-code fallback has been disabled.',
        };
      }
      if (isPasswordRecovery) {
        return updateRecoveredPassword(payload.newPassword);
      }
      return requestPasswordReset(payload.identifier);
    },
    [isPasswordRecovery, requestPasswordReset, updateRecoveredPassword],
  );

  const signInAsDemo = useCallback(() => {
    const nowIso = new Date().toISOString();
    const demoUser: UserProfile = {
      id: 'demo_cadet',
      name: 'Demo Cadet',
      username: 'demo_cadet',
      email: 'demo@cyberarena.local',
      role: 'Guest Explorer (Local Preview)',
      bio: 'Exploring CyberArena paths and simulated labs locally (not synced to Supabase cloud).',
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
    async (payload: UpdateProfilePayload): Promise<AuthResult> => {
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
          error:
            'Username must be 3–24 characters using letters, numbers, dots, underscores, or hyphens.',
        };
      }

      if (!user.isDemo) {
        if (!isSupabaseConfigured || !supabase) {
          return {
            ok: false,
            error:
              supabaseConfigError ??
              'Supabase is not configured. Cloud profile changes cannot be saved.',
          };
        }

        const { error } = await supabase
          .from('profiles')
          .update({
            display_name: cleanName,
            username: cleanUsername,
            focus_track: payload.focusTrack,
          })
          .eq('id', user.id);

        if (error) {
          return {
            ok: false,
            error: formatSupabaseAuthError(error, 'Could not save profile changes to Supabase.'),
          };
        }

        writeUserPrefs(user.id, { bio: cleanBio, avatarAccent: payload.avatarAccent });
        logSecurityEvent('profile_updated', { focus_track: payload.focusTrack });
      }

      setUser({
        ...user,
        name: cleanName,
        username: cleanUsername,
        // Keep server-managed role intact for authenticated cloud accounts
        role: user.isDemo ? cleanRole : user.role,
        bio: cleanBio,
        focusTrack: payload.focusTrack,
        avatarAccent: payload.avatarAccent,
      });
      return {
        ok: true,
        message: user.isDemo
          ? 'Local demo profile updated.'
          : 'Profile updated and saved to your cloud account.',
      };
    },
    [user],
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<AuthResult> => {
      if (!user || user.isDemo) {
        return { ok: false, error: 'Password changes are only available for registered Supabase accounts.' };
      }
      if (!isSupabaseConfigured || !supabase) {
        return {
          ok: false,
          error:
            supabaseConfigError ??
            'Supabase is not configured. Password changes require an active Supabase Auth connection.',
        };
      }
      if (currentPassword === newPassword) {
        return {
          ok: false,
          error: 'Your new password must be different from your current password.',
        };
      }
      const strength = evaluatePasswordStrength(newPassword);
      if (!strength.checks.length || strength.score < 2) {
        return {
          ok: false,
          error: 'New password must be at least 8 characters with mixed case or numbers.',
        };
      }

      try {
        const { error: verifyErr } = await supabase.auth.signInWithPassword({
          email: user.email,
          password: currentPassword,
        });
        if (verifyErr) {
          return { ok: false, error: 'Current password is incorrect.' };
        }
        const { error } = await supabase.auth.updateUser({ password: newPassword });
        if (error) {
          return { ok: false, error: formatSupabaseAuthError(error, 'Could not update password.') };
        }
        logSecurityEvent('auth_password_changed', { flow: 'settings' });
        return { ok: true, message: 'Password updated securely in Supabase Auth.' };
      } catch (err) {
        return { ok: false, error: formatSupabaseAuthError(err) };
      }
    },
    [user],
  );

  const regenerateRecoveryCode = useCallback(async (): Promise<AuthResult> => {
    return {
      ok: false,
      error:
        'CyberArena uses Supabase email-based password reset instead of browser-local recovery codes.',
    };
  }, []);

  const deleteAccount = useCallback(
    async (_password: string): Promise<AuthResult> => {
      if (!user) return { ok: false, error: 'No active session.' };

      if (!user.isDemo) {
        return {
          ok: false,
          error:
            'Deleting a Supabase Auth account requires a server-side admin endpoint (never exposed in frontend code). You can sign out safely instead.',
        };
      }

      setUser(null);
      setProgress(readStoredProgressByKey(PROGRESS_STORAGE_KEY));
      return { ok: true };
    },
    [user],
  );

  const signOut = useCallback(() => {
    if (isSupabaseConfigured && supabase && user && !user.isDemo) {
      logSecurityEvent('auth_sign_out', { scope: 'local' });
      invalidateProgressCache(user.id);
      void supabase.auth.signOut({ scope: 'local' }).catch(() => {
        clearSupabaseAuthStorage();
      });
    } else {
      invalidateProgressCache();
    }
    clearSupabaseAuthStorage();
    activeSupabaseUserIdRef.current = null;
    hydratingPromiseRef.current = null;
    pendingImportRef.current = false;
    lastSyncedRef.current = '';
    setIsPasswordRecovery(false);
    setAuthErrorBanner(null);
    setCloudSyncStatus('idle');
    resetPostHogUser();
    setUser(null);
    setProgress(readStoredProgressByKey(PROGRESS_STORAGE_KEY));
  }, [user]);

  const clearPasswordRecovery = useCallback(() => {
    setIsPasswordRecovery(false);
  }, []);

  const clearAuthErrorBanner = useCallback(() => {
    setAuthErrorBanner(null);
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

    const appsecXp = (progress.completedAppSecChallenges ?? []).reduce((sum, id) => {
      const challenge = APPSEC_CHALLENGES.find((c) => c.id === id);
      return sum + (challenge?.xp ?? 0);
    }, 0);

    const totalXp = lessonsXp + labsXp + challengesXp + terminalXp + appsecXp + claimedMissionXp;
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

  // Keep profiles.total_xp & profiles.streak_days in sync when authenticated with Supabase
  useEffect(() => {
    if (!isSupabaseConfigured || !user || user.isDemo || cloudSyncStatus !== 'synced') return;
    const signature = `${user.id}:${derived.totalXp}:${derived.streak}`;
    if (signature === lastSyncedRef.current) return;
    lastSyncedRef.current = signature;
    void syncProfileStats(user.id, derived.totalXp, derived.streak);
  }, [user, derived.totalXp, derived.streak, cloudSyncStatus]);

  return {
    progress,
    user,
    rememberSession,
    hasGuestProgress,
    localAccountsCount,
    isSupabaseMode: isSupabaseConfigured,
    supabaseConfigError,
    missingSupabaseEnvVars,
    authLoading,
    cloudSyncStatus,
    isPasswordRecovery,
    authErrorBanner,
    clearPasswordRecovery,
    clearAuthErrorBanner,
    derived,
    toggleLesson,
    markLabCompleted,
    markChallengeSolved,
    recordTerminalCommand,
    markTerminalMissionCompleted,
    markAppSecChallengeCompleted,
    claimDailyMission,
    resetCourseProgress,
    replaceProgress,
    resetAllProgress,
    registerAccount,
    loginWithPassword,
    resendConfirmationEmail,
    requestPasswordReset,
    updateRecoveredPassword,
    resetPasswordWithRecoveryCode,
    signInAsDemo,
    updateProfile,
    changePassword,
    regenerateRecoveryCode,
    deleteAccount,
    signOut,
  };
}
