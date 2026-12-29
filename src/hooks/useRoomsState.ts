import { useCallback, useEffect, useMemo, useState } from 'react';
import { ROOM_BADGES, TRAINING_ROOMS, type RoomPathId } from '../data/roomsData';
import type { UserProfile } from '../types';

export interface RoomsStorageState {
  completedTaskIds: Record<string, string[]>;
  answeredQuestionIds: Record<string, string[]>;
  completedRoomIds: string[];
  hintsRevealed: Record<string, string[]>;
  activeDates: string[];
  recentEvents: Array<{
    id: string;
    label: string;
    xp: number;
    timestamp: string;
    roomSlug: string;
  }>;
}

const STORAGE_BASE_KEY = 'cyberarena_rooms_v1';

const DEFAULT_ROOMS_STATE: RoomsStorageState = {
  completedTaskIds: {},
  answeredQuestionIds: {},
  completedRoomIds: [],
  hintsRevealed: {},
  activeDates: [],
  recentEvents: [],
};

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getStorageKey(user: UserProfile | null): string {
  if (!user || user.isDemo) return STORAGE_BASE_KEY;
  return `${STORAGE_BASE_KEY}:${user.id}`;
}

function readState(storageKey: string): RoomsStorageState {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return DEFAULT_ROOMS_STATE;
    const parsed = JSON.parse(raw) as Partial<RoomsStorageState>;
    return {
      completedTaskIds:
        parsed.completedTaskIds && typeof parsed.completedTaskIds === 'object'
          ? parsed.completedTaskIds
          : {},
      answeredQuestionIds:
        parsed.answeredQuestionIds && typeof parsed.answeredQuestionIds === 'object'
          ? parsed.answeredQuestionIds
          : {},
      completedRoomIds: Array.isArray(parsed.completedRoomIds) ? parsed.completedRoomIds : [],
      hintsRevealed:
        parsed.hintsRevealed && typeof parsed.hintsRevealed === 'object'
          ? parsed.hintsRevealed
          : {},
      activeDates: Array.isArray(parsed.activeDates) ? parsed.activeDates : [],
      recentEvents: Array.isArray(parsed.recentEvents) ? parsed.recentEvents.slice(0, 20) : [],
    };
  } catch {
    return DEFAULT_ROOMS_STATE;
  }
}

function writeState(storageKey: string, state: RoomsStorageState): void {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted browser environments.
  }
}

export function useRoomsState(user: UserProfile | null) {
  const storageKey = useMemo(() => getStorageKey(user), [user]);
  const [state, setState] = useState<RoomsStorageState>(() =>
    typeof window !== 'undefined' ? readState(storageKey) : DEFAULT_ROOMS_STATE,
  );

  // Sync when switching accounts
  useEffect(() => {
    setState(readState(storageKey));
  }, [storageKey]);

  // Persist to localStorage
  useEffect(() => {
    writeState(storageKey, state);
  }, [storageKey, state]);

  const appendEvent = (
    prev: RoomsStorageState,
    label: string,
    xp: number,
    roomSlug: string,
  ): RoomsStorageState['recentEvents'] => [
    {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label,
      xp,
      timestamp: new Date().toISOString(),
      roomSlug,
    },
    ...prev.recentEvents,
  ].slice(0, 20);

  const toggleTaskCompleted = useCallback((roomId: string, taskId: string) => {
    const room = TRAINING_ROOMS.find((r) => r.id === roomId);
    const task = room?.tasks.find((t) => t.id === taskId);
    if (!room || !task) return { xpAwarded: 0, roomCompletedNow: false };

    let xpAwarded = 0;
    let roomCompletedNow = false;

    setState((prev) => {
      const existingTasks = prev.completedTaskIds[roomId] ?? [];
      const alreadyDone = existingTasks.includes(taskId);
      const nextTasks = alreadyDone
        ? existingTasks.filter((id) => id !== taskId)
        : [...existingTasks, taskId];

      const allTasksDone = room.tasks.every((t) => nextTasks.includes(t.id));
      const alreadyRoomDone = prev.completedRoomIds.includes(roomId);
      let nextCompletedRooms = prev.completedRoomIds;
      let nextEvents = prev.recentEvents;

      const today = getTodayKey();
      const nextDates = prev.activeDates.includes(today)
        ? prev.activeDates
        : [...prev.activeDates, today];

      if (!alreadyDone) {
        xpAwarded = task.xp;
        nextEvents = appendEvent(prev, `Completed task: ${task.title}`, task.xp, room.slug);
        if (allTasksDone && !alreadyRoomDone) {
          roomCompletedNow = true;
          xpAwarded += room.completionBonusXp;
          nextCompletedRooms = [...prev.completedRoomIds, roomId];
          nextEvents = [
            {
              id: `${Date.now()}-bonus-${Math.random().toString(36).slice(2, 5)}`,
              label: `Room cleared: ${room.title}`,
              xp: room.completionBonusXp,
              timestamp: new Date().toISOString(),
              roomSlug: room.slug,
            },
            ...nextEvents,
          ].slice(0, 20);
        }
      } else if (!allTasksDone && alreadyRoomDone) {
        nextCompletedRooms = prev.completedRoomIds.filter((id) => id !== roomId);
      }

      return {
        ...prev,
        completedTaskIds: {
          ...prev.completedTaskIds,
          [roomId]: nextTasks,
        },
        completedRoomIds: nextCompletedRooms,
        activeDates: !alreadyDone ? nextDates : prev.activeDates,
        recentEvents: nextEvents,
      };
    });

    return { xpAwarded, roomCompletedNow };
  }, []);

  const markQuestionSolved = useCallback(
    (roomId: string, taskId: string, questionId: string) => {
      const room = TRAINING_ROOMS.find((r) => r.id === roomId);
      const task = room?.tasks.find((t) => t.id === taskId);
      const question = task?.questions.find((q) => q.id === questionId);
      if (!room || !task || !question) return { xpAwarded: 0, roomCompletedNow: false };

      let xpAwarded = 0;
      let roomCompletedNow = false;

      setState((prev) => {
        const existingQ = prev.answeredQuestionIds[roomId] ?? [];
        if (existingQ.includes(questionId)) return prev;

        const nextQ = [...existingQ, questionId];
        xpAwarded = question.xp;

        const existingTasks = prev.completedTaskIds[roomId] ?? [];
        const allTaskQuestionsSolved = task.questions.every((q) => nextQ.includes(q.id));
        let nextTasks = existingTasks;
        let nextEvents = appendEvent(prev, `Solved question in ${room.title}`, question.xp, room.slug);

        if (allTaskQuestionsSolved && !existingTasks.includes(taskId)) {
          nextTasks = [...existingTasks, taskId];
          xpAwarded += task.xp;
          nextEvents = [
            {
              id: `${Date.now()}-task-${Math.random().toString(36).slice(2, 5)}`,
              label: `Completed task: ${task.title}`,
              xp: task.xp,
              timestamp: new Date().toISOString(),
              roomSlug: room.slug,
            },
            ...nextEvents,
          ].slice(0, 20);
        }

        const allTasksDone = room.tasks.every((t) => nextTasks.includes(t.id));
        let nextCompletedRooms = prev.completedRoomIds;
        if (allTasksDone && !prev.completedRoomIds.includes(roomId)) {
          roomCompletedNow = true;
          xpAwarded += room.completionBonusXp;
          nextCompletedRooms = [...prev.completedRoomIds, roomId];
          nextEvents = [
            {
              id: `${Date.now()}-room-${Math.random().toString(36).slice(2, 5)}`,
              label: `Room cleared: ${room.title}`,
              xp: room.completionBonusXp,
              timestamp: new Date().toISOString(),
              roomSlug: room.slug,
            },
            ...nextEvents,
          ].slice(0, 20);
        }

        const today = getTodayKey();
        return {
          ...prev,
          answeredQuestionIds: {
            ...prev.answeredQuestionIds,
            [roomId]: nextQ,
          },
          completedTaskIds: {
            ...prev.completedTaskIds,
            [roomId]: nextTasks,
          },
          completedRoomIds: nextCompletedRooms,
          activeDates: prev.activeDates.includes(today)
            ? prev.activeDates
            : [...prev.activeDates, today],
          recentEvents: nextEvents,
        };
      });

      return { xpAwarded, roomCompletedNow };
    },
    [],
  );

  const revealHint = useCallback((roomId: string, questionId: string) => {
    setState((prev) => {
      const existing = prev.hintsRevealed[roomId] ?? [];
      if (existing.includes(questionId)) return prev;
      return {
        ...prev,
        hintsRevealed: {
          ...prev.hintsRevealed,
          [roomId]: [...existing, questionId],
        },
      };
    });
  }, []);

  const resetRoomProgress = useCallback((roomId: string) => {
    setState((prev) => {
      const nextTasks = { ...prev.completedTaskIds };
      const nextQ = { ...prev.answeredQuestionIds };
      const nextHints = { ...prev.hintsRevealed };
      delete nextTasks[roomId];
      delete nextQ[roomId];
      delete nextHints[roomId];
      return {
        ...prev,
        completedTaskIds: nextTasks,
        answeredQuestionIds: nextQ,
        hintsRevealed: nextHints,
        completedRoomIds: prev.completedRoomIds.filter((id) => id !== roomId),
      };
    });
  }, []);

  const derived = useMemo(() => {
    let totalRoomsXp = 0;
    let completedTasksCount = 0;

    for (const room of TRAINING_ROOMS) {
      const doneTasks = state.completedTaskIds[room.id] ?? [];
      const doneQ = state.answeredQuestionIds[room.id] ?? [];
      completedTasksCount += doneTasks.length;

      for (const task of room.tasks) {
        if (doneTasks.includes(task.id)) totalRoomsXp += task.xp;
        for (const q of task.questions) {
          if (doneQ.includes(q.id)) totalRoomsXp += q.xp;
        }
      }
      if (state.completedRoomIds.includes(room.id)) {
        totalRoomsXp += room.completionBonusXp;
      }
    }

    const totalTasksCatalog = TRAINING_ROOMS.reduce((s, r) => s + r.tasks.length, 0);

    const getPathProgress = (pathId: RoomPathId) => {
      const pathRooms = TRAINING_ROOMS.filter((r) => r.pathId === pathId);
      const totalTasks = pathRooms.reduce((s, r) => s + r.tasks.length, 0);
      const doneTasks = pathRooms.reduce(
        (s, r) => s + (state.completedTaskIds[r.id]?.length ?? 0),
        0,
      );
      const completedRooms = pathRooms.filter((r) => state.completedRoomIds.includes(r.id)).length;
      const percent = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
      const nextRoom =
        pathRooms.find((r) => !state.completedRoomIds.includes(r.id)) ?? pathRooms[0] ?? null;
      return {
        totalRooms: pathRooms.length,
        completedRooms,
        doneTasks,
        totalTasks,
        percent,
        nextRoom,
      };
    };

    const getRoomProgress = (roomId: string) => {
      const room = TRAINING_ROOMS.find((r) => r.id === roomId);
      if (!room) return { doneTasks: 0, totalTasks: 0, percent: 0, completed: false };
      const doneTasks = state.completedTaskIds[roomId]?.length ?? 0;
      const totalTasks = room.tasks.length;
      return {
        doneTasks,
        totalTasks,
        percent: totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0,
        completed: state.completedRoomIds.includes(roomId),
      };
    };

    const badges = ROOM_BADGES.map((badge) => ({
      ...badge,
      unlocked: badge.check(state.completedRoomIds, TRAINING_ROOMS),
    }));

    return {
      totalRoomsXp,
      completedRoomsCount: state.completedRoomIds.length,
      completedTasksCount,
      totalTasksCatalog,
      getPathProgress,
      getRoomProgress,
      badges,
    };
  }, [state]);

  return {
    roomsState: state,
    roomsDerived: derived,
    toggleTaskCompleted,
    markQuestionSolved,
    revealHint,
    resetRoomProgress,
  };
}
