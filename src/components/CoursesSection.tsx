import { memo, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Code2,
  Layers,
  Network,
  ShieldCheck,
  TerminalSquare,
} from 'lucide-react';
import { getRoomsForPath, type RoomPathId } from '../data/roomsData';
import type { ArenaProgress, Course } from '../types';

interface CoursesSectionProps {
  courses: Course[];
  progress: ArenaProgress;
  onSelectCourse: (course: Course) => void;
  onExploreRoomsForPath?: (pathId: RoomPathId) => void;
}

const PATH_META: Record<
  string,
  {
    pathId: RoomPathId;
    Icon: typeof Network;
    tagline: string;
  }
> = {
  'networking-fundamentals': {
    pathId: 'networking',
    Icon: Network,
    tagline: 'IP addressing · DNS · Ports · Subnets',
  },
  'linux-fundamentals': {
    pathId: 'linux',
    Icon: TerminalSquare,
    tagline: 'Shell · Filesystem · Permissions · Processes',
  },
  'python-for-cybersecurity': {
    pathId: 'python',
    Icon: Code2,
    tagline: 'Variables · Loops · Functions · Automation',
  },
  'web-security-fundamentals': {
    pathId: 'web-security',
    Icon: ShieldCheck,
    tagline: 'HTTP · Auth · Validation · Defense',
  },
};

export const CoursesSection = memo(function CoursesSection({
  courses,
  progress,
  onSelectCourse,
  onExploreRoomsForPath,
}: CoursesSectionProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  return (
    <section
      id="courses"
      className="cv-section border-b border-[var(--border-subtle)] bg-[var(--bg-primary)] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        {/* Section Heading */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[var(--accent)]">
              Structured Curriculum
            </p>
            <h2
              className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)] text-balance"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Recommended Beginner Path
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[var(--text-secondary)]">
              Follow steps 1 to 4 in order — from networking basics to Linux, Python scripting,
              and web defense. Your real lesson progress is tracked as you go.
            </p>
          </div>

          <p className="text-sm text-[var(--text-secondary)]">
            Suggested order: Networking → Linux → Python → Web Security
          </p>
        </div>

        {/* 4 Clean Course Cards */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
          {courses.map((course) => {
            const meta = PATH_META[course.id] ?? PATH_META['networking-fundamentals'];
            const Icon = meta.Icon;
            const pathRooms = getRoomsForPath(meta.pathId);
            const doneLessons = progress.completedLessons[course.id]?.length ?? 0;
            const totalLessons = course.lessons.length;
            const pct = totalLessons > 0 ? Math.round((doneLessons / totalLessons) * 100) : 0;
            const hasFailedImg = failedImages[course.id];

            return (
              <article
                key={course.id}
                className="flex flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] transition-colors duration-200 hover:border-[var(--accent)]"
              >
                {/* Clean Image Header */}
                <div className="relative h-48 overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]">
                  {!hasFailedImg ? (
                    <img
                      src={course.image}
                      alt={course.imageAlt}
                      width={960}
                      height={717}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [course.id]: true }))
                      }
                      className="h-full w-full object-cover object-center opacity-70"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[var(--bg-primary)]">
                      <Icon className="h-16 w-16 text-[var(--text-secondary)] opacity-50" strokeWidth={1.5} aria-hidden="true" />
                    </div>
                  )}
                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1A1A1A] via-[#1A1A1A]/30 to-transparent"
                    aria-hidden="true"
                  />
                </div>

                {/* Card Body */}
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <p className="text-xs font-medium text-[var(--text-secondary)]">
                      <span className="text-[var(--accent)]">
                        Step {Number(course.index)}{Number(course.index) === 1 ? ' · Start here' : ''}
                      </span>
                      {' · '}
                      {course.level}
                      {' · '}
                      {meta.tagline}
                    </p>

                    <h3
                      className="mt-2 text-2xl font-bold tracking-tight text-[var(--text-primary)]"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {course.title}
                    </h3>

                    <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {course.description}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)] tabular-nums">
                      <span className="inline-flex items-center gap-1.5">
                        <Layers className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                        <strong className="text-[var(--text-primary)]">{pathRooms.length}</strong> Training Rooms
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                        <strong className="text-[var(--text-primary)]">{course.duration}</strong>
                      </span>
                      <span>
                        <strong className="text-[var(--text-primary)]">{totalLessons}</strong> Guided Lessons
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-6">
                      <div className="flex items-center justify-between text-xs tabular-nums">
                        <span className="text-[var(--text-secondary)]">Your lesson progress</span>
                        <span className="font-medium text-[var(--text-primary)]">
                          {doneLessons}/{totalLessons} ({pct}%)
                        </span>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-primary)]">
                        <div
                          className="h-full rounded-full bg-[var(--accent)] transition-transform duration-200 origin-left"
                          style={{ transform: `scaleX(${pct / 100})` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Single Primary Button + Quiet Text Link */}
                  <div className="mt-6 flex flex-wrap items-center gap-6">
                    <button
                      type="button"
                      onClick={() =>
                        onExploreRoomsForPath
                          ? onExploreRoomsForPath(meta.pathId)
                          : onSelectCourse(course)
                      }
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--accent-text)] hover:bg-[var(--accent-hover)] transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                    >
                      <span>Explore Path</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectCourse(course)}
                      className="inline-flex min-h-[44px] items-center text-sm font-medium text-[var(--accent)] underline decoration-[var(--accent)]/40 underline-offset-4 hover:decoration-[var(--accent)] transition-colors duration-150 whitespace-nowrap cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                    >
                      View syllabus
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
});
