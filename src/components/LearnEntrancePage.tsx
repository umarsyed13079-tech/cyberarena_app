import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Code2,
  Compass,
  Flag,
  Flame,
  Globe,
  Layers,
  Lock,
  Network,
  ShieldCheck,
  TerminalSquare,
  Trophy,
  Unlock,
  X,
  Zap,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { CyberCommandCenter3D } from './CyberCommandCenter3D';
import { ZoneMissionPanel } from './ZoneMissionPanel';
import { CyberCard3D } from './CyberCard3D';
import { TRAINING_ROOMS, type RoomPathId } from '../data/roomsData';
import {
  TRAINING_ZONES,
  type CommandZoneId,
  type WorldAchievementBadge,
} from '../data/trainingWorldData';
import type { LevelInfo, UserProfile } from '../types';

interface LearnEntrancePageProps {
  user: UserProfile | null;
  totalXp: number;
  levelInfo: LevelInfo;
  streak: number;
  completedRoomsCount: number;
  initialZone?: CommandZoneId | null;
  completedDrills: CommandZoneId[];
  unlockedZonesCount: number;
  worldBadges: Array<WorldAchievementBadge & { unlocked: boolean }>;
  isZoneUnlocked: (zoneId: CommandZoneId) => boolean;
  onCompleteDrill: (zoneId: CommandZoneId) => { awardedXp: number };
  onUnlockEarly: (zoneId: CommandZoneId) => void;
  onUnlockAllZones: () => void;
  onRecordVisitedZone: (zoneId: CommandZoneId) => void;
  getPathProgress: (pathId: RoomPathId) => {
    totalRooms: number;
    completedRooms: number;
    percent: number;
  };
  getRoomProgress: (roomId: string) => {
    doneTasks: number;
    totalTasks: number;
    percent: number;
    completed: boolean;
  };
  onStartLearning: () => void;
  onExplorePaths: () => void;
  onEnterTrainingArena: () => void;
  onOpenRoom: (slug: string) => void;
  onOpenLogin: () => void;
}

const ZONE_ICONS: Record<CommandZoneId, typeof Network> = {
  networking: Network,
  linux: TerminalSquare,
  python: Code2,
  'web-security': ShieldCheck,
};

export function LearnEntrancePage({
  user,
  totalXp,
  levelInfo,
  streak,
  completedRoomsCount,
  initialZone = null,
  completedDrills,
  unlockedZonesCount,
  worldBadges,
  isZoneUnlocked,
  onCompleteDrill,
  onUnlockEarly,
  onUnlockAllZones,
  onRecordVisitedZone,
  getPathProgress,
  getRoomProgress,
  onStartLearning,
  onExplorePaths,
  onEnterTrainingArena,
  onOpenRoom,
  onOpenLogin,
}: LearnEntrancePageProps) {
  const [activeZone, setActiveZone] = useState<CommandZoneId | null>(initialZone);
  const [showBadgesDrawer, setShowBadgesDrawer] = useState(false);
  const [celebration, setCelebration] = useState<{ label: string; xp: number } | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialZone) {
      setActiveZone(initialZone);
    }
  }, [initialZone]);

  useEffect(() => {
    if (!celebration) return;
    const timer = window.setTimeout(() => setCelebration(null), 4000);
    return () => window.clearTimeout(timer);
  }, [celebration]);

  const unlockedMap = useMemo<Record<CommandZoneId, boolean>>(
    () => ({
      networking: isZoneUnlocked('networking'),
      linux: isZoneUnlocked('linux'),
      python: isZoneUnlocked('python'),
      'web-security': isZoneUnlocked('web-security'),
    }),
    [isZoneUnlocked],
  );

  const selectedZoneConfig = activeZone
    ? TRAINING_ZONES.find((z) => z.id === activeZone) ?? null
    : null;

  const unlockedBadgesCount = worldBadges.filter((b) => b.unlocked).length;
  const levelSpan =
    levelInfo.nextXp !== null ? Math.max(levelInfo.nextXp - levelInfo.minXp, 1) : 1;
  const levelProgressPct =
    levelInfo.nextXp !== null
      ? Math.min(Math.round(((totalXp - levelInfo.minXp) / levelSpan) * 100), 100)
      : 100;

  const handleSelectZone = (zoneId: CommandZoneId) => {
    setActiveZone(zoneId);
    onRecordVisitedZone(zoneId);
    window.requestAnimationFrame(() => {
      if (panelRef.current) {
        panelRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  };

  const handleCompleteZoneDrill = (zoneId: CommandZoneId) => {
    const res = onCompleteDrill(zoneId);
    if (res.awardedXp > 0) {
      const z = TRAINING_ZONES.find((item) => item.id === zoneId);
      setCelebration({
        label: `${z?.shortName ?? 'Zone'} drill cleared!`,
        xp: res.awardedXp,
      });
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-4rem)] bg-[#111111] text-[#F5F5F4]">
      {/* MISSION COMPLETION CELEBRATION TOAST */}
      {celebration && (
        <div
          role="status"
          className="fixed bottom-6 right-5 z-50 arena-toast-in flex items-center gap-3 rounded-xl border -[#34D399]/60 bg-[#081a1c]/96 px-5 py-3.5"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border -[#34D399]/50 -[#34D399]/15 text-[#34D399]">
            <CheckCircle2 className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-white">{celebration.label}</p>
            <p className="font-mono text-xs font-semibold text-[#34D399]">
              +{celebration.xp} XP added to your profile
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCelebration(null)}
            aria-label="Dismiss notification"
            className="ml-2 text-[#A8A29E] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* TOP COMMAND CENTER HUD */}
      <div className="border-b border-[#182a48] bg-[#080f1f]/95">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 sm:px-6 lg:px-8 py-3.5 lg:flex-row lg:items-center lg:justify-between">
          {/* Identity + Command Hub Title */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#34D399]/45 bg-[#0e1b30]">
                <BrandMark className="h-5 w-5" />
              </span>
              <div className="min-w-0 leading-tight">
                <h1
                  className="truncate text-base sm:text-lg font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  3D Training World
                </h1>
                <p className="text-[11px] text-[#A8A29E] truncate">
                  {user ? `${user.name} · @${user.username}` : (
                    <>
                      Guest Command ·{' '}
                      <button
                        type="button"
                        onClick={onOpenLogin}
                        className="text-[#34D399] hover:underline cursor-pointer"
                      >
                        Sign in
                      </button>
                    </>
                  )}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowBadgesDrawer((v) => !v)}
              className="lg:hidden inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#2E2E2E] bg-[#1A1A1A] px-3 text-xs font-medium text-[#F5F5F4] cursor-pointer"
            >
              <Award className="h-3.5 w-3.5 text-[#34D399]" />
              <span className="tabular-nums">
                {unlockedBadgesCount}/{worldBadges.length}
              </span>
            </button>
          </div>

          {/* Live Gamification Strip */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs tabular-nums">
            <div className="flex items-center gap-2 min-w-[140px]">
              <Trophy className="h-4 w-4 text-[#34D399] shrink-0" />
              <div className="flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-white">Lv {levelInfo.level}</span>
                  <span className="font-mono text-[#34D399]">{totalXp} XP</span>
                </div>
                <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-[#2E2E2E]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#34D399] to-[#34D399] transition-all duration-500"
                    style={{ width: `${levelProgressPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-[#F5F5F4]">
              <Flame className="h-4 w-4 text-[#34D399]" />
              <span className="font-semibold">{streak}d</span>
              <span className="text-[#A8A29E]">streak</span>
            </div>

            <div className="flex items-center gap-1.5 text-[#F5F5F4]">
              <Globe className="h-4 w-4 text-[#34D399]" />
              <span className="font-semibold">
                {unlockedZonesCount}/{TRAINING_ZONES.length}
              </span>
              <span className="text-[#A8A29E]">zones</span>
            </div>

            <div className="flex items-center gap-1.5 text-[#F5F5F4]">
              <Layers className="h-4 w-4 text-violet-300" />
              <span className="font-semibold">
                {completedRoomsCount}/{TRAINING_ROOMS.length}
              </span>
              <span className="text-[#A8A29E]">rooms</span>
            </div>

            <button
              type="button"
              onClick={() => setShowBadgesDrawer((v) => !v)}
              className="hidden lg:inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#243c64] bg-[#0e1a2e] px-3 font-medium text-[#F5F5F4] hover:border-[#34D399]/60 hover:text-white transition-colors cursor-pointer"
            >
              <Award className="h-3.5 w-3.5 text-[#34D399]" />
              <span>
                Badges ({unlockedBadgesCount}/{worldBadges.length})
              </span>
            </button>
          </div>
        </div>

        {/* Zone Quick-Switch Bar */}
        <div className="border-t border-[#2E2E2E] bg-[#070d1b]">
          <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-4 sm:px-6 lg:px-8 py-2.5">
            <button
              type="button"
              onClick={() => setActiveZone(null)}
              className={`min-h-[36px] shrink-0 rounded-lg border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeZone === null
                  ? 'border-[#34D399] bg-[#34D399]/16 text-[#34D399]'
                  : 'border-[#2E2E2E] bg-[#1A1A1A] text-[#A8A29E] hover:border-[#34D399]/50 hover:text-white'
              }`}
            >
              Command Hub
            </button>

            {TRAINING_ZONES.map((zone) => {
              const Icon = ZONE_ICONS[zone.id];
              const isUnlocked = unlockedMap[zone.id];
              const isSelected = activeZone === zone.id;
              const isDone = completedDrills.includes(zone.id);
              return (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => handleSelectZone(zone.id)}
                  className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    isSelected
                      ? `${zone.accentBorderClass} ${zone.accentBgClass} text-white`
                      : isUnlocked
                        ? 'border-[#2E2E2E] bg-[#1A1A1A] text-[#A8A29E] hover:border-[#34D399]/45 hover:text-white'
                        : 'border-[#1d2d45] bg-[#0a1220] text-[#A8A29E] hover:-[#FBBF24]/50'
                  }`}
                >
                  {isUnlocked ? (
                    <Icon className={`h-3.5 w-3.5 ${isSelected ? zone.accentTextClass : ''}`} />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-[#FBBF24]" />
                  )}
                  <span>{zone.shortName}</span>
                  {isDone && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#34D399]" />
                  )}
                </button>
              );
            })}

            {unlockedZonesCount < TRAINING_ZONES.length && (
              <button
                type="button"
                onClick={onUnlockAllZones}
                className="ml-auto inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border -[#FBBF24]/40 -[#FBBF24]/10 px-3 text-xs font-medium text-[#FBBF24] hover:-[#FBBF24]/20 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Unlock className="h-3.5 w-3.5" />
                <span>Unlock All Zones</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ACHIEVEMENT BADGES DRAWER */}
      {showBadgesDrawer && (
        <div className="border-b border-[#2E2E2E] bg-[#0a1426]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-white">Training World Badges</h2>
              <button
                type="button"
                onClick={() => setShowBadgesDrawer(false)}
                className="text-xs text-[#A8A29E] hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {worldBadges.map((badge) => (
                <div
                  key={badge.id}
                  className={`rounded-xl border p-4 ${
                    badge.unlocked
                      ? '-[#34D399]/45 -[#34D399]/8'
                      : 'border-[#2E2E2E] bg-[#1A1A1A] opacity-80'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Award
                      className={`h-5 w-5 ${
                        badge.unlocked ? 'text-[#34D399]' : 'text-[#A8A29E]'
                      }`}
                    />
                    <span
                      className={`text-[10px] font-semibold ${
                        badge.unlocked ? 'text-[#34D399]' : 'text-[#A8A29E]'
                      }`}
                    >
                      {badge.unlocked ? 'Unlocked' : 'Locked'}
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm font-bold text-white">{badge.title}</p>
                  <p className="mt-1 text-xs text-[#A8A29E]">{badge.description}</p>
                  <p className="mt-2 font-mono text-[10px] text-[#34D399]">
                    {badge.requirementLabel}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MAIN 3D CYBER COMMAND CENTER VIEWPORT */}
      <section className="relative h-[380px] sm:h-[460px] lg:h-[520px] w-full border-b border-[#182a48]">
        <CyberCommandCenter3D
          activeZone={activeZone}
          unlockedMap={unlockedMap}
          completedDrills={completedDrills}
          onSelectZone={handleSelectZone}
        />

        {/* Subtle bottom-left floating instruction badge (zero backdrop-blur over WebGL) */}
        <div className="pointer-events-none absolute bottom-4 left-4 sm:left-6 lg:left-8 max-w-md rounded-xl border border-[#34D399]/28 bg-[#071020]/88 px-4 py-2.5">
          <p className="text-xs font-semibold text-white">
            {selectedZoneConfig
              ? `${selectedZoneConfig.code} · ${selectedZoneConfig.name}`
              : 'Select a glowing zone to zoom in'}
          </p>
          <p className="text-[11px] text-[#A8A29E]">
            {selectedZoneConfig
              ? selectedZoneConfig.tagline
              : 'Click any 3D hub in the command deck or use the zone tabs above.'}
          </p>
        </div>
      </section>

      {/* MISSION CONTROL DECK BELOW 3D VIEWPORT */}
      <div ref={panelRef} className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
        {selectedZoneConfig ? (
          <ZoneMissionPanel
            zone={selectedZoneConfig}
            isUnlocked={unlockedMap[selectedZoneConfig.id]}
            isDrillCompleted={completedDrills.includes(selectedZoneConfig.id)}
            getRoomProgress={getRoomProgress}
            onBackToOverview={() => setActiveZone(null)}
            onStartMission={onOpenRoom}
            onCompleteDrill={handleCompleteZoneDrill}
            onUnlockEarly={onUnlockEarly}
          />
        ) : (
          /* OVERVIEW: 4 Interactive Zone Cards */
          <div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-semibold tracking-wide text-[#34D399]">
                  Command Overview
                </p>
                <h2
                  className="mt-1 text-2xl sm:text-3xl font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Choose Your Training Zone
                </h2>
              </div>
              <p className="text-xs text-[#A8A29E]">
                All zones run in safe, browser-only simulations.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {TRAINING_ZONES.map((zone) => {
                const Icon = ZONE_ICONS[zone.id];
                const isUnlocked = unlockedMap[zone.id];
                const isDone = completedDrills.includes(zone.id);
                const stats = getPathProgress(zone.id);

                return (
                  <CyberCard3D
                    key={zone.id}
                    asButton
                    onClick={() => handleSelectZone(zone.id)}
                    glowColor={zone.glowRgba}
                    maxTilt={8}
                    className={`flex flex-col rounded-xl border p-5 ${
                      isUnlocked
                        ? 'border-[#1e3357] bg-gradient-to-b from-[#0e1a2e] to-[#0a1220] hover:border-[#34D399]/60'
                        : 'border-[#1d2d45] bg-[#0a1120] hover:-[#FBBF24]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`flex h-11 w-11 items-center justify-center rounded-xl border ${
                          isUnlocked
                            ? `${zone.accentBorderClass} ${zone.accentBgClass} ${zone.accentTextClass}`
                            : 'border-[#2E2E2E] bg-[#111111] text-[#A8A29E]'
                        }`}
                      >
                        {isUnlocked ? (
                          <Icon className="h-5 w-5" />
                        ) : (
                          <Lock className="h-5 w-5 text-[#FBBF24]" />
                        )}
                      </span>
                      <span className="font-mono text-[11px] text-[#A8A29E] tabular-nums">
                        {stats.completedRooms}/{stats.totalRooms} rooms
                      </span>
                    </div>

                    <h3 className="mt-4 text-lg font-bold text-white">{zone.name}</h3>
                    <p className={`mt-0.5 text-xs font-medium ${zone.accentTextClass}`}>
                      {zone.tagline}
                    </p>
                    <p className="mt-2.5 flex-1 text-xs leading-relaxed text-[#A8A29E]">
                      {isUnlocked ? zone.description : zone.unlockRequirementLabel}
                    </p>

                    <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#070d18]">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${stats.percent}%`,
                          backgroundColor: isUnlocked ? zone.accentHex : '#2E2E2E',
                        }}
                      />
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs">
                      <span
                        className={`font-semibold ${
                          isUnlocked ? zone.accentTextClass : 'text-[#FBBF24]'
                        }`}
                      >
                        {isUnlocked ? 'Enter Zone' : 'Preview / Unlock'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#A8A29E]">
                        {isDone && (
                          <span className="text-[#34D399] font-medium">Drill OK ·</span>
                        )}
                        <Zap className="h-3 w-3 text-[#34D399]" />
                        <span className="tabular-nums">+{zone.drill.xpReward}</span>
                      </span>
                    </div>
                  </CyberCard3D>
                );
              })}
            </div>
          </div>
        )}

        {/* Quick Navigation Strip to Existing CyberArena Features */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-[#162540] pt-8">
          <button
            type="button"
            onClick={onStartLearning}
            className="arena-card-interactive flex items-center justify-between rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-5 text-left cursor-pointer"
          >
            <div>
              <p className="text-sm font-bold text-white">All Training Rooms</p>
              <p className="mt-1 text-xs text-[#A8A29E]">
                Browse all {TRAINING_ROOMS.length} interactive rooms
              </p>
            </div>
            <ArrowRight className="h-4 w-4 text-[#34D399] shrink-0" />
          </button>

          <button
            type="button"
            onClick={onExplorePaths}
            className="arena-card-interactive flex items-center justify-between rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-5 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Compass className="h-5 w-5 text-[#34D399] shrink-0" />
              <div>
                <p className="text-sm font-bold text-white">Learning Paths</p>
                <p className="mt-1 text-xs text-[#A8A29E]">Structured 4-track curriculum</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-[#34D399] shrink-0" />
          </button>

          <button
            type="button"
            onClick={onEnterTrainingArena}
            className="arena-card-interactive flex items-center justify-between rounded-xl border -[#34D399]/35 bg-[#0a1a22] p-5 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Flag className="h-5 w-5 text-[#34D399] shrink-0" />
              <div>
                <p className="text-sm font-bold text-white">CTF Challenge Arena</p>
                <p className="mt-1 text-xs text-[#A8A29E]">Capture flags across 5 categories</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-[#34D399] shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
}
