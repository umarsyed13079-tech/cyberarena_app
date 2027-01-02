import { ArrowLeft, ArrowRight, CheckCircle2, Circle, TerminalSquare } from 'lucide-react';
import type { Course, CourseLesson } from '../types';

interface LessonPageProps {
  course: Course;
  lesson: CourseLesson;
  completedLessons: string[];
  labCompleted: boolean;
  onBackToCourse: (course: Course) => void;
  onBackToCourses: () => void;
  onSelectLesson: (course: Course, lesson: CourseLesson) => void;
  onToggleLesson: (courseId: string, lessonId: string) => void;
  onOpenLab: (course: Course) => void;
}

export function LessonPage({
  course,
  lesson,
  completedLessons,
  labCompleted,
  onBackToCourse,
  onBackToCourses,
  onSelectLesson,
  onToggleLesson,
  onOpenLab,
}: LessonPageProps) {
  const currentIndex = course.lessons.findIndex((item) => item.id === lesson.id);
  const previousLesson = currentIndex > 0 ? course.lessons[currentIndex - 1] : null;
  const nextLesson =
    currentIndex < course.lessons.length - 1 ? course.lessons[currentIndex + 1] : null;
  const isCompleted = completedLessons.includes(lesson.id);

  const handleCompleteAndContinue = () => {
    if (!isCompleted) {
      onToggleLesson(course.id, lesson.id);
    }
    if (nextLesson) {
      onSelectLesson(course, nextLesson);
    } else {
      onOpenLab(course);
    }
  };

  return (
    <div className="bg-[#111111] min-h-[calc(100vh-4rem)]">
      {/* Lesson Top Bar */}
      <section className="border-b border-[#2E2E2E] bg-[#111111]">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-8 sm:py-10">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-[#A8A29E]">
            <button
              type="button"
              onClick={onBackToCourses}
              className="hover:text-[#34D399] transition-colors cursor-pointer"
            >
              Courses
            </button>
            <span aria-hidden="true">/</span>
            <button
              type="button"
              onClick={() => onBackToCourse(course)}
              className="hover:text-[#34D399] transition-colors cursor-pointer"
            >
              {course.title}
            </button>
            <span aria-hidden="true">/</span>
            <span className="text-[#F5F5F4]">{lesson.title}</span>
          </nav>

          <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-x-2.5 text-xs sm:text-sm text-[#A8A29E] tabular-nums">
                <span className="font-medium text-[#34D399]">
                  Lesson {String(currentIndex + 1).padStart(2, '0')} of {course.lessons.length}
                </span>
                <span aria-hidden="true">·</span>
                <span>{course.catalogLevel}</span>
                <span aria-hidden="true">·</span>
                <span>{lesson.duration}</span>
              </div>
              <h1
                className="mt-2.5 text-balance text-2xl sm:text-4xl font-bold tracking-tight text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {lesson.title}
              </h1>
            </div>

            <button
              type="button"
              onClick={() => onBackToCourse(course)}
              className="inline-flex min-h-[42px] items-center gap-1.5 self-start rounded-lg border border-[#2E2E2E] bg-[#1A1A1A] px-4 text-xs sm:text-sm font-medium text-[#F5F5F4] hover:border-[#34D399]/50 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Course</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main Content + Lesson Outline */}
      <section className="mx-auto max-w-6xl px-5 sm:px-8 py-10 sm:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Article */}
          <article className="lg:col-span-8 space-y-8">
            <div className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-6 sm:p-8">
              <h2
                className="text-lg font-semibold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Lesson Overview
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[#A8A29E]">
                {lesson.content?.overview ?? lesson.summary}
              </p>

              {lesson.content && (
                <>
                  <h3 className="mt-8 text-base font-semibold text-white">Key Concepts</h3>
                  <ul className="mt-3.5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[#A8A29E]">
                    {lesson.content.keyPoints.map((point) => (
                      <li key={point} className="flex items-start gap-2.5">
                        <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#34D399]" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-8 overflow-hidden rounded-xl border border-[#2E2E2E] bg-[#111111]">
                    <div className="border-b border-[#2E2E2E] px-4 py-2.5 text-xs text-[#A8A29E]">
                      <span style={{ fontFamily: 'var(--font-mono)' }}>
                        {lesson.content.exampleLabel}
                      </span>
                    </div>
                    <pre
                      className="overflow-x-auto p-4 sm:p-5 text-xs sm:text-[13px] leading-relaxed text-[#F5F5F4] tabular-nums"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {lesson.content.exampleCode}
                    </pre>
                  </div>

                  <div className="mt-8 rounded-xl border border-[#25406B] bg-[#071124] p-5">
                    <p className="text-xs font-semibold text-[#34D399]">Defensive Takeaway</p>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#F5F5F4]">
                      {lesson.content.takeaway}
                    </p>
                  </div>
                </>
              )}
            </div>

            {/* Completion & Navigation Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-5 sm:p-6">
              <button
                type="button"
                onClick={() => onToggleLesson(course.id, lesson.id)}
                className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-5 text-sm font-medium transition-colors cursor-pointer ${
                  isCompleted
                    ? 'border border-[#34D399]/40 bg-[#111111]/40 text-[#34D399] hover:bg-[#111111]/60'
                    : 'border border-[#25406B] bg-[#111111] text-[#F5F5F4] hover:border-[#34D399]/60'
                }`}
              >
                {isCompleted ? (
                  <CheckCircle2 className="h-4 w-4 text-[#34D399]" />
                ) : (
                  <Circle className="h-4 w-4 text-[#A8A29E]" />
                )}
                <span>{isCompleted ? 'Completed' : 'Mark as Complete'}</span>
              </button>

              <button
                type="button"
                onClick={handleCompleteAndContinue}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#34D399] px-6 text-sm font-semibold text-[#111111] hover:bg-[#6EE7B7] transition-colors cursor-pointer"
              >
                <span>
                  {nextLesson ? 'Complete & Next Lesson' : 'Complete & Open Lab'}
                </span>
                {nextLesson ? (
                  <ArrowRight className="h-4 w-4" />
                ) : (
                  <TerminalSquare className="h-4 w-4" />
                )}
              </button>
            </div>

            {/* Prev / Next Links */}
            <div className="flex items-center justify-between gap-4 pt-2 text-sm">
              {previousLesson ? (
                <button
                  type="button"
                  onClick={() => onSelectLesson(course, previousLesson)}
                  className="inline-flex items-center gap-2 text-[#A8A29E] hover:text-[#34D399] transition-colors cursor-pointer text-left"
                >
                  <ArrowLeft className="h-4 w-4 shrink-0" />
                  <span>{previousLesson.title}</span>
                </button>
              ) : (
                <span />
              )}

              {nextLesson && (
                <button
                  type="button"
                  onClick={() => onSelectLesson(course, nextLesson)}
                  className="inline-flex items-center gap-2 text-[#A8A29E] hover:text-[#34D399] transition-colors cursor-pointer text-right ml-auto"
                >
                  <span>{nextLesson.title}</span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </button>
              )}
            </div>
          </article>

          {/* Side Outline */}
          <aside className="lg:col-span-4">
            <div className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] overflow-hidden">
              <div className="flex items-center justify-between border-b border-[#2E2E2E] px-5 py-4">
                <h2 className="text-sm font-semibold text-white">{course.shortTitle} Lessons</h2>
                <span className="text-xs text-[#A8A29E] tabular-nums">
                  {completedLessons.length}/{course.lessons.length}
                </span>
              </div>
              <nav aria-label="Course lessons" className="divide-y divide-[#2E2E2E]">
                {course.lessons.map((item, idx) => {
                  const isCurrent = item.id === lesson.id;
                  const itemDone = completedLessons.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectLesson(course, item)}
                      className={`flex w-full items-start gap-3 px-5 py-3.5 text-left transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-[#1A1A1A] text-white'
                          : 'text-[#A8A29E] hover:bg-[#1A1A1A]/50 hover:text-white'
                      }`}
                    >
                      <span className="mt-0.5 shrink-0">
                        {itemDone ? (
                          <CheckCircle2 className="h-4 w-4 text-[#34D399]" />
                        ) : (
                          <Circle
                            className={`h-4 w-4 ${
                              isCurrent ? 'text-[#34D399]' : 'text-[#A8A29E]'
                            }`}
                          />
                        )}
                      </span>
                      <span className="min-w-0 flex-1 text-xs sm:text-sm leading-snug">
                        <span className="text-[#A8A29E] mr-1.5 tabular-nums">{idx + 1}.</span>
                        <span className={isCurrent ? 'font-semibold text-[#34D399]' : ''}>
                          {item.title}
                        </span>
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => onOpenLab(course)}
                  className="flex w-full items-center gap-3 px-5 py-3.5 text-left text-xs sm:text-sm font-medium text-[#34D399] hover:bg-[#1A1A1A]/60 transition-colors cursor-pointer"
                >
                  <TerminalSquare className="h-4 w-4 shrink-0" />
                  <span>{labCompleted ? 'Practice Lab (Solved)' : 'Practice Lab'}</span>
                </button>
              </nav>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
