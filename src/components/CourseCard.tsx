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
    <article className="arena-card-interactive group flex flex-col overflow-hidden rounded-2xl border border-[#1c2e4d] bg-[#0d1628]">
      {/* 4:3 Media Frame with fallback */}
      <button
        type="button"
        onClick={() => onSelect(course)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#070E1B] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#22d3ee]"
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
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0B1C38] to-[#060C18] p-6 text-center">
            <Shield className="h-10 w-10 text-[#22d3ee]/70" strokeWidth={1.5} />
            <span className="mt-3 text-sm font-medium text-slate-300">{course.shortTitle}</span>
          </div>
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0d1628] via-[#0d1628]/15 to-transparent"
          aria-hidden="true"
        />
      </button>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400 tabular-nums">
          <span className="text-[#22d3ee] font-semibold">Path {course.index}</span>
          <span aria-hidden="true">·</span>
          <span>{course.level}</span>
          <span aria-hidden="true">·</span>
          <span>{course.lessons.length} Lessons</span>
          <span aria-hidden="true">·</span>
          <span className="text-slate-200 font-medium">+{totalCourseXp} XP</span>
        </div>

        <h3
          className="mt-3 text-xl font-semibold tracking-tight text-white group-hover:text-cyan-200 transition-colors"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          <button
            type="button"
            onClick={() => onSelect(course)}
            className="text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22d3ee] rounded"
          >
            {course.title}
          </button>
        </h3>

        <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
          {course.description}
        </p>

        {/* Footer progress / action */}
        <div className="mt-auto pt-6">
          {hasStarted && (
            <div className="mb-4">
              <div className="flex items-center justify-between text-xs mb-1.5 tabular-nums">
                <span className="text-slate-300 flex items-center gap-1.5">
                  {progressPercent === 100 && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#22d3ee]" />
                  )}
                  <span>{progressPercent === 100 ? 'Completed' : 'In progress'}</span>
                </span>
                <span className="text-[#22d3ee] font-semibold">{progressPercent}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1a2944]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-500 to-[#22d3ee] transition-transform duration-300 origin-left"
                  style={{ transform: `scaleX(${progressPercent / 100})` }}
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-[#1c2e4d] pt-4">
            <span className="text-xs text-slate-400">
              {labCompleted ? 'Lab solved' : course.duration}
            </span>
            <button
              type="button"
              onClick={() => onSelect(course)}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#22d3ee] hover:text-cyan-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22d3ee] rounded"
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
