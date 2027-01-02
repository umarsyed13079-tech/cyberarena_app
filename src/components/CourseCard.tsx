import { useState } from 'react';
import { ArrowUpRight, CheckCircle2, Shield } from 'lucide-react';
import { XP_REWARDS } from '../data/arenaData';
import type { Course } from '../types';

interface CourseCardProps {
  course: Course;
  completedLessons: string[];
  labCompleted: boolean;
  onSelect: (course: Course) => void;
}

export function CourseCard({
  course,
  completedLessons,
  labCompleted,
  onSelect,
}: CourseCardProps) {
  const [imageError, setImageError] = useState(false);

  const totalSteps = course.lessons.length + 1;
  const completedSteps = completedLessons.length + (labCompleted ? 1 : 0);
  const progressPercent = Math.round((completedSteps / totalSteps) * 100);
  const hasStarted = completedSteps > 0;
  const totalCourseXp = course.lessons.length * XP_REWARDS.lesson + XP_REWARDS.courseLab;

  return (
    <article className="arena-card-interactive group flex flex-col overflow-hidden rounded-xl border border-[#2E2E2E] bg-[#1A1A1A]">
      {/* 4:3 Media Frame with fallback */}
      <button
        type="button"
        onClick={() => onSelect(course)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#111111] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#34D399]"
        aria-label={`Open ${course.title}`}
      >
        {!imageError ? (
          <img
            src={course.image}
            alt={course.imageAlt}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0B1C38] to-[#111111] p-6 text-center">
            <Shield className="h-10 w-10 text-[#34D399]/70" strokeWidth={1.5} />
            <span className="mt-3 text-sm font-medium text-[#A8A29E]">{course.shortTitle}</span>
          </div>
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#1A1A1A] via-[#1A1A1A]/15 to-transparent"
          aria-hidden="true"
        />
      </button>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#A8A29E] tabular-nums">
          <span className="text-[#34D399] font-semibold">Path {course.index}</span>
          <span aria-hidden="true">·</span>
          <span>{course.level}</span>
          <span aria-hidden="true">·</span>
          <span>{course.lessons.length} Lessons</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#F5F5F4] font-medium">+{totalCourseXp} XP</span>
        </div>

        <h3
          className="mt-3 text-xl font-semibold tracking-tight text-white group-hover:text-[#34D399] transition-colors"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          <button
            type="button"
            onClick={() => onSelect(course)}
            className="text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] rounded"
          >
            {course.title}
          </button>
        </h3>

        <p className="mt-2.5 text-sm leading-relaxed text-[#A8A29E]">
          {course.description}
        </p>

        {/* Footer progress / action */}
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
                <span className="text-[#34D399] font-semibold">{progressPercent}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#2E2E2E]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#34D399] to-[#34D399] transition-transform duration-300 origin-left"
                  style={{ transform: `scaleX(${progressPercent / 100})` }}
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-[#2E2E2E] pt-4">
            <span className="text-xs text-[#A8A29E]">
              {labCompleted ? 'Lab solved' : course.duration}
            </span>
            <button
              type="button"
              onClick={() => onSelect(course)}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#34D399] hover:text-[#34D399] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] rounded"
            >
              <span>{hasStarted && progressPercent < 100 ? 'Continue Room' : 'Enter Path'}</span>
              <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
