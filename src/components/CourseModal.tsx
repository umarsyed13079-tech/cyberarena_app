import { useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Circle,
  HelpCircle,
  RotateCcw,
  TerminalSquare,
  BookOpen,
  X,
  AlertCircle,
} from 'lucide-react';
import type { Course } from '../types';

interface CourseModalProps {
  course: Course | null;
  initialTab: 'curriculum' | 'lab';
  completedLessons: string[];
  labCompleted: boolean;
  onClose: () => void;
  onToggleLesson: (courseId: string, lessonId: string) => void;
  onLabSolved: (courseId: string, submittedAnswer?: string) => void;
  onResetCourse: (courseId: string) => void;
}

export function CourseModal({
  course,
  initialTab,
  completedLessons,
  labCompleted,
  onClose,
  onToggleLesson,
  onLabSolved,
  onResetCourse,
}: CourseModalProps) {
  const [activeTab, setActiveTab] = useState<'curriculum' | 'lab'>(initialTab);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
    setAnswer('');
    setShowHint(false);
    setFeedback(
      labCompleted && course
        ? { type: 'success', message: course.lab.successMessage }
        : null,
    );
  }, [course, initialTab, labCompleted]);

  useEffect(() => {
    if (!course) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [course, onClose]);

  if (!course) return null;

  const totalSteps = course.lessons.length + 1;
  const completedSteps = completedLessons.length + (labCompleted ? 1 : 0);
  const progressPercent = Math.round((completedSteps / totalSteps) * 100);

  const handleLabSubmit = (event: FormEvent) => {
    event.preventDefault();
    const normalized = answer.trim().toLowerCase().replace(/\s+/g, ' ');
    if (!normalized) {
      setFeedback({ type: 'error', message: 'Enter an answer before checking your solution.' });
      return;
    }

    const isMatch = course.lab.expectedAnswers.some(
      (expected) => expected.toLowerCase().replace(/\s+/g, ' ') === normalized,
    );

    if (isMatch) {
      onLabSolved(course.id, normalized);
      setFeedback({ type: 'success', message: course.lab.successMessage });
    } else {
      setFeedback({
        type: 'error',
        message: 'Not quite yet. Review the snapshot above or reveal the hint to double-check.',
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 sm:p-6 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="course-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#1A2B48] bg-[#070E1B] shadow-2xl shadow-black/60"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#1A2B48] px-6 py-5 sm:px-8">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-400 tabular-nums">
              <span className="text-cyan-300 font-medium">{course.level}</span>
              <span aria-hidden="true">·</span>
              <span>{course.lessonCount} Lessons</span>
              <span aria-hidden="true">·</span>
              <span>{course.duration}</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-200">{progressPercent}% complete</span>
            </div>
            <h2
              id="course-modal-title"
              className="mt-1.5 text-2xl font-semibold tracking-tight text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {course.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close course workspace"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#1A2B48] text-slate-300 hover:text-white hover:border-cyan-400/50 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab switcher */}
        <div className="flex items-center justify-between gap-4 border-b border-[#1A2B48] px-6 py-3 sm:px-8 bg-[#040812]/60">
          <div role="tablist" aria-label="Course views" className="flex items-center gap-2">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'curriculum'}
              onClick={() => setActiveTab('curriculum')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'curriculum'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:text-white hover:bg-[#0C1628]'
              }`}
            >
              <BookOpen className="h-4 w-4" />
              <span>Curriculum</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'lab'}
              onClick={() => setActiveTab('lab')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'lab'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:text-white hover:bg-[#0C1628]'
              }`}
            >
              <TerminalSquare className="h-4 w-4" />
              <span>Hands-On Lab</span>
              {labCompleted && <CheckCircle2 className="h-3.5 w-3.5 text-cyan-300" />}
            </button>
          </div>

          {completedSteps > 0 && (
            <button
              type="button"
              onClick={() => {
                onResetCourse(course.id);
                setAnswer('');
                setFeedback(null);
                setShowHint(false);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset progress</span>
            </button>
          )}
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-8">
          {activeTab === 'curriculum' ? (
            <div>
              <p className="text-sm sm:text-base leading-relaxed text-slate-300">
                {course.description}
              </p>

              <div className="mt-6">
                <h3 className="text-sm font-semibold text-white">What you will practice</h3>
                <ul className="mt-3 space-y-2 text-sm text-slate-300">
                  {course.outcomes.map((outcome) => (
                    <li key={outcome} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                      <span>{outcome}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">Lessons</h3>
                  <span className="text-xs text-slate-400 tabular-nums">
                    {completedLessons.length} of {course.lessons.length} completed
                  </span>
                </div>
                <div className="mt-3 divide-y divide-[#1A2B48] rounded-xl border border-[#1A2B48] bg-[#0C1628]">
                  {course.lessons.map((lesson, idx) => {
                    const isDone = completedLessons.includes(lesson.id);
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => onToggleLesson(course.id, lesson.id)}
                        className="flex w-full items-start gap-3.5 px-4 py-4 text-left hover:bg-[#101D34] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400"
                      >
                        <span className="mt-0.5 shrink-0">
                          {isDone ? (
                            <CheckCircle2 className="h-5 w-5 text-cyan-400" />
                          ) : (
                            <Circle className="h-5 w-5 text-slate-500" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span
                              className={`text-sm font-medium ${
                                isDone ? 'text-slate-300 line-through decoration-slate-500' : 'text-white'
                              }`}
                            >
                              {idx + 1}. {lesson.title}
                            </span>
                            <span className="text-xs text-slate-400 tabular-nums shrink-0">
                              {lesson.duration}
                            </span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-slate-400">
                            {lesson.summary}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-7 flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveTab('lab')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-cyan-400 px-6 py-2.5 text-sm font-semibold text-[#040812] hover:bg-cyan-300 transition-colors cursor-pointer"
                >
                  <TerminalSquare className="h-4 w-4" />
                  <span>{labCompleted ? 'Open Completed Lab' : 'Launch Hands-On Lab'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div>
              <h3
                className="text-xl font-semibold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {course.lab.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">{course.lab.scenario}</p>

              <div className="mt-5 rounded-xl border border-[#1A2B48] bg-[#040812] overflow-hidden">
                <div className="flex items-center justify-between border-b border-[#1A2B48] px-4 py-2.5 text-xs text-slate-400">
                  <span style={{ fontFamily: 'var(--font-mono)' }}>{course.lab.artifactLabel}</span>
                  <span>Read-only snapshot</span>
                </div>
                <pre
                  className="overflow-x-auto p-4 text-xs sm:text-[13px] leading-relaxed text-cyan-100 tabular-nums"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {course.lab.artifactCode}
                </pre>
              </div>

              <form onSubmit={handleLabSubmit} className="mt-6">
                <label htmlFor="lab-answer-input" className="block text-sm font-medium text-white">
                  {course.lab.prompt}
                </label>
                <div className="mt-3 flex flex-col sm:flex-row gap-3">
                  <input
                    id="lab-answer-input"
                    type="text"
                    value={answer}
                    onChange={(event) => {
                      setAnswer(event.target.value);
                      if (feedback?.type === 'error') setFeedback(null);
                    }}
                    placeholder={course.lab.inputPlaceholder}
                    autoComplete="off"
                    spellCheck={false}
                    className="min-h-[44px] flex-1 rounded-lg border border-[#1A2B48] bg-[#040812] px-4 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/30"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  />
                  <button
                    type="submit"
                    className="min-h-[44px] rounded-lg bg-cyan-400 px-6 text-sm font-semibold text-[#040812] hover:bg-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Check Answer
                  </button>
                </div>
              </form>

              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => setShowHint((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span>{showHint ? 'Hide hint' : 'Show hint'}</span>
                </button>
                {showHint && (
                  <p className="mt-2 rounded-lg border border-[#1A2B48] bg-[#0C1628] px-4 py-3 text-xs leading-relaxed text-slate-300">
                    {course.lab.hint}
                  </p>
                )}
              </div>

              {feedback && (
                <div
                  role="status"
                  className={`mt-5 flex items-start gap-3 rounded-xl border px-4 py-3.5 text-sm ${
                    feedback.type === 'success'
                      ? 'border-cyan-400/40 bg-cyan-950/35 text-cyan-100'
                      : 'border-amber-400/40 bg-amber-950/30 text-amber-100'
                  }`}
                >
                  {feedback.type === 'success' ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-cyan-300" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
                  )}
                  <div>
                    <p className="font-medium">{feedback.message}</p>
                    {feedback.type === 'success' && (
                      <p className="mt-1 text-xs leading-relaxed text-cyan-100/80">
                        {course.lab.explanation}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
