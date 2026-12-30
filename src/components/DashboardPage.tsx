import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Flame,
  Flag,
  Lock,
  Settings,
  ShieldCheck,
  TerminalSquare,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  APPSEC_CHALLENGES,
  CTF_CHALLENGES,
  TERMINAL_MISSIONS,
  XP_REWARDS,
  getLevelForXp,
} from '../data/arenaData';
import {
  CTF_ARENA_CHALLENGES,
  DEFAULT_CTF_ARENA_STATE,
  DEMO_LEADERBOARD_STUDENTS,
  getCtfArenaStorageKey,
  readCtfArenaState,
  type CtfArenaStorageState,
} from '../data/ctfArenaData';
import type {
  ActivityEntry,
  ArenaProgress,
  Course,
  CourseLesson,
  UserProfile,
} from '../types';
import { AVATAR_ACCENT_STYLES, getInitials } from '../utils/localAuth';

interface DailyMissionView {
  id: string;
  title: string;
  current: number;
  target: number;
  xp: number;
  completed: boolean;
  claimed: boolean;
}

interface BadgeView {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
}

interface DashboardPageProps {
  user: UserProfile | null;
  courses: Course[];
  progress: ArenaProgress;
  xpEarnedToday: number;
  dailyMissions: DailyMissionView[];
  badges: BadgeView[];
  onClaimMission: (missionId: string, label: string, xpReward: number) => void;
  onOpenCourse: (course: Course) => void;
  onOpenLesson: (course: Course, lesson: CourseLesson) => void;
  onOpenCourses: () => void;
  onOpenPractice: () => void;
  onOpenCtf: () => void;
  onOpenLogin: () => void;
  onOpenSettings: () => void;
  combinedTotalXp?: number;
  roomsCompleted?: number;
  roomsTotal?: number;
  academyLabsCompleted?: number;
  academyTotalLabs?: number;
  onOpenRooms?: (pathFilter?: Course['topic']) => void;
  onOpenAcademy?: () => void;
  onOpenOnboarding?: () => void;
  dailyChallengeSlot?: import('react').ReactNode;
  weeklyDailySolved?: number;
  referralCount?: number;
  onOpenCommunity?: () => void;
  onOpenSkills?: () => void;
  onOpenProfile?: () => void;
  onOpenPricing?: () => void;
  onOpenAppSecLab?: () => void;
}

type ActivityFilter = 'all' | 'lesson' | 'challenge' | 'mission';
type PathFilter = 'all' | 'in-progress' | 'completed' | 'not-started';
type LeaderboardSort = 'xp' | 'solved';

interface UnifiedActivityItem {
  id: string;
  label: string;
  category: 'lesson' | 'lab' | 'challenge' | 'terminal' | 'mission';
  xpDelta: number;
  timestamp: string;
  source?: string;
}

function getLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseMinutes(duration: string): number {
  const hourMatch = duration.match(/(\d+(?:\.\d+)?)\s*h/i);
  const minMatch = duration.match(/(\d+(?:\.\d+)?)\s*m/i);
  let total = 0;
  if (hourMatch) total += Number(hourMatch[1]) * 60;
  if (minMatch) total += Number(minMatch[1]);
  return total;
}

function formatLearningTime(totalMinutes: number): { primary: string; subtitle: string } {
  if (totalMinutes <= 0) {
    return { primary: '0.0 hrs', subtitle: 'Start a lesson to log time' };
  }
  const hours = totalMinutes / 60;
  const primary = hours >= 1 ? `${hours.toFixed(1)} hrs` : `${totalMinutes} min`;
  const hrsInt = Math.floor(totalMinutes / 60);
  const minsRem = totalMinutes % 60;
  const subtitle =
    hrsInt > 0
      ? `${hrsInt}h ${minsRem}m estimated study`
      : `${totalMinutes}m across completed items`;
  return { primary, subtitle };
}

function formatActivityTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function getFocusTrackLabel(track: UserProfile['focusTrack']): string {
  switch (track) {
    case 'networking':
      return 'Networking';
    case 'linux':
      return 'Linux';
    case 'python':
      return 'Python';
    case 'web-security':
      return 'Web Security';
  }
}

function getActivityIcon(category: UnifiedActivityItem['category']) {
  switch (category) {
    case 'challenge':
      return Flag;
    case 'terminal':
      return TerminalSquare;
    case 'lab':
      return ShieldCheck;
    case 'mission':
      return Zap;
    default:
      return CheckCircle2;
  }
}

function getActivityCategoryLabel(category: UnifiedActivityItem['category']): string {
  switch (category) {
    case 'challenge':
      return 'Challenge';
    case 'terminal':
      return 'Terminal';
    case 'lab':
      return 'Practice Lab';
    case 'mission':
      return 'Daily Mission';
    default:
      return 'Lesson';
  }
}

export function DashboardPage({
  user,
  courses,
  progress,
  xpEarnedToday,
  dailyMissions,
  badges,
  onClaimMission,
  onOpenCourse,
  onOpenLesson,
  onOpenCourses,
  onOpenPractice,
  onOpenCtf,
  onOpenLogin,
  onOpenSettings,
  combinedTotalXp,
  roomsCompleted = 0,
  roomsTotal = 20,
  academyLabsCompleted = 0,
  academyTotalLabs = 25,
  onOpenRooms,
  onOpenAcademy,
  onOpenOnboarding,
  dailyChallengeSlot,
  weeklyDailySolved = 0,
  referralCount = 0,
  onOpenCommunity,
  onOpenSkills,
  onOpenProfile,
  onOpenPricing,
  onOpenAppSecLab,
}: DashboardPageProps) {
  const ctfStorageKey = useMemo(() => getCtfArenaStorageKey(user), [user]);
  const [ctfState, setCtfState] = useState<CtfArenaStorageState>(() =>
    typeof window !== 'undefined' ? readCtfArenaState(ctfStorageKey) : DEFAULT_CTF_ARENA_STATE,
  );
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>('all');
  const [pathFilter, setPathFilter] = useState<PathFilter>('all');
  const [leaderboardSort, setLeaderboardSort] = useState<LeaderboardSort>('xp');
  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(6);

  // Sync CTF Arena localStorage state when account changes or across tabs
  useEffect(() => {
    setCtfState(readCtfArenaState(ctfStorageKey));
    const handleStorage = (event: StorageEvent) => {
      if (event.key === ctfStorageKey || event.key === null) {
        setCtfState(readCtfArenaState(ctfStorageKey));
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [ctfStorageKey]);

  const metrics = useMemo(() => {
    const todayKey = getLocalDateKey(new Date());

    // Lessons & course totals
    const totalLessons = courses.reduce((sum, course) => sum + course.lessons.length, 0);
    let completedLessonsCount = 0;
    let lessonMinutes = 0;

    for (const course of courses) {
      const doneIds = progress.completedLessons[course.id] ?? [];
      completedLessonsCount += doneIds.length;
      for (const lesson of course.lessons) {
        if (doneIds.includes(lesson.id)) {
          lessonMinutes += parseMinutes(lesson.duration);
        }
      }
    }

    // Practice Arena & CTF Arena challenges
    const solvedPracticeChallenges = CTF_CHALLENGES.filter((c) =>
      progress.solvedChallenges.includes(c.id),
    );
    const solvedCtfArenaChallenges = CTF_ARENA_CHALLENGES.filter((c) =>
      ctfState.solvedIds.includes(c.id),
    );
    const completedLabsCount = progress.completedLabs.length;
    const completedChallengesTotal =
      solvedPracticeChallenges.length + solvedCtfArenaChallenges.length;
    const totalChallengesCatalog = CTF_CHALLENGES.length + CTF_ARENA_CHALLENGES.length;

    // Estimated learning minutes strictly from real completed items
    const labMinutes = completedLabsCount * 20;
    const practiceCtfMinutes = solvedPracticeChallenges.length * 10;
    const arenaCtfMinutes = solvedCtfArenaChallenges.reduce(
      (sum, c) => sum + c.estimatedMinutes,
      0,
    );
    const terminalMinutes = progress.completedTerminalMissions.length * 15;
    const completedAppSecIds = progress.completedAppSecChallenges ?? [];
    const appsecMinutes = completedAppSecIds.length * 10;
    const totalLearningMinutes =
      lessonMinutes +
      labMinutes +
      practiceCtfMinutes +
      arenaCtfMinutes +
      terminalMinutes +
      appsecMinutes;

    // Real XP breakdown (never double-counted)
    const lessonsXp = completedLessonsCount * XP_REWARDS.lesson;
    const labsXp = completedLabsCount * XP_REWARDS.courseLab;
    const practiceCtfXp = solvedPracticeChallenges.reduce((sum, c) => sum + c.xp, 0);
    const arenaCtfXp = solvedCtfArenaChallenges.reduce((sum, c) => sum + c.xp, 0);
    const terminalXp = progress.completedTerminalMissions.reduce((sum, id) => {
      const mission = TERMINAL_MISSIONS.find((m) => m.id === id);
      return sum + (mission?.xp ?? 0);
    }, 0);
    const appsecXp = completedAppSecIds.reduce((sum, id) => {
      const challenge = APPSEC_CHALLENGES.find((c) => c.id === id);
      return sum + (challenge?.xp ?? 0);
    }, 0);

    let missionsXp = 0;
    for (const ids of Object.values(progress.claimedDailyMissions)) {
      for (const id of ids) {
        if (id === 'daily-lesson') missionsXp += XP_REWARDS.dailyLessonMission;
        if (id === 'daily-challenge') missionsXp += XP_REWARDS.dailyChallengeMission;
        if (id === 'daily-xp') missionsXp += XP_REWARDS.dailyXpMission;
        if (id === 'daily-terminal') missionsXp += XP_REWARDS.dailyTerminalMission;
      }
    }

    const totalXp =
      typeof combinedTotalXp === 'number'
        ? combinedTotalXp
        : lessonsXp + labsXp + practiceCtfXp + arenaCtfXp + terminalXp + appsecXp + missionsXp;
    const levelInfo = getLevelForXp(totalXp);
    const levelProgressPercent = levelInfo.nextXp
      ? Math.min(
          100,
          Math.round(((totalXp - levelInfo.minXp) / (levelInfo.nextXp - levelInfo.minXp)) * 100),
        )
      : 100;

    // Combine active dates across main state and CTF Arena timestamps
    const ctfDateSet = new Set<string>();
    const ctfDailyCounts: Record<string, { challenges: number; xp: number }> = {};
    for (const challenge of solvedCtfArenaChallenges) {
      const ts = ctfState.solvedTimestamps[challenge.id];
      if (!ts) continue;
      const d = new Date(ts);
      if (Number.isNaN(d.getTime())) continue;
      const dateKey = getLocalDateKey(d);
      ctfDateSet.add(dateKey);
      const prev = ctfDailyCounts[dateKey] ?? { challenges: 0, xp: 0 };
      ctfDailyCounts[dateKey] = {
        challenges: prev.challenges + 1,
        xp: prev.xp + challenge.xp,
      };
    }

    const allActiveDates = new Set<string>([...progress.activeDates, ...ctfDateSet]);
    let streak = 0;
    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterdayKey = getLocalDateKey(yesterdayDate);
    if (allActiveDates.has(todayKey) || allActiveDates.has(yesterdayKey)) {
      const startOffset = allActiveDates.has(todayKey) ? 0 : 1;
      for (let i = startOffset; i < 3650; i++) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        if (allActiveDates.has(getLocalDateKey(d))) {
          streak += 1;
        } else {
          break;
        }
      }
    }

    // 7-day chart series from real daily stats + CTF Arena timestamps
    const weeklySeries = Array.from({ length: 7 }).map((_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      const key = getLocalDateKey(date);
      const dayStat = progress.dailyStats[key] ?? {
        lessons: 0,
        challenges: 0,
        terminalCommands: 0,
      };
      const ctfStat = ctfDailyCounts[key] ?? { challenges: 0, xp: 0 };
      const challengesCount = dayStat.challenges + ctfStat.challenges;
      const totalActions =
        dayStat.lessons + challengesCount + (dayStat.terminalCommands > 0 ? 1 : 0);
      return {
        key,
        weekday: date.toLocaleDateString(undefined, { weekday: 'short' }),
        shortDate: date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        lessons: dayStat.lessons,
        challenges: challengesCount,
        terminalCommands: dayStat.terminalCommands,
        active: allActiveDates.has(key) || totalActions > 0,
        score: dayStat.lessons * 2 + challengesCount * 2 + Math.min(dayStat.terminalCommands, 3),
      };
    });

    const maxWeeklyScore = Math.max(4, ...weeklySeries.map((d) => d.score));

    // Combined today stats for daily missions
    const ctfToday = ctfDailyCounts[todayKey] ?? { challenges: 0, xp: 0 };
    const combinedXpToday = xpEarnedToday + ctfToday.xp;
    const ctfSolvedToday = ctfToday.challenges;

    // Overall completion ring (lessons + course labs + challenges)
    const totalMilestones = totalLessons + courses.length + totalChallengesCatalog;
    const completedMilestones =
      completedLessonsCount + completedLabsCount + completedChallengesTotal;
    const overallPercent =
      totalMilestones > 0 ? Math.round((completedMilestones / totalMilestones) * 100) : 0;

    // Unified activity feed (newest first)
    const arenaItems: UnifiedActivityItem[] = solvedCtfArenaChallenges
      .filter((c) => Boolean(ctfState.solvedTimestamps[c.id]))
      .map((c) => ({
        id: `ctf-arena-${c.id}`,
        label: `Solved CTF Arena room: ${c.title} (${c.category})`,
        category: 'challenge',
        xpDelta: c.xp,
        timestamp: ctfState.solvedTimestamps[c.id],
        source: 'CTF Arena',
      }));

    const coreItems: UnifiedActivityItem[] = progress.activityLog.map((entry: ActivityEntry) => ({
      ...entry,
      source: entry.category === 'challenge' ? 'Practice Arena' : undefined,
    }));

    const activityFeed = [...coreItems, ...arenaItems].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );

    // Enriched badge evaluations incorporating CTF Arena flags too
    const networkingLessonsDone = progress.completedLessons['networking-fundamentals']?.length ?? 0;
    const networkingLabDone = progress.completedLabs.includes('networking-fundamentals');
    const networkingCtfDone = solvedCtfArenaChallenges.some((c) => c.category === 'Networking');
    const linuxLessonsDone = progress.completedLessons['linux-fundamentals']?.length ?? 0;
    const linuxLabDone = progress.completedLabs.includes('linux-fundamentals');
    const linuxCtfDone = solvedCtfArenaChallenges.some((c) => c.category === 'Linux');
    const anyTrackFinished = courses.some(
      (course) => (progress.completedLessons[course.id]?.length ?? 0) >= course.lessons.length,
    );

    const enhancedBadges = badges.map((badge) => {
      switch (badge.id) {
        case 'first-lesson':
          return {
            ...badge,
            unlocked: completedLessonsCount >= 1,
            progressLabel: `${Math.min(completedLessonsCount, 1)} / 1 lesson`,
            progressPercent: completedLessonsCount >= 1 ? 100 : 0,
          };
        case 'networking-explorer': {
          const unlocked = networkingLessonsDone >= 1 || networkingLabDone || networkingCtfDone;
          return {
            ...badge,
            unlocked,
            progressLabel: unlocked ? 'Earned' : '0 / 1 Networking item',
            progressPercent: unlocked ? 100 : 0,
          };
        }
        case 'linux-beginner': {
          const unlocked =
            linuxLessonsDone >= 1 ||
            linuxLabDone ||
            linuxCtfDone ||
            progress.completedTerminalMissions.length >= 1;
          return {
            ...badge,
            unlocked,
            progressLabel: unlocked ? 'Earned' : '0 / 1 Linux item',
            progressPercent: unlocked ? 100 : 0,
          };
        }
        case 'ctf-starter': {
          const unlocked = completedChallengesTotal >= 1;
          return {
            ...badge,
            unlocked,
            progressLabel: `${Math.min(completedChallengesTotal, 1)} / 1 flag`,
            progressPercent: unlocked ? 100 : 0,
          };
        }
        case 'cyber-defender': {
          const unlocked = completedLabsCount >= 2 || totalXp >= 600;
          const pct = unlocked
            ? 100
            : Math.min(99, Math.round(Math.max(completedLabsCount / 2, totalXp / 600) * 100));
          return {
            ...badge,
            unlocked,
            progressLabel: unlocked
              ? 'Earned'
              : `${totalXp} / 600 XP · ${completedLabsCount} / 2 labs`,
            progressPercent: pct,
          };
        }
        case 'shell-navigator': {
          const unlocked = progress.completedTerminalMissions.length >= 1;
          return {
            ...badge,
            unlocked,
            progressLabel: `${Math.min(progress.completedTerminalMissions.length, 1)} / 1 mission`,
            progressPercent: unlocked ? 100 : 0,
          };
        }
        case 'track-finisher': {
          const bestRatio = courses.reduce((best, c) => {
            const done = progress.completedLessons[c.id]?.length ?? 0;
            return Math.max(best, Math.round((done / c.lessons.length) * 100));
          }, 0);
          return {
            ...badge,
            unlocked: anyTrackFinished,
            progressLabel: anyTrackFinished ? 'Earned' : `Best path: ${bestRatio}%`,
            progressPercent: anyTrackFinished ? 100 : bestRatio,
          };
        }
        case 'streak-starter':
          return {
            ...badge,
            unlocked: streak >= 1,
            progressLabel: `${streak}d streak`,
            progressPercent: streak >= 1 ? 100 : 0,
          };
        default:
          return {
            ...badge,
            progressLabel: badge.unlocked ? 'Earned' : 'Locked',
            progressPercent: badge.unlocked ? 100 : 0,
          };
      }
    });

    // Enhanced daily missions reflecting both Practice Arena & CTF Arena
    const enhancedMissions = dailyMissions.map((mission) => {
      if (mission.id === 'daily-challenge') {
        const current = Math.min(1, mission.current + ctfSolvedToday);
        return {
          ...mission,
          current,
          completed: mission.completed || ctfSolvedToday >= 1,
        };
      }
      if (mission.id === 'daily-xp') {
        const current = Math.min(mission.target, combinedXpToday);
        return {
          ...mission,
          current,
          completed: combinedXpToday >= mission.target,
        };
      }
      return mission;
    });

    return {
      totalLessons,
      completedLessonsCount,
      completedLabsCount,
      completedChallengesTotal,
      solvedPracticeCount: solvedPracticeChallenges.length,
      solvedArenaCount: solvedCtfArenaChallenges.length,
      totalChallengesCatalog,
      totalLearningMinutes,
      totalXp,
      lessonsXp,
      labsAndTerminalXp: labsXp + terminalXp,
      challengesXp: practiceCtfXp + arenaCtfXp,
      missionsXp,
      levelInfo,
      levelProgressPercent,
      streak,
      weeklySeries,
      maxWeeklyScore,
      overallPercent,
      completedMilestones,
      totalMilestones,
      activityFeed,
      enhancedBadges,
      enhancedMissions,
    };
  }, [courses, progress, ctfState, badges, dailyMissions, xpEarnedToday, combinedTotalXp]);

  const learningTimeDisplay = formatLearningTime(metrics.totalLearningMinutes);
  const unlockedBadgesCount = metrics.enhancedBadges.filter((b) => b.unlocked).length;
  const completedMissionsCount = metrics.enhancedMissions.filter(
    (m) => m.completed || m.claimed,
  ).length;

  // Filtered activity feed
  const filteredActivity = useMemo(() => {
    if (activityFilter === 'all') return metrics.activityFeed;
    if (activityFilter === 'challenge') {
      return metrics.activityFeed.filter(
        (item) =>
          item.category === 'challenge' || item.category === 'lab' || item.category === 'terminal',
      );
    }
    return metrics.activityFeed.filter((item) => item.category === activityFilter);
  }, [metrics.activityFeed, activityFilter]);

  // Learning paths with computed next lesson & status
  const courseCards = useMemo(() => {
    return courses
      .map((course) => {
        const doneIds = progress.completedLessons[course.id] ?? [];
        const completedCount = doneIds.length;
        const remainingCount = Math.max(0, course.lessons.length - completedCount);
        const labDone = progress.completedLabs.includes(course.id);
        const pct = Math.round(
          ((completedCount + (labDone ? 1 : 0)) / (course.lessons.length + 1)) * 100,
        );
        const nextLesson =
          course.lessons.find((lesson) => !doneIds.includes(lesson.id)) ?? null;
        const status: Exclude<PathFilter, 'all'> =
          pct === 100 ? 'completed' : completedCount > 0 || labDone ? 'in-progress' : 'not-started';
        return {
          course,
          completedCount,
          remainingCount,
          labDone,
          pct,
          nextLesson,
          status,
        };
      })
      .filter((item) => pathFilter === 'all' || item.status === pathFilter);
  }, [courses, progress, pathFilter]);

  // Combined demo leaderboard with current student's real ranking
  const leaderboard = useMemo(() => {
    const currentRow = {
      id: 'current-student',
      handle: user ? user.username : 'you_local',
      name: user ? user.name : 'You (Local Profile)',
      role: user ? user.role : 'Cybersecurity Learner',
      xp: metrics.totalXp,
      solvedCount: metrics.completedChallengesTotal + metrics.completedLabsCount,
      streakDays: metrics.streak,
      specialty: user ? getFocusTrackLabel(user.focusTrack) : 'Foundations',
      isCurrentUser: true,
    };

    const peerRows = DEMO_LEADERBOARD_STUDENTS.map((peer) => ({
      ...peer,
      isCurrentUser: false,
    }));

    return [...peerRows, currentRow]
      .sort((a, b) => {
        if (leaderboardSort === 'solved') {
          if (b.solvedCount !== a.solvedCount) return b.solvedCount - a.solvedCount;
          if (b.xp !== a.xp) return b.xp - a.xp;
        } else {
          if (b.xp !== a.xp) return b.xp - a.xp;
          if (b.solvedCount !== a.solvedCount) return b.solvedCount - a.solvedCount;
        }
        return a.isCurrentUser ? -1 : 1;
      })
      .map((entry, idx) => ({ ...entry, rank: idx + 1 }));
  }, [user, metrics.totalXp, metrics.completedChallengesTotal, metrics.completedLabsCount, metrics.streak, leaderboardSort]);

  const currentRank = leaderboard.find((row) => row.isCurrentUser)?.rank ?? leaderboard.length;

  // XP breakdown bar percentages
  const xpSources = [
    { label: 'Guided Lessons', value: metrics.lessonsXp, color: 'bg-[#22d3ee]' },
    { label: 'CTF Challenges', value: metrics.challengesXp, color: 'bg-emerald-400' },
    { label: 'Labs & Terminal', value: metrics.labsAndTerminalXp, color: 'bg-blue-400' },
    { label: 'Daily Missions', value: metrics.missionsXp, color: 'bg-sky-300' },
  ];
  const xpDenominator = Math.max(1, metrics.totalXp);

  // SVG Donut ring geometry
  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - metrics.overallPercent / 100);

  const selectedDay = metrics.weeklySeries[selectedDayIndex] ?? metrics.weeklySeries[6];

  return (
    <div className="bg-[#080e1b] min-h-[calc(100vh-4rem)] text-slate-100">
      {/* 1. Welcome Hero Section */}
      <section className="relative overflow-hidden border-b border-[#1d2f4d] bg-gradient-to-b from-[#0b152a] via-[#091223] to-[#080e1b]">
        <div className="arena-grid-bg absolute inset-0 pointer-events-none" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -top-28 right-8 h-80 w-80 rounded-full bg-[#22d3ee]/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-6xl px-5 sm:px-8 pt-10 pb-10 sm:pt-12 sm:pb-12">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            {/* Profile & Greeting */}
            <div className="flex items-start gap-4 min-w-0">
              {user ? (
                (() => {
                  const accent = AVATAR_ACCENT_STYLES[user.avatarAccent];
                  return (
                    <div
                      className={`flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-2xl border text-lg sm:text-xl font-bold ${accent.bg} ${accent.border} ${accent.text}`}
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {getInitials(user.name)}
                    </div>
                  );
                })()
              ) : (
                <div
                  className="flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-2xl border border-[#22d3ee]/40 bg-[#22d3ee]/10 text-lg font-bold text-[#22d3ee]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  CA
                </div>
              )}

              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold tracking-wide text-[#22d3ee]">
                  Student Dashboard
                </p>
                <h1
                  className="mt-1 text-balance text-2xl sm:text-4xl font-bold tracking-tight text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {user ? `Welcome back, ${user.name}` : 'Welcome back, Cadet'}
                </h1>
                <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-slate-400">
                  {user ? (
                    <>
                      <span className="text-slate-200 font-medium">@{user.username}</span>
                      <span aria-hidden="true">·</span>
                      <span>{user.role}</span>
                      <span aria-hidden="true">·</span>
                      <span>Focus: {getFocusTrackLabel(user.focusTrack)}</span>
                    </>
                  ) : (
                    <span>
                      Guest session saved locally in this browser · Sign in to keep separate profiles
                    </span>
                  )}
                </div>

                {/* Live level / XP / streak summary line */}
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm tabular-nums">
                  <span className="inline-flex items-center gap-1.5 text-slate-200 font-medium">
                    <Trophy className="h-4 w-4 text-[#22d3ee]" />
                    <span>
                      Level {metrics.levelInfo.level} · {metrics.levelInfo.title}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#22d3ee] font-semibold">
                    <Zap className="h-4 w-4" />
                    <span>{metrics.totalXp} XP</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-emerald-300 font-medium">
                    <Flame className="h-4 w-4" />
                    <span>
                      {metrics.streak} {metrics.streak === 1 ? 'day' : 'days'} streak
                    </span>
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Overall Ring + Primary Actions */}
            <div className="flex flex-wrap items-center gap-5 shrink-0">
              <div className="flex items-center gap-3.5 rounded-2xl border border-[#1e2f4d] bg-[#101a2b]/95 px-4 py-3">
                <div className="relative h-14 w-14 shrink-0">
                  <svg
                    viewBox="0 0 100 100"
                    className="h-full w-full -rotate-90"
                    role="img"
                    aria-label={`Overall mastery ${metrics.overallPercent} percent`}
                  >
                    <circle
                      cx="50"
                      cy="50"
                      r={ringRadius}
                      fill="none"
                      stroke="#1d2f4d"
                      strokeWidth="9"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r={ringRadius}
                      fill="none"
                      stroke={metrics.overallPercent === 100 ? '#34d399' : '#22d3ee'}
                      strokeWidth="9"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      className="transition-[stroke-dashoffset] duration-500 ease-out"
                    />
                  </svg>
                  <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white tabular-nums">
                    {metrics.overallPercent}%
                  </span>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Overall Mastery</p>
                  <p className="text-sm font-semibold text-white tabular-nums mt-0.5">
                    {metrics.completedMilestones} / {metrics.totalMilestones} items
                  </p>
                  <p className="text-xs text-slate-400 tabular-nums mt-0.5">
                    Rank #{currentRank} on board
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {user ? (
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#28426e] bg-[#101a2b] px-4 text-sm font-medium text-slate-100 hover:border-[#22d3ee]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22d3ee]"
                  >
                    <Settings className="h-4 w-4 text-[#22d3ee]" />
                    <span>Profile</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenLogin}
                    className="inline-flex min-h-[42px] items-center rounded-lg border border-[#28426e] bg-[#101a2b] px-4 text-sm font-medium text-slate-100 hover:border-[#22d3ee]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22d3ee]"
                  >
                    Sign In
                  </button>
                )}

                <button
                  type="button"
                  onClick={onOpenCtf}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#22d3ee] px-5 text-sm font-semibold text-[#080e1b] hover:bg-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#080e1b]"
                >
                  <Flag className="h-4 w-4" />
                  <span>CTF Arena</span>
                </button>
              </div>
            </div>
          </div>

          {/* Transparent Local / Demo Persistence Notice */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-100">
            <span>
              <strong>Local Demo Persistence:</strong> Progress, XP, badges, and accounts are saved
              locally inside this browser. No external cloud database is connected.
            </span>
            {onOpenOnboarding && (
              <button
                type="button"
                onClick={onOpenOnboarding}
                className="font-semibold text-cyan-300 hover:text-cyan-200 underline underline-offset-2 cursor-pointer whitespace-nowrap"
              >
                Update Learning Preferences
              </button>
            )}
          </div>

          {/* Beginner Launchpad: Recommended Next Lesson + Verified 25+ Labs Row */}
          {(() => {
            const preferredTopic = user?.focusTrack ?? 'networking';
            const preferredCourse =
              courses.find((c) => c.topic === preferredTopic) ?? courses[0];
            const doneIds = progress.completedLessons[preferredCourse.id] ?? [];
            const nextLesson =
              preferredCourse.lessons.find((l) => !doneIds.includes(l.id)) ??
              preferredCourse.lessons[0];

            return (
              <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-cyan-500/30 bg-[#0b1424]/95 p-5">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                      Recommended Next Lesson
                    </p>
                    <h2
                      className="mt-1 text-lg font-bold text-white truncate"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {nextLesson.title}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {preferredCourse.title} · {nextLesson.duration} · +{XP_REWARDS.lesson} XP
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenLesson(preferredCourse, nextLesson)}
                    className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 text-xs font-bold text-[#040812] hover:brightness-110 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Continue Learning</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {(
                    [
                      { id: 'networking', label: 'Networking', count: '5 Labs' },
                      { id: 'linux', label: 'Linux', count: '5 Labs' },
                      { id: 'python', label: 'Python', count: '5 Labs' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onOpenRooms?.(item.id)}
                      className="rounded-xl border border-[#1d3356] bg-[#0b1424] px-3 py-3 text-left hover:border-cyan-400/60 transition-colors cursor-pointer"
                    >
                      <p className="text-[11px] font-semibold text-slate-400">{item.label}</p>
                      <p className="mt-0.5 text-sm font-bold text-cyan-300 tabular-nums">
                        {item.count}
                      </p>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => onOpenAcademy?.()}
                    className="rounded-xl border border-purple-400/40 bg-purple-500/12 px-3 py-3 text-left hover:border-purple-300 transition-colors cursor-pointer"
                  >
                    <p className="text-[11px] font-semibold text-purple-200">Web Security</p>
                    <p className="mt-0.5 text-sm font-bold text-white tabular-nums">
                      10+ Labs
                    </p>
                  </button>
                  <div className="col-span-2 sm:col-span-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#070f1f] px-3.5 py-2 text-[11px] text-slate-400 tabular-nums">
                    <span>
                      Rooms complete: <strong className="text-slate-100">{roomsCompleted}/{roomsTotal}</strong>
                    </span>
                    <span>
                      Web Academy labs: <strong className="text-cyan-300">{academyLabsCompleted}/{academyTotalLabs}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenAppSecLab?.()}
                      className="text-cyan-300 hover:text-cyan-200 transition-colors cursor-pointer underline-offset-2 hover:underline"
                    >
                      AppSec Defense Lab:{' '}
                      <strong className="text-emerald-300">
                        {(progress.completedAppSecChallenges ?? []).length}/{APPSEC_CHALLENGES.length}
                      </strong>
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* 2. Statistics Cards Row */}
          <dl className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
            {/* Total XP */}
            <div className="arena-card-interactive rounded-2xl border border-[#1e2f4d] bg-[#101a2b] p-5">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-xs font-medium text-slate-400">Total XP</dt>
                <Zap className="h-4 w-4 text-[#22d3ee]" />
              </div>
              <dd
                className="mt-2 text-3xl font-bold text-[#22d3ee]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {metrics.totalXp.toLocaleString()}
              </dd>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#1a2944]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-500 to-[#22d3ee] transition-transform duration-300 origin-left"
                  style={{ transform: `scaleX(${metrics.levelProgressPercent / 100})` }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-400">
                {metrics.levelInfo.nextXp
                  ? `${metrics.levelInfo.nextXp - metrics.totalXp} XP to Level ${metrics.levelInfo.level + 1} (${metrics.levelProgressPercent}%)`
                  : 'Maximum rank unlocked'}
              </p>
            </div>

            {/* Completed Lessons */}
            <div className="arena-card-interactive rounded-2xl border border-[#1e2f4d] bg-[#101a2b] p-5">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-xs font-medium text-slate-400">Completed Lessons</dt>
                <BookOpen className="h-4 w-4 text-[#22d3ee]" />
              </div>
              <dd
                className="mt-2 text-3xl font-bold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {metrics.completedLessonsCount}
                <span className="ml-1 text-base font-normal text-slate-400">
                  / {metrics.totalLessons}
                </span>
              </dd>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#1a2944]">
                <div
                  className="h-full rounded-full bg-[#22d3ee] transition-transform duration-300 origin-left"
                  style={{
                    transform: `scaleX(${
                      metrics.totalLessons > 0
                        ? metrics.completedLessonsCount / metrics.totalLessons
                        : 0
                    })`,
                  }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-400">
                {Math.max(0, metrics.totalLessons - metrics.completedLessonsCount)} lessons remaining
              </p>
            </div>

            {/* Completed Challenges */}
            <div className="arena-card-interactive rounded-2xl border border-[#1e2f4d] bg-[#101a2b] p-5">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-xs font-medium text-slate-400">Completed Challenges</dt>
                <Flag className="h-4 w-4 text-emerald-400" />
              </div>
              <dd
                className="mt-2 text-3xl font-bold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {metrics.completedChallengesTotal}
                <span className="ml-1 text-base font-normal text-slate-400">
                  / {metrics.totalChallengesCatalog}
                </span>
              </dd>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#1a2944]">
                <div
                  className="h-full rounded-full bg-emerald-400 transition-transform duration-300 origin-left"
                  style={{
                    transform: `scaleX(${
                      metrics.totalChallengesCatalog > 0
                        ? metrics.completedChallengesTotal / metrics.totalChallengesCatalog
                        : 0
                    })`,
                  }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-400">
                {metrics.solvedArenaCount} CTF Arena · {metrics.solvedPracticeCount} Practice ·{' '}
                {metrics.completedLabsCount} labs
              </p>
            </div>

            {/* Learning Hours */}
            <div className="arena-card-interactive rounded-2xl border border-[#1e2f4d] bg-[#101a2b] p-5">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-xs font-medium text-slate-400">Learning Hours</dt>
                <Clock className="h-4 w-4 text-[#22d3ee]" />
              </div>
              <dd
                className="mt-2 text-3xl font-bold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {learningTimeDisplay.primary}
              </dd>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#1a2944]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#22d3ee] to-emerald-400 transition-transform duration-300 origin-left"
                  style={{
                    transform: `scaleX(${Math.min(1, metrics.totalLearningMinutes / 600)})`,
                  }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-400">{learningTimeDisplay.subtitle}</p>
            </div>
          </dl>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 sm:px-8 py-10 space-y-12">
        {/* Growth Engagement Strip: Daily Challenge + Weekly Goals + Community/Viral Shortcuts */}
        {dailyChallengeSlot && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7">{dailyChallengeSlot}</div>
            <div className="lg:col-span-5 flex flex-col justify-between gap-4 rounded-2xl border border-[#1d3356] bg-[#0b1424] p-6">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                  Weekly Learning Goals
                </p>
                <h2
                  className="mt-1 text-lg font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Build a Daily Defense Habit
                </h2>
                <div className="mt-4 space-y-3 text-xs tabular-nums">
                  {[
                    {
                      label: 'Complete 3 lessons',
                      val: Math.min(3, metrics.completedLessonsCount),
                      target: 3,
                    },
                    {
                      label: 'Solve 3 daily challenges',
                      val: Math.min(3, weeklyDailySolved),
                      target: 3,
                    },
                    {
                      label: 'Finish 2 labs / rooms',
                      val: Math.min(2, roomsCompleted + academyLabsCompleted),
                      target: 2,
                    },
                  ].map((goal) => (
                    <div key={goal.label} className="space-y-1">
                      <div className="flex justify-between text-slate-300">
                        <span>{goal.label}</span>
                        <span className="font-bold text-cyan-300">
                          {goal.val} / {goal.target}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#162642] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            goal.val >= goal.target ? 'bg-emerald-400' : 'bg-cyan-400'
                          }`}
                          style={{ width: `${Math.round((goal.val / goal.target) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-white/[0.06] space-y-2.5">
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenSkills?.()}
                    className="rounded-xl border border-[#1d3356] bg-[#060b16] px-2 py-2.5 text-[11px] font-semibold text-cyan-200 hover:border-cyan-400/50 cursor-pointer"
                  >
                    Skill Tree
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenCommunity?.()}
                    className="rounded-xl border border-[#1d3356] bg-[#060b16] px-2 py-2.5 text-[11px] font-semibold text-emerald-200 hover:border-emerald-400/50 cursor-pointer"
                  >
                    Community
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenProfile?.()}
                    className="rounded-xl border border-[#1d3356] bg-[#060b16] px-2 py-2.5 text-[11px] font-semibold text-purple-200 hover:border-purple-400/50 cursor-pointer"
                  >
                    Certificates
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span>Referrals converted: <strong className="text-white">{referralCount}</strong></span>
                  <button
                    type="button"
                    onClick={() => onOpenPricing?.()}
                    className="font-semibold text-cyan-300 hover:text-cyan-200 cursor-pointer"
                  >
                    Free vs Pro →
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Visualizations Row: 7-Day Activity Chart + XP Source Breakdown */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 rounded-2xl border border-[#1e2f4d] bg-[#101a2b] p-6 flex flex-col">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2
                  className="text-lg font-semibold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  7-Day Learning Activity
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Select a day bar to inspect lessons, challenges, and terminal commands
                </p>
              </div>
              <span className="text-xs font-medium text-emerald-300 tabular-nums">
                {metrics.weeklySeries.filter((d) => d.active).length} / 7 active days
              </span>
            </div>

            {/* Interactive SVG-free responsive bar chart */}
            <div className="mt-6 grid grid-cols-7 gap-2.5 sm:gap-3 items-end h-36">
              {metrics.weeklySeries.map((day, idx) => {
                const heightPct = day.score > 0 ? Math.max(14, Math.round((day.score / metrics.maxWeeklyScore) * 100)) : 6;
                const isSelected = idx === selectedDayIndex;
                return (
                  <button
                    key={day.key}
                    type="button"
                    onClick={() => setSelectedDayIndex(idx)}
                    aria-label={`${day.shortDate}: ${day.lessons} lessons, ${day.challenges} challenges, ${day.terminalCommands} terminal commands`}
                    aria-pressed={isSelected}
                    className="group flex h-full flex-col items-center justify-end gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22d3ee] rounded-lg pb-1"
                  >
                    <div className="relative flex w-full flex-1 items-end justify-center">
                      <div
                        className={`w-full max-w-[38px] rounded-t-lg transition-all duration-300 ${
                          day.active
                            ? isSelected
                              ? 'bg-[#22d3ee] shadow-[0_0_20px_-4px_rgba(34,211,238,0.65)]'
                              : 'bg-[#22d3ee]/55 group-hover:bg-[#22d3ee]/85'
                            : isSelected
                              ? 'bg-[#2b426a]'
                              : 'bg-[#1a2944] group-hover:bg-[#253a5f]'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span
                      className={`text-xs tabular-nums ${
                        isSelected ? 'text-white font-semibold' : 'text-slate-400'
                      }`}
                    >
                      {day.weekday}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Selected day detail strip */}
            {selectedDay && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#1e2f4d] pt-4 text-xs text-slate-300 tabular-nums">
                <span className="font-semibold text-white">
                  {selectedDay.shortDate} ·{' '}
                  <span className={selectedDay.active ? 'text-emerald-400' : 'text-slate-400'}>
                    {selectedDay.active ? 'Active' : 'No activity'}
                  </span>
                </span>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-400">
                  <span>{selectedDay.lessons} lessons</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedDay.challenges} challenges</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedDay.terminalCommands} terminal cmds</span>
                </div>
              </div>
            )}
          </div>

          {/* XP Source Breakdown */}
          <div className="lg:col-span-5 rounded-2xl border border-[#1e2f4d] bg-[#101a2b] p-6 flex flex-col">
            <div className="flex items-baseline justify-between gap-2">
              <h2
                className="text-lg font-semibold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                XP Breakdown
              </h2>
              <span className="text-xs font-semibold text-[#22d3ee] tabular-nums">
                {metrics.totalXp} XP total
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Distribution across lessons, CTF rooms, labs, and missions
            </p>

            <div className="mt-6 space-y-4 flex-1 flex flex-col justify-center">
              {xpSources.map((source) => {
                const share =
                  metrics.totalXp > 0 ? Math.round((source.value / xpDenominator) * 100) : 0;
                return (
                  <div key={source.label}>
                    <div className="flex items-center justify-between text-xs tabular-nums mb-1.5">
                      <span className="text-slate-200 font-medium">{source.label}</span>
                      <span className="text-slate-400">
                        {source.value} XP · {share}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#1a2944]">
                      <div
                        className={`h-full rounded-full ${source.color} transition-transform duration-300 origin-left`}
                        style={{ transform: `scaleX(${share / 100})` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {metrics.totalXp === 0 && (
              <p className="mt-4 border-t border-[#1e2f4d] pt-3 text-xs text-slate-400">
                Complete your first lesson or capture a flag to start populating your XP breakdown.
              </p>
            )}
          </div>
        </section>

        {/* 3. Learning Progress (4 Learning Paths) */}
        <section>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-5">
            <div>
              <h2
                className="text-2xl font-semibold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Learning Progress
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                Pick up right where you left off across all four core tracks.
              </p>
            </div>

            {/* Interactive filter segmented control */}
            <div
              role="tablist"
              aria-label="Filter learning paths"
              className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#1e2f4d] bg-[#0b1322] p-1 self-start"
            >
              {(
                [
                  { id: 'all', label: 'All Paths' },
                  { id: 'in-progress', label: 'In Progress' },
                  { id: 'not-started', label: 'Not Started' },
                  { id: 'completed', label: 'Completed' },
                ] as { id: PathFilter; label: string }[]
              ).map((tab) => {
                const isActive = pathFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setPathFilter(tab.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22d3ee] ${
                      isActive
                        ? 'bg-[#22d3ee] text-[#080e1b] font-semibold'
                        : 'text-slate-300 hover:text-white hover:bg-[#101a2b]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {courseCards.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {courseCards.map(
                ({ course, completedCount, remainingCount, labDone, pct, nextLesson }) => {
                  const isComplete = pct === 100;
                  const handleContinue = () => {
                    if (nextLesson) {
                      onOpenLesson(course, nextLesson);
                    } else {
                      onOpenCourse(course);
                    }
                  };

                  return (
                    <article
                      key={course.id}
                      className={`arena-card-interactive flex flex-col rounded-2xl border p-6 bg-[#101a2b] ${
                        isComplete ? 'border-emerald-500/40' : 'border-[#1e2f4d]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-400 tabular-nums">
                            <span className="text-[#22d3ee] font-semibold">
                              Path {course.index}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{course.level}</span>
                            <span aria-hidden="true">·</span>
                            <span>{course.duration}</span>
                          </div>
                          <h3
                            className="mt-1.5 text-lg font-semibold text-white"
                            style={{ fontFamily: 'var(--font-display)' }}
                          >
                            <button
                              type="button"
                              onClick={() => onOpenCourse(course)}
                              className="text-left hover:text-cyan-200 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22d3ee] rounded"
                            >
                              {course.title}
                            </button>
                          </h3>
                        </div>
                        <span
                          className={`text-sm font-bold tabular-nums shrink-0 ${
                            isComplete ? 'text-emerald-400' : 'text-[#22d3ee]'
                          }`}
                        >
                          {pct}%
                        </span>
                      </div>

                      <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#1a2944]">
                        <div
                          className={`h-full rounded-full transition-transform duration-300 origin-left ${
                            isComplete
                              ? 'bg-emerald-400'
                              : 'bg-gradient-to-r from-blue-500 to-[#22d3ee]'
                          }`}
                          style={{ transform: `scaleX(${pct / 100})` }}
                        />
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 tabular-nums">
                        <span>
                          {completedCount} completed · {remainingCount} remaining
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            labDone ? 'text-emerald-400' : 'text-slate-400'
                          }`}
                        >
                          {labDone && <CheckCircle2 className="h-3.5 w-3.5" />}
                          <span>{labDone ? 'Lab solved' : 'Lab pending'}</span>
                        </span>
                      </div>

                      {nextLesson && (
                        <p className="mt-3 text-xs text-slate-300 truncate">
                          Next: <span className="text-white font-medium">{nextLesson.title}</span>
                        </p>
                      )}

                      <div className="mt-auto pt-5 flex items-center justify-between gap-3 border-t border-[#1e2f4d]">
                        <button
                          type="button"
                          onClick={() => onOpenCourse(course)}
                          className="text-xs font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22d3ee] rounded"
                        >
                          Course overview
                        </button>
                        <button
                          type="button"
                          onClick={handleContinue}
                          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22d3ee] ${
                            isComplete
                              ? 'border border-emerald-500/45 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                              : completedCount > 0
                                ? 'bg-[#22d3ee] text-[#080e1b] hover:bg-cyan-300'
                                : 'border border-[#28426e] bg-[#080e1b] text-slate-100 hover:border-[#22d3ee]/60 hover:text-white'
                          }`}
                        >
                          <span>
                            {isComplete
                              ? 'Review Path'
                              : completedCount > 0
                                ? 'Continue Learning'
                                : 'Start Path'}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </article>
                  );
                },
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-[#1e2f4d] bg-[#101a2b] px-6 py-12 text-center">
              <p className="text-base font-medium text-white">No learning paths match this filter.</p>
              <p className="mt-1.5 text-sm text-slate-400">
                Switch back to All Paths to explore every CyberArena track.
              </p>
              <button
                type="button"
                onClick={() => setPathFilter('all')}
                className="mt-5 rounded-lg bg-[#22d3ee] px-4 py-2 text-xs font-semibold text-[#080e1b] hover:bg-cyan-300 transition-colors cursor-pointer"
              >
                Show All Paths
              </button>
            </div>
          )}
        </section>

        {/* 6. Daily Missions & 5. Achievements */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Daily Missions */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <h2
                className="text-2xl font-semibold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Daily Missions
              </h2>
              <span className="text-xs text-slate-400 tabular-nums">
                {completedMissionsCount} / {metrics.enhancedMissions.length} completed
              </span>
            </div>

            <div className="space-y-3">
              {metrics.enhancedMissions.map((mission) => {
                const pct = Math.min(100, Math.round((mission.current / mission.target) * 100));
                const quickAction =
                  mission.id === 'daily-lesson'
                    ? { label: 'Open Courses', handler: onOpenCourses }
                    : mission.id === 'daily-challenge'
                      ? { label: 'Open CTF', handler: onOpenCtf }
                      : mission.id === 'daily-terminal'
                        ? { label: 'Terminal', handler: onOpenPractice }
                        : { label: 'Earn XP', handler: onOpenCourses };

                return (
                  <div
                    key={mission.id}
                    className={`rounded-2xl border p-5 transition-colors bg-[#101a2b] ${
                      mission.claimed
                        ? 'border-emerald-500/40'
                        : mission.completed
                          ? 'border-[#22d3ee]/50'
                          : 'border-[#1e2f4d]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-400 tabular-nums">
                          <span className="font-semibold text-[#22d3ee]">+{mission.xp} XP</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {mission.current} / {mission.target}
                          </span>
                          {mission.claimed && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-emerald-400 font-medium">Completed</span>
                            </>
                          )}
                        </div>
                        <p className="mt-1 text-sm font-semibold text-white">{mission.title}</p>
                        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#1a2944]">
                          <div
                            className={`h-full rounded-full transition-transform duration-300 origin-left ${
                              mission.claimed || mission.completed
                                ? 'bg-emerald-400'
                                : 'bg-[#22d3ee]'
                            }`}
                            style={{ transform: `scaleX(${pct / 100})` }}
                          />
                        </div>
                      </div>

                      {mission.claimed ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 shrink-0 whitespace-nowrap">
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Claimed</span>
                        </span>
                      ) : mission.completed ? (
                        <button
                          type="button"
                          onClick={() => onClaimMission(mission.id, mission.title, mission.xp)}
                          className="rounded-lg bg-emerald-400 px-3.5 py-2 text-xs font-semibold text-[#080e1b] hover:bg-emerald-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                        >
                          Claim +{mission.xp}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={quickAction.handler}
                          className="rounded-lg border border-[#28426e] bg-[#080e1b] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-[#22d3ee]/60 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22d3ee]"
                        >
                          {quickAction.label}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Achievements */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <h2
                className="text-2xl font-semibold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Achievements
              </h2>
              <span className="text-xs text-slate-400 tabular-nums">
                {unlockedBadgesCount} / {metrics.enhancedBadges.length} unlocked
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {metrics.enhancedBadges.map((badge) => (
                <div
                  key={badge.id}
                  className={`rounded-2xl border p-4 transition-colors ${
                    badge.unlocked
                      ? 'border-emerald-500/45 bg-[#101a2b]'
                      : 'border-[#1e2f4d] bg-[#101a2b]/65'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-white">{badge.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">
                        {badge.description}
                      </p>
                    </div>
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                        badge.unlocked
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                          : 'border-[#1e2f4d] bg-[#080e1b] text-slate-500'
                      }`}
                    >
                      {badge.unlocked ? (
                        <Award className="h-4 w-4" />
                      ) : (
                        <Lock className="h-4 w-4" />
                      )}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-[11px] tabular-nums">
                    <span
                      className={
                        badge.unlocked ? 'text-emerald-400 font-semibold' : 'text-slate-400'
                      }
                    >
                      {badge.unlocked ? 'Unlocked' : badge.progressLabel}
                    </span>
                    <span className="text-slate-400">{badge.progressPercent}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#1a2944]">
                    <div
                      className={`h-full rounded-full transition-transform duration-300 origin-left ${
                        badge.unlocked ? 'bg-emerald-400' : 'bg-[#22d3ee]/50'
                      }`}
                      style={{ transform: `scaleX(${badge.progressPercent / 100})` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Recent Activity & 7. Leaderboard */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Recent Activity */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2
                className="text-2xl font-semibold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Recent Activity
              </h2>

              <div
                role="tablist"
                aria-label="Filter recent activity"
                className="inline-flex items-center gap-1 rounded-lg border border-[#1e2f4d] bg-[#0b1322] p-1"
              >
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'lesson', label: 'Lessons' },
                    { id: 'challenge', label: 'Challenges' },
                    { id: 'mission', label: 'Missions' },
                  ] as { id: ActivityFilter; label: string }[]
                ).map((tab) => {
                  const isActive = activityFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActivityFilter(tab.id)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22d3ee] ${
                        isActive
                          ? 'bg-[#22d3ee] text-[#080e1b] font-semibold'
                          : 'text-slate-300 hover:text-white hover:bg-[#101a2b]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-[#1e2f4d] bg-[#101a2b] overflow-hidden">
              {filteredActivity.length > 0 ? (
                <ul className="divide-y divide-[#1e2f4d]">
                  {filteredActivity.slice(0, 8).map((item) => {
                    const Icon = getActivityIcon(item.category);
                    const isChallenge =
                      item.category === 'challenge' ||
                      item.category === 'lab' ||
                      item.category === 'terminal';
                    return (
                      <li
                        key={item.id}
                        className="flex items-start gap-3 px-5 py-3.5 hover:bg-[#142238] transition-colors"
                      >
                        <span
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                            isChallenge
                              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-400'
                              : 'border-[#22d3ee]/30 bg-[#22d3ee]/10 text-[#22d3ee]'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-slate-100 leading-snug">{item.label}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-slate-400 tabular-nums">
                            <span>{item.source ?? getActivityCategoryLabel(item.category)}</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatActivityTime(item.timestamp)}</span>
                          </div>
                        </div>
                        <span className="text-xs font-semibold text-emerald-400 tabular-nums shrink-0 whitespace-nowrap mt-0.5">
                          +{item.xpDelta} XP
                        </span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="px-6 py-12 text-center">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-[#1e2f4d] bg-[#080e1b] text-[#22d3ee]">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <p className="mt-4 text-sm font-semibold text-white">
                    {metrics.activityFeed.length === 0
                      ? 'No learning activity yet'
                      : 'No matching activity in this filter'}
                  </p>
                  <p className="mt-1.5 text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
                    {metrics.activityFeed.length === 0
                      ? 'Complete a guided lesson, solve a lab, or capture a CTF flag to record your progress here.'
                      : 'Try selecting All to view your full recent history.'}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                    {metrics.activityFeed.length === 0 ? (
                      <>
                        <button
                          type="button"
                          onClick={onOpenCourses}
                          className="rounded-lg bg-[#22d3ee] px-4 py-2 text-xs font-semibold text-[#080e1b] hover:bg-cyan-300 transition-colors cursor-pointer"
                        >
                          Browse Courses
                        </button>
                        <button
                          type="button"
                          onClick={onOpenCtf}
                          className="rounded-lg border border-[#28426e] bg-[#080e1b] px-4 py-2 text-xs font-medium text-slate-200 hover:border-[#22d3ee]/60 transition-colors cursor-pointer"
                        >
                          Open CTF Arena
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActivityFilter('all')}
                        className="rounded-lg bg-[#22d3ee] px-4 py-2 text-xs font-semibold text-[#080e1b] hover:bg-cyan-300 transition-colors cursor-pointer"
                      >
                        Show All Activity
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Leaderboard */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2
                  className="text-2xl font-semibold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Leaderboard
                </h2>
              </div>

              <div
                role="tablist"
                aria-label="Sort leaderboard"
                className="inline-flex items-center gap-1 rounded-lg border border-[#1e2f4d] bg-[#0b1322] p-1"
              >
                {(
                  [
                    { id: 'xp', label: 'By XP' },
                    { id: 'solved', label: 'By Challenges' },
                  ] as { id: LeaderboardSort; label: string }[]
                ).map((tab) => {
                  const isActive = leaderboardSort === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setLeaderboardSort(tab.id)}
                      className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22d3ee] ${
                        isActive
                          ? 'bg-[#22d3ee] text-[#080e1b] font-semibold'
                          : 'text-slate-300 hover:text-white hover:bg-[#101a2b]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-[#1e2f4d] bg-[#101a2b] overflow-hidden">
              <div className="flex items-center justify-between border-b border-[#1e2f4d] px-5 py-3 text-xs text-slate-400">
                <span>Demo student rankings · your rank updates live</span>
                <span className="font-semibold text-[#22d3ee] tabular-nums">
                  Your rank: #{currentRank}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#1e2f4d] text-xs text-slate-400">
                    <tr>
                      <th className="py-2.5 pl-5 pr-2 font-medium w-12">#</th>
                      <th className="py-2.5 px-2 font-medium">Student</th>
                      <th className="py-2.5 px-2 font-medium text-right hidden sm:table-cell">
                        Solved
                      </th>
                      <th className="py-2.5 px-2 font-medium text-right hidden sm:table-cell">
                        Streak
                      </th>
                      <th className="py-2.5 pl-2 pr-5 font-medium text-right">XP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1e2f4d] tabular-nums">
                    {leaderboard.map((entry) => (
                      <tr
                        key={entry.id}
                        className={
                          entry.isCurrentUser
                            ? 'bg-[#22d3ee]/10'
                            : 'hover:bg-[#142238] transition-colors'
                        }
                      >
                        <td className="py-3 pl-5 pr-2 font-semibold">
                          <span
                            className={
                              entry.rank === 1
                                ? 'text-amber-300'
                                : entry.rank <= 3
                                  ? 'text-[#22d3ee]'
                                  : 'text-slate-400'
                            }
                          >
                            {entry.rank}
                          </span>
                        </td>
                        <td className="py-3 px-2 min-w-0">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`font-semibold truncate ${
                                entry.isCurrentUser ? 'text-[#22d3ee]' : 'text-white'
                              }`}
                            >
                              {entry.name}
                              {entry.isCurrentUser ? ' (You)' : ''}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 truncate">
                            @{entry.handle} · {entry.specialty}
                          </p>
                        </td>
                        <td className="py-3 px-2 text-right text-slate-300 hidden sm:table-cell">
                          {entry.solvedCount}
                        </td>
                        <td className="py-3 px-2 text-right text-slate-300 hidden sm:table-cell">
                          {entry.streakDays}d
                        </td>
                        <td
                          className={`py-3 pl-2 pr-5 text-right font-semibold whitespace-nowrap ${
                            entry.isCurrentUser ? 'text-[#22d3ee]' : 'text-white'
                          }`}
                        >
                          {entry.xp.toLocaleString()} XP
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
