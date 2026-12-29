import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  TRAINING_ZONES,
  WORLD_ACHIEVEMENT_BADGES,
  type CommandZoneId,
} from '../data/trainingWorldData';
import { ONBOARDING_PREFS_KEY } from '../components/WelcomeExperience';
import type { UserProfile } from '../types';

export interface TrainingWorldStorageState {
  completedDrills: CommandZoneId[];
  manuallyUnlockedZones: CommandZoneId[];
  lastVisitedZone: CommandZoneId | null;
}

const STORAGE_BASE_KEY = 'cyberarena_training_world_v1';

const DEFAULT_STATE: TrainingWorldStorageState = {
  completedDrills: [],
  manuallyUnlockedZones: [],
  lastVisitedZone: null,
};

function getStorageKey(user: UserProfile | null): string {
  if (!user || user.isDemo) return STORAGE_BASE_KEY;
  return `${STORAGE_BASE_KEY}:${user.id}`;
}

function readOnboardingInterests(): CommandZoneId[] {
  try {
    const raw = window.localStorage.getItem(ONBOARDING_PREFS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { interest?: CommandZoneId; interests?: CommandZoneId[] };
    const result: CommandZoneId[] = [];
    if (parsed.interest) result.push(parsed.interest);
    if (Array.isArray(parsed.interests)) {
      for (const id of parsed.interests) {
        if (!result.includes(id)) result.push(id);
      }
    }
    return result;
  } catch {
    return [];
  }
}

function readState(storageKey: string): TrainingWorldStorageState {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<TrainingWorldStorageState>;
    return {
      completedDrills: Array.isArray(parsed.completedDrills) ? parsed.completedDrills : [],
      manuallyUnlockedZones: Array.isArray(parsed.manuallyUnlockedZones)
        ? parsed.manuallyUnlockedZones
        : [],
      lastVisitedZone: parsed.lastVisitedZone ?? null,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function writeState(storageKey: string, state: TrainingWorldStorageState): void {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    // Ignore restricted storage environments.
  }
}

export function useTrainingWorldState(
  user: UserProfile | null,
  completedRoomsCount: number,
  baseTotalXp: number,
) {
  const storageKey = useMemo(() => getStorageKey(user), [user]);
  const [state, setState] = useState<TrainingWorldStorageState>(() =>
    typeof window !== 'undefined' ? readState(storageKey) : DEFAULT_STATE,
  );

  const [onboardingInterests, setOnboardingInterests] = useState<CommandZoneId[]>(() =>
    typeof window !== 'undefined' ? readOnboardingInterests() : [],
  );

  useEffect(() => {
    setState(readState(storageKey));
    setOnboardingInterests(readOnboardingInterests());
  }, [storageKey]);

  useEffect(() => {
    writeState(storageKey, state);
  }, [storageKey, state]);

  const trainingWorldXp = useMemo(
    () =>
      state.completedDrills.reduce((sum, zoneId) => {
        const zone = TRAINING_ZONES.find((z) => z.id === zoneId);
        return sum + (zone?.drill.xpReward ?? 0);
      }, 0),
    [state.completedDrills],
  );

  const effectiveTotalXp = baseTotalXp + trainingWorldXp;

  const isZoneUnlocked = useCallback(
    (zoneId: CommandZoneId): boolean => {
      const zone = TRAINING_ZONES.find((z) => z.id === zoneId);
      if (!zone) return false;
      if (zone.unlockMinRooms === 0 && zone.unlockMinXp === 0) return true;
      if (state.manuallyUnlockedZones.includes(zoneId)) return true;
      if (onboardingInterests.includes(zoneId)) return true;
      return (
        completedRoomsCount >= zone.unlockMinRooms || effectiveTotalXp >= zone.unlockMinXp
      );
    },
    [completedRoomsCount, effectiveTotalXp, onboardingInterests, state.manuallyUnlockedZones],
  );

  const unlockedZonesCount = useMemo(
    () => TRAINING_ZONES.filter((z) => isZoneUnlocked(z.id)).length,
    [isZoneUnlocked],
  );

  const worldBadges = useMemo(
    () =>
      WORLD_ACHIEVEMENT_BADGES.map((badge) => ({
        ...badge,
        unlocked: badge.check({
          completedDrills: state.completedDrills,
          completedRoomsCount,
          unlockedZonesCount,
          totalXp: effectiveTotalXp,
        }),
      })),
    [state.completedDrills, completedRoomsCount, unlockedZonesCount, effectiveTotalXp],
  );

  const completeZoneDrill = useCallback(
    (zoneId: CommandZoneId): { awardedXp: number } => {
      const zone = TRAINING_ZONES.find((z) => z.id === zoneId);
      if (!zone) return { awardedXp: 0 };
      if (state.completedDrills.includes(zoneId)) return { awardedXp: 0 };
      setState((prev) => {
        if (prev.completedDrills.includes(zoneId)) return prev;
        return {
          ...prev,
          completedDrills: [...prev.completedDrills, zoneId],
        };
      });
      return { awardedXp: zone.drill.xpReward };
    },
    [state.completedDrills],
  );

  const unlockZoneEarly = useCallback((zoneId: CommandZoneId) => {
    setState((prev) => {
      if (prev.manuallyUnlockedZones.includes(zoneId)) return prev;
      return {
        ...prev,
        manuallyUnlockedZones: [...prev.manuallyUnlockedZones, zoneId],
      };
    });
  }, []);

  const unlockAllZones = useCallback(() => {
    setState((prev) => ({
      ...prev,
      manuallyUnlockedZones: TRAINING_ZONES.map((z) => z.id),
    }));
  }, []);

  const recordVisitedZone = useCallback((zoneId: CommandZoneId) => {
    setState((prev) => ({
      ...prev,
      lastVisitedZone: zoneId,
    }));
  }, []);

  const resetWorldDrills = useCallback(() => {
    setState((prev) => ({
      ...prev,
      completedDrills: [],
    }));
  }, []);

  return {
    trainingWorldState: state,
    trainingWorldXp,
    unlockedZonesCount,
    onboardingInterests,
    worldBadges,
    isZoneUnlocked,
    completeZoneDrill,
    unlockZoneEarly,
    unlockAllZones,
    recordVisitedZone,
    resetWorldDrills,
  };
}
