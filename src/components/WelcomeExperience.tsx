import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Code2,
  Compass,
  Flag,
  Globe,
  Layers,
  LayoutDashboard,
  Network,
  Shield,
  ShieldCheck,
  TerminalSquare,
  X,
} from 'lucide-react';
import { BrandMark } from './BrandMark';

const CyberWorldCanvas = lazy(() =>
  import('./CyberWorldCanvas').then((m) => ({ default: m.CyberWorldCanvas })),
);
import { CyberCard3D } from './CyberCard3D';
import { WelcomeShowcaseSections } from './WelcomeShowcaseSections';
import {
  LEARNING_PATHS,
  getRoomsForPath,
  type RoomPathId,
} from '../data/roomsData';

export type ExperienceLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface OnboardingSelection {
  level: ExperienceLevel;
  interest: RoomPathId;
  interests?: RoomPathId[];
  completedAt: string;
}

export const WELCOME_SEEN_KEY = 'cyberarena_welcome_seen_v1';
export const ONBOARDING_PREFS_KEY = 'cyberarena_onboarding_v1';

const LEVEL_OPTIONS: Array<{
  id: ExperienceLevel;
  title: string;
  subtitle: string;
  guidance: string;
  rank: string;
  Icon: typeof Shield;
  glow: string;
}> = [
  {
    id: 'Beginner',
    title: 'Beginner',
    subtitle: 'New to cybersecurity',
    guidance: 'Start step by step with core concepts, guided rooms, and zero assumptions.',
    rank: 'Tier 01',
    Icon: Shield,
    glow: 'rgba(34, 211, 238, 0.28)',
  },
  {
    id: 'Intermediate',
    title: 'Intermediate',
    subtitle: 'Know the basics',
    guidance: 'Sharpen your hands-on instincts with simulated labs and practical missions.',
    rank: 'Tier 02',
    Icon: Layers,
    glow: 'rgba(56, 189, 248, 0.28)',
  },
  {
    id: 'Advanced',
    title: 'Advanced',
    subtitle: 'Ready for challenges',
    guidance: 'Jump straight into defensive labs, terminal challenges, and CTF flags.',
    rank: 'Tier 03',
    Icon: ShieldCheck,
    glow: 'rgba(129, 140, 248, 0.3)',
  },
];

const INTEREST_OPTIONS: Array<{
  id: RoomPathId;
  label: string;
  description: string;
  icon: typeof Network;
  glow: string;
}> = [
  {
    id: 'networking',
    label: 'Networking',
    description: 'IP addresses, DNS discovery, TCP/UDP & ports',
    icon: Network,
    glow: 'rgba(34, 211, 238, 0.28)',
  },
  {
    id: 'linux',
    label: 'Linux',
    description: 'Terminal commands, files, logs & permissions',
    icon: TerminalSquare,
    glow: 'rgba(56, 189, 248, 0.28)',
  },
  {
    id: 'python',
    label: 'Python',
    description: 'Security automation & safe log parsing scripts',
    icon: Code2,
    glow: 'rgba(129, 140, 248, 0.3)',
  },
  {
    id: 'web-security',
    label: 'Web Security',
    description: 'HTTP/HTTPS, headers, cookies & web defenses',
    icon: Globe,
    glow: 'rgba(167, 139, 250, 0.28)',
  },
];

interface WelcomeExperienceProps {
  mode: 'overlay' | 'page';
  onDismiss: () => void;
  onExplorePaths: () => void;
  onCompleteToRoom: (roomSlug: string, selection: OnboardingSelection) => void;
  onCompleteToPaths: (selection: OnboardingSelection) => void;
  onCompleteToDashboard: (selection: OnboardingSelection) => void;
  onOpenCtf: (selection: OnboardingSelection) => void;
  onEnterTrainingWorld?: (zoneId: RoomPathId, selection: OnboardingSelection) => void;
}

export function saveOnboardingSelection(selection: OnboardingSelection): void {
  try {
    window.localStorage.setItem(WELCOME_SEEN_KEY, 'true');
    window.localStorage.setItem(ONBOARDING_PREFS_KEY, JSON.stringify(selection));
  } catch {
    // Ignore storage errors in restricted contexts.
  }
}

export function markWelcomeSeen(): void {
  try {
    window.localStorage.setItem(WELCOME_SEEN_KEY, 'true');
  } catch {
    // Ignore storage errors in restricted contexts.
  }
}

export function hasSeenWelcome(): boolean {
  try {
    return window.localStorage.getItem(WELCOME_SEEN_KEY) === 'true';
  } catch {
    return false;
  }
}

export function WelcomeExperience({
  mode,
  onDismiss,
  onExplorePaths,
  onCompleteToRoom,
  onCompleteToPaths,
  onCompleteToDashboard,
  onOpenCtf,
  onEnterTrainingWorld,
}: WelcomeExperienceProps) {
  const [stage, setStage] = useState<'hero' | 'level' | 'interest' | 'ready'>('hero');
  const [selectedLevel, setSelectedLevel] = useState<ExperienceLevel>('Beginner');
  const [selectedInterests, setSelectedInterests] = useState<RoomPathId[]>(['networking']);

  const overlayRef = useRef<HTMLDivElement | null>(null);
  const heroSectionRef = useRef<HTMLElement | null>(null);
  const scrollProgressRef = useRef<number>(0);

  // Track subtle scroll depth for the 3D globe without causing React re-renders
  useEffect(() => {
    const updateScroll = () => {
      const heroHeight = heroSectionRef.current?.offsetHeight || window.innerHeight || 720;
      const scrollTop =
        mode === 'overlay'
          ? (overlayRef.current?.scrollTop ?? 0)
          : window.scrollY;
      scrollProgressRef.current = Math.min(Math.max(scrollTop / heroHeight, 0), 1.4);
    };

    const target = mode === 'overlay' ? overlayRef.current : window;
    if (!target) return;
    updateScroll();
    target.addEventListener('scroll', updateScroll, { passive: true });
    return () => target.removeEventListener('scroll', updateScroll);
  }, [mode]);

  const primaryInterest: RoomPathId = selectedInterests[0] ?? 'networking';
  const recommendedPath =
    LEARNING_PATHS.find((p) => p.id === primaryInterest) ?? LEARNING_PATHS[0];
  const recommendedRooms = getRoomsForPath(primaryInterest);
  const starterRoom =
    selectedLevel === 'Advanced'
      ? (recommendedRooms[recommendedRooms.length - 1] ?? recommendedRooms[0])
      : recommendedRooms[0];

  const toggleInterest = (id: RoomPathId) => {
    setSelectedInterests((prev) => {
      if (prev.includes(id)) {
        if (prev.length === 1) return prev; // Keep at least one selected
        return prev.filter((item) => item !== id);
      }
      return [...prev, id];
    });
  };

  const buildSelection = (): OnboardingSelection => ({
    level: selectedLevel,
    interest: primaryInterest,
    interests: selectedInterests,
    completedAt: new Date().toISOString(),
  });

  const handleStartOnboarding = () => {
    setStage('level');
    if (mode === 'overlay' && overlayRef.current) {
      overlayRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleEnterCyberArena = () => {
    const selection = buildSelection();
    saveOnboardingSelection(selection);
    if (onEnterTrainingWorld) {
      onEnterTrainingWorld(primaryInterest, selection);
      return;
    }
    if (starterRoom) {
      onCompleteToRoom(starterRoom.slug, selection);
    } else {
      onCompleteToPaths(selection);
    }
  };

  const handleGoDashboard = () => {
    const selection = buildSelection();
    saveOnboardingSelection(selection);
    onCompleteToDashboard(selection);
  };

  const handleOpenArenaDirect = () => {
    const selection = buildSelection();
    markWelcomeSeen();
    onOpenCtf(selection);
  };

  const handleSelectTrackFromShowcase = (pathId: RoomPathId) => {
    const selection: OnboardingSelection = {
      level: selectedLevel,
      interest: pathId,
      interests: [pathId],
      completedAt: new Date().toISOString(),
    };
    saveOnboardingSelection(selection);
    const rooms = getRoomsForPath(pathId);
    if (rooms[0]) {
      onCompleteToRoom(rooms[0].slug, selection);
    } else {
      onCompleteToPaths(selection);
    }
  };

  const handleExploreClick = () => {
    markWelcomeSeen();
    onExplorePaths();
  };

  const handleSkip = () => {
    markWelcomeSeen();
    onDismiss();
  };

  const handleScrollToExplore = () => {
    const target = document.getElementById('explore-cyber-world');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const onboardingProgress =
    stage === 'level' ? 33 : stage === 'interest' ? 68 : stage === 'ready' ? 100 : 0;

  const containerClass =
    mode === 'overlay'
      ? 'fixed inset-0 z-50 overflow-y-auto overflow-x-hidden bg-[#080e1b]'
      : 'relative min-h-screen overflow-x-hidden bg-[#080e1b]';

  const interestLabels = selectedInterests
    .map((id) => INTEREST_OPTIONS.find((opt) => opt.id === id)?.label ?? id)
    .join(' · ');

  return (
    <div
      ref={overlayRef}
      className={containerClass}
      role={mode === 'overlay' ? 'dialog' : undefined}
      aria-modal={mode === 'overlay' ? true : undefined}
      aria-label="Welcome to CyberArena"
    >
      {/* HERO & 3D CYBER WORLD ENTRANCE */}
      <section
        ref={heroSectionRef}
        className="relative flex min-h-[calc(100vh-4rem)] lg:min-h-[96vh] flex-col overflow-hidden bg-[#080e1b]"
      >
        {/* Atmospheric gradient depth behind the 3D scene */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_65%_at_72%_48%,rgba(34,211,238,0.14),rgba(37,99,235,0.08)_42%,rgba(8,14,27,0)_76%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-indigo-700/14 blur-3xl"
        />

        {/* Interactive Three.js 3D Cyber World */}
        <Suspense fallback={null}>
          <CyberWorldCanvas scrollProgressRef={scrollProgressRef} />
        </Suspense>

        {/* Directional readability scrim on left (pure gradient, zero backdrop-blur over WebGL) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#080e1b]/95 via-[#080e1b]/68 to-transparent lg:w-[64%]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#080e1b] via-[#080e1b]/65 to-transparent"
        />

        {/* Top navigation header inside welcome entrance */}
        <div className="relative z-20 mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-5 sm:px-8 py-5 sm:py-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#22d3ee]/45 bg-[#0e192c]/95 shadow-[0_0_24px_-6px_rgba(34,211,238,0.7)]">
              <BrandMark className="h-6 w-6" />
            </span>
            <div className="leading-tight">
              <span
                className="block text-base sm:text-lg font-bold tracking-tight text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                CyberArena
              </span>
              <span className="block text-[11px] font-medium text-[#22d3ee]">
                Learn. Practice. Defend.
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {stage !== 'hero' && (
              <button
                type="button"
                onClick={() => setStage('hero')}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#1f3457] bg-[#0d1628]/92 px-3.5 text-xs font-medium text-slate-200 hover:border-[#22d3ee]/50 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>3D Overview</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleSkip}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#1f3457] bg-[#0d1628]/92 px-3.5 text-xs font-medium text-slate-300 hover:border-[#22d3ee]/50 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22d3ee]"
            >
              <span>{mode === 'overlay' ? 'Skip for now' : 'Back to Home'}</span>
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* STAGE: HERO ENTRANCE */}
        {stage === 'hero' && (
          <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-5 sm:px-8 pt-6 pb-16 sm:pb-20">
            <div className="max-w-2xl space-y-6">
              <p className="cyber-shimmer-text inline-block text-sm sm:text-base font-semibold tracking-wide">
                Learn. Practice. Defend.
              </p>

              <h1
                className="text-balance text-4xl sm:text-5xl lg:text-[4rem] font-bold tracking-tight text-white leading-[1.04] drop-shadow-[0_4px_28px_rgba(34,211,238,0.22)]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                ENTER THE WORLD OF CYBERSECURITY
              </h1>

              <p className="text-base sm:text-lg lg:text-xl leading-relaxed text-slate-200 max-w-xl">
                Your journey from curious beginner to skilled cyber defender starts here.
              </p>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 pt-3">
                <button
                  type="button"
                  onClick={handleStartOnboarding}
                  className="cyber-glow-btn-primary inline-flex min-h-[54px] items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#22d3ee] via-cyan-300 to-sky-400 px-8 text-sm font-bold tracking-wide text-[#080e1b] whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 focus-visible:ring-offset-2 focus-visible:ring-offset-[#080e1b]"
                >
                  <span>START YOUR JOURNEY</span>
                  <ArrowRight className="h-4.5 w-4.5" />
                </button>

                <button
                  type="button"
                  onClick={handleOpenArenaDirect}
                  className="cyber-glow-btn-secondary inline-flex min-h-[54px] items-center justify-center gap-2.5 rounded-xl border border-[#22d3ee]/45 px-7 text-sm font-semibold tracking-wide text-white whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22d3ee]"
                >
                  <Flag className="h-4 w-4 text-[#22d3ee]" />
                  <span>EXPLORE THE ARENA</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-3 text-xs sm:text-sm text-slate-300">
                <span>Interactive training rooms</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>Safe browser sandboxes</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <button
                  type="button"
                  onClick={handleExploreClick}
                  className="inline-flex items-center gap-1 font-medium text-[#22d3ee] hover:text-cyan-200 transition-colors cursor-pointer"
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span>Browse all learning paths</span>
                </button>
              </div>
            </div>

            {/* Subtle scroll cue */}
            <div className="mt-14 sm:mt-16 lg:mt-20">
              <button
                type="button"
                onClick={handleScrollToExplore}
                className="inline-flex items-center gap-2 text-xs font-medium text-slate-300 hover:text-[#22d3ee] transition-colors cursor-pointer"
              >
                <span>Scroll to explore the world</span>
                <ChevronDown className="h-4 w-4 animate-bounce" />
              </button>
            </div>
          </div>
        )}

        {/* STAGE: INTERACTIVE ONBOARDING (Solid/Translucent Surface — zero backdrop-blur over WebGL) */}
        {stage !== 'hero' && (
          <div className="relative z-20 mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-5 sm:px-8 py-8 sm:py-12">
            <div className="rounded-3xl border border-[#22d3ee]/30 bg-[#081020]/94 p-6 sm:p-10 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.88),0_0_48px_-18px_rgba(34,211,238,0.35)]">
              {/* Animated Onboarding Step Progress */}
              <div className="mb-8">
                <div className="flex items-center justify-between text-xs font-medium text-slate-300 mb-2.5">
                  <span className="text-[#22d3ee]">
                    {stage === 'level'
                      ? 'Step 1 of 3 — Experience Level'
                      : stage === 'interest'
                        ? 'Step 2 of 3 — Focus Interests'
                        : 'Step 3 of 3 — Ready to Launch'}
                  </span>
                  <span className="font-mono tabular-nums text-slate-400">
                    {onboardingProgress}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#0f1c33] border border-[#1d3152]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#22d3ee] via-sky-400 to-indigo-400 transition-all duration-500 ease-out"
                    style={{ width: `${onboardingProgress}%` }}
                  />
                </div>
              </div>

              {/* STEP 1: EXPERIENCE LEVEL */}
              {stage === 'level' && (
                <div className="cyber-stage-in">
                  <div className="text-center max-w-xl mx-auto">
                    <h2
                      className="text-balance text-2xl sm:text-4xl font-bold text-white"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      Choose your experience level
                    </h2>
                    <p className="mt-2.5 text-sm sm:text-base text-slate-300">
                      We will tailor your starting room and pacing so every mission feels exciting.
                    </p>
                  </div>

                  <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
                    {LEVEL_OPTIONS.map((option) => {
                      const isSelected = selectedLevel === option.id;
                      const Icon = option.Icon;
                      return (
                        <CyberCard3D
                          key={option.id}
                          asButton
                          ariaPressed={isSelected}
                          glowColor={option.glow}
                          maxTilt={9}
                          onClick={() => setSelectedLevel(option.id)}
                          className={`flex flex-col rounded-2xl border p-6 ${
                            isSelected
                              ? 'border-[#22d3ee] bg-gradient-to-b from-[#132642] to-[#0d192e] shadow-[0_0_32px_-10px_rgba(34,211,238,0.68)]'
                              : 'border-[#1f3457] bg-[#0d1729] hover:border-[#22d3ee]/55'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`flex h-11 w-11 items-center justify-center rounded-xl border ${
                                isSelected
                                  ? 'border-[#22d3ee]/60 bg-[#22d3ee]/15 text-[#22d3ee]'
                                  : 'border-[#203659] bg-[#080e1b] text-slate-300'
                              }`}
                            >
                              <Icon className="h-5 w-5" />
                            </span>
                            {isSelected ? (
                              <CheckCircle2 className="h-5 w-5 text-[#22d3ee]" />
                            ) : (
                              <span className="font-mono text-[11px] text-slate-500">
                                {option.rank}
                              </span>
                            )}
                          </div>
                          <h3 className="mt-5 text-lg font-bold text-white">{option.title}</h3>
                          <p className="mt-0.5 text-xs font-medium text-[#22d3ee]">
                            {option.subtitle}
                          </p>
                          <p className="mt-3 text-xs leading-relaxed text-slate-300">
                            {option.guidance}
                          </p>
                        </CyberCard3D>
                      );
                    })}
                  </div>

                  <div className="mt-8 flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => setStage('hero')}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#26426d] bg-[#0d1628] px-5 text-sm font-medium text-slate-200 hover:border-[#22d3ee]/60 cursor-pointer"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      <span>Back</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setStage('interest')}
                      className="cyber-glow-btn-primary inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#22d3ee] to-sky-400 px-7 text-sm font-bold text-[#080e1b] cursor-pointer"
                    >
                      <span>Continue</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 2: INTERESTS SELECTION (multi-select) */}
              {stage === 'interest' && (
                <div className="cyber-stage-in">
                  <div className="text-center max-w-xl mx-auto">
                    <h2
                      className="text-balance text-2xl sm:text-4xl font-bold text-white"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      Pick your cyber interests
                    </h2>
                    <p className="mt-2.5 text-sm sm:text-base text-slate-300">
                      Select one or more tracks to personalize your CyberArena path. Your first
                      selection sets your starter room.
                    </p>
                  </div>

                  <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {INTEREST_OPTIONS.map((item) => {
                      const Icon = item.icon;
                      const isSelected = selectedInterests.includes(item.id);
                      const isPrimary = primaryInterest === item.id;
                      const count = getRoomsForPath(item.id).length;

                      return (
                        <CyberCard3D
                          key={item.id}
                          asButton
                          ariaPressed={isSelected}
                          glowColor={item.glow}
                          maxTilt={8}
                          onClick={() => toggleInterest(item.id)}
                          className={`flex items-start gap-4 rounded-2xl border p-5 ${
                            isSelected
                              ? 'border-[#22d3ee] bg-gradient-to-br from-[#132642] to-[#0d192e] shadow-[0_0_28px_-10px_rgba(34,211,238,0.65)]'
                              : 'border-[#1f3457] bg-[#0d1729] hover:border-[#22d3ee]/55'
                          }`}
                        >
                          <span
                            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${
                              isSelected
                                ? 'border-[#22d3ee]/60 bg-[#22d3ee]/15 text-[#22d3ee]'
                                : 'border-[#203659] bg-[#080e1b] text-slate-300'
                            }`}
                          >
                            <Icon className="h-5.5 w-5.5" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-base font-bold text-white">{item.label}</span>
                              {isSelected && (
                                <CheckCircle2 className="h-5 w-5 text-[#22d3ee] shrink-0" />
                              )}
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-slate-300">
                              {item.description}
                            </p>
                            <p className="mt-2.5 text-[11px] font-medium text-[#22d3ee] tabular-nums">
                              {count} interactive rooms
                              {isPrimary ? ' · Primary start' : ''}
                            </p>
                          </div>
                        </CyberCard3D>
                      );
                    })}
                  </div>

                  <div className="mt-8 flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => setStage('level')}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#26426d] bg-[#0d1628] px-5 text-sm font-medium text-slate-200 hover:border-[#22d3ee]/60 cursor-pointer"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      <span>Back</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setStage('ready')}
                      className="cyber-glow-btn-primary inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#22d3ee] to-sky-400 px-7 text-sm font-bold text-[#080e1b] cursor-pointer"
                    >
                      <span>Finish Setup</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 3: PERSONALIZED WELCOME */}
              {stage === 'ready' && (
                <div className="cyber-stage-in text-center max-w-2xl mx-auto">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-400/50 bg-emerald-400/12 text-emerald-300 shadow-[0_0_32px_-8px_rgba(52,211,153,0.6)]">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>

                  <p className="mt-5 text-xs font-semibold tracking-wide text-[#22d3ee]">
                    {selectedLevel} · {interestLabels}
                  </p>

                  <h2
                    className="mt-2 text-balance text-3xl sm:text-4xl font-bold text-white"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Welcome to Your Cyber World
                  </h2>

                  <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-300">
                    Your preferences are saved locally. Begin your journey with{' '}
                    <strong className="text-white">{recommendedPath.title}</strong>
                    {starterRoom ? (
                      <>
                        {' '}
                        inside <strong className="text-[#22d3ee]">{starterRoom.title}</strong>.
                      </>
                    ) : (
                      '.'
                    )}
                  </p>

                  <dl className="mt-7 grid grid-cols-3 gap-3 rounded-2xl border border-[#1d3152] bg-[#0a1324] p-4 sm:p-5 text-xs sm:text-sm tabular-nums">
                    <div>
                      <dt className="text-slate-400 text-xs">Primary Path</dt>
                      <dd className="mt-1 font-semibold text-white">
                        {recommendedPath.shortTitle}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-400 text-xs">Rooms</dt>
                      <dd className="mt-1 font-semibold text-[#22d3ee]">
                        {recommendedRooms.length} rooms
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-400 text-xs">Est. Time</dt>
                      <dd className="mt-1 font-semibold text-emerald-300">
                        {recommendedPath.estimatedTime}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
                    <button
                      type="button"
                      onClick={handleEnterCyberArena}
                      className="cyber-glow-btn-primary inline-flex min-h-[52px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#22d3ee] via-cyan-300 to-sky-400 px-8 text-sm font-bold tracking-wide text-[#080e1b] cursor-pointer"
                    >
                      <span>ENTER CYBERARENA</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={handleGoDashboard}
                      className="inline-flex min-h-[52px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-[#26426d] bg-[#0d1628] px-6 text-sm font-medium text-white hover:border-[#22d3ee]/60 transition-colors cursor-pointer"
                    >
                      <LayoutDashboard className="h-4 w-4 text-[#22d3ee]" />
                      <span>Go to Dashboard</span>
                    </button>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-center gap-4 border-t border-[#1b2e4d] pt-5 text-xs">
                    <button
                      type="button"
                      onClick={handleOpenArenaDirect}
                      className="inline-flex items-center gap-1.5 font-medium text-emerald-300 hover:text-emerald-200 cursor-pointer"
                    >
                      <Flag className="h-3.5 w-3.5" />
                      <span>Open CTF Challenge Arena</span>
                    </button>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <button
                      type="button"
                      onClick={() => setStage('level')}
                      className="text-slate-400 hover:text-white cursor-pointer"
                    >
                      Adjust preferences
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* BELOW-THE-HERO IMMERSIVE SHOWCASE SECTIONS */}
      <WelcomeShowcaseSections
        onStartJourney={handleStartOnboarding}
        onExploreArena={handleOpenArenaDirect}
        onSelectTrack={handleSelectTrackFromShowcase}
        onExplorePaths={handleExploreClick}
      />

      {/* Clean minimal footer inside overlay mode */}
      {mode === 'overlay' && (
        <footer className="border-t border-[#162540] bg-[#060c18] px-5 sm:px-8 py-6">
          <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
            <p>CyberArena — Learn. Practice. Defend. All labs run in safe browser simulations.</p>
            <button
              type="button"
              onClick={handleSkip}
              className="text-slate-300 hover:text-[#22d3ee] transition-colors cursor-pointer"
            >
              Continue to Homepage
            </button>
          </div>
        </footer>
      )}
    </div>
  );
}
