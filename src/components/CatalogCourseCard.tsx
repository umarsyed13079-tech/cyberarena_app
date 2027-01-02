import { useState } from 'react';
import { ArrowRight, CheckCircle2, Shield } from 'lucide-react';
import type { Course } from '../types';

interface CatalogCourseCardProps {
  course: Course;
  completedLessons: string[];
  labCompleted: boolean;
  onStartLearning: (course: Course) => void;
  onOpenLab: (course: Course) => void;
}

export function CatalogCourseCard({
  course,
  completedLessons,
  labCompleted,
  onStartLearning,
  onOpenLab,
}: CatalogCourseCardProps) {
  const [imageError, setImageError] = useState(false);

  const totalSteps = course.lessons.length + 1;
  const completedSteps = completedLessons.length + (labCompleted ? 1 : 0);
  const progressPercent = Math.round((completedSteps / totalSteps) * 100);
  const hasStarted = completedSteps > 0;

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] transition-colors duration-200 hover:border-[#34D399]/50">
      {/* 4:3 Image Header */}
      <button
        type="button"
        onClick={() => onStartLearning(course)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#111111] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#34D399]"
        aria-label={`Start learning ${course.title}`}
      >
        {!imageError ? (
          <img
            src={course.image}
            alt={course.imageAlt}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0B1C38] to-[#111111] p-6 text-center">
            <Shield className="h-10 w-10 text-[#34D399]/70" strokeWidth={1.5} />
            <span className="mt-3 text-sm font-medium text-[#A8A29E]">{course.shortTitle}</span>
          </div>
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#1A1A1A] via-transparent to-transparent opacity-70"
          aria-hidden="true"
        />
      </button>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-6 sm:p-7">
        {/* Clean unboxed metadata */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#A8A29E] tabular-nums">
          <span className="font-medium text-[#34D399]">{course.catalogLevel}</span>
          <span aria-hidden="true">·</span>
          <span>{course.lessonCount} Lessons</span>
          <span aria-hidden="true">·</span>
          <span>{course.duration}</span>
        </div>

        <h2
          className="mt-3 text-xl sm:text-2xl font-semibold tracking-tight text-white group-hover:text-[#34D399] transition-colors"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          <button
            type="button"
            onClick={() => onStartLearning(course)}
            className="text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] rounded"
          >
            {course.title}
          </button>
        </h2>

        <p className="mt-2.5 text-sm sm:text-[15px] leading-relaxed text-[#A8A29E]">
          {course.catalogDescription}
        </p>

        {/* Subtle syllabus preview list */}
        <ul className="mt-5 space-y-1.5 border-t border-[#2E2E2E] pt-4 text-xs text-[#A8A29E]">
          {course.outcomes.slice(0, 2).map((outcome) => (
            <li key={outcome} className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#34D399]/80" />
              <span>{outcome}</span>
            </li>
          ))}
        </ul>

        {/* Progress & Actions */}
        <div className="mt-auto pt-6">
          {hasStarted && (
            <div className="mb-4">
              <div className="flex items-center justify-between text-xs mb-1.5 tabular-nums">
                <span className="text-[#A8A29E] flex items-center gap-1.5">
                  {progressPercent === 100 && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#34D399]" />
                  )}
                  <span>{progressPercent === 100 ? 'Completed' : 'In progress'}</span>
                </span>
                <span className="text-[#34D399] font-medium">{progressPercent}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#2E2E2E]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#34D399] to-[#34D399] transition-transform duration-300 origin-left"
                  style={{ transform: `scaleX(${progressPercent / 100})` }}
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onStartLearning(course)}
              className="inline-flex min-h-[44px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-lg bg-[#34D399] px-5 py-2.5 text-sm font-semibold text-[#111111] hover:bg-[#6EE7B7] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] focus-visible:ring-offset-2 focus-visible:ring-offset-[#1A1A1A]"
            >
              <span>Start Learning</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => onOpenLab(course)}
              className="inline-flex min-h-[44px] items-center justify-center px-2 text-xs font-medium text-[#A8A29E] hover:text-[#34D399] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] rounded"
            >
              {labCompleted ? 'Review Lab' : 'Preview Lab'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
