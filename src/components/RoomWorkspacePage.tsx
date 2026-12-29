import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  HelpCircle,
  Info,
  ListChecks,
  Lock,
  LogOut,
  Menu,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Target,
  Unlock,
  X,
  Zap,
} from 'lucide-react';
import {
  TRAINING_ROOMS,
  getRoomTotalXp,
  type RoomQuestion,
  type TrainingRoom,
} from '../data/roomsData';
import { RoomLabSimulator } from './RoomLabSimulator';
import { RoomExerciseCard } from './RoomExerciseCard';

interface RoomBadgeSummary {
  id: string;
  title: string;
  requirementLabel: string;
  unlocked: boolean;
}

interface RoomWorkspacePageProps {
  room: TrainingRoom;
  completedTaskIds: string[];
  answeredQuestionIds: string[];
  hintsRevealed: string[];
  isRoomCompleted: boolean;
  badges?: RoomBadgeSummary[];
  onToggleTask: (roomId: string, taskId: string) => {
    xpAwarded: number;
    roomCompletedNow: boolean;
  };
  onSolveQuestion: (
    roomId: string,
    taskId: string,
    questionId: string,
  ) => {
    xpAwarded: number;
    roomCompletedNow: boolean;
  };
  onRevealHint: (roomId: string, questionId: string) => void;
  onResetRoom: (roomId: string) => void;
  onOpenRoom: (slug: string) => void;
  onBackToRooms: () => void;
  onBackToPaths: () => void;
  onBackToWorld?: () => void;
}

interface ToastState {
  id: number;
  title: string;
  subtitle: string;
}

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function RoomWorkspacePage({
  room,
  completedTaskIds,
  answeredQuestionIds,
  hintsRevealed,
  isRoomCompleted,
  badges = [],
  onToggleTask,
  onSolveQuestion,
  onRevealHint,
  onResetRoom,
  onOpenRoom,
  onBackToRooms,
  onBackToPaths,
  onBackToWorld,
}: RoomWorkspacePageProps) {
  const [activeTaskIndex, setActiveTaskIndex] = useState(0);
  const [mobileTasksOpen, setMobileTasksOpen] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<Record<string, { ok: boolean; message: string }>>({});
  const [toast, setToast] = useState<ToastState | null>(null);
  const [resetConfirm, setResetConfirm] = useState(false);
  const [progressiveUnlock, setProgressiveUnlock] = useState(true);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(true);
  const [showCompletionModal, setShowCompletionModal] = useState(false);

  // Reset local workspace state when switching rooms
  useEffect(() => {
    setActiveTaskIndex(0);
    setAnswers({});
    setFeedback({});
    setMobileTasksOpen(false);
    setResetConfirm(false);
    setTimerSeconds(0);
    setTimerRunning(true);
    setShowCompletionModal(false);
  }, [room.id]);

  // Live mission timer
  useEffect(() => {
    if (!timerRunning || isRoomCompleted) return;
    const interval = window.setInterval(() => {
      setTimerSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning, isRoomCompleted]);

  // Auto-dismiss XP toast
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const activeTask = room.tasks[activeTaskIndex] ?? room.tasks[0];
  const progressPercent =
    room.tasks.length > 0 ? Math.round((completedTaskIds.length / room.tasks.length) * 100) : 0;
  const totalRoomXp = getRoomTotalXp(room);

  // Compute XP currently earned in this room
  let earnedXpInRoom = 0;
  for (const task of room.tasks) {
    if (completedTaskIds.includes(task.id)) earnedXpInRoom += task.xp;
    for (const q of task.questions) {
      if (answeredQuestionIds.includes(q.id)) earnedXpInRoom += q.xp;
    }
  }
  if (isRoomCompleted) earnedXpInRoom += room.completionBonusXp;

  // Next room in same path
  const samePathRooms = TRAINING_ROOMS.filter((r) => r.pathId === room.pathId);
  const idxInPath = samePathRooms.findIndex((r) => r.id === room.id);
  const nextRoom = samePathRooms[idxInPath + 1] ?? null;

  const isTaskUnlocked = (idx: number): boolean => {
    if (!progressiveUnlock || idx === 0) return true;
    const prevTask = room.tasks[idx - 1];
    if (!prevTask) return true;
    return (
      completedTaskIds.includes(prevTask.id) ||
      completedTaskIds.includes(room.tasks[idx]?.id ?? '')
    );
  };

  const showToast = (title: string, subtitle: string) => {
    setToast({ id: Date.now(), title, subtitle });
  };

  const handleTaskToggle = (taskId: string) => {
    const res = onToggleTask(room.id, taskId);
    if (res.roomCompletedNow) {
      setShowCompletionModal(true);
      setTimerRunning(false);
      showToast(`Mission Complete! +${res.xpAwarded} XP`, `You cleared ${room.title}.`);
    } else if (res.xpAwarded > 0) {
      showToast(`Task Completed! +${res.xpAwarded} XP`, 'Next mission task unlocked.');
    }
  };

  const handleSubmitQuestionAnswer = (question: RoomQuestion, rawValue: string) => {
    const submitted = rawValue.trim().toLowerCase();
    if (!submitted) return;

    if (submitted === '__mismatch__') {
      // Automatically show hint after an incorrect attempt
      onRevealHint(room.id, question.id);
      setFeedback((prev) => ({
        ...prev,
        [question.id]: {
          ok: false,
          message: 'One or more pairs do not match yet. Review the hint revealed below and try again.',
        },
      }));
      return;
    }

    const isCorrect = question.acceptedAnswers.some((ans) => ans.toLowerCase() === submitted);
    if (isCorrect) {
      const res = onSolveQuestion(room.id, activeTask.id, question.id);
      setFeedback((prev) => ({
        ...prev,
        [question.id]: {
          ok: true,
          message: `Correct! ${question.explanation}`,
        },
      }));
      if (res.roomCompletedNow) {
        setShowCompletionModal(true);
        setTimerRunning(false);
        showToast(`Mission Complete! +${res.xpAwarded} XP`, `Awesome work finishing ${room.title}.`);
      } else if (res.xpAwarded > 0) {
        showToast(`Correct! +${res.xpAwarded} XP`, 'Exercise solved and saved locally.');
      }
    } else {
      // Show helpful hint after incorrect attempt
      onRevealHint(room.id, question.id);
      setFeedback((prev) => ({
        ...prev,
        [question.id]: {
          ok: false,
          message: 'Not quite right yet. A helpful hint has been unlocked below to guide you.',
        },
      }));
    }
  };

  const isActiveTaskDone = completedTaskIds.includes(activeTask.id);
  const unlockedBadges = badges.filter((b) => b.unlocked);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#060c18] text-slate-100">
      {/* Top Navigation Bar with Room Name, Difficulty, Timer, Progress & Exit */}
      <div className="sticky top-16 z-30 border-b border-[#1f3457] bg-[#080f1f]/96">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToRooms}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#22395f] bg-[#0d1729] px-3 text-xs font-medium text-slate-200 hover:border-[#22d3ee]/60 hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="h-3.5 w-3.5 text-[#22d3ee] rotate-180" />
              <span>Exit</span>
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-mono font-semibold text-[#22d3ee] shrink-0">
                  {room.code}
                </span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className="text-violet-300 font-medium shrink-0">{room.difficulty}</span>
                <span className="hidden md:inline text-slate-600" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onBackToPaths}
                  className="hidden md:inline text-slate-400 hover:text-cyan-200 cursor-pointer truncate"
                >
                  {room.pathLabel}
                </button>
              </div>
              <p className="text-sm sm:text-base font-bold text-white truncate">
                {room.title}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0 tabular-nums">
            {/* Live Mission Timer */}
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#1d3152] bg-[#0c1628] px-2.5 py-1.5 text-xs text-slate-200">
              <Clock className="h-3.5 w-3.5 text-[#22d3ee]" />
              <span className="font-mono">{formatTimer(timerSeconds)}</span>
              {!isRoomCompleted && (
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  aria-label={timerRunning ? 'Pause timer' : 'Resume timer'}
                  className="ml-0.5 text-slate-400 hover:text-white cursor-pointer"
                >
                  {timerRunning ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                </button>
              )}
            </div>

            {/* Earned XP */}
            <span className="hidden md:inline-flex items-center gap-1.5 font-mono text-xs text-[#22d3ee] font-semibold">
              <Zap className="h-3.5 w-3.5" />
              <span>
                {earnedXpInRoom} / {totalRoomXp} XP
              </span>
            </span>

            {/* Progress Bar */}
            <div className="hidden sm:flex items-center gap-2">
              <div className="w-24 h-2 overflow-hidden rounded-full bg-[#13223b]">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    isRoomCompleted
                      ? 'bg-emerald-400'
                      : 'bg-gradient-to-r from-[#22d3ee] to-violet-400'
                  }`}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <span
                className={`font-mono text-xs font-bold ${
                  isRoomCompleted ? 'text-emerald-400' : 'text-[#22d3ee]'
                }`}
              >
                {progressPercent}%
              </span>
            </div>

            {/* Mobile tasks toggle */}
            <button
              type="button"
              onClick={() => setMobileTasksOpen((v) => !v)}
              className="inline-flex lg:hidden items-center gap-1.5 rounded-lg border border-[#1e2f4d] bg-[#101a2b] px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
            >
              {mobileTasksOpen ? <X className="h-3.5 w-3.5" /> : <Menu className="h-3.5 w-3.5" />}
              <span>Tasks</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3-Column Mission Workspace */}
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT SIDEBAR: Mission Tasks & Progressive Unlock */}
        <aside
          className={`lg:col-span-3 lg:sticky lg:top-36 rounded-2xl border border-[#1f3457] bg-[#0b1322] p-4 shadow-[0_18px_45px_-22px_rgba(0,0,0,0.8)] ${
            mobileTasksOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="flex items-center justify-between border-b border-[#192b49] pb-3">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-white">
              <ListChecks className="h-4 w-4 text-[#22d3ee]" />
              <span>Mission Tasks</span>
            </span>
            <span className="font-mono text-xs text-slate-400 tabular-nums">
              {completedTaskIds.length}/{room.tasks.length}
            </span>
          </div>

          <ul className="mt-3 space-y-2">
            {room.tasks.map((task, idx) => {
              const isDone = completedTaskIds.includes(task.id);
              const isActive = idx === activeTaskIndex;
              const unlocked = isTaskUnlocked(idx);

              return (
                <li key={task.id} className="flex items-start gap-2">
                  <button
                    type="button"
                    disabled={!unlocked}
                    onClick={() => handleTaskToggle(task.id)}
                    aria-label={
                      !unlocked
                        ? `Task ${idx + 1} locked`
                        : isDone
                          ? `Mark ${task.title} incomplete`
                          : `Mark ${task.title} complete`
                    }
                    className="mt-2.5 shrink-0 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22d3ee] rounded-full"
                  >
                    {isDone ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    ) : !unlocked ? (
                      <Lock className="h-4 w-4 text-slate-500" />
                    ) : (
                      <Circle className="h-4 w-4 text-slate-500 hover:text-[#22d3ee]" />
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      setActiveTaskIndex(idx);
                      setMobileTasksOpen(false);
                    }}
                    className={`flex-1 rounded-xl px-3 py-2.5 text-left text-xs transition-all border ${
                      isActive
                        ? 'bg-[#22d3ee]/14 text-white border-[#22d3ee]/55 shadow-[0_0_20px_-10px_rgba(34,211,238,0.65)] cursor-pointer'
                        : unlocked
                          ? 'text-slate-300 hover:bg-[#122038] border-transparent cursor-pointer'
                          : 'text-slate-500 bg-[#080f1c] border-transparent cursor-not-allowed opacity-70'
                    }`}
                  >
                    <p className="font-semibold">
                      Task {idx + 1}: {task.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400 tabular-nums">
                      {unlocked
                        ? `+${task.xp} XP · ${task.questions.length} ${
                            task.questions.length === 1 ? 'exercise' : 'exercises'
                          }`
                        : 'Complete previous task to unlock'}
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>

          {/* Progressive Unlock Toggle */}
          {room.tasks.length > 1 && (
            <div className="mt-4 pt-3 border-t border-[#192b49]">
              <button
                type="button"
                onClick={() => setProgressiveUnlock((v) => !v)}
                className="flex w-full items-center justify-between rounded-lg border border-[#1d3152] bg-[#080f1c] px-3 py-2 text-[11px] font-medium text-slate-300 hover:border-[#22d3ee]/50 hover:text-white transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  {progressiveUnlock ? (
                    <Lock className="h-3 w-3 text-[#22d3ee]" />
                  ) : (
                    <Unlock className="h-3 w-3 text-emerald-400" />
                  )}
                  <span>
                    {progressiveUnlock ? 'Unlock All Tasks' : 'Progressive Mode'}
                  </span>
                </span>
              </button>
            </div>
          )}

          {/* Path Room Switcher */}
          <div className="mt-4 border-t border-[#192b49] pt-4">
            <p className="text-[11px] font-semibold text-slate-400 mb-2">
              More in {room.pathLabel}
            </p>
            <div className="space-y-1 max-h-52 overflow-y-auto">
              {samePathRooms.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenRoom(item.slug)}
                  className={`block w-full truncate rounded-lg px-2.5 py-1.5 text-left text-xs cursor-pointer transition-colors ${
                    item.id === room.id
                      ? 'text-[#22d3ee] font-semibold bg-[#081224]'
                      : 'text-slate-400 hover:text-white hover:bg-[#081224]/60'
                  }`}
                >
                  {item.code} · {item.title}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* CENTER AREA: Holographic Lesson & Interactive Exercises */}
        <main key={activeTask.id} className="lg:col-span-6 space-y-6 cyber-stage-in">
          <div className="rounded-2xl border border-[#22d3ee]/28 bg-gradient-to-b from-[#0e192d] to-[#0a1324] p-6 shadow-[0_24px_55px_-22px_rgba(0,0,0,0.8),0_0_32px_-20px_rgba(139,92,246,0.45)]">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#22d3ee]">
                Task {activeTaskIndex + 1} of {room.tasks.length}
              </span>
              <span
                className={`inline-flex items-center gap-1 font-mono font-bold ${
                  isActiveTaskDone ? 'text-emerald-400' : 'text-violet-300'
                }`}
              >
                {isActiveTaskDone && <CheckCircle2 className="h-3.5 w-3.5" />}
                <span>{isActiveTaskDone ? 'COMPLETED' : `+${activeTask.xp} XP`}</span>
              </span>
            </div>

            <h1
              className="mt-2 text-2xl sm:text-3xl font-bold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {activeTask.title}
            </h1>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">{activeTask.summary}</p>

            {/* Theory Sections */}
            <div className="mt-5 space-y-3.5 text-sm leading-relaxed text-slate-200">
              {activeTask.theory.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>

            {activeTask.codeExample && (
              <div className="mt-5 overflow-hidden rounded-xl border border-[#1d3152] bg-[#040812]">
                <div className="border-b border-[#1d3152] bg-[#0d1628] px-4 py-2 text-xs font-medium text-violet-200">
                  {activeTask.codeExample.label}
                </div>
                <pre
                  className="p-4 text-xs leading-relaxed text-cyan-200 overflow-x-auto"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {activeTask.codeExample.content}
                </pre>
              </div>
            )}

            <div className="mt-5 rounded-xl border border-[#22d3ee]/30 bg-[#22d3ee]/8 px-4 py-3 text-xs leading-relaxed text-cyan-100">
              <strong className="text-[#22d3ee]">Key takeaway:</strong> {activeTask.keyTakeaway}
            </div>
          </div>

          {/* Embedded Upgraded Interactive Lab Simulator */}
          {activeTask.labType && (
            <div className="rounded-2xl border border-[#1f3457] bg-[#0b1322] p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-white">Interactive Lab Environment</h2>
                <span className="text-xs text-emerald-400 font-medium">Simulated · Safe</span>
              </div>
              {activeTask.labConfig?.scenarioTitle && (
                <p className="text-xs text-slate-400">{activeTask.labConfig.scenarioTitle}</p>
              )}
              <RoomLabSimulator labType={activeTask.labType} config={activeTask.labConfig} />
            </div>
          )}

          {/* Interactive Exercises (All 7 task types supported) */}
          {activeTask.questions.length > 0 && (
            <div className="rounded-2xl border border-[#1f3457] bg-[#0b1322] p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-white">Interactive Mission Checks</h2>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {activeTask.questions.filter((q) => answeredQuestionIds.includes(q.id)).length} /{' '}
                  {activeTask.questions.length} solved
                </span>
              </div>

              {activeTask.questions.map((question, qIdx) => (
                <RoomExerciseCard
                  key={question.id}
                  index={qIdx}
                  question={question}
                  isSolved={answeredQuestionIds.includes(question.id)}
                  hintOpen={hintsRevealed.includes(question.id)}
                  value={answers[question.id] ?? ''}
                  feedback={feedback[question.id]}
                  onChangeValue={(val) =>
                    setAnswers((prev) => ({ ...prev, [question.id]: val }))
                  }
                  onSubmitAnswer={(val) => handleSubmitQuestionAnswer(question, val)}
                  onRevealHint={() => onRevealHint(room.id, question.id)}
                />
              ))}
            </div>
          )}

          {/* Task Completion & Prev/Next Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1f3457] bg-[#0b1322] p-4">
            <button
              type="button"
              disabled={activeTaskIndex === 0}
              onClick={() => setActiveTaskIndex((i) => Math.max(0, i - 1))}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#28426e] bg-[#080e1b] px-4 text-xs font-medium text-slate-200 hover:border-[#22d3ee]/60 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Previous</span>
            </button>

            <button
              type="button"
              onClick={() => handleTaskToggle(activeTask.id)}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-4 text-xs font-bold cursor-pointer transition-colors ${
                isActiveTaskDone
                  ? 'border border-emerald-400/50 bg-emerald-400/15 text-emerald-300 hover:bg-emerald-400/25'
                  : 'bg-emerald-400 text-[#061215] hover:bg-emerald-300'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{isActiveTaskDone ? 'Task Completed' : 'Mark Task Complete'}</span>
            </button>

            {activeTaskIndex < room.tasks.length - 1 ? (
              <button
                type="button"
                disabled={!isTaskUnlocked(activeTaskIndex + 1)}
                onClick={() => setActiveTaskIndex((i) => Math.min(room.tasks.length - 1, i + 1))}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#22d3ee] px-4 text-xs font-bold text-[#080e1b] hover:bg-cyan-300 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <span>Next Task</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : nextRoom ? (
              <button
                type="button"
                onClick={() => onOpenRoom(nextRoom.slug)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#22d3ee] px-4 text-xs font-bold text-[#080e1b] hover:bg-cyan-300 cursor-pointer"
              >
                <span>Next Room</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowCompletionModal(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#22d3ee]/50 bg-[#22d3ee]/10 px-4 text-xs font-semibold text-[#22d3ee] hover:bg-[#22d3ee]/20 cursor-pointer"
              >
                <span>Mission Summary</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </main>

        {/* RIGHT SIDEBAR: Mission Info, Progress, Hints & Milestone Badges */}
        <aside className="lg:col-span-3 lg:sticky lg:top-36 space-y-4">
          {/* Mission Info Card */}
          <div
            className={`rounded-2xl border bg-[#0b1322] p-5 ${
              isRoomCompleted ? 'border-emerald-400/55' : 'border-[#1f3457]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                <Info className="h-4 w-4 text-[#22d3ee]" />
                <span>Mission Info</span>
              </span>
              {isRoomCompleted && (
                <button
                  type="button"
                  onClick={() => setShowCompletionModal(true)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>Summary</span>
                </button>
              )}
            </div>

            <p className="mt-2.5 text-xs leading-relaxed text-slate-300">{room.description}</p>

            <dl className="mt-4 grid grid-cols-2 gap-3 text-xs tabular-nums border-t border-[#192b49] pt-4">
              <div>
                <dt className="text-slate-400">Difficulty</dt>
                <dd className="mt-0.5 font-semibold text-violet-300">{room.difficulty}</dd>
              </div>
              <div>
                <dt className="text-slate-400">Est. Time</dt>
                <dd className="mt-0.5 font-semibold text-white">{room.estimatedMinutes} min</dd>
              </div>
              <div>
                <dt className="text-slate-400">Mission XP</dt>
                <dd className="mt-0.5 font-mono font-semibold text-[#22d3ee]">+{totalRoomXp}</dd>
              </div>
              <div>
                <dt className="text-slate-400">Clear Bonus</dt>
                <dd className="mt-0.5 font-mono font-semibold text-emerald-400">
                  +{room.completionBonusXp}
                </dd>
              </div>
            </dl>

            <div className="mt-4 border-t border-[#192b49] pt-4">
              <div className="flex items-center justify-between text-xs tabular-nums mb-1.5">
                <span className="text-slate-300 font-medium">Progress</span>
                <span
                  className={`font-mono font-bold ${
                    isRoomCompleted ? 'text-emerald-400' : 'text-[#22d3ee]'
                  }`}
                >
                  {progressPercent}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#13223b]">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    isRoomCompleted
                      ? 'bg-emerald-400'
                      : 'bg-gradient-to-r from-[#22d3ee] to-violet-400'
                  }`}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Learning Objectives */}
          <div className="rounded-2xl border border-[#1f3457] bg-[#0b1322] p-5">
            <h2 className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
              <Target className="h-4 w-4 text-[#22d3ee]" />
              <span>Objectives</span>
            </h2>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-300">
              {room.objectives.map((obj) => (
                <li key={obj} className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 mt-0.5 shrink-0" />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Active Task Hints Panel */}
          {activeTask.questions.length > 0 && (
            <div className="rounded-2xl border border-[#1f3457] bg-[#0b1322] p-5">
              <h2 className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                <HelpCircle className="h-4 w-4 text-violet-300" />
                <span>Hints · Task {activeTaskIndex + 1}</span>
              </h2>
              <div className="mt-3 space-y-2">
                {activeTask.questions.map((q, i) => {
                  const open = hintsRevealed.includes(q.id);
                  return (
                    <div key={q.id} className="rounded-xl border border-[#1d3152] bg-[#070d1b] p-3">
                      <button
                        type="button"
                        onClick={() => onRevealHint(room.id, q.id)}
                        className="flex w-full items-center justify-between text-xs font-medium text-slate-200 hover:text-[#22d3ee] cursor-pointer"
                      >
                        <span>Exercise {i + 1} hint</span>
                        {open ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>
                      {open && (
                        <p className="mt-2 text-xs leading-relaxed text-violet-200">{q.hint}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Badges Snapshot */}
          {badges.length > 0 && (
            <div className="rounded-2xl border border-[#1f3457] bg-[#0b1322] p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                  <Award className="h-4 w-4 text-[#22d3ee]" />
                  <span>Milestones</span>
                </span>
                <span className="font-mono text-[#22d3ee] tabular-nums">
                  {unlockedBadges.length}/{badges.length}
                </span>
              </div>
              <p className="mt-1.5 text-[11px] text-slate-400">
                {unlockedBadges.length > 0
                  ? `Latest: ${unlockedBadges[unlockedBadges.length - 1].title}`
                  : 'Complete this room to unlock Academy Recruit.'}
              </p>
            </div>
          )}

          {/* Reset Room Progress */}
          <div className="rounded-2xl border border-[#1f3457] bg-[#0b1322] p-4">
            {!resetConfirm ? (
              <button
                type="button"
                onClick={() => setResetConfirm(true)}
                className="flex w-full items-center justify-center gap-1.5 text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset room progress</span>
              </button>
            ) : (
              <div className="space-y-2 text-center text-xs">
                <p className="text-slate-300">Clear tasks and answers for this room?</p>
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetRoom(room.id);
                      setFeedback({});
                      setAnswers({});
                      setActiveTaskIndex(0);
                      setTimerSeconds(0);
                      setTimerRunning(true);
                      setResetConfirm(false);
                    }}
                    className="rounded-md bg-rose-500 px-3 py-1.5 font-semibold text-white hover:bg-rose-400 cursor-pointer"
                  >
                    Confirm Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setResetConfirm(false)}
                    className="rounded-md border border-[#1e2f4d] px-3 py-1.5 text-slate-300 hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* MISSION COMPLETION CELEBRATION MODAL */}
      {showCompletionModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mission Complete"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040812]/88 p-4"
        >
          <div className="cyber-stage-in w-full max-w-lg rounded-3xl border border-emerald-400/55 bg-gradient-to-b from-[#0b1f28] to-[#081020] p-7 sm:p-9 text-center shadow-[0_32px_90px_-16px_rgba(16,185,129,0.45)]">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-400/60 bg-emerald-400/15 text-emerald-300">
              <CheckCircle2 className="h-9 w-9" />
            </div>

            <p className="mt-4 font-mono text-xs font-bold tracking-wide text-emerald-300">
              MISSION ACCOMPLISHED · {room.code}
            </p>
            <h2
              className="mt-2 text-2xl sm:text-3xl font-bold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {room.title} Cleared!
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Every task is verified and saved locally to your CyberArena profile.
            </p>

            <dl className="mt-6 grid grid-cols-3 gap-3 rounded-2xl border border-[#1d3a45] bg-[#060e1a] p-4 tabular-nums">
              <div>
                <dt className="text-[11px] text-slate-400">Earned XP</dt>
                <dd className="mt-1 font-mono text-lg font-bold text-[#22d3ee]">
                  +{earnedXpInRoom}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-slate-400">Clear Bonus</dt>
                <dd className="mt-1 font-mono text-lg font-bold text-emerald-400">
                  +{room.completionBonusXp}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-slate-400">Time</dt>
                <dd className="mt-1 font-mono text-lg font-bold text-white">
                  {formatTimer(timerSeconds)}
                </dd>
              </div>
            </dl>

            <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
              {nextRoom ? (
                <button
                  type="button"
                  onClick={() => onOpenRoom(nextRoom.slug)}
                  className="cyber-glow-btn-primary inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#22d3ee] to-sky-400 px-6 text-sm font-bold text-[#080e1b] cursor-pointer"
                >
                  <span>Next Mission</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : onBackToWorld ? (
                <button
                  type="button"
                  onClick={onBackToWorld}
                  className="cyber-glow-btn-primary inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#22d3ee] to-sky-400 px-6 text-sm font-bold text-[#080e1b] cursor-pointer"
                >
                  <span>3D Training World</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => setShowCompletionModal(false)}
                className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center rounded-xl border border-[#26426d] bg-[#0d1628] px-5 text-sm font-medium text-white hover:border-[#22d3ee]/60 cursor-pointer"
              >
                Keep Reviewing
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating XP Reward Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="arena-toast-in fixed bottom-6 right-6 z-50 flex items-start gap-3 rounded-2xl border border-emerald-400/55 bg-[#0b1824] px-5 py-4 shadow-2xl shadow-black/60 max-w-sm"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-400">
            <Zap className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-white">{toast.title}</p>
            <p className="text-xs text-slate-300 mt-0.5">{toast.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-white cursor-pointer ml-1"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
