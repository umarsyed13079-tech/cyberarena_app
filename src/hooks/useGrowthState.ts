import { useCallback, useEffect, useMemo, useState } from 'react';
import { getDailyChallengeForDate } from '../data/growthData';
import type { UserProfile } from '../types';
import { isSupabaseConfigured } from '../utils/supabase';
import {
  claimVerifiedProgress,
  decodeDailyChallengeItemId,
  encodeDailyChallengeItemId,
  fetchUserProgressRows,
} from '../utils/cloudProgress';
import { trackAnalyticsEvent } from '../utils/analytics';

export const COMMUNITY_STORAGE_KEY = 'cyberarena_community_v1';
export const GROWTH_EVENTS_KEY = 'cyberarena_growth_events_v1';
export const REFERRAL_CAPTURE_KEY = 'cyberarena_pending_ref_v1';
export const PRO_WAITLIST_KEY = 'cyberarena_pro_waitlist_v1';

export type ForumCategory = 'Question' | 'Lab Help' | 'Writeup' | 'Study Tip' | 'CTF Team';

export interface ForumComment {
  id: string;
  authorUsername: string;
  authorName: string;
  body: string;
  createdAt: string;
}

export interface ForumPost {
  id: string;
  title: string;
  body: string;
  category: ForumCategory;
  authorUsername: string;
  authorName: string;
  createdAt: string;
  upvoters: string[];
  helpfulVoters: string[];
  comments: ForumComment[];
  pinnedOfficial?: boolean;
  hiddenByModerator?: boolean;
}

export interface CyberTeam {
  id: string;
  name: string;
  motto: string;
  focus: string;
  createdBy: string;
  createdAt: string;
  members: Array<{ username: string; name: string }>;
}

export interface ModerationReport {
  id: string;
  postId: string;
  postTitle: string;
  reason: string;
  reportedBy: string;
  createdAt: string;
  status: 'open' | 'dismissed' | 'removed';
}

export interface ReferralRecord {
  referrerCode: string;
  referredUsername: string;
  createdAt: string;
}

export interface DailyChallengeRecord {
  dateKey: string;
  challengeId: string;
  solvedAt: string;
  xpAwarded: number;
}

export interface GrowthEvent {
  id: string;
  type:
    | 'visit'
    | 'registration'
    | 'onboarding_completed'
    | 'first_lesson'
    | 'first_lab'
    | 'daily_challenge'
    | 'community_post'
    | 'team_created'
    | 'referral_converted'
    | 'pro_waitlist';
  actor: string;
  meta?: string;
  createdAt: string;
}

export interface CommunityStore {
  posts: ForumPost[];
  teams: CyberTeam[];
  reports: ModerationReport[];
  referrals: ReferralRecord[];
  dailyCompletionsByUser: Record<string, DailyChallengeRecord[]>;
}

export interface ToastNotice {
  id: string;
  title: string;
  detail: string;
  xpBadge?: string;
  tone?: 'cyan' | 'emerald' | 'amber' | 'rose';
}

const DEFAULT_COMMUNITY_STORE: CommunityStore = {
  posts: [
    {
      id: 'official-welcome-thread',
      title: 'Official Welcome: Introduce Yourself & Share Your First Lab Goal',
      body: 'Welcome to the CyberArena beginner community! This thread is pinned as a starter guide—no fabricated user replies are seeded here. Post your target track (Networking, Linux, Python, or Web Security) or ask a beginner question below.',
      category: 'Study Tip',
      authorUsername: 'cyberarena_team',
      authorName: 'CyberArena Team (Official)',
      createdAt: new Date('2026-01-01T00:00:00Z').toISOString(),
      upvoters: [],
      helpfulVoters: [],
      comments: [],
      pinnedOfficial: true,
    },
  ],
  teams: [],
  reports: [],
  referrals: [],
  dailyCompletionsByUser: {},
};

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues.
  }
}

export function getDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getReferralCodeForUser(user: UserProfile | null): string {
  if (!user) return '';
  if (user.referralCode) return user.referralCode.toUpperCase();
  return user.username.toUpperCase().replace(/[^A-Z0-9_-]/g, '');
}

export function recordGrowthEvent(
  type: GrowthEvent['type'],
  actor = 'guest',
  meta?: string,
): void {
  const events = readJson<GrowthEvent[]>(GROWTH_EVENTS_KEY, []);
  const next: GrowthEvent[] = [
    {
      id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type,
      actor,
      meta,
      createdAt: new Date().toISOString(),
    },
    ...events,
  ].slice(0, 500);
  writeJson(GROWTH_EVENTS_KEY, next);
}

export function readGrowthEvents(): GrowthEvent[] {
  return readJson<GrowthEvent[]>(GROWTH_EVENTS_KEY, []);
}

export function captureReferralCodeFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('ref');
  if (!raw) return window.localStorage.getItem(REFERRAL_CAPTURE_KEY);
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24);
  if (cleaned.length >= 3) {
    window.localStorage.setItem(REFERRAL_CAPTURE_KEY, cleaned);
    return cleaned;
  }
  return null;
}

export function clearPendingReferral(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(REFERRAL_CAPTURE_KEY);
}

export function useGrowthState(user: UserProfile | null) {
  const [store, setStore] = useState<CommunityStore>(() =>
    readJson<CommunityStore>(COMMUNITY_STORAGE_KEY, DEFAULT_COMMUNITY_STORE),
  );
  const [growthEvents, setGrowthEvents] = useState<GrowthEvent[]>(() => readGrowthEvents());
  const [pendingReferral, setPendingReferral] = useState<string | null>(() =>
    captureReferralCodeFromUrl(),
  );
  const [proWaitlistSaved, setProWaitlistSaved] = useState<boolean>(() =>
    readJson<boolean>(PRO_WAITLIST_KEY, false),
  );
  const [toastQueue, setToastQueue] = useState<ToastNotice[]>([]);

  // Persist community store
  useEffect(() => {
    writeJson(COMMUNITY_STORAGE_KEY, store);
  }, [store]);

  // Hydrate solved daily challenges from Supabase user_progress for authenticated cloud accounts
  useEffect(() => {
    if (!user || user.isDemo || !isSupabaseConfigured) return;

    let cancelled = false;
    const keyForUser = user.username;
    void fetchUserProgressRows(user.id).then((rows) => {
      if (cancelled) return;
      const dailyRows = rows.filter((row) => row.item_type === 'daily_challenge');
      if (dailyRows.length === 0) return;

      setStore((prev) => {
        const existingList = prev.dailyCompletionsByUser[keyForUser] ?? [];
        const existingKeys = new Set(existingList.map((r) => `${r.dateKey}::${r.challengeId}`));
        const additions: DailyChallengeRecord[] = [];

        for (const row of dailyRows) {
          const decoded = decodeDailyChallengeItemId(row.item_id);
          if (!decoded) continue;
          const uniqueKey = `${decoded.dateKey}::${decoded.challengeId}`;
          if (!existingKeys.has(uniqueKey)) {
            existingKeys.add(uniqueKey);
            additions.push({
              dateKey: decoded.dateKey,
              challengeId: decoded.challengeId,
              solvedAt: row.completed_at,
              xpAwarded: row.xp_awarded || 50,
            });
          }
        }

        if (additions.length === 0) return prev;
        return {
          ...prev,
          dailyCompletionsByUser: {
            ...prev.dailyCompletionsByUser,
            [keyForUser]: [...additions, ...existingList].sort(
              (a, b) => new Date(b.solvedAt).getTime() - new Date(a.solvedAt).getTime(),
            ),
          },
        };
      });
    });

    return () => {
      cancelled = true;
    };
  }, [user?.id, user?.isDemo, user?.username]);

  // Log real visit once per browser session
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!window.sessionStorage.getItem('cyberarena_visit_logged')) {
      window.sessionStorage.setItem('cyberarena_visit_logged', '1');
      recordGrowthEvent('visit', user?.username ?? 'guest', window.location.pathname);
      setGrowthEvents(readGrowthEvents());
    }
  }, []);

  const pushToast = useCallback((notice: Omit<ToastNotice, 'id'>) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToastQueue((prev) => [...prev, { ...notice, id }].slice(-4));
    window.setTimeout(() => {
      setToastQueue((prev) => prev.filter((item) => item.id !== id));
    }, 5200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToastQueue((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const logEvent = useCallback(
    (type: GrowthEvent['type'], actor?: string, meta?: string) => {
      const resolvedActor = actor ?? user?.username ?? 'guest';
      recordGrowthEvent(type, resolvedActor, meta);
      trackAnalyticsEvent(type, {
        actor: resolvedActor,
        isAuthenticated: Boolean(user && !user.isDemo),
        meta: meta ? { detail: meta } : undefined,
      });
      setGrowthEvents(readGrowthEvents());
    },
    [user],
  );

  const actorKey = user?.username ?? 'guest_local';
  const actorName = user?.name ?? 'Guest Learner';
  const myReferralCode = getReferralCodeForUser(user);
  const todayKey = getDateKey();
  const todayChallenge = useMemo(() => getDailyChallengeForDate(), []);

  const userDailyCompletions = store.dailyCompletionsByUser[actorKey] ?? [];
  const isTodayChallengeSolved = userDailyCompletions.some(
    (item) => item.dateKey === todayKey && item.challengeId === todayChallenge.id,
  );
  const dailyChallengeXp = userDailyCompletions.reduce((sum, item) => sum + item.xpAwarded, 0);

  const myReferrals = useMemo(
    () =>
      myReferralCode
        ? store.referrals.filter((r) => r.referrerCode === myReferralCode)
        : [],
    [store.referrals, myReferralCode],
  );
  const referralXp = myReferrals.length * 75;
  const totalGrowthXp = dailyChallengeXp + referralXp;

  const completeDailyChallenge = useCallback(
    (challengeId: string, xpReward: number, title: string) => {
      if (isTodayChallengeSolved) return false;
      setStore((prev) => {
        const list = prev.dailyCompletionsByUser[actorKey] ?? [];
        if (list.some((item) => item.dateKey === todayKey && item.challengeId === challengeId)) {
          return prev;
        }
        return {
          ...prev,
          dailyCompletionsByUser: {
            ...prev.dailyCompletionsByUser,
            [actorKey]: [
              {
                dateKey: todayKey,
                challengeId,
                solvedAt: new Date().toISOString(),
                xpAwarded: xpReward,
              },
              ...list,
            ],
          },
        };
      });
      if (user && !user.isDemo && isSupabaseConfigured) {
        void claimVerifiedProgress(
          user.id,
          'daily_challenge',
          encodeDailyChallengeItemId(todayKey, challengeId),
          xpReward,
        );
      }
      logEvent('daily_challenge', actorKey, challengeId);
      pushToast({
        title: 'Daily Challenge Complete!',
        detail: title,
        xpBadge: `+${xpReward} XP`,
        tone: 'emerald',
      });
      return true;
    },
    [actorKey, isTodayChallengeSolved, logEvent, pushToast, todayKey, user],
  );

  const attributeReferralOnSignup = useCallback(
    (newUsername: string) => {
      const code = pendingReferral;
      if (!code) return false;
      const normalizedNew = newUsername.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
      if (code === normalizedNew) {
        clearPendingReferral();
        setPendingReferral(null);
        return false; // Prevent self-referral
      }
      let recorded = false;
      setStore((prev) => {
        const already = prev.referrals.some(
          (r) => r.referredUsername.toUpperCase() === normalizedNew,
        );
        if (already) return prev;
        recorded = true;
        return {
          ...prev,
          referrals: [
            {
              referrerCode: code,
              referredUsername: newUsername,
              createdAt: new Date().toISOString(),
            },
            ...prev.referrals,
          ],
        };
      });
      clearPendingReferral();
      setPendingReferral(null);
      if (recorded) {
        logEvent('referral_converted', newUsername, code);
        pushToast({
          title: 'Referral Recorded (Local Demo)',
          detail: `Joined using invite code ${code}. Referrer receives +75 XP on this browser.`,
          xpBadge: '+75 XP',
          tone: 'cyan',
        });
      }
      return recorded;
    },
    [logEvent, pendingReferral, pushToast],
  );

  const createPost = useCallback(
    (input: { title: string; body: string; category: ForumCategory }) => {
      const title = input.title.trim();
      const body = input.body.trim();
      if (title.length < 4 || body.length < 10) return false;
      const post: ForumPost = {
        id: `post_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title,
        body,
        category: input.category,
        authorUsername: actorKey,
        authorName: actorName,
        createdAt: new Date().toISOString(),
        upvoters: [],
        helpfulVoters: [],
        comments: [],
      };
      setStore((prev) => ({ ...prev, posts: [post, ...prev.posts] }));
      logEvent('community_post', actorKey, input.category);
      pushToast({
        title: 'Discussion Published',
        detail: 'Saved locally to the community board.',
        tone: 'cyan',
      });
      return true;
    },
    [actorKey, actorName, logEvent, pushToast],
  );

  const addComment = useCallback(
    (postId: string, bodyText: string) => {
      const body = bodyText.trim();
      if (!body) return false;
      setStore((prev) => ({
        ...prev,
        posts: prev.posts.map((post) =>
          post.id === postId
            ? {
                ...post,
                comments: [
                  ...post.comments,
                  {
                    id: `cmt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                    authorUsername: actorKey,
                    authorName: actorName,
                    body,
                    createdAt: new Date().toISOString(),
                  },
                ],
              }
            : post,
        ),
      }));
      return true;
    },
    [actorKey, actorName],
  );

  const toggleReaction = useCallback(
    (postId: string, kind: 'upvote' | 'helpful') => {
      setStore((prev) => ({
        ...prev,
        posts: prev.posts.map((post) => {
          if (post.id !== postId) return post;
          const field = kind === 'upvote' ? 'upvoters' : 'helpfulVoters';
          const list = post[field];
          const exists = list.includes(actorKey);
          return {
            ...post,
            [field]: exists ? list.filter((u) => u !== actorKey) : [...list, actorKey],
          };
        }),
      }));
    },
    [actorKey],
  );

  const reportPost = useCallback(
    (postId: string, reason: string) => {
      const cleanReason = reason.trim();
      if (!cleanReason) return false;
      setStore((prev) => {
        const target = prev.posts.find((p) => p.id === postId);
        if (!target) return prev;
        const report: ModerationReport = {
          id: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          postId,
          postTitle: target.title,
          reason: cleanReason,
          reportedBy: actorKey,
          createdAt: new Date().toISOString(),
          status: 'open',
        };
        return { ...prev, reports: [report, ...prev.reports] };
      });
      pushToast({
        title: 'Report Submitted',
        detail: 'Added to the local moderation review queue.',
        tone: 'amber',
      });
      return true;
    },
    [actorKey, pushToast],
  );

  const resolveReport = useCallback((reportId: string, action: 'dismiss' | 'remove') => {
    setStore((prev) => {
      const report = prev.reports.find((r) => r.id === reportId);
      if (!report) return prev;
      return {
        ...prev,
        reports: prev.reports.map((r) =>
          r.id === reportId
            ? { ...r, status: action === 'remove' ? 'removed' : 'dismissed' }
            : r,
        ),
        posts:
          action === 'remove'
            ? prev.posts.map((p) =>
                p.id === report.postId ? { ...p, hiddenByModerator: true } : p,
              )
            : prev.posts,
      };
    });
  }, []);

  const createTeam = useCallback(
    (input: { name: string; motto: string; focus: string }) => {
      const name = input.name.trim();
      if (name.length < 3) return false;
      const team: CyberTeam = {
        id: `team_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name,
        motto: input.motto.trim() || 'Learn. Practice. Defend.',
        focus: input.focus.trim() || 'General Defense',
        createdBy: actorKey,
        createdAt: new Date().toISOString(),
        members: [{ username: actorKey, name: actorName }],
      };
      setStore((prev) => ({ ...prev, teams: [team, ...prev.teams] }));
      logEvent('team_created', actorKey, name);
      pushToast({
        title: 'Team Created!',
        detail: `${name} is ready for weekly challenges.`,
        tone: 'emerald',
      });
      return true;
    },
    [actorKey, actorName, logEvent, pushToast],
  );

  const toggleTeamMembership = useCallback(
    (teamId: string) => {
      setStore((prev) => ({
        ...prev,
        teams: prev.teams.map((team) => {
          if (team.id !== teamId) return team;
          const isMember = team.members.some((m) => m.username === actorKey);
          return {
            ...team,
            members: isMember
              ? team.members.filter((m) => m.username !== actorKey)
              : [...team.members, { username: actorKey, name: actorName }],
          };
        }),
      }));
    },
    [actorKey, actorName],
  );

  const toggleProWaitlist = useCallback(() => {
    setProWaitlistSaved((prev) => {
      const next = !prev;
      writeJson(PRO_WAITLIST_KEY, next);
      if (next) {
        logEvent('pro_waitlist', actorKey);
        pushToast({
          title: 'Waitlist Preference Saved',
          detail: 'Saved locally. Live billing is not configured yet.',
          tone: 'cyan',
        });
      }
      return next;
    });
  }, [actorKey, logEvent, pushToast]);

  const weeklyGoalStats = useMemo(() => {
    const oneWeekAgo = Date.now() - 7 * 86_400_000;
    const recentDailyChallenges = userDailyCompletions.filter(
      (item) => new Date(item.solvedAt).getTime() >= oneWeekAgo,
    ).length;
    return {
      recentDailyChallenges,
      totalDailyChallenges: userDailyCompletions.length,
    };
  }, [userDailyCompletions]);

  return {
    store,
    growthEvents,
    pendingReferral,
    myReferralCode,
    myReferrals,
    referralXp,
    todayChallenge,
    isTodayChallengeSolved,
    dailyChallengeXp,
    totalGrowthXp,
    weeklyGoalStats,
    proWaitlistSaved,
    toastQueue,
    pushToast,
    dismissToast,
    logEvent,
    completeDailyChallenge,
    attributeReferralOnSignup,
    createPost,
    addComment,
    toggleReaction,
    reportPost,
    resolveReport,
    createTeam,
    toggleTeamMembership,
    toggleProWaitlist,
  };
}
