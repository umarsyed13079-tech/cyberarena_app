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
    <div className="relative min-h-[calc(100vh-4rem)] bg-[#060b16] text-slate-100">
      {/* MISSION COMPLETION CELEBRATION TOAST */}
      {celebration && (
        <div
          role="status"
          className="fixed bottom-6 right-5 z-50 arena-toast-in flex items-center gap-3 rounded-2xl border border-emerald-400/60 bg-[#081a1c]/96 px-5 py-3.5 shadow-[0_18px_48px_-12px_rgba(16,185,129,0.55)]"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/50 bg-emerald-400/15 text-emerald-300">
            <CheckCircle2 className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-white">{celebration.label}</p>
            <p className="font-mono text-xs font-semibold text-emerald-300">
              +{celebration.xp} XP added to your profile
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCelebration(null)}
            aria-label="Dismiss notification"
            className="ml-2 text-slate-400 hover:text-white cursor-pointer"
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
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#22d3ee]/45 bg-[#0e1b30] shadow-[0_0_20px_-6px_rgba(34,211,238,0.65)]">
                <BrandMark className="h-5 w-5" />
              </span>
              <div className="min-w-0 leading-tight">
                <h1
                  className="truncate text-base sm:text-lg font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  3D Training World
                </h1>
                <p className="text-[11px] text-slate-400 truncate">
                  {user ? `${user.name} · @${user.username}` : (
                    <>
                      Guest Command ·{' '}
                      <button
                        type="button"
                        onClick={onOpenLogin}
                        className="text-[#22d3ee] hover:underline cursor-pointer"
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
              className="lg:hidden inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#22395f] bg-[#0d1729] px-3 text-xs font-medium text-slate-200 cursor-pointer"
            >
              <Award className="h-3.5 w-3.5 text-[#22d3ee]" />
              <span className="tabular-nums">
                {unlockedBadgesCount}/{worldBadges.length}
              </span>
            </button>
          </div>

          {/* Live Gamification Strip */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs tabular-nums">
            <div className="flex items-center gap-2 min-w-[140px]">
              <Trophy className="h-4 w-4 text-[#22d3ee] shrink-0" />
              <div className="flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-white">Lv {levelInfo.level}</span>
                  <span className="font-mono text-[#22d3ee]">{totalXp} XP</span>
                </div>
                <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-[#13223b]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#22d3ee] to-indigo-400 transition-all duration-500"
                    style={{ width: `${levelProgressPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-slate-200">
              <Flame className="h-4 w-4 text-emerald-400" />
              <span className="font-semibold">{streak}d</span>
              <span className="text-slate-400">streak</span>
            </div>

            <div className="flex items-center gap-1.5 text-slate-200">
              <Globe className="h-4 w-4 text-sky-300" />
              <span className="font-semibold">
                {unlockedZonesCount}/{TRAINING_ZONES.length}
              </span>
              <span className="text-slate-400">zones</span>
            </div>

            <div className="flex items-center gap-1.5 text-slate-200">
              <Layers className="h-4 w-4 text-violet-300" />
              <span className="font-semibold">
                {completedRoomsCount}/{TRAINING_ROOMS.length}
              </span>
              <span className="text-slate-400">rooms</span>
            </div>

            <button
              type="button"
              onClick={() => setShowBadgesDrawer((v) => !v)}
              className="hidden lg:inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#243c64] bg-[#0e1a2e] px-3 font-medium text-slate-200 hover:border-[#22d3ee]/60 hover:text-white transition-colors cursor-pointer"
            >
              <Award className="h-3.5 w-3.5 text-[#22d3ee]" />
              <span>
                Badges ({unlockedBadgesCount}/{worldBadges.length})
              </span>
            </button>
          </div>
        </div>

        {/* Zone Quick-Switch Bar */}
        <div className="border-t border-[#13223b] bg-[#070d1b]">
          <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-4 sm:px-6 lg:px-8 py-2.5">
            <button
              type="button"
              onClick={() => setActiveZone(null)}
              className={`min-h-[36px] shrink-0 rounded-lg border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeZone === null
                  ? 'border-[#22d3ee] bg-[#22d3ee]/16 text-[#22d3ee]'
                  : 'border-[#1d3152] bg-[#0d1628] text-slate-300 hover:border-[#22d3ee]/50 hover:text-white'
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
                        ? 'border-[#1d3152] bg-[#0d1628] text-slate-300 hover:border-[#22d3ee]/45 hover:text-white'
                        : 'border-[#1d2d45] bg-[#0a1220] text-slate-400 hover:border-amber-400/50'
                  }`}
                >
                  {isUnlocked ? (
                    <Icon className={`h-3.5 w-3.5 ${isSelected ? zone.accentTextClass : ''}`} />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-amber-400" />
                  )}
                  <span>{zone.shortName}</span>
                  {isDone && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  )}
                </button>
              );
            })}

            {unlockedZonesCount < TRAINING_ZONES.length && (
              <button
                type="button"
                onClick={onUnlockAllZones}
                className="ml-auto inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 text-xs font-medium text-amber-300 hover:bg-amber-400/20 transition-colors whitespace-nowrap cursor-pointer"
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
        <div className="border-b border-[#1d3152] bg-[#0a1426]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-white">Training World Badges</h2>
              <button
                type="button"
                onClick={() => setShowBadgesDrawer(false)}
                className="text-xs text-slate-400 hover:text-white cursor-pointer"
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
                      ? 'border-emerald-400/45 bg-emerald-400/8'
                      : 'border-[#1d3152] bg-[#0d1729] opacity-80'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Award
                      className={`h-5 w-5 ${
                        badge.unlocked ? 'text-emerald-300' : 'text-slate-500'
                      }`}
                    />
                    <span
                      className={`text-[10px] font-semibold ${
                        badge.unlocked ? 'text-emerald-300' : 'text-slate-400'
                      }`}
                    >
                      {badge.unlocked ? 'Unlocked' : 'Locked'}
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm font-bold text-white">{badge.title}</p>
                  <p className="mt-1 text-xs text-slate-400">{badge.description}</p>
                  <p className="mt-2 font-mono text-[10px] text-[#22d3ee]">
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
        <div className="pointer-events-none absolute bottom-4 left-4 sm:left-6 lg:left-8 max-w-md rounded-xl border border-[#22d3ee]/28 bg-[#071020]/88 px-4 py-2.5">
          <p className="text-xs font-semibold text-white">
            {selectedZoneConfig
              ? `${selectedZoneConfig.code} · ${selectedZoneConfig.name}`
              : 'Select a glowing zone to zoom in'}
          </p>
          <p className="text-[11px] text-slate-300">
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
                <p className="text-xs font-semibold tracking-wide text-[#22d3ee]">
                  Command Overview
                </p>
                <h2
                  className="mt-1 text-2xl sm:text-3xl font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Choose Your Training Zone
                </h2>
              </div>
              <p className="text-xs text-slate-400">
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
                    className={`flex flex-col rounded-2xl border p-5 ${
                      isUnlocked
                        ? 'border-[#1e3357] bg-gradient-to-b from-[#0e1a2e] to-[#0a1220] hover:border-[#22d3ee]/60'
                        : 'border-[#1d2d45] bg-[#0a1120] hover:border-amber-400/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`flex h-11 w-11 items-center justify-center rounded-xl border ${
                          isUnlocked
                            ? `${zone.accentBorderClass} ${zone.accentBgClass} ${zone.accentTextClass}`
                            : 'border-slate-700 bg-slate-900 text-slate-400'
                        }`}
                      >
                        {isUnlocked ? (
                          <Icon className="h-5 w-5" />
                        ) : (
                          <Lock className="h-5 w-5 text-amber-400" />
                        )}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                        {stats.completedRooms}/{stats.totalRooms} rooms
                      </span>
                    </div>

                    <h3 className="mt-4 text-lg font-bold text-white">{zone.name}</h3>
                    <p className={`mt-0.5 text-xs font-medium ${zone.accentTextClass}`}>
                      {zone.tagline}
                    </p>
                    <p className="mt-2.5 flex-1 text-xs leading-relaxed text-slate-400">
                      {isUnlocked ? zone.description : zone.unlockRequirementLabel}
                    </p>

                    <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#070d18]">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${stats.percent}%`,
                          backgroundColor: isUnlocked ? zone.accentHex : '#475569',
                        }}
                      />
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs">
                      <span
                        className={`font-semibold ${
                          isUnlocked ? zone.accentTextClass : 'text-amber-300'
                        }`}
                      >
                        {isUnlocked ? 'Enter Zone' : 'Preview / Unlock'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-400">
                        {isDone && (
                          <span className="text-emerald-400 font-medium">Drill OK ·</span>
                        )}
                        <Zap className="h-3 w-3 text-[#22d3ee]" />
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
            className="arena-card-interactive flex items-center justify-between rounded-2xl border border-[#1d3152] bg-[#0d1628] p-5 text-left cursor-pointer"
          >
            <div>
              <p className="text-sm font-bold text-white">All Training Rooms</p>
              <p className="mt-1 text-xs text-slate-400">
                Browse all {TRAINING_ROOMS.length} interactive rooms
              </p>
            </div>
            <ArrowRight className="h-4 w-4 text-[#22d3ee] shrink-0" />
          </button>

          <button
            type="button"
            onClick={onExplorePaths}
            className="arena-card-interactive flex items-center justify-between rounded-2xl border border-[#1d3152] bg-[#0d1628] p-5 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Compass className="h-5 w-5 text-[#22d3ee] shrink-0" />
              <div>
                <p className="text-sm font-bold text-white">Learning Paths</p>
                <p className="mt-1 text-xs text-slate-400">Structured 4-track curriculum</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-[#22d3ee] shrink-0" />
          </button>

          <button
            type="button"
            onClick={onEnterTrainingArena}
            className="arena-card-interactive flex items-center justify-between rounded-2xl border border-emerald-400/35 bg-[#0a1a22] p-5 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Flag className="h-5 w-5 text-emerald-400 shrink-0" />
              <div>
                <p className="text-sm font-bold text-white">CTF Challenge Arena</p>
                <p className="mt-1 text-xs text-slate-400">Capture flags across 5 categories</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-emerald-400 shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
}
