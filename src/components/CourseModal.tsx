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
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#2E2E2E] bg-[#111111] shadow-2xl shadow-black/60"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#2E2E2E] px-6 py-5 sm:px-8">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#A8A29E] tabular-nums">
              <span className="text-[#34D399] font-medium">{course.level}</span>
              <span aria-hidden="true">·</span>
              <span>{course.lessonCount} Lessons</span>
              <span aria-hidden="true">·</span>
              <span>{course.duration}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#F5F5F4]">{progressPercent}% complete</span>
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
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#2E2E2E] text-[#A8A29E] hover:text-white hover:border-[#34D399]/50 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab switcher */}
        <div className="flex items-center justify-between gap-4 border-b border-[#2E2E2E] px-6 py-3 sm:px-8 bg-[#111111]/60">
          <div role="tablist" aria-label="Course views" className="flex items-center gap-2">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'curriculum'}
              onClick={() => setActiveTab('curriculum')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'curriculum'
                  ? 'bg-[#34D399] #111111]'
                  : 'text-[#A8A29E] hover:text-white hover:bg-[#1A1A1A]'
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
                  ? 'bg-[#34D399] #111111]'
                  : 'text-[#A8A29E] hover:text-white hover:bg-[#1A1A1A]'
              }`}
            >
              <TerminalSquare className="h-4 w-4" />
              <span>Hands-On Lab</span>
              {labCompleted && <CheckCircle2 className="h-3.5 w-3.5 text-[#34D399]" />}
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
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A8A29E] hover:text-[#F5F5F4] transition-colors cursor-pointer"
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
              <p className="text-sm sm:text-base leading-relaxed text-[#A8A29E]">
                {course.description}
              </p>

              <div className="mt-6">
                <h3 className="text-sm font-semibold text-white">What you will practice</h3>
                <ul className="mt-3 space-y-2 text-sm text-[#A8A29E]">
                  {course.outcomes.map((outcome) => (
                    <li key={outcome} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#34D399]" />
                      <span>{outcome}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">Lessons</h3>
                  <span className="text-xs text-[#A8A29E] tabular-nums">
                    {completedLessons.length} of {course.lessons.length} completed
                  </span>
                </div>
                <div className="mt-3 divide-y divide-[#2E2E2E] rounded-xl border border-[#2E2E2E] bg-[#1A1A1A]">
                  {course.lessons.map((lesson, idx) => {
                    const isDone = completedLessons.includes(lesson.id);
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => onToggleLesson(course.id, lesson.id)}
                        className="flex w-full items-start gap-3.5 px-4 py-4 text-left hover:bg-[#1A1A1A] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#34D399]"
                      >
                        <span className="mt-0.5 shrink-0">
                          {isDone ? (
                            <CheckCircle2 className="h-5 w-5 text-[#34D399]" />
                          ) : (
                            <Circle className="h-5 w-5 text-[#A8A29E]" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span
                              className={`text-sm font-medium ${
                                isDone ? 'text-[#A8A29E] line-through decoration-slate-500' : 'text-white'
                              }`}
                            >
                              {idx + 1}. {lesson.title}
                            </span>
                            <span className="text-xs text-[#A8A29E] tabular-nums shrink-0">
                              {lesson.duration}
                            </span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[#A8A29E]">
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
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#34D399] px-6 py-2.5 text-sm font-semibold text-[#111111] hover:bg-[#6EE7B7] transition-colors cursor-pointer"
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
              <p className="mt-2 text-sm leading-relaxed text-[#A8A29E]">{course.lab.scenario}</p>

              <div className="mt-5 rounded-xl border border-[#2E2E2E] bg-[#111111] overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2E2E2E] px-3.5 sm:px-4 py-2.5 text-xs text-[#A8A29E]">
                  <span style={{ fontFamily: 'var(--font-mono)' }}>{course.lab.artifactLabel}</span>
                  <span>Read-only snapshot</span>
                </div>
                <pre
                  tabIndex={0}
                  aria-label={course.lab.artifactLabel}
                  className="overflow-x-auto p-3.5 sm:p-4 text-xs sm:text-[13px] leading-relaxed text-[#F5F5F4] tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#34D399]"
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
                    className="min-h-[44px] min-w-0 flex-1 rounded-lg border border-[#2E2E2E] bg-[#111111] px-4 text-sm text-white placeholder:text-[#A8A29E] focus:border-[#34D399] focus:outline-none focus:ring-2 focus:ring-[#34D399]/30"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  />
                  <button
                    type="submit"
                    className="min-h-[44px] rounded-lg bg-[#34D399] px-6 text-sm font-semibold text-[#111111] hover:bg-[#6EE7B7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Check Answer
                  </button>
                </div>
              </form>

              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => setShowHint((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A8A29E] hover:text-[#34D399] transition-colors cursor-pointer"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span>{showHint ? 'Hide hint' : 'Show hint'}</span>
                </button>
                {showHint && (
                  <p className="mt-2 rounded-lg border border-[#2E2E2E] bg-[#1A1A1A] px-4 py-3 text-xs leading-relaxed text-[#A8A29E]">
                    {course.lab.hint}
                  </p>
                )}
              </div>

              {feedback && (
                <div
                  role="status"
                  className={`mt-5 flex items-start gap-3 rounded-xl border px-4 py-3.5 text-sm ${
                    feedback.type === 'success'
                      ? 'border-[#34D399]/40 bg-[#111111]/35 text-[#F5F5F4]'
                      : '-[#FBBF24]/40 bg-[#1A1A1A]/30 text-[#F5F5F4]'
                  }`}
                >
                  {feedback.type === 'success' ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#34D399]" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#FBBF24]" />
                  )}
                  <div>
                    <p className="font-medium">{feedback.message}</p>
                    {feedback.type === 'success' && (
                      <p className="mt-1 text-xs leading-relaxed text-[#F5F5F4]/80">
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
