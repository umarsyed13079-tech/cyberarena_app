import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { CoursesSection } from './components/CoursesSection';
import { FeaturesSection } from './components/FeaturesSection';
import { AboutSection } from './components/AboutSection';
import { DailyChallengeCard } from './components/growth/DailyChallengeCard';

const HomeShowcaseSections = lazy(() =>
  import('./components/HomeShowcaseSections').then((m) => ({ default: m.HomeShowcaseSections })),
);
const DemoChallengeSection = lazy(() =>
  import('./components/DemoChallengeSection').then((m) => ({ default: m.DemoChallengeSection })),
);
const WelcomeExperience = lazy(() =>
  import('./components/WelcomeExperience').then((m) => ({ default: m.WelcomeExperience })),
);
const CourseModal = lazy(() =>
  import('./components/CourseModal').then((m) => ({ default: m.CourseModal })),
);
const LoginModal = lazy(() =>
  import('./components/LoginModal').then((m) => ({ default: m.LoginModal })),
);
const ProfileSettingsModal = lazy(() =>
  import('./components/ProfileSettingsModal').then((m) => ({ default: m.ProfileSettingsModal })),
);

const CoursesPage = lazy(() =>
  import('./components/CoursesPage').then((m) => ({ default: m.CoursesPage })),
);
const CourseDetailPage = lazy(() =>
  import('./components/CourseDetailPage').then((m) => ({ default: m.CourseDetailPage })),
);
const LessonPage = lazy(() =>
  import('./components/LessonPage').then((m) => ({ default: m.LessonPage })),
);
const PracticePage = lazy(() =>
  import('./components/PracticePage').then((m) => ({ default: m.PracticePage })),
);
const CtfArenaPage = lazy(() =>
  import('./components/CtfArenaPage').then((m) => ({ default: m.CtfArenaPage })),
);
const DashboardPage = lazy(() =>
  import('./components/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const LoginPage = lazy(() =>
  import('./components/LoginPage').then((m) => ({ default: m.LoginPage })),
);
const LearnEntrancePage = lazy(() =>
  import('./components/LearnEntrancePage').then((m) => ({ default: m.LearnEntrancePage })),
);
const LearningPathsPage = lazy(() =>
  import('./components/LearningPathsPage').then((m) => ({ default: m.LearningPathsPage })),
);
const RoomsCatalogPage = lazy(() =>
  import('./components/RoomsCatalogPage').then((m) => ({ default: m.RoomsCatalogPage })),
);
const RoomWorkspacePage = lazy(() =>
  import('./components/RoomWorkspacePage').then((m) => ({ default: m.RoomWorkspacePage })),
);
const WebSecurityAcademyPage = lazy(() =>
  import('./components/WebSecurityAcademyPage').then((m) => ({ default: m.WebSecurityAcademyPage })),
);
const CommunityHubPage = lazy(() =>
  import('./components/growth/CommunityHubPage').then((m) => ({ default: m.CommunityHubPage })),
);
const SkillTreePage = lazy(() =>
  import('./components/growth/SkillTreePage').then((m) => ({ default: m.SkillTreePage })),
);
const PricingPage = lazy(() =>
  import('./components/growth/PricingPage').then((m) => ({ default: m.PricingPage })),
);
const PublicProfilePage = lazy(() =>
  import('./components/growth/PublicProfilePage').then((m) => ({ default: m.PublicProfilePage })),
);
const GuidesPage = lazy(() =>
  import('./components/growth/GuidesPage').then((m) => ({ default: m.GuidesPage })),
);
const GrowthAnalyticsPage = lazy(() =>
  import('./components/growth/GrowthAnalyticsPage').then((m) => ({ default: m.GrowthAnalyticsPage })),
);
const AppSecDefenseLabPage = lazy(() =>
  import('./components/AppSecDefenseLabPage').then((m) => ({ default: m.AppSecDefenseLabPage })),
);
import { AchievementToast } from './components/growth/AchievementToast';
import { hasSeenWelcome, markWelcomeSeen } from './utils/welcomePrefs';
import { Footer } from './components/Footer';
import { COURSES } from './data/courses';
import { getLevelForXp } from './data/arenaData';
import { getRoomBySlug, type RoomPathId } from './data/roomsData';
import { useCyberArenaState, type RegisterPayload } from './hooks/useCyberArenaState';
import { useRoomsState } from './hooks/useRoomsState';
import { useTrainingWorldState } from './hooks/useTrainingWorldState';
import { useAcademyState } from './hooks/useAcademyState';
import { useGrowthState } from './hooks/useGrowthState';
import { useRouteMeta } from './hooks/useRouteMeta';
import {
  DEFAULT_CTF_ARENA_STATE,
  getCtfArenaStorageKey,
  readCtfArenaState,
} from './data/ctfArenaData';
import {
  downloadProgressBackup,
  validateAndParseProgressBackup,
} from './utils/progressBackup';
import {
  getOrCreateVisitorContext,
  trackAnalyticsEvent,
  trackPageView,
} from './utils/analytics';
import { AnalyticsConsentBanner } from './components/AnalyticsConsentBanner';
import {
  capturePostHogPageView,
  captureProductEvent,
  getAnalyticsConsent,
  identifyPostHogUser,
  isPostHogConfigured,
  schedulePostHogInit,
  setAnalyticsConsent,
  shouldPromptForAnalyticsConsent,
  type AnalyticsConsentStatus,
} from './utils/posthog';
import type { Course, CourseLesson, RouteState } from './types';

function getCleanedLocationPath(): string {
  if (typeof window === 'undefined') {
    return '/';
  }
  const rawHash = window.location.hash.replace(/^#/, '');
  const pathCandidate = rawHash.startsWith('/') && rawHash.length > 1 ? rawHash : window.location.pathname;
  return pathCandidate.replace(/\/+$/, '') || '/';
}

// CyberArena Campus is postponed for the initial public launch (source & migrations kept intact on disk).
function isPostponedCampusPath(cleanedPath: string): boolean {
  return (
    cleanedPath === '/campus' ||
    cleanedPath.startsWith('/campus/') ||
    cleanedPath === '/admin/campus'
  );
}

function parseRouteFromLocation(): RouteState {
  if (typeof window === 'undefined') {
    return { view: 'home' };
  }

  const cleaned = getCleanedLocationPath();

  if (cleaned === '/login') return { view: 'login' };
  if (cleaned === '/welcome') return { view: 'welcome' };
  if (cleaned === '/learn/paths') return { view: 'learn-paths' };
  if (cleaned === '/learn') return { view: 'learn' };
  if (cleaned === '/rooms') return { view: 'rooms' };
  const roomMatch = cleaned.match(/^\/rooms\/([^/]+)$/);
  if (roomMatch) {
    const matchedRoom = getRoomBySlug(roomMatch[1]);
    if (matchedRoom) {
      return { view: 'room-detail', roomSlug: matchedRoom.slug };
    }
    return { view: 'rooms' };
  }
  if (cleaned === '/ctf') return { view: 'ctf' };
  if (cleaned === '/academy' || cleaned === '/web-academy') return { view: 'academy' };
  if (cleaned === '/community') return { view: 'community' };
  if (cleaned === '/skills') return { view: 'skills' };
  if (cleaned === '/pricing') return { view: 'pricing' };
  if (cleaned === '/guides') return { view: 'guides' };
  if (cleaned === '/profile') return { view: 'profile' };
  const profileMatch = cleaned.match(/^\/u\/([^/]+)$/);
  if (profileMatch) {
    return { view: 'profile', profileUsername: decodeURIComponent(profileMatch[1]) };
  }
  if (cleaned === '/admin/analytics' || cleaned === '/analytics') return { view: 'analytics' };
  if (cleaned === '/appsec-lab') return { view: 'appsec-lab' };
  if (isPostponedCampusPath(cleaned)) return { view: 'home' };
  if (cleaned === '/practice') return { view: 'practice' };
  if (cleaned === '/dashboard') return { view: 'dashboard' };
  if (cleaned === '/courses') return { view: 'courses' };

  const match = cleaned.match(/^\/courses\/([^/]+)(?:\/([^/]+))?$/);
  if (match) {
    const courseSlug = match[1];
    const lessonSlug = match[2];
    const course = COURSES.find((item) => item.slug === courseSlug);
    if (!course) {
      return { view: 'courses' };
    }
    if (lessonSlug) {
      const lesson = course.lessons.find((item) => item.slug === lessonSlug);
      if (lesson) {
        return { view: 'lesson', courseSlug: course.slug, lessonSlug: lesson.slug };
      }
      return { view: 'course-detail', courseSlug: course.slug };
    }
    return { view: 'course-detail', courseSlug: course.slug };
  }

  return { view: 'home' };
}

function routeToPath(route: RouteState): string {
  if (route.view === 'login') return '/login';
  if (route.view === 'welcome') return '/welcome';
  if (route.view === 'learn') return '/learn';
  if (route.view === 'learn-paths') return '/learn/paths';
  if (route.view === 'rooms') return '/rooms';
  if (route.view === 'room-detail' && route.roomSlug) {
    return `/rooms/${route.roomSlug}`;
  }
  if (route.view === 'ctf') return '/ctf';
  if (route.view === 'academy') return '/academy';
  if (route.view === 'community') return '/community';
  if (route.view === 'skills') return '/skills';
  if (route.view === 'pricing') return '/pricing';
  if (route.view === 'guides') return '/guides';
  if (route.view === 'profile') {
    return route.profileUsername ? `/u/${encodeURIComponent(route.profileUsername)}` : '/profile';
  }
  if (route.view === 'analytics') return '/admin/analytics';
  if (route.view === 'appsec-lab') return '/appsec-lab';
  if (route.view === 'practice') return '/practice';
  if (route.view === 'dashboard') return '/dashboard';
  if (route.view === 'courses') return '/courses';
  if (route.view === 'course-detail' && route.courseSlug) {
    return `/courses/${route.courseSlug}`;
  }
  if (route.view === 'lesson' && route.courseSlug && route.lessonSlug) {
    return `/courses/${route.courseSlug}/${route.lessonSlug}`;
  }
  return '/';
}

function activeNavFromRoute(route: RouteState): string {
  if (route.view === 'welcome') return 'home';
  if (route.view === 'learn') return 'learn';
  if (route.view === 'learn-paths') return 'learn-paths';
  if (route.view === 'rooms' || route.view === 'room-detail') return 'rooms';
  if (route.view === 'ctf') return 'ctf';
  if (route.view === 'academy') return 'academy';
  if (route.view === 'community') return 'community';
  if (route.view === 'skills') return 'learn-paths';
  if (route.view === 'guides') return 'learn-paths';
  if (route.view === 'pricing') return 'home';
  if (route.view === 'profile') return 'dashboard';
  if (route.view === 'analytics') return 'dashboard';
  if (route.view === 'appsec-lab') return 'ctf';
  if (route.view === 'practice') return 'ctf';
  if (route.view === 'dashboard') return 'dashboard';
  if (route.view === 'courses' || route.view === 'course-detail' || route.view === 'lesson') {
    return 'learn-paths';
  }
  return 'home';
}

export default function App() {
  const {
    progress,
    user,
    hasGuestProgress,
    localAccountsCount,
    isSupabaseMode,
    supabaseConfigError,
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
  } = useCyberArenaState();

  const {
    roomsState,
    roomsDerived,
    toggleTaskCompleted,
    markQuestionSolved,
    revealHint,
    resetRoomProgress,
  } = useRoomsState(user);

  const academy = useAcademyState(user);
  const growth = useGrowthState(user);

  const [route, setRoute] = useState<RouteState>(parseRouteFromLocation);
  const [analyticsConsent, setAnalyticsConsentState] = useState<AnalyticsConsentStatus>(() =>
    getAnalyticsConsent(),
  );
  const [consentBannerOpen, setConsentBannerOpen] = useState<boolean>(() =>
    shouldPromptForAnalyticsConsent(),
  );
  const lastTrackedRoutePathRef = useRef<string | null>(null);
  const isAuthenticated = Boolean(user && !user.isDemo);
  useRouteMeta(route);

  useEffect(() => {
    if (analyticsConsent === 'granted') {
      schedulePostHogInit();
    }
  }, [analyticsConsent]);

  useEffect(() => {
    if (user && !user.isDemo && user.id && analyticsConsent === 'granted') {
      identifyPostHogUser(user.id, {
        focusTrack: user.focusTrack,
        isReturning: getOrCreateVisitorContext().isReturning,
      });
    }
  }, [user, analyticsConsent]);

  useEffect(() => {
    const path = routeToPath(route);
    if (lastTrackedRoutePathRef.current === path) return;
    lastTrackedRoutePathRef.current = path;

    const isReturning = getOrCreateVisitorContext().isReturning;

    trackPageView(path, {
      actor: user?.username ?? 'anonymous',
      isAuthenticated,
    });
    capturePostHogPageView(path, {
      view: route.view,
      is_authenticated: isAuthenticated,
      is_returning: isReturning,
    });

    if (route.view === 'lesson' && route.courseSlug && route.lessonSlug) {
      trackAnalyticsEvent('lesson_start', {
        actor: user?.username ?? 'anonymous',
        isAuthenticated,
        meta: { course_id: route.courseSlug, lesson_id: route.lessonSlug },
      });
    } else if (route.view === 'learn-paths' || route.view === 'courses') {
      captureProductEvent(
        'learning_path_opened',
        {
          event_category: 'learning',
          learning_path_id: 'catalog',
          view: route.view,
        },
        { dedupKey: `learning_path_opened:${route.view}`, dedupWindowMs: 10_000 },
      );
    } else if (route.view === 'course-detail' && route.courseSlug) {
      captureProductEvent(
        'learning_path_opened',
        {
          event_category: 'learning',
          learning_path_id: route.courseSlug,
          view: route.view,
        },
        { dedupKey: `learning_path_opened:${route.courseSlug}`, dedupWindowMs: 10_000 },
      );
    } else if (route.view === 'room-detail' && route.roomSlug) {
      const matchedRoom = getRoomBySlug(route.roomSlug);
      captureProductEvent(
        'room_started',
        {
          event_category: 'rooms',
          room_id: matchedRoom?.id ?? route.roomSlug,
          room_slug: route.roomSlug,
          learning_path_id: matchedRoom?.pathId,
        },
        { oncePerSessionKey: route.roomSlug },
      );
    } else if (route.view === 'practice') {
      captureProductEvent(
        'practice_lab_started',
        {
          event_category: 'practice',
          lab_id: 'terminal_sandbox',
        },
        { oncePerSessionKey: 'terminal_sandbox' },
      );
    } else if (route.view === 'academy') {
      captureProductEvent(
        'academy_opened',
        { event_category: 'academy' },
        { dedupKey: 'academy_opened', dedupWindowMs: 10_000 },
      );
    } else if (route.view === 'appsec-lab') {
      captureProductEvent(
        'appsec_lab_opened',
        { event_category: 'appsec' },
        { dedupKey: 'appsec_lab_opened', dedupWindowMs: 10_000 },
      );
    } else if (route.view === 'community') {
      captureProductEvent(
        'community_opened',
        { event_category: 'community' },
        { dedupKey: 'community_opened', dedupWindowMs: 10_000 },
      );
    } else if (route.view === 'dashboard') {
      captureProductEvent(
        'dashboard_opened',
        { event_category: 'dashboard', is_authenticated: isAuthenticated },
        { dedupKey: 'dashboard_opened', dedupWindowMs: 10_000 },
      );
    }
  }, [route, user?.username, isAuthenticated]);

  const handleAcceptAnalytics = useCallback(() => {
    setAnalyticsConsent('granted', { immediate: true });
    setAnalyticsConsentState('granted');
    setConsentBannerOpen(false);
    if (user && !user.isDemo && user.id) {
      identifyPostHogUser(user.id, {
        focusTrack: user.focusTrack,
        isReturning: getOrCreateVisitorContext().isReturning,
      });
    }
    capturePostHogPageView(routeToPath(route), {
      view: route.view,
      is_authenticated: isAuthenticated,
      is_returning: getOrCreateVisitorContext().isReturning,
    });
  }, [user, route, isAuthenticated]);

  const handleDeclineAnalytics = useCallback(() => {
    setAnalyticsConsent('denied');
    setAnalyticsConsentState('denied');
    setConsentBannerOpen(false);
  }, []);
  const [activeSection, setActiveSection] = useState<string>(() =>
    activeNavFromRoute(parseRouteFromLocation()),
  );
  const [pendingScrollTarget, setPendingScrollTarget] = useState<string | null>(null);
  const [selectedLabCourse, setSelectedLabCourse] = useState<Course | null>(null);
  const [modalTab, setModalTab] = useState<'curriculum' | 'lab'>('lab');
  const [loginOpen, setLoginOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [roomsPathFilter, setRoomsPathFilter] = useState<'all' | RoomPathId>('all');
  const [initialCommandZone, setInitialCommandZone] = useState<RoomPathId | null>(null);
  const [showFirstVisitWelcome, setShowFirstVisitWelcome] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return !hasSeenWelcome() && parseRouteFromLocation().view === 'home' && !user;
  });

  const baseCombinedXp = derived.totalXp + roomsDerived.totalRoomsXp;
  const {
    trainingWorldState,
    trainingWorldXp,
    unlockedZonesCount,
    worldBadges,
    isZoneUnlocked,
    completeZoneDrill,
    unlockZoneEarly,
    unlockAllZones,
    recordVisitedZone,
  } = useTrainingWorldState(user, roomsDerived.completedRoomsCount, baseCombinedXp);

  const combinedTotalXp =
    baseCombinedXp + trainingWorldXp + academy.derived.totalAcademyXp + growth.totalGrowthXp;
  const combinedLevelInfo = useMemo(() => getLevelForXp(combinedTotalXp), [combinedTotalXp]);

  const handleRegisterWithGrowth = useCallback(
    async (payload: RegisterPayload) => {
      const result = await registerAccount(payload);
      if (result.ok) {
        growth.logEvent('registration', payload.username);
        growth.attributeReferralOnSignup(payload.username);
        captureProductEvent(
          'user_signed_up',
          {
            event_category: 'auth',
            learning_path_id: payload.focusTrack,
            is_cloud: isSupabaseMode,
            requires_email_confirmation: Boolean(result.requiresEmailConfirmation),
          },
          { dedupKey: 'user_signed_up', dedupWindowMs: 5_000 },
        );
        growth.pushToast({
          title: result.requiresEmailConfirmation
            ? 'Confirm Your Email'
            : 'Welcome to CyberArena!',
          detail: result.requiresEmailConfirmation
            ? 'Open the confirmation link in your inbox to activate your cloud account.'
            : isSupabaseMode
              ? 'Cloud account ready. Your progress now syncs with Supabase.'
              : 'Profile saved locally. Let’s build your learning roadmap.',
          tone: 'cyan',
        });
      }
      return result;
    },
    [registerAccount, growth, isSupabaseMode],
  );

  const handleToggleLessonTracked = useCallback(
    (courseId: string, lessonId: string) => {
      const alreadyCompleted = (progress.completedLessons[courseId] ?? []).includes(lessonId);
      if (!alreadyCompleted) {
        trackAnalyticsEvent('lesson_complete', {
          actor: user?.username ?? 'anonymous',
          isAuthenticated: Boolean(user && !user.isDemo),
          meta: { course_id: courseId, lesson_id: lessonId },
        });
      }
      if (derived.completedLessonsCount === 0) {
        growth.logEvent('first_lesson', user?.username ?? 'guest', lessonId);
        growth.pushToast({
          title: 'First Lesson Complete!',
          detail: 'Great start! Keep going to unlock your first lab badge.',
          xpBadge: '+40 XP',
          tone: 'emerald',
        });
      }
      toggleLesson(courseId, lessonId);
    },
    [derived.completedLessonsCount, growth, progress.completedLessons, toggleLesson, user],
  );

  const handleMarkLabTracked = useCallback(
    (courseId: string, submittedAnswer?: string) => {
      if (!progress.completedLabs.includes(courseId)) {
        trackAnalyticsEvent('course_lab_complete', {
          actor: user?.username ?? 'anonymous',
          isAuthenticated: Boolean(user && !user.isDemo),
          meta: { course_id: courseId },
        });
        captureProductEvent(
          'practice_lab_completed',
          {
            event_category: 'practice',
            lab_id: courseId,
            learning_path_id: courseId,
          },
          { oncePerSessionKey: courseId },
        );
      }
      if (progress.completedLabs.length === 0) {
        growth.logEvent('first_lab', user?.username ?? 'guest', courseId);
        growth.pushToast({
          title: 'First Lab Mission Cleared!',
          detail: 'You earned your starter hands-on lab badge.',
          xpBadge: '+120 XP',
          tone: 'emerald',
        });
      }
      markLabCompleted(courseId, submittedAnswer);
    },
    [growth, markLabCompleted, progress.completedLabs, user],
  );

  const skillSnapshot = useMemo(() => {
    const courseLessons: Record<string, number> = {};
    const courseTotals: Record<string, number> = {};
    for (const course of COURSES) {
      courseLessons[course.id] = progress.completedLessons[course.id]?.length ?? 0;
      courseTotals[course.id] = course.lessons.length;
    }
    return {
      courseLessons,
      courseTotals,
      completedLabs: progress.completedLabs,
      roomsCompleted: roomsDerived.completedRoomsCount,
      roomsByPath: {
        networking: roomsDerived.getPathProgress('networking').completedRooms,
        linux: roomsDerived.getPathProgress('linux').completedRooms,
        python: roomsDerived.getPathProgress('python').completedRooms,
        'web-security': roomsDerived.getPathProgress('web-security').completedRooms,
      },
      academyLabsCompleted: academy.state.completedLabIds.length,
      ctfSolvedCount: progress.solvedChallenges.length,
      terminalMissionsCompleted: progress.completedTerminalMissions.length,
      dailyChallengesCompleted: growth.weeklyGoalStats.totalDailyChallenges,
    };
  }, [academy.state.completedLabIds.length, growth.weeklyGoalStats.totalDailyChallenges, progress, roomsDerived]);

  const totalLessons = useMemo(
    () => COURSES.reduce((sum, course) => sum + course.lessons.length, 0),
    [],
  );

  const activeCourse = useMemo(
    () =>
      route.courseSlug
        ? COURSES.find((course) => course.slug === route.courseSlug) ?? null
        : null,
    [route.courseSlug],
  );

  const activeLesson = useMemo(() => {
    if (!activeCourse || !route.lessonSlug) return null;
    return activeCourse.lessons.find((lesson) => lesson.slug === route.lessonSlug) ?? null;
  }, [activeCourse, route.lessonSlug]);

  const navigate = useCallback((nextRoute: RouteState, scrollToTop = true) => {
    const nextPath = routeToPath(nextRoute);
    if (typeof window !== 'undefined' && window.location.pathname !== nextPath) {
      window.history.pushState(null, '', nextPath);
    }
    setRoute(nextRoute);
    setActiveSection(activeNavFromRoute(nextRoute));
    if (scrollToTop) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  // Keep view synced with browser Back/Forward navigation
  useEffect(() => {
    const normalizePostponedUrl = () => {
      if (isPostponedCampusPath(getCleanedLocationPath())) {
        window.history.replaceState({}, '', '/');
      }
    };
    normalizePostponedUrl();
    const handlePopState = () => {
      normalizePostponedUrl();
      const next = parseRouteFromLocation();
      setRoute(next);
      setActiveSection(activeNavFromRoute(next));
    };
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handlePopState);
    };
  }, []);

  // Automatically direct user to the login / new-password view after clicking a Supabase email link
  useEffect(() => {
    if (isSupabaseMode && isPasswordRecovery && route.view !== 'login' && !loginOpen) {
      navigate({ view: 'login' });
    }
  }, [isSupabaseMode, isPasswordRecovery, route.view, loginOpen, navigate]);

  useEffect(() => {
    if (authErrorBanner && route.view !== 'login' && !loginOpen) {
      navigate({ view: 'login' });
    }
  }, [authErrorBanner, route.view, loginOpen, navigate]);

  // Scroll to target section after returning from sub-pages to Home
  useEffect(() => {
    if (route.view !== 'home' || !pendingScrollTarget) return;
    const frame = window.requestAnimationFrame(() => {
      const target = document.getElementById(pendingScrollTarget);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setActiveSection(pendingScrollTarget);
      }
      setPendingScrollTarget(null);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [route.view, pendingScrollTarget]);

  // Scroll-spy active section tracking on the homepage
  useEffect(() => {
    if (route.view !== 'home') {
      setActiveSection(activeNavFromRoute(route));
      return;
    }
    const sectionIds = ['home', 'courses', 'about', 'leaderboard'];
    const handleScroll = () => {
      const scrollPosition = window.scrollY + 140;
      for (let i = sectionIds.length - 1; i >= 0; i--) {
        const element = document.getElementById(sectionIds[i]);
        if (element && element.offsetTop <= scrollPosition) {
          setActiveSection(sectionIds[i]);
          return;
        }
      }
      setActiveSection('home');
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [route]);

  const handleNavAction = useCallback(
    (sectionId: string) => {
      if (sectionId === 'welcome') {
        setPendingScrollTarget(null);
        navigate({ view: 'welcome' });
        return;
      }
      if (sectionId === 'learn') {
        setPendingScrollTarget(null);
        navigate({ view: 'learn' });
        return;
      }
      if (sectionId === 'learn-paths') {
        setPendingScrollTarget(null);
        navigate({ view: 'learn-paths' });
        return;
      }
      if (sectionId === 'rooms') {
        setPendingScrollTarget(null);
        setRoomsPathFilter('all');
        navigate({ view: 'rooms' });
        return;
      }
      if (sectionId === 'courses') {
        setPendingScrollTarget(null);
        navigate({ view: 'courses' });
        return;
      }
      if (sectionId === 'ctf') {
        setPendingScrollTarget(null);
        navigate({ view: 'ctf' });
        return;
      }
      if (sectionId === 'academy') {
        setPendingScrollTarget(null);
        navigate({ view: 'academy' });
        return;
      }
      if (sectionId === 'community') {
        setPendingScrollTarget(null);
        navigate({ view: 'community' });
        return;
      }
      if (sectionId === 'skills') {
        setPendingScrollTarget(null);
        navigate({ view: 'skills' });
        return;
      }
      if (sectionId === 'pricing') {
        setPendingScrollTarget(null);
        navigate({ view: 'pricing' });
        return;
      }
      if (sectionId === 'guides') {
        setPendingScrollTarget(null);
        navigate({ view: 'guides' });
        return;
      }
      if (sectionId === 'profile') {
        setPendingScrollTarget(null);
        navigate({ view: 'profile', profileUsername: user?.username });
        return;
      }
      if (sectionId === 'analytics') {
        setPendingScrollTarget(null);
        navigate({ view: 'analytics' });
        return;
      }
      if (sectionId === 'appsec-lab') {
        setPendingScrollTarget(null);
        navigate({ view: 'appsec-lab' });
        return;
      }
      if (sectionId === 'practice') {
        setPendingScrollTarget(null);
        navigate({ view: 'practice' });
        return;
      }
      if (sectionId === 'dashboard') {
        setPendingScrollTarget(null);
        navigate({ view: 'dashboard' });
        return;
      }

      if (route.view !== 'home') {
        if (sectionId === 'home') {
          setPendingScrollTarget(null);
          navigate({ view: 'home' });
        } else {
          navigate({ view: 'home' }, false);
          setPendingScrollTarget(sectionId);
        }
        return;
      }

      setActiveSection(sectionId);
      if (sectionId === 'home') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const target = document.getElementById(sectionId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [route.view, navigate, user?.username],
  );

  const handleOpenCoursePage = useCallback(
    (course: Course) => {
      setPendingScrollTarget(null);
      navigate({ view: 'course-detail', courseSlug: course.slug });
    },
    [navigate],
  );

  const handleOpenLessonPage = useCallback(
    (course: Course, lesson: CourseLesson) => {
      setPendingScrollTarget(null);
      navigate({ view: 'lesson', courseSlug: course.slug, lessonSlug: lesson.slug });
    },
    [navigate],
  );

  const handleOpenLab = useCallback((course: Course) => {
    setModalTab('lab');
    setSelectedLabCourse(course);
  }, []);

  const handleStartLearning = useCallback(() => {
    setPendingScrollTarget(null);
    navigate({ view: 'learn' });
  }, [navigate]);

  const handleOpenRoom = useCallback(
    (roomSlug: string) => {
      setPendingScrollTarget(null);
      navigate({ view: 'room-detail', roomSlug });
    },
    [navigate],
  );

  const activeRoom = useMemo(
    () => (route.roomSlug ? getRoomBySlug(route.roomSlug) : null),
    [route.roomSlug],
  );

  return (
    <div className="min-h-screen overflow-x-clip bg-[#111111] text-[#F5F5F4] flex flex-col">
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>
      <Navbar
        activeSection={activeSection}
        user={user}
        completedLessonsTotal={derived.completedLessonsCount}
        totalLessons={totalLessons}
        totalXp={combinedTotalXp}
        cloudSyncStatus={cloudSyncStatus}
        onNavigate={handleNavAction}
        onOpenLogin={() => setLoginOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onSignOut={signOut}
      />

      <main id="main-content" tabIndex={-1} className="flex-1 min-h-[calc(100vh-4rem)] focus:outline-none">
        <Suspense
          fallback={
            <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-[#111111] text-[#A8A29E]">
              <div className="flex flex-col items-center gap-3">
                <span className="h-8 w-8 rounded-full border-2 border-[#34D399]/30 border-t-[#34D399] animate-spin" />
                <span className="text-xs font-medium tracking-wider uppercase text-[#34D399]/80">
                  Loading CyberArena...
                </span>
              </div>
            </div>
          }
        >
        {route.view === 'welcome' ? (
          <WelcomeExperience
            mode="page"
            onDismiss={() => navigate({ view: 'home' })}
            onExplorePaths={() => navigate({ view: 'learn-paths' })}
            onCompleteToRoom={(roomSlug, selection) => {
              growth.logEvent('onboarding_completed', user?.username ?? 'guest', roomSlug);
              captureProductEvent(
                'onboarding_completed',
                {
                  event_category: 'onboarding',
                  destination: 'room',
                  room_id: roomSlug,
                  learning_path_id: selection.interest,
                  experience_level: selection.level,
                },
                { oncePerSessionKey: 'onboarding' },
              );
              handleOpenRoom(roomSlug);
            }}
            onCompleteToPaths={(selection) => {
              growth.logEvent('onboarding_completed', user?.username ?? 'guest', 'paths');
              captureProductEvent(
                'onboarding_completed',
                {
                  event_category: 'onboarding',
                  destination: 'paths',
                  learning_path_id: selection.interest,
                  experience_level: selection.level,
                },
                { oncePerSessionKey: 'onboarding' },
              );
              navigate({ view: 'learn-paths' });
            }}
            onCompleteToDashboard={(selection) => {
              growth.logEvent('onboarding_completed', user?.username ?? 'guest', 'dashboard');
              captureProductEvent(
                'onboarding_completed',
                {
                  event_category: 'onboarding',
                  destination: 'dashboard',
                  learning_path_id: selection.interest,
                  experience_level: selection.level,
                },
                { oncePerSessionKey: 'onboarding' },
              );
              navigate({ view: 'dashboard' });
            }}
            onOpenCtf={() => navigate({ view: 'ctf' })}
            onEnterTrainingWorld={(zoneId, selection) => {
              growth.logEvent('onboarding_completed', user?.username ?? 'guest', zoneId);
              captureProductEvent(
                'onboarding_completed',
                {
                  event_category: 'onboarding',
                  destination: 'training_world',
                  learning_path_id: zoneId,
                  experience_level: selection.level,
                },
                { oncePerSessionKey: 'onboarding' },
              );
              setInitialCommandZone(zoneId);
              navigate({ view: 'learn' });
            }}
            onOpenRooms={() => {
              setRoomsPathFilter('all');
              navigate({ view: 'rooms' });
            }}
            onOpenPractice={() => navigate({ view: 'practice' })}
            onOpenAcademy={() => navigate({ view: 'academy' })}
            onOpenAppSecLab={() => navigate({ view: 'appsec-lab' })}
          />
        ) : route.view === 'login' ? (
          <LoginPage
            hasGuestProgress={hasGuestProgress}
            localAccountsCount={localAccountsCount}
            isSupabaseMode={isSupabaseMode}
            supabaseConfigError={supabaseConfigError}
            isPasswordRecovery={isPasswordRecovery}
            authErrorBanner={authErrorBanner}
            onClearAuthErrorBanner={clearAuthErrorBanner}
            onResendConfirmation={resendConfirmationEmail}
            onBackHome={() => navigate({ view: 'home' })}
            onAuthenticated={() => {
              if (!hasSeenWelcome()) {
                navigate({ view: 'welcome' });
              } else {
                navigate({ view: 'dashboard' });
              }
            }}
            onLogin={loginWithPassword}
            onRegister={handleRegisterWithGrowth}
            onResetPassword={resetPasswordWithRecoveryCode}
            onRequestPasswordReset={requestPasswordReset}
            onUpdateRecoveredPassword={updateRecoveredPassword}
            onClearPasswordRecovery={clearPasswordRecovery}
            onDemoLogin={signInAsDemo}
          />
        ) : route.view === 'learn' ? (
          <LearnEntrancePage
            user={user}
            totalXp={combinedTotalXp}
            levelInfo={combinedLevelInfo}
            streak={derived.streak}
            completedRoomsCount={roomsDerived.completedRoomsCount}
            initialZone={initialCommandZone}
            completedDrills={trainingWorldState.completedDrills}
            unlockedZonesCount={unlockedZonesCount}
            worldBadges={worldBadges}
            isZoneUnlocked={isZoneUnlocked}
            onCompleteDrill={completeZoneDrill}
            onUnlockEarly={unlockZoneEarly}
            onUnlockAllZones={unlockAllZones}
            onRecordVisitedZone={recordVisitedZone}
            getPathProgress={roomsDerived.getPathProgress}
            getRoomProgress={roomsDerived.getRoomProgress}
            onStartLearning={() => {
              setRoomsPathFilter('all');
              navigate({ view: 'rooms' });
            }}
            onExplorePaths={() => navigate({ view: 'learn-paths' })}
            onEnterTrainingArena={() => navigate({ view: 'ctf' })}
            onOpenRoom={handleOpenRoom}
            onOpenLogin={() => setLoginOpen(true)}
          />
        ) : route.view === 'learn-paths' ? (
          <LearningPathsPage
            getPathProgress={roomsDerived.getPathProgress}
            onOpenRoom={handleOpenRoom}
            onViewAllRooms={(pf) => {
              setRoomsPathFilter(pf ?? 'all');
              navigate({ view: 'rooms' });
            }}
            onBackToLearn={() => navigate({ view: 'learn' })}
          />
        ) : route.view === 'rooms' ? (
          <RoomsCatalogPage
            user={user}
            totalXp={combinedTotalXp}
            completedRoomsCount={roomsDerived.completedRoomsCount}
            completedTasksCount={roomsDerived.completedTasksCount}
            totalTasksCatalog={roomsDerived.totalTasksCatalog}
            initialPathFilter={roomsPathFilter}
            badges={roomsDerived.badges}
            getRoomProgress={roomsDerived.getRoomProgress}
            onOpenRoom={handleOpenRoom}
            onExplorePaths={() => navigate({ view: 'learn-paths' })}
          />
        ) : route.view === 'room-detail' && activeRoom ? (
          <RoomWorkspacePage
            room={activeRoom}
            completedTaskIds={roomsState.completedTaskIds[activeRoom.id] ?? []}
            answeredQuestionIds={roomsState.answeredQuestionIds[activeRoom.id] ?? []}
            hintsRevealed={roomsState.hintsRevealed[activeRoom.id] ?? []}
            isRoomCompleted={roomsState.completedRoomIds.includes(activeRoom.id)}
            badges={roomsDerived.badges}
            onToggleTask={toggleTaskCompleted}
            onSolveQuestion={markQuestionSolved}
            onRevealHint={revealHint}
            onResetRoom={resetRoomProgress}
            onOpenRoom={handleOpenRoom}
            onBackToRooms={() => {
              setRoomsPathFilter('all');
              navigate({ view: 'rooms' });
            }}
            onBackToPaths={() => navigate({ view: 'learn-paths' })}
            onBackToWorld={() => navigate({ view: 'learn' })}
          />
        ) : route.view === 'dashboard' ? (
          <DashboardPage
            user={user}
            courses={COURSES}
            progress={progress}
            xpEarnedToday={derived.xpEarnedToday}
            dailyMissions={derived.dailyMissions}
            badges={derived.badges}
            onClaimMission={claimDailyMission}
            onOpenCourse={handleOpenCoursePage}
            onOpenLesson={handleOpenLessonPage}
            onOpenCourses={() => navigate({ view: 'courses' })}
            onOpenPractice={() => navigate({ view: 'practice' })}
            onOpenCtf={() => navigate({ view: 'ctf' })}
            onOpenLogin={() => setLoginOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
            combinedTotalXp={combinedTotalXp}
            roomsCompleted={roomsDerived.completedRoomsCount}
            roomsTotal={20}
            academyLabsCompleted={academy.state.completedLabIds.length}
            academyTotalLabs={25}
            onOpenRooms={(pf) => {
              setRoomsPathFilter(pf ?? 'all');
              navigate({ view: 'rooms' });
            }}
            onOpenAcademy={() => navigate({ view: 'academy' })}
            onOpenOnboarding={() => navigate({ view: 'welcome' })}
            dailyChallengeSlot={
              <DailyChallengeCard
                challenge={growth.todayChallenge}
                solved={growth.isTodayChallengeSolved}
                onSolve={growth.completeDailyChallenge}
                onShareResult={(detail) =>
                  growth.pushToast({ title: 'Copied!', detail, tone: 'cyan' })
                }
              />
            }
            weeklyDailySolved={growth.weeklyGoalStats.recentDailyChallenges}
            referralCount={growth.myReferrals.length}
            onOpenCommunity={() => navigate({ view: 'community' })}
            onOpenSkills={() => navigate({ view: 'skills' })}
            onOpenProfile={() => navigate({ view: 'profile', profileUsername: user?.username })}
            onOpenPricing={() => navigate({ view: 'pricing' })}
            onOpenAppSecLab={() => navigate({ view: 'appsec-lab' })}
          />
        ) : route.view === 'ctf' ? (
          <CtfArenaPage user={user} />
        ) : route.view === 'academy' ? (
          <WebSecurityAcademyPage academy={academy} />
        ) : route.view === 'community' ? (
          <CommunityHubPage
            user={user}
            store={growth.store}
            myReferralCode={growth.myReferralCode}
            myReferrals={growth.myReferrals}
            onCreatePost={growth.createPost}
            onAddComment={growth.addComment}
            onToggleReaction={growth.toggleReaction}
            onReportPost={growth.reportPost}
            onResolveReport={growth.resolveReport}
            onCreateTeam={growth.createTeam}
            onToggleTeamMembership={growth.toggleTeamMembership}
            onOpenTarget={(view, slug) => {
              if (view === 'rooms') {
                setRoomsPathFilter((slug as RoomPathId) ?? 'all');
                navigate({ view: 'rooms' });
              } else {
                navigate({ view });
              }
            }}
            onOpenLogin={() => setLoginOpen(true)}
            onOpenProfile={() => navigate({ view: 'profile', profileUsername: user?.username })}
            onNotify={(detail) => growth.pushToast({ title: 'Copied!', detail, tone: 'cyan' })}
          />
        ) : route.view === 'skills' ? (
          <SkillTreePage
            snapshot={skillSnapshot}
            onLaunchNode={(targetView, slug) => {
              if (targetView === 'course-detail' && slug) {
                navigate({ view: 'course-detail', courseSlug: slug });
              } else if (targetView === 'rooms') {
                setRoomsPathFilter((slug as RoomPathId) ?? 'all');
                navigate({ view: 'rooms' });
              } else {
                navigate({ view: targetView });
              }
            }}
            onOpenProfile={() => navigate({ view: 'profile', profileUsername: user?.username })}
          />
        ) : route.view === 'pricing' ? (
          <PricingPage
            waitlistSaved={growth.proWaitlistSaved}
            onToggleWaitlist={growth.toggleProWaitlist}
            onStartFree={() => navigate({ view: 'learn-paths' })}
          />
        ) : route.view === 'guides' ? (
          <GuidesPage
            onOpenTarget={(view, slug) => {
              if (view === 'course-detail' && slug) {
                navigate({ view: 'course-detail', courseSlug: slug });
              } else if (view === 'rooms') {
                setRoomsPathFilter((slug as RoomPathId) ?? 'all');
                navigate({ view: 'rooms' });
              } else {
                navigate({ view });
              }
            }}
          />
        ) : route.view === 'profile' ? (
          <PublicProfilePage
            user={user}
            displayUsername={route.profileUsername}
            totalXp={combinedTotalXp}
            levelInfo={combinedLevelInfo}
            streak={derived.streak}
            lessonsCompleted={derived.completedLessonsCount}
            roomsCompleted={roomsDerived.completedRoomsCount}
            academyLabsCompleted={academy.state.completedLabIds.length}
            badges={derived.badges}
            referralCode={growth.myReferralCode}
            referralsCount={growth.myReferrals.length}
            onOpenLogin={() => setLoginOpen(true)}
            onNotify={(detail) => growth.pushToast({ title: 'Saved!', detail, tone: 'cyan' })}
          />
        ) : route.view === 'analytics' ? (
          <GrowthAnalyticsPage
            user={user}
            isSupabaseMode={isSupabaseMode}
            localAccountsCount={localAccountsCount}
            postsCount={growth.store.posts.length}
            teamsCount={growth.store.teams.length}
            reportsOpenCount={growth.store.reports.filter((r) => r.status === 'open').length}
            referralsCount={growth.store.referrals.length}
            proWaitlistSaved={growth.proWaitlistSaved}
            focusTrack={user?.focusTrack}
            totalXp={combinedTotalXp}
            streakDays={derived.streak}
            onOpenLogin={() => setLoginOpen(true)}
          />
        ) : route.view === 'appsec-lab' ? (
          <AppSecDefenseLabPage
            completedChallengeIds={progress.completedAppSecChallenges ?? []}
            onCompleteChallenge={(challengeId) => {
              const awarded = markAppSecChallengeCompleted(challengeId);
              if (awarded) {
                growth.pushToast({
                  title: 'AppSec Challenge Complete!',
                  detail: '+80 XP added to your dashboard progress.',
                  tone: 'emerald',
                });
              }
              return awarded;
            }}
            onBackDashboard={() => navigate({ view: 'dashboard' })}
          />
        ) : route.view === 'practice' ? (
          <PracticePage
            solvedChallenges={progress.solvedChallenges}
            completedTerminalMissions={progress.completedTerminalMissions}
            totalXp={derived.totalXp}
            onChallengeSolved={markChallengeSolved}
            onTerminalCommand={recordTerminalCommand}
            onTerminalMissionComplete={markTerminalMissionCompleted}
          />
        ) : route.view === 'lesson' && activeCourse && activeLesson ? (
          <LessonPage
            course={activeCourse}
            lesson={activeLesson}
            completedLessons={progress.completedLessons[activeCourse.id] ?? []}
            labCompleted={progress.completedLabs.includes(activeCourse.id)}
            onBackToCourse={handleOpenCoursePage}
            onBackToCourses={() => navigate({ view: 'courses' })}
            onSelectLesson={handleOpenLessonPage}
            onToggleLesson={handleToggleLessonTracked}
            onOpenLab={handleOpenLab}
          />
        ) : route.view === 'course-detail' && activeCourse ? (
          <CourseDetailPage
            course={activeCourse}
            completedLessons={progress.completedLessons[activeCourse.id] ?? []}
            labCompleted={progress.completedLabs.includes(activeCourse.id)}
            onBackToCourses={() => navigate({ view: 'courses' })}
            onStartLesson={handleOpenLessonPage}
            onToggleLesson={handleToggleLessonTracked}
            onOpenLab={handleOpenLab}
            onResetCourse={resetCourseProgress}
          />
        ) : route.view === 'courses' ? (
          <CoursesPage
            courses={COURSES}
            progress={progress}
            onSelectCourse={handleOpenCoursePage}
            onOpenLab={handleOpenLab}
            onBackHome={() => handleNavAction('home')}
          />
        ) : (
          <>
            <HeroSection
              totalXp={combinedTotalXp}
              levelInfo={combinedLevelInfo}
              streak={derived.streak}
              solvedChallengesCount={progress.solvedChallenges.length}
              onStartLearning={() => navigate({ view: 'learn-paths' })}
              onExploreWorld={handleStartLearning}
            />

            <Suspense fallback={<div className="min-h-[420px] bg-[#111111]" aria-hidden="true" />}>
              <DemoChallengeSection onOpenCtf={() => navigate({ view: 'ctf' })} />
            </Suspense>

            <CoursesSection
              courses={COURSES}
              progress={progress}
              onSelectCourse={handleOpenCoursePage}
              onExploreRoomsForPath={(pathId) => {
                setRoomsPathFilter(pathId);
                navigate({ view: 'rooms' });
              }}
            />

            <FeaturesSection
              courses={COURSES}
              completedLabs={progress.completedLabs}
              solvedChallengesCount={progress.solvedChallenges.length}
              completedTerminalCount={progress.completedTerminalMissions.length}
              onOpenLab={handleOpenLab}
              onOpenPractice={() => navigate({ view: 'practice' })}
              onOpenDashboard={() => navigate({ view: 'dashboard' })}
            />

            <AboutSection onStartLearning={() => navigate({ view: 'learn-paths' })} />

            <Suspense fallback={<div className="min-h-[680px] bg-[#111111]" aria-hidden="true" />}>
              <HomeShowcaseSections
                onOpenCtf={() => navigate({ view: 'ctf' })}
                onOpenDashboard={() => navigate({ view: 'dashboard' })}
                onOpenRooms={() => {
                  setRoomsPathFilter('all');
                  navigate({ view: 'rooms' });
                }}
              />
            </Suspense>
          </>
        )}
        </Suspense>
      </main>

      <Footer
        courses={COURSES}
        onNavigate={handleNavAction}
        onSelectCourse={handleOpenCoursePage}
        onOpenLogin={() => setLoginOpen(true)}
        onOpenAnalyticsPreferences={
          isPostHogConfigured ? () => setConsentBannerOpen(true) : undefined
        }
      />

      {selectedLabCourse && (
        <Suspense fallback={null}>
          <CourseModal
            course={selectedLabCourse}
            initialTab={modalTab}
            completedLessons={progress.completedLessons[selectedLabCourse.id] ?? []}
            labCompleted={progress.completedLabs.includes(selectedLabCourse.id)}
            onClose={() => setSelectedLabCourse(null)}
            onToggleLesson={handleToggleLessonTracked}
            onLabSolved={handleMarkLabTracked}
            onResetCourse={resetCourseProgress}
          />
        </Suspense>
      )}

      {loginOpen && (
        <Suspense fallback={null}>
          <LoginModal
            open={loginOpen}
            hasGuestProgress={hasGuestProgress}
            localAccountsCount={localAccountsCount}
            isSupabaseMode={isSupabaseMode}
            supabaseConfigError={supabaseConfigError}
            isPasswordRecovery={isPasswordRecovery}
            authErrorBanner={authErrorBanner}
            onClearAuthErrorBanner={clearAuthErrorBanner}
            onResendConfirmation={resendConfirmationEmail}
            onClose={() => setLoginOpen(false)}
            onLogin={loginWithPassword}
            onRegister={handleRegisterWithGrowth}
            onResetPassword={resetPasswordWithRecoveryCode}
            onRequestPasswordReset={requestPasswordReset}
            onUpdateRecoveredPassword={updateRecoveredPassword}
            onClearPasswordRecovery={clearPasswordRecovery}
            onDemoLogin={signInAsDemo}
          />
        </Suspense>
      )}

      {settingsOpen && (
        <Suspense fallback={null}>
          <ProfileSettingsModal
            open={settingsOpen}
            user={user}
            isSupabaseMode={isSupabaseMode}
            progressSummaryLabel={`${combinedTotalXp} XP · ${derived.streak}d streak · ${derived.completedLessonsCount} lessons`}
            onClose={() => setSettingsOpen(false)}
            onUpdateProfile={updateProfile}
            onChangePassword={changePassword}
            onRegenerateRecoveryCode={regenerateRecoveryCode}
            onDeleteAccount={deleteAccount}
            onExportProgress={() => {
              const ctfKey = getCtfArenaStorageKey(user);
              const ctfState = readCtfArenaState(ctfKey);
              const result = downloadProgressBackup(progress, ctfState);
              if (result.ok) {
                const message = `Saved ${result.filename} to your device.`;
                growth.pushToast({
                  title: 'Backup Exported',
                  detail: message,
                  tone: 'emerald',
                });
                return { ok: true, message };
              }
              growth.pushToast({
                title: 'Export Failed',
                detail: result.error,
                tone: 'rose',
              });
              return { ok: false, message: result.error };
            }}
            onImportProgress={(rawText) => {
              const parsed = validateAndParseProgressBackup(rawText);
              if (!parsed.ok) {
                growth.pushToast({
                  title: 'Import Rejected',
                  detail: parsed.error,
                  tone: 'rose',
                });
                return { ok: false, message: parsed.error };
              }
              replaceProgress(parsed.data.progress);
              try {
                const ctfKey = getCtfArenaStorageKey(user);
                window.localStorage.setItem(ctfKey, JSON.stringify(parsed.data.ctfArena));
              } catch {
                // Ignore quota issues while keeping React state updated
              }
              const summaryMsg = `Restored ${parsed.summary.lessonsCount} lessons, ${parsed.summary.labsCount} labs, ${parsed.summary.appsecChallengesCount} AppSec checks, and ${parsed.summary.ctfFlagsCount} CTF flags.`;
              growth.pushToast({
                title: 'Backup Imported',
                detail: summaryMsg,
                tone: 'emerald',
              });
              return { ok: true, message: summaryMsg };
            }}
            onResetAllProgress={() => {
              resetAllProgress();
              try {
                const ctfKey = getCtfArenaStorageKey(user);
                window.localStorage.setItem(ctfKey, JSON.stringify(DEFAULT_CTF_ARENA_STATE));
              } catch {
                // Ignore storage errors
              }
              growth.pushToast({
                title: 'Local Progress Cleared',
                detail:
                  user && !user.isDemo
                    ? 'Browser cache cleared. Cloud-saved Supabase progress stays intact.'
                    : 'Local XP, streaks, lessons, labs, and CTF flags were cleared.',
                tone: 'amber',
              });
            }}
          />
        </Suspense>
      )}

      {showFirstVisitWelcome && route.view === 'home' && (
        <Suspense fallback={null}>
          <WelcomeExperience
            mode="overlay"
            onDismiss={() => {
              markWelcomeSeen();
              setShowFirstVisitWelcome(false);
            }}
            onExplorePaths={() => {
              setShowFirstVisitWelcome(false);
              navigate({ view: 'learn-paths' });
            }}
            onCompleteToRoom={(roomSlug, selection) => {
              growth.logEvent('onboarding_completed', user?.username ?? 'guest', roomSlug);
              captureProductEvent(
                'onboarding_completed',
                {
                  event_category: 'onboarding',
                  destination: 'room',
                  room_id: roomSlug,
                  learning_path_id: selection.interest,
                  experience_level: selection.level,
                },
                { oncePerSessionKey: 'onboarding' },
              );
              setShowFirstVisitWelcome(false);
              handleOpenRoom(roomSlug);
            }}
            onCompleteToPaths={(selection) => {
              growth.logEvent('onboarding_completed', user?.username ?? 'guest', 'paths');
              captureProductEvent(
                'onboarding_completed',
                {
                  event_category: 'onboarding',
                  destination: 'paths',
                  learning_path_id: selection.interest,
                  experience_level: selection.level,
                },
                { oncePerSessionKey: 'onboarding' },
              );
              setShowFirstVisitWelcome(false);
              navigate({ view: 'learn-paths' });
            }}
            onCompleteToDashboard={(selection) => {
              growth.logEvent('onboarding_completed', user?.username ?? 'guest', 'dashboard');
              captureProductEvent(
                'onboarding_completed',
                {
                  event_category: 'onboarding',
                  destination: 'dashboard',
                  learning_path_id: selection.interest,
                  experience_level: selection.level,
                },
                { oncePerSessionKey: 'onboarding' },
              );
              setShowFirstVisitWelcome(false);
              navigate({ view: 'dashboard' });
            }}
            onOpenCtf={() => {
              setShowFirstVisitWelcome(false);
              navigate({ view: 'ctf' });
            }}
            onEnterTrainingWorld={(zoneId, selection) => {
              growth.logEvent('onboarding_completed', user?.username ?? 'guest', zoneId);
              captureProductEvent(
                'onboarding_completed',
                {
                  event_category: 'onboarding',
                  destination: 'training_world',
                  learning_path_id: zoneId,
                  experience_level: selection.level,
                },
                { oncePerSessionKey: 'onboarding' },
              );
              setShowFirstVisitWelcome(false);
              setInitialCommandZone(zoneId);
              navigate({ view: 'learn' });
            }}
            onOpenRooms={() => {
              markWelcomeSeen();
              setShowFirstVisitWelcome(false);
              setRoomsPathFilter('all');
              navigate({ view: 'rooms' });
            }}
            onOpenPractice={() => {
              markWelcomeSeen();
              setShowFirstVisitWelcome(false);
              navigate({ view: 'practice' });
            }}
            onOpenAcademy={() => {
              markWelcomeSeen();
              setShowFirstVisitWelcome(false);
              navigate({ view: 'academy' });
            }}
            onOpenAppSecLab={() => {
              markWelcomeSeen();
              setShowFirstVisitWelcome(false);
              navigate({ view: 'appsec-lab' });
            }}
          />
        </Suspense>
      )}

      <AchievementToast toasts={growth.toastQueue} onDismiss={growth.dismissToast} />
      {isPostHogConfigured && (
        <AnalyticsConsentBanner
          open={consentBannerOpen}
          currentConsent={analyticsConsent}
          onAccept={handleAcceptAnalytics}
          onDecline={handleDeclineAnalytics}
          onClose={() => setConsentBannerOpen(false)}
        />
      )}
    </div>
  );
}
