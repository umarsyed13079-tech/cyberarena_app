import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Code2,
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
import { DeferredCyberWorld } from './DeferredCyberWorld';
import { CyberCard3D } from './CyberCard3D';
import {
  LEARNING_PATHS,
  getRoomsForPath,
  type RoomPathId,
} from '../data/roomsData';
import {
  ONBOARDING_PREFS_KEY,
  WELCOME_SEEN_KEY,
  hasSeenWelcome,
  markWelcomeSeen,
  saveOnboardingSelection,
  type ExperienceLevel,
  type OnboardingSelection,
} from '../utils/welcomePrefs';

export {
  ONBOARDING_PREFS_KEY,
  WELCOME_SEEN_KEY,
  hasSeenWelcome,
  markWelcomeSeen,
  saveOnboardingSelection,
  type ExperienceLevel,
  type OnboardingSelection,
};

const HERO_ENTRANCE_IMAGE = '/src/assets/images/academy_entrance_hero_1798697029593.webp';

const WelcomeShowcaseSections = lazy(() =>
  import('./WelcomeShowcaseSections').then((m) => ({ default: m.WelcomeShowcaseSections })),
);

const LEVEL_OPTIONS: Array<{
  id: ExperienceLevel;
  title: string;
  subtitle: string;
  guidance: string;
  tier: string;
  Icon: typeof Shield;
  glow: string;
}> = [
  {
    id: 'Beginner',
    title: 'Beginner',
    subtitle: 'New to cybersecurity',
    guidance: 'Build core concepts step by step with guided rooms and structured briefings.',
    tier: 'Tier 01',
    Icon: Shield,
    glow: 'rgba(34, 211, 238, 0.24)',
  },
  {
    id: 'Intermediate',
    title: 'Intermediate',
    subtitle: 'Know the basics',
    guidance: 'Strengthen hands-on judgment through simulated labs and operational missions.',
    tier: 'Tier 02',
    Icon: Layers,
    glow: 'rgba(56, 189, 248, 0.24)',
  },
  {
    id: 'Advanced',
    title: 'Advanced',
    subtitle: 'Ready for challenges',
    guidance: 'Move directly into defensive labs, shell investigations, and CTF scenarios.',
    tier: 'Tier 03',
    Icon: ShieldCheck,
    glow: 'rgba(129, 140, 248, 0.26)',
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
    description: 'Protocols, DNS discovery, TCP/UDP & infrastructure',
    icon: Network,
    glow: 'rgba(34, 211, 238, 0.24)',
  },
  {
    id: 'linux',
    label: 'Linux',
    description: 'Shell commands, permissions, services & system admin',
    icon: TerminalSquare,
    glow: 'rgba(56, 189, 248, 0.24)',
  },
  {
    id: 'python',
    label: 'Python',
    description: 'Security scripting, parsing & automation tooling',
    icon: Code2,
    glow: 'rgba(129, 140, 248, 0.26)',
  },
  {
    id: 'web-security',
    label: 'Web Security',
    description: 'HTTP defense, auth hardening & app security',
    icon: Globe,
    glow: 'rgba(167, 139, 250, 0.24)',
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
  onOpenRooms?: () => void;
  onOpenPractice?: () => void;
  onOpenAcademy?: () => void;
  onOpenAppSecLab?: () => void;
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
  onOpenRooms,
  onOpenPractice,
  onOpenAcademy,
  onOpenAppSecLab,
}: WelcomeExperienceProps) {
  const [stage, setStage] = useState<'hero' | 'level' | 'interest' | 'ready'>('hero');
  const [selectedLevel, setSelectedLevel] = useState<ExperienceLevel>('Beginner');
  const [selectedInterests, setSelectedInterests] = useState<RoomPathId[]>(['networking']);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const overlayRef = useRef<HTMLDivElement | null>(null);
  const heroSectionRef = useRef<HTMLElement | null>(null);
  const heroBackdropRef = useRef<HTMLImageElement | null>(null);
  const scrollProgressRef = useRef<number>(0);

  // Restrained GPU-only parallax on the architectural backdrop & deferred 3D overlay
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const updateScroll = () => {
      const heroHeight = heroSectionRef.current?.offsetHeight || window.innerHeight || 720;
      const scrollTop =
        mode === 'overlay' ? (overlayRef.current?.scrollTop ?? 0) : window.scrollY;
      const progress = Math.min(Math.max(scrollTop / heroHeight, 0), 1.4);
      scrollProgressRef.current = progress;
      if (!prefersReduced && heroBackdropRef.current) {
        const shiftY = (Math.min(scrollTop, heroHeight) * 0.14).toFixed(1);
        heroBackdropRef.current.style.transform = `translate3d(0, ${shiftY}px, 0) scale(1.04)`;
      }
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
        if (prev.length === 1) return prev;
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

  const scrollToTop = () => {
    if (mode === 'overlay' && overlayRef.current) {
      overlayRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleStartOnboarding = () => {
    setStage('level');
    scrollToTop();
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

  const handleExplorePathsClick = () => {
    markWelcomeSeen();
    onExplorePaths();
  };

  const handleSkip = () => {
    markWelcomeSeen();
    onDismiss();
  };

  const onboardingProgress =
    stage === 'level' ? 33 : stage === 'interest' ? 68 : stage === 'ready' ? 100 : 0;

  const containerClass =
    mode === 'overlay'
      ? 'fixed inset-0 z-50 overflow-y-auto overflow-x-clip bg-[#050a14]'
      : 'relative min-h-screen overflow-x-clip bg-[#050a14]';

  const interestLabels = selectedInterests
    .map((id) => INTEREST_OPTIONS.find((opt) => opt.id === id)?.label ?? id)
    .join(' · ');

  return (
    <div
      ref={overlayRef}
      className={containerClass}
      role={mode === 'overlay' ? 'dialog' : undefined}
      aria-modal={mode === 'overlay' ? true : undefined}
      aria-label="CyberArena Cybersecurity Training Academy Entrance"
    >
      {/* CINEMATIC FULL-SCREEN ACADEMY ENTRANCE HERO */}
      <section
        ref={heroSectionRef}
        className="relative flex min-h-screen lg:min-h-[100svh] flex-col overflow-hidden bg-[#050a14]"
      >
        {/* Realistic SOC architectural backdrop (paints immediately for LCP) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden bg-[#050a14]"
        >
          {!heroImgFailed ? (
            <img
              ref={heroBackdropRef}
              src={HERO_ENTRANCE_IMAGE}
              alt=""
              width={1376}
              height={768}
              fetchPriority="high"
              decoding="sync"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="h-full w-full scale-[1.04] object-cover object-center opacity-55 will-change-transform"
            />
          ) : (
            <div className="h-full w-full bg-[radial-gradient(ellipse_75%_65%_at_72%_45%,rgba(34,211,238,0.16),rgba(30,64,175,0.1)_44%,#050a14_82%)]" />
          )}

          {/* Subtle ambient atmospheric light */}
          <div className="academy-ambient-light absolute -top-32 right-[8%] h-[32rem] w-[32rem] rounded-full bg-cyan-500/12 blur-3xl" />
          <div className="absolute bottom-0 left-[5%] h-80 w-80 rounded-full bg-indigo-600/12 blur-3xl" />

          {/* Subtle architectural network arcs overlay (desktop) */}
          <svg
            viewBox="0 0 1440 768"
            className="hidden md:block absolute inset-0 h-full w-full opacity-45"
            fill="none"
            preserveAspectRatio="xMidYMid slice"
          >
            <path
              d="M 780 620 Q 1020 260 1380 310"
              stroke="rgba(125,211,252,0.16)"
              strokeWidth="1"
            />
            <path
              d="M 780 620 Q 1020 260 1380 310"
              stroke="rgba(34,211,238,0.7)"
              strokeWidth="1.2"
              className="academy-network-arc"
            />
            <path
              d="M 640 160 Q 980 410 1340 190"
              stroke="rgba(129,140,248,0.14)"
              strokeWidth="1"
            />
            <path
              d="M 640 160 Q 980 410 1340 190"
              stroke="rgba(165,243,252,0.55)"
              strokeWidth="1.1"
              className="academy-network-arc"
              style={{ animationDelay: '-4.5s' }}
            />
          </svg>
        </div>

        {/* Interactive 3D moving cyber globe (unchanged behavior & visibility across viewports) */}
        <DeferredCyberWorld scrollProgressRef={scrollProgressRef} className="opacity-95" />

        {/* Measured architectural contrast scrims for crisp WCAG AA+ legibility without dimming the globe */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-full bg-gradient-to-r from-[#050a14]/95 via-[#050a14]/68 to-transparent lg:w-[64%]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#050a14]/88 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#050a14] via-[#050a14]/72 to-transparent"
        />

        {/* Clean 3-Zone Top Bar */}
        <header className="relative z-20 mx-auto flex w-full max-w-7xl items-center justify-between gap-8 px-5 sm:px-8 py-5 sm:py-6">
          <button
            type="button"
            onClick={() => {
              if (stage !== 'hero') setStage('hero');
              else scrollToTop();
            }}
            className="flex items-center gap-2.5 text-lg font-bold tracking-[0.04em] text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-md"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            <BrandMark className="h-6 w-6 shrink-0" />
            <span>
              CYBER<span className="text-cyan-300">ARENA</span>
            </span>
          </button>

          <nav
            aria-label="Academy sections"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300"
          >
            <button
              type="button"
              onClick={() => {
                setStage('hero');
                window.requestAnimationFrame(() => scrollToSection('academy-intro'));
              }}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Academy
            </button>
            <button
              type="button"
              onClick={() => {
                setStage('hero');
                window.requestAnimationFrame(() => scrollToSection('training-divisions'));
              }}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Divisions
            </button>
            <button
              type="button"
              onClick={() => {
                setStage('hero');
                window.requestAnimationFrame(() => scrollToSection('training-environment'));
              }}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Environment
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            {stage !== 'hero' && (
              <button
                type="button"
                onClick={() => setStage('hero')}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/[0.14] bg-[#091220]/90 px-3.5 text-xs font-medium text-slate-200 hover:border-cyan-400/50 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Entrance</span>
              </button>
            )}
            {mode !== 'overlay' && (
              <button
                type="button"
                onClick={handleSkip}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/[0.14] bg-[#091220]/90 px-4 text-xs font-medium text-slate-200 hover:border-cyan-400/50 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <span>Back to Home</span>
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </header>

        {/* STAGE: CINEMATIC HERO */}
        {stage === 'hero' && (
          <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-between px-5 sm:px-8 pt-10 pb-10 sm:pt-14 sm:pb-12">
            <div className="my-auto max-w-3xl cyber-hero-in">
              <p
                className="text-xs sm:text-[13px] font-semibold tracking-[0.24em] text-cyan-300"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                CYBERSECURITY TRAINING ACADEMY
              </p>

              <h1
                className="mt-5 text-balance text-4xl sm:text-5xl lg:text-[4.15rem] font-bold tracking-[-0.02em] text-white leading-[1.03]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                ENTER THE WORLD OF CYBERSECURITY.
              </h1>

              <p className="mt-6 max-w-2xl text-base sm:text-lg leading-relaxed text-slate-200">
                Learn cybersecurity through practical challenges, interactive labs, and real-world
                security concepts. Build the skills to understand, defend, and secure the digital
                world.
              </p>

              <div className="mt-9 flex flex-col sm:flex-row sm:items-center gap-3.5">
                <button
                  type="button"
                  onClick={handleStartOnboarding}
                  className="cyber-glow-btn-primary inline-flex min-h-[54px] items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-500 px-8 text-sm font-bold tracking-[0.06em] text-[#050a14] whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 focus-visible:ring-offset-2 focus-visible:ring-offset-[#050a14]"
                >
                  <span>ENTER CYBERARENA</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => scrollToSection('academy-intro')}
                  className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-xl border border-white/[0.18] bg-[#091220]/75 px-7 text-sm font-semibold tracking-[0.06em] text-white hover:border-cyan-400/60 hover:bg-[#0d192d]/90 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  <span>EXPLORE TRAINING</span>
                </button>
              </div>
            </div>

            {/* Quiet bottom horizon bar */}
            <div className="mt-12 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-white/[0.1] pt-6 text-xs text-slate-300">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                <span>Four training divisions</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>Controlled, safe browser labs</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>CTF arena &amp; progress tracking</span>
              </div>

              <button
                type="button"
                onClick={() => scrollToSection('academy-intro')}
                className="inline-flex items-center gap-2 self-start sm:self-auto text-xs font-medium text-cyan-300 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Scroll to explore the academy</span>
                <ChevronDown className="h-4 w-4 cyber-cue-bounce" />
              </button>
            </div>
          </div>
        )}

        {/* STAGE: PERSONALIZED ONBOARDING (Preserved 3-step flow) */}
        {stage !== 'hero' && (
          <div className="relative z-20 mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-5 sm:px-8 py-8 sm:py-12">
            <div className="rounded-2xl border border-white/[0.14] bg-[#070f1d]/96 p-6 sm:p-10 shadow-[0_32px_90px_-20px_rgba(0,0,0,0.9)]">
              <div className="mb-8">
                <div className="flex items-center justify-between text-xs font-medium text-slate-300 mb-2.5">
                  <span className="text-cyan-300">
                    {stage === 'level'
                      ? 'Step 1 of 3 — Experience Level'
                      : stage === 'interest'
                        ? 'Step 2 of 3 — Training Divisions'
                        : 'Step 3 of 3 — Ready to Launch'}
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleSkip}
                      className="text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
                    >
                      Skip setup
                    </button>
                    <span
                      className="tabular-nums text-slate-400"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {onboardingProgress}%
                    </span>
                  </div>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0c172a]">
                  <div
                    className="h-full origin-left rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-400 transition-transform duration-500 ease-out"
                    style={{ transform: `scaleX(${onboardingProgress / 100})` }}
                  />
                </div>
              </div>

              {stage === 'level' && (
                <div className="cyber-stage-in">
                  <div className="text-center max-w-xl mx-auto">
                    <h2
                      className="text-balance text-2xl sm:text-4xl font-bold text-white"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      Select your experience level
                    </h2>
                    <p className="mt-2.5 text-sm sm:text-base text-slate-300">
                      CyberArena tailors your opening room and pacing to match your foundation.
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
                          maxTilt={5}
                          onClick={() => setSelectedLevel(option.id)}
                          className={`flex flex-col rounded-xl border p-6 ${
                            isSelected
                              ? 'border-cyan-400 bg-[#0d1c33]'
                              : 'border-white/[0.1] bg-[#0a1322] hover:border-cyan-400/50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`flex h-10 w-10 items-center justify-center rounded-lg border ${
                                isSelected
                                  ? 'border-cyan-400/60 bg-cyan-400/12 text-cyan-300'
                                  : 'border-white/[0.1] bg-[#050a14] text-slate-300'
                              }`}
                            >
                              <Icon className="h-5 w-5" />
                            </span>
                            {isSelected ? (
                              <CheckCircle2 className="h-5 w-5 text-cyan-300" />
                            ) : (
                              <span
                                className="text-[11px] text-slate-400"
                                style={{ fontFamily: 'var(--font-mono)' }}
                              >
                                {option.tier}
                              </span>
                            )}
                          </div>
                          <h3 className="mt-5 text-lg font-bold text-white">{option.title}</h3>
                          <p className="mt-0.5 text-xs font-medium text-cyan-300">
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
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-white/[0.14] bg-[#0a1322] px-5 text-sm font-medium text-slate-200 hover:border-cyan-400/55 cursor-pointer"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      <span>Back</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setStage('interest')}
                      className="cyber-glow-btn-primary inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-gradient-to-r from-cyan-400 to-sky-400 px-7 text-sm font-bold text-[#050a14] cursor-pointer"
                    >
                      <span>Continue</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}

              {stage === 'interest' && (
                <div className="cyber-stage-in">
                  <div className="text-center max-w-xl mx-auto">
                    <h2
                      className="text-balance text-2xl sm:text-4xl font-bold text-white"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      Choose your training divisions
                    </h2>
                    <p className="mt-2.5 text-sm sm:text-base text-slate-300">
                      Select one or more divisions. Your first choice sets your recommended starter
                      room.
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
                          maxTilt={5}
                          onClick={() => toggleInterest(item.id)}
                          className={`flex items-start gap-4 rounded-xl border p-5 ${
                            isSelected
                              ? 'border-cyan-400 bg-[#0d1c33]'
                              : 'border-white/[0.1] bg-[#0a1322] hover:border-cyan-400/50'
                          }`}
                        >
                          <span
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border ${
                              isSelected
                                ? 'border-cyan-400/60 bg-cyan-400/12 text-cyan-300'
                                : 'border-white/[0.1] bg-[#050a14] text-slate-300'
                            }`}
                          >
                            <Icon className="h-5 w-5" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-base font-bold text-white">{item.label}</span>
                              {isSelected && (
                                <CheckCircle2 className="h-5 w-5 text-cyan-300 shrink-0" />
                              )}
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-slate-300">
                              {item.description}
                            </p>
                            <p className="mt-2.5 text-[11px] font-medium text-cyan-300 tabular-nums">
                              {count} interactive rooms{isPrimary ? ' · Primary start' : ''}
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
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-white/[0.14] bg-[#0a1322] px-5 text-sm font-medium text-slate-200 hover:border-cyan-400/55 cursor-pointer"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      <span>Back</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setStage('ready')}
                      className="cyber-glow-btn-primary inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-gradient-to-r from-cyan-400 to-sky-400 px-7 text-sm font-bold text-[#050a14] cursor-pointer"
                    >
                      <span>Finish Setup</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}

              {stage === 'ready' && (
                <div className="cyber-stage-in text-center max-w-2xl mx-auto">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl border border-emerald-400/45 bg-emerald-400/10 text-emerald-300">
                    <CheckCircle2 className="h-7 w-7" />
                  </div>

                  <p className="mt-5 text-xs font-medium text-cyan-300">
                    {selectedLevel} · {interestLabels}
                  </p>

                  <h2
                    className="mt-2 text-balance text-3xl sm:text-4xl font-bold text-white"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Your training track is ready
                  </h2>

                  <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-300">
                    Your preferences are saved locally. Begin with{' '}
                    <strong className="text-white">{recommendedPath.title}</strong>
                    {starterRoom ? (
                      <>
                        {' '}
                        inside <strong className="text-cyan-300">{starterRoom.title}</strong>.
                      </>
                    ) : (
                      '.'
                    )}
                  </p>

                  <dl className="mt-7 grid grid-cols-3 gap-3 rounded-xl border border-white/[0.1] bg-[#050a14] p-4 sm:p-5 text-xs sm:text-sm tabular-nums">
                    <div>
                      <dt className="text-slate-400 text-xs">Primary Division</dt>
                      <dd className="mt-1 font-semibold text-white">
                        {recommendedPath.shortTitle}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-400 text-xs">Rooms</dt>
                      <dd className="mt-1 font-semibold text-cyan-300">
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
                      className="cyber-glow-btn-primary inline-flex min-h-[52px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-500 px-8 text-sm font-bold tracking-wide text-[#050a14] cursor-pointer"
                    >
                      <span>ENTER CYBERARENA</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={handleGoDashboard}
                      className="inline-flex min-h-[52px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-white/[0.16] bg-[#0a1322] px-6 text-sm font-medium text-white hover:border-cyan-400/55 transition-colors cursor-pointer"
                    >
                      <LayoutDashboard className="h-4 w-4 text-cyan-300" />
                      <span>Go to Dashboard</span>
                    </button>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-center gap-4 border-t border-white/[0.08] pt-5 text-xs">
                    <button
                      type="button"
                      onClick={handleOpenArenaDirect}
                      className="inline-flex items-center gap-1.5 font-medium text-cyan-300 hover:text-white cursor-pointer"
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

      {/* LAZY-LOADED BELOW-THE-FOLD ACADEMY EXPERIENCE */}
      <Suspense fallback={<div className="min-h-[900px] bg-[#050a14]" aria-hidden="true" />}>
        <WelcomeShowcaseSections
          onStartJourney={handleStartOnboarding}
          onExploreArena={handleOpenArenaDirect}
          onSelectTrack={handleSelectTrackFromShowcase}
          onExplorePaths={handleExplorePathsClick}
          onOpenRooms={onOpenRooms}
          onOpenPractice={onOpenPractice}
          onOpenAcademy={onOpenAcademy}
          onOpenAppSecLab={onOpenAppSecLab}
          onOpenDashboard={handleGoDashboard}
        />
      </Suspense>

      {mode === 'overlay' && (
        <footer className="border-t border-white/[0.08] bg-[#040812] px-5 sm:px-8 py-6">
          <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
            <p>CyberArena — Learn. Practice. Defend. All labs run in safe browser simulations.</p>
            <button
              type="button"
              onClick={handleSkip}
              className="text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer"
            >
              Continue to Homepage
            </button>
          </div>
        </footer>
      )}
    </div>
  );
}
