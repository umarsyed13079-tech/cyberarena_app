import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  RotateCcw,
  Shield,
  TerminalSquare,
} from 'lucide-react';
import type { Course, CourseLesson } from '../types';

interface CourseDetailPageProps {
  course: Course;
  completedLessons: string[];
  labCompleted: boolean;
  onBackToCourses: () => void;
  onStartLesson: (course: Course, lesson: CourseLesson) => void;
  onToggleLesson: (courseId: string, lessonId: string) => void;
  onOpenLab: (course: Course) => void;
  onResetCourse: (courseId: string) => void;
}

export function CourseDetailPage({
  course,
  completedLessons,
  labCompleted,
  onBackToCourses,
  onStartLesson,
  onToggleLesson,
  onOpenLab,
  onResetCourse,
}: CourseDetailPageProps) {
  const [imageError, setImageError] = useState(false);

  const totalSteps = course.lessons.length + 1;
  const completedSteps = completedLessons.length + (labCompleted ? 1 : 0);
  const progressPercent = Math.round((completedSteps / totalSteps) * 100);

  const nextLesson =
    course.lessons.find((lesson) => !completedLessons.includes(lesson.id)) ?? course.lessons[0];

  return (
    <div className="bg-[#111111] min-h-[calc(100vh-4rem)]">
      {/* Course Header */}
      <section className="relative overflow-hidden border-b border-[#2E2E2E] bg-gradient-to-b from-[#071124] via-[#111111] to-[#111111]">
        <div
          className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-[#34D399]/8 hidden"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-6xl px-5 sm:px-8 pt-10 pb-12 sm:pt-14 sm:pb-16">
          <button
            type="button"
            onClick={onBackToCourses}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A8A29E] hover:text-[#34D399] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] rounded"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Courses</span>
          </button>

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[#A8A29E] tabular-nums">
                <span className="font-medium text-[#34D399]">{course.catalogLevel}</span>
                <span aria-hidden="true">·</span>
                <span>{course.lessons.length} Lessons</span>
                <span aria-hidden="true">·</span>
                <span>{course.duration}</span>
                <span aria-hidden="true">·</span>
                <span>{course.topicLabel}</span>
              </div>

              <h1
                className="mt-3 text-balance font-bold tracking-tight text-white"
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'clamp(2.1rem, 4.2vw, 3.2rem)',
                  lineHeight: 1.1,
                }}
              >
                {course.title}
              </h1>

              <p className="mt-4 max-w-2xl text-base sm:text-lg leading-relaxed text-[#A8A29E]">
                {course.catalogDescription}
              </p>

              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#A8A29E]">
                {course.description}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onStartLesson(course, nextLesson)}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#34D399] px-6 py-3 text-sm font-semibold text-[#111111] hover:bg-[#6EE7B7] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] focus-visible:ring-offset-2 focus-visible:ring-offset-[#111111]"
                >
                  <span>
                    {completedLessons.length > 0 && completedLessons.length < course.lessons.length
                      ? 'Continue Learning'
                      : 'Start First Lesson'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onOpenLab(course)}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-[#25406B] bg-[#111111]/80 px-5 py-3 text-sm font-medium text-[#F5F5F4] hover:border-[#34D399]/60 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
                >
                  <TerminalSquare className="h-4 w-4 text-[#34D399]" />
                  <span>{labCompleted ? 'Review Practice Lab' : 'Open Practice Lab'}</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-[#2E2E2E] bg-[#111111]">
                {!imageError ? (
                  <img
                    src={course.image}
                    alt={course.imageAlt}
                    width={960}
                    height={717}
                    decoding="async"
                    fetchPriority="high"
                    referrerPolicy="no-referrer"
                    onError={() => setImageError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0B1C38] to-[#111111] p-6 text-center">
                    <Shield className="h-12 w-12 text-[#34D399]/70" strokeWidth={1.5} />
                    <span className="mt-3 text-sm font-medium text-[#A8A29E]">
                      {course.shortTitle}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content: Lesson List + Progress Sidebar */}
      <section className="mx-auto max-w-6xl px-5 sm:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Lessons Column */}
          <div className="lg:col-span-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2
                  className="text-2xl sm:text-3xl font-semibold tracking-tight text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Course Curriculum
                </h2>
                <p className="mt-1.5 text-sm text-[#A8A29E]">
                  Work through each lesson in order, then complete the hands-on lab to finish the track.
                </p>
              </div>
              <span className="text-xs font-medium text-[#A8A29E] tabular-nums">
                {completedLessons.length} of {course.lessons.length} lessons completed
              </span>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
              {course.lessons.map((lesson, idx) => {
                const isDone = completedLessons.includes(lesson.id);
                const lessonNum = String(idx + 1).padStart(2, '0');
                return (
                  <article
                    key={lesson.id}
                    className={`flex flex-col rounded-xl border p-5 sm:p-6 transition-colors duration-200 ${
                      isDone
                        ? 'border-[#34D399]/40 bg-[#0d1a2e]'
                        : 'border-[#2E2E2E] bg-[#1A1A1A] hover:border-[#34D399]/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#A8A29E] tabular-nums">
                        <span className="text-[#34D399] font-semibold">
                          Lesson {lessonNum}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{course.catalogLevel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{lesson.duration}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleLesson(course.id, lesson.id)}
                        aria-label={
                          isDone
                            ? `Mark ${lesson.title} as incomplete`
                            : `Mark ${lesson.title} as complete`
                        }
                        className="shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] rounded-full"
                      >
                        {isDone ? (
                          <CheckCircle2 className="h-5 w-5 text-[#34D399]" />
                        ) : (
                          <Circle className="h-5 w-5 text-[#A8A29E] hover:text-[#34D399] transition-colors" />
                        )}
                      </button>
                    </div>

                    <h3
                      className="mt-3 text-lg font-semibold text-white"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {lesson.title}
                    </h3>

                    <p className="mt-2 text-sm leading-relaxed text-[#A8A29E] flex-1">
                      {lesson.summary}
                    </p>

                    <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#2E2E2E] pt-4">
                      <span className="text-xs text-[#A8A29E]">
                        {isDone ? 'Completed' : 'Not started'}
                      </span>

                      <button
                        type="button"
                        onClick={() => onStartLesson(course, lesson)}
                        className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] ${
                          isDone
                            ? 'border border-[#25406B] bg-[#111111] text-[#F5F5F4] hover:border-[#34D399]/60 hover:text-white'
                            : 'bg-[#34D399] text-[#111111] hover:bg-[#6EE7B7]'
                        }`}
                      >
                        <span>{isDone ? 'Review Lesson' : 'Start Lesson'}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Progress & Practice Sidebar */}
          <aside className="lg:col-span-4 space-y-6">
            {/* Course Progress Card */}
            <div className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-6">
              <div className="flex items-center justify-between">
                <h2
                  className="text-lg font-semibold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Course Progress
                </h2>
                <span
                  className="text-xl font-semibold text-[#34D399] tabular-nums"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {progressPercent}%
                </span>
              </div>

              <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#2E2E2E]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#34D399] to-[#34D399] transition-transform duration-300 origin-left"
                  style={{ transform: `scaleX(${progressPercent / 100})` }}
                />
              </div>

              <dl className="mt-5 space-y-3 border-t border-[#2E2E2E] pt-4 text-sm tabular-nums">
                <div className="flex items-center justify-between">
                  <dt className="text-[#A8A29E]">Lessons completed</dt>
                  <dd className="font-medium text-white">
                    {completedLessons.length} / {course.lessons.length}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-[#A8A29E]">Practice lab</dt>
                  <dd className={labCompleted ? 'font-medium text-[#34D399]' : 'text-[#A8A29E]'}>
                    {labCompleted ? 'Completed' : 'Not started'}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-[#A8A29E]">Difficulty</dt>
                  <dd className="font-medium text-white">{course.catalogLevel}</dd>
                </div>
              </dl>

              {completedSteps > 0 && (
                <button
                  type="button"
                  onClick={() => onResetCourse(course.id)}
                  className="mt-5 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-[#2E2E2E] px-4 text-xs font-medium text-[#A8A29E] hover:bg-[#1A1A1A] hover:text-white transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset Course Progress</span>
                </button>
              )}
            </div>

            {/* Hands-on Lab Callout */}
            <div className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-6">
              <div className="flex items-center gap-2 text-xs font-medium text-[#34D399]">
                <TerminalSquare className="h-4 w-4" />
                <span>Hands-On Lab</span>
              </div>
              <h3
                className="mt-2.5 text-lg font-semibold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {course.lab.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#A8A29E]">
                {course.lab.scenario}
              </p>
              <button
                type="button"
                onClick={() => onOpenLab(course)}
                className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#34D399] px-5 text-sm font-semibold text-[#111111] hover:bg-[#6EE7B7] transition-colors cursor-pointer"
              >
                <span>{labCompleted ? 'Review Lab Challenge' : 'Launch Lab Challenge'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            {/* Learning Outcomes */}
            <div className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-6">
              <h3 className="text-sm font-semibold text-white">Key Skills Covered</h3>
              <ul className="mt-3.5 space-y-2.5 text-sm text-[#A8A29E]">
                {course.outcomes.map((outcome) => (
                  <li key={outcome} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#34D399]" />
                    <span>{outcome}</span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
