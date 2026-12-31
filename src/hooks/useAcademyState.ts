import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ACADEMY_BADGES,
  ACADEMY_LABS,
  ACADEMY_MODULES,
  MYSTERY_LAB_IDS,
  type AcademyTier,
  type VulnCategory,
} from '../data/academyData';
import {
  INITIAL_TRAFFIC_LOG,
  type SimulatedHttpRecord,
} from '../data/academyContentData';
import type { UserProfile } from '../types';
import { isSupabaseConfigured } from '../utils/supabase';
import { claimVerifiedProgress, fetchUserProgressRows } from '../utils/cloudProgress';

export interface ExamAttemptRecord {
  id: string;
  examId: string;
  examTitle: string;
  scorePercent: number;
  passed: boolean;
  correctCount: number;
  totalQuestions: number;
  timestamp: string;
}

export interface AcademyStorageState {
  completedLabIds: string[];
  noHintLabIds: string[];
  hintsRevealed: Record<string, number>;
  bookmarkedLabIds: string[];
  completedModuleIds: string[];
  solvedMysteryIds: string[];
  examHistory: ExamAttemptRecord[];
  activeDates: string[];
  recentActivity: Array<{
    id: string;
    label: string;
    xp: number;
    timestamp: string;
    type: 'lab' | 'module' | 'mystery' | 'exam';
  }>;
}

const STORAGE_BASE_KEY = 'cyberarena_web_academy_v1';

const DEFAULT_STATE: AcademyStorageState = {
  completedLabIds: [],
  noHintLabIds: [],
  hintsRevealed: {},
  bookmarkedLabIds: [],
  completedModuleIds: [],
  solvedMysteryIds: [],
  examHistory: [],
  activeDates: [],
  recentActivity: [],
};

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function computeStreak(activeDates: string[]): number {
  if (activeDates.length === 0) return 0;
  const set = new Set(activeDates);
  const d = new Date();
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (set.has(key)) {
      streak++;
      d.setDate(d.getDate() - 1);
    } else if (i === 0) {
      d.setDate(d.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

function getStorageKey(user: UserProfile | null): string {
  if (!user || user.isDemo) return STORAGE_BASE_KEY;
  return `${STORAGE_BASE_KEY}:${user.id}`;
}

function readState(storageKey: string): AcademyStorageState {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<AcademyStorageState>;
    const validLabIds = new Set(ACADEMY_LABS.map((l) => l.id));
    const validModuleIds = new Set(ACADEMY_MODULES.map((m) => m.id));
    const filterIds = (value: unknown, allow: Set<string>): string[] =>
      Array.isArray(value)
        ? Array.from(new Set(value.filter((id): id is string => typeof id === 'string' && allow.has(id))))
        : [];
    return {
      completedLabIds: filterIds(parsed.completedLabIds, validLabIds),
      noHintLabIds: filterIds(parsed.noHintLabIds, validLabIds),
      hintsRevealed:
        parsed.hintsRevealed && typeof parsed.hintsRevealed === 'object'
          ? parsed.hintsRevealed
          : {},
      bookmarkedLabIds: filterIds(parsed.bookmarkedLabIds, validLabIds),
      completedModuleIds: filterIds(parsed.completedModuleIds, validModuleIds),
      solvedMysteryIds: filterIds(parsed.solvedMysteryIds, validLabIds),
      examHistory: Array.isArray(parsed.examHistory) ? parsed.examHistory.slice(0, 30) : [],
      activeDates: Array.isArray(parsed.activeDates)
        ? parsed.activeDates.filter((d): d is string => typeof d === 'string')
        : [],
      recentActivity: Array.isArray(parsed.recentActivity)
        ? parsed.recentActivity.slice(0, 25)
        : [],
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function useAcademyState(user: UserProfile | null) {
  const storageKey = useMemo(() => getStorageKey(user), [user]);
  const [state, setState] = useState<AcademyStorageState>(() =>
    typeof window !== 'undefined' ? readState(storageKey) : DEFAULT_STATE,
  );
  const [trafficLog, setTrafficLog] = useState<SimulatedHttpRecord[]>(INITIAL_TRAFFIC_LOG);
  const [repeaterSeed, setRepeaterSeed] = useState<SimulatedHttpRecord | null>(null);

  useEffect(() => {
    setState(readState(storageKey));

    if (!user || user.isDemo || !isSupabaseConfigured) return;

    let cancelled = false;
    void fetchUserProgressRows(user.id).then((rows) => {
      if (cancelled) return;
      const labRows = rows.filter((row) => row.item_type === 'academy_lab');
      if (labRows.length === 0) return;

      setState((prev) => {
        const nextCompleted = new Set(prev.completedLabIds);
        const nextDates = new Set(prev.activeDates);
        const newActivity: AcademyStorageState['recentActivity'] = [];

        for (const row of labRows) {
          const date = new Date(row.completed_at);
          if (!Number.isNaN(date.getTime())) {
            nextDates.add(
              `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
            );
          }

          if (!nextCompleted.has(row.item_id)) {
            nextCompleted.add(row.item_id);
            const lab = ACADEMY_LABS.find((l) => l.id === row.item_id);
            newActivity.push({
              id: row.id ?? `cloud-academy-${row.item_id}`,
              label: `Solved lab: ${lab?.title ?? row.item_id}`,
              xp: row.xp_awarded || lab?.xp || 100,
              timestamp: row.completed_at,
              type: 'lab',
            });
          }
        }

        const existingIds = new Set(prev.recentActivity.map((a) => a.id));
        const mergedActivity = [
          ...prev.recentActivity,
          ...newActivity.filter((a) => !existingIds.has(a.id)),
        ]
          .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
          .slice(0, 25);

        return {
          ...prev,
          completedLabIds: Array.from(nextCompleted),
          activeDates: Array.from(nextDates),
          recentActivity: mergedActivity,
        };
      });
    });

    return () => {
      cancelled = true;
    };
  }, [storageKey, user?.id, user?.isDemo]);

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [storageKey, state]);

  const appendTraffic = useCallback((record: Omit<SimulatedHttpRecord, 'id' | 'timestamp'>) => {
    const now = new Date();
    const timestamp = now.toTimeString().slice(0, 8);
    const entry: SimulatedHttpRecord = {
      ...record,
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp,
    };
    setTrafficLog((prev) => [entry, ...prev].slice(0, 60));
    return entry;
  }, []);

  const revealHint = useCallback((labId: string) => {
    setState((prev) => {
      const current = prev.hintsRevealed[labId] ?? 0;
      if (current >= 3) return prev;
      return {
        ...prev,
        hintsRevealed: {
          ...prev.hintsRevealed,
          [labId]: current + 1,
        },
      };
    });
  }, []);

  const toggleBookmark = useCallback((labId: string) => {
    setState((prev) => {
      const exists = prev.bookmarkedLabIds.includes(labId);
      return {
        ...prev,
        bookmarkedLabIds: exists
          ? prev.bookmarkedLabIds.filter((id) => id !== labId)
          : [...prev.bookmarkedLabIds, labId],
      };
    });
  }, []);

  const toggleModuleComplete = useCallback((moduleId: string) => {
    const mod = ACADEMY_MODULES.find((m) => m.id === moduleId);
    if (!mod) return;
    setState((prev) => {
      const done = prev.completedModuleIds.includes(moduleId);
      const today = getTodayKey();
      const nextModules = done
        ? prev.completedModuleIds.filter((id) => id !== moduleId)
        : [...prev.completedModuleIds, moduleId];
      const nextDates = prev.activeDates.includes(today)
        ? prev.activeDates
        : [...prev.activeDates, today];
      return {
        ...prev,
        completedModuleIds: nextModules,
        activeDates: done ? prev.activeDates : nextDates,
        recentActivity: done
          ? prev.recentActivity
          : [
              {
                id: `${Date.now()}`,
                label: `Completed module: ${mod.title}`,
                xp: mod.xp,
                timestamp: new Date().toISOString(),
                type: 'module' as const,
              },
              ...prev.recentActivity,
            ].slice(0, 25),
      };
    });
  }, []);

  const completeLab = useCallback(
    (labId: string, isMysteryAttempt = false): { awardedXp: number; bonusAwarded: boolean } => {
      const lab = ACADEMY_LABS.find((l) => l.id === labId);
      if (!lab) return { awardedXp: 0, bonusAwarded: false };

      const alreadyDone = state.completedLabIds.includes(labId);
      const alreadyMystery = state.solvedMysteryIds.includes(labId);
      const hintsUsed = state.hintsRevealed[labId] ?? 0;
      const bonusAwarded = hintsUsed === 0 && !alreadyDone;
      const baseEarned = alreadyDone ? 0 : lab.xp;
      const bonusEarned = bonusAwarded ? lab.noHintBonusXp : 0;
      const mysteryBonus = isMysteryAttempt && !alreadyMystery ? 75 : 0;
      const awardedXp = baseEarned + bonusEarned + mysteryBonus;

      setState((prev) => {
        const today = getTodayKey();
        const nextCompleted = prev.completedLabIds.includes(labId)
          ? prev.completedLabIds
          : [...prev.completedLabIds, labId];
        const nextNoHint =
          bonusAwarded && !prev.noHintLabIds.includes(labId)
            ? [...prev.noHintLabIds, labId]
            : prev.noHintLabIds;
        const nextMystery =
          isMysteryAttempt && !prev.solvedMysteryIds.includes(labId)
            ? [...prev.solvedMysteryIds, labId]
            : prev.solvedMysteryIds;
        const nextDates = prev.activeDates.includes(today)
          ? prev.activeDates
          : [...prev.activeDates, today];

        const nextActivity =
          awardedXp > 0
            ? [
                {
                  id: `${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                  label: isMysteryAttempt
                    ? `Mystery solved: ${lab.title}`
                    : `Solved lab: ${lab.title}`,
                  xp: awardedXp,
                  timestamp: new Date().toISOString(),
                  type: isMysteryAttempt ? ('mystery' as const) : ('lab' as const),
                },
                ...prev.recentActivity,
              ].slice(0, 25)
            : prev.recentActivity;

        return {
          ...prev,
          completedLabIds: nextCompleted,
          noHintLabIds: nextNoHint,
          solvedMysteryIds: nextMystery,
          activeDates: nextDates,
          recentActivity: nextActivity,
        };
      });

      if (user && !user.isDemo && isSupabaseConfigured && !alreadyDone) {
        void claimVerifiedProgress(user.id, 'academy_lab', labId, lab.xp);
      }

      return { awardedXp, bonusAwarded };
    },
    [state.completedLabIds, state.hintsRevealed, state.solvedMysteryIds, user],
  );

  const recordExamAttempt = useCallback(
    (attempt: Omit<ExamAttemptRecord, 'id' | 'timestamp'>, xpReward: number) => {
      const previouslyPassed = state.examHistory.some(
        (h) => h.examId === attempt.examId && h.passed,
      );
      const earnedXp = attempt.passed && !previouslyPassed ? xpReward : 0;
      setState((prev) => {
        const today = getTodayKey();
        const record: ExamAttemptRecord = {
          ...attempt,
          id: `ex-${Date.now()}`,
          timestamp: new Date().toISOString(),
        };
        const nextDates = prev.activeDates.includes(today)
          ? prev.activeDates
          : [...prev.activeDates, today];
        return {
          ...prev,
          examHistory: [record, ...prev.examHistory].slice(0, 30),
          activeDates: nextDates,
          recentActivity: [
            {
              id: `act-${Date.now()}`,
              label: `${attempt.passed ? 'Passed' : 'Attempted'} exam: ${attempt.examTitle} (${attempt.scorePercent}%)`,
              xp: earnedXp,
              timestamp: new Date().toISOString(),
              type: 'exam' as const,
            },
            ...prev.recentActivity,
          ].slice(0, 25),
        };
      });
      return earnedXp;
    },
    [state.examHistory],
  );

  const derived = useMemo(() => {
    const labsXp = state.completedLabIds.reduce((sum, id) => {
      const lab = ACADEMY_LABS.find((l) => l.id === id);
      if (!lab) return sum;
      return sum + lab.xp + (state.noHintLabIds.includes(id) ? lab.noHintBonusXp : 0);
    }, 0);

    const modulesXp = state.completedModuleIds.reduce((sum, id) => {
      const mod = ACADEMY_MODULES.find((m) => m.id === id);
      return sum + (mod?.xp ?? 0);
    }, 0);

    const mysteryXp = state.solvedMysteryIds.length * 75;

    const passedExamsSet = new Set(
      state.examHistory.filter((h) => h.passed).map((h) => h.examId),
    );
    const examXp = passedExamsSet.size * 300;
    const totalAcademyXp = labsXp + modulesXp + mysteryXp + examXp;

    const streak = computeStreak(state.activeDates);

    const tierProgress = (tier: AcademyTier) => {
      const tierLabs = ACADEMY_LABS.filter((l) => l.tier === tier);
      const completed = tierLabs.filter((l) => state.completedLabIds.includes(l.id)).length;
      const tierMods = ACADEMY_MODULES.filter((m) => m.tier === tier);
      const doneMods = tierMods.filter((m) => state.completedModuleIds.includes(m.id)).length;
      return {
        labsCompleted: completed,
        labsTotal: tierLabs.length,
        modulesCompleted: doneMods,
        modulesTotal: tierMods.length,
        percent:
          tierLabs.length + tierMods.length > 0
            ? Math.round(((completed + doneMods) / (tierLabs.length + tierMods.length)) * 100)
            : 0,
      };
    };

    const topicMastery = (category: VulnCategory) => {
      const catLabs = ACADEMY_LABS.filter((l) => l.category === category);
      const done = catLabs.filter((l) => state.completedLabIds.includes(l.id)).length;
      return {
        done,
        total: catLabs.length,
        percent: catLabs.length > 0 ? Math.round((done / catLabs.length) * 100) : 0,
      };
    };

    const currentSkillLevel: AcademyTier =
      tierProgress('Practitioner').labsCompleted >= 5
        ? 'Expert'
        : tierProgress('Apprentice').labsCompleted >= 4
          ? 'Practitioner'
          : 'Apprentice';

    const unlockedBadgeIds = new Set<string>();
    if (state.completedLabIds.length >= 1) unlockedBadgeIds.add('ab-first-lab');
    if (state.noHintLabIds.length >= 3) unlockedBadgeIds.add('ab-no-hint');
    if (tierProgress('Apprentice').labsCompleted >= tierProgress('Apprentice').labsTotal) {
      unlockedBadgeIds.add('ab-apprentice');
    }
    if (tierProgress('Practitioner').labsCompleted >= 5) unlockedBadgeIds.add('ab-practitioner');
    if (tierProgress('Expert').labsCompleted >= 3) unlockedBadgeIds.add('ab-expert');
    if (state.solvedMysteryIds.length >= 2) unlockedBadgeIds.add('ab-mystery');
    if (passedExamsSet.size >= 1) unlockedBadgeIds.add('ab-exam');
    if (streak >= 2) unlockedBadgeIds.add('ab-streak');

    const badges = ACADEMY_BADGES.map((b) => ({
      ...b,
      unlocked: unlockedBadgeIds.has(b.id),
    }));

    return {
      totalAcademyXp,
      streak,
      currentSkillLevel,
      tierProgress,
      topicMastery,
      passedExamsCount: passedExamsSet.size,
      badges,
      unlockedBadgesCount: unlockedBadgeIds.size,
      mysteryTotal: MYSTERY_LAB_IDS.length,
    };
  }, [state]);

  return {
    state,
    derived,
    trafficLog,
    repeaterSeed,
    setRepeaterSeed,
    appendTraffic,
    revealHint,
    toggleBookmark,
    toggleModuleComplete,
    completeLab,
    recordExamAttempt,
  };
}
