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
import { CyberCard3D } from './CyberCard3D';
import { getRoomsForPath, type RoomPathId } from '../data/roomsData';
import type { ArenaProgress, Course } from '../types';

interface CoursesSectionProps {
  courses: Course[];
  progress: ArenaProgress;
  onSelectCourse: (course: Course) => void;
  onExploreRoomsForPath?: (pathId: RoomPathId) => void;
}

const PATH_STYLES: Record<
  string,
  {
    pathId: RoomPathId;
    Icon: typeof Network;
    gradient: string;
    accentText: string;
    badgeBg: string;
    glow: string;
    barClass: string;
    tagline: string;
  }
> = {
  'networking-fundamentals': {
    pathId: 'networking',
    Icon: Network,
    gradient: 'from-cyan-500/18 via-blue-600/10 to-transparent',
    accentText: 'text-cyan-300',
    badgeBg: 'border-cyan-400/40 bg-cyan-500/10 text-cyan-200',
    glow: 'rgba(34, 211, 238, 0.28)',
    barClass: 'from-cyan-400 to-blue-500',
    tagline: 'IP addressing · DNS · Ports · Subnets',
  },
  'linux-fundamentals': {
    pathId: 'linux',
    Icon: TerminalSquare,
    gradient: 'from-blue-500/20 via-indigo-600/10 to-transparent',
    accentText: 'text-sky-300',
    badgeBg: 'border-sky-400/40 bg-sky-500/10 text-sky-200',
    glow: 'rgba(59, 130, 246, 0.3)',
    barClass: 'from-sky-400 to-indigo-500',
    tagline: 'Shell · Filesystem · Permissions · Processes',
  },
  'python-for-cybersecurity': {
    pathId: 'python',
    Icon: Code2,
    gradient: 'from-purple-500/20 via-indigo-600/10 to-transparent',
    accentText: 'text-purple-300',
    badgeBg: 'border-purple-400/40 bg-purple-500/10 text-purple-200',
    glow: 'rgba(139, 92, 246, 0.3)',
    barClass: 'from-purple-400 to-cyan-400',
    tagline: 'Variables · Loops · Functions · Automation',
  },
  'web-security-fundamentals': {
    pathId: 'web-security',
    Icon: ShieldCheck,
    gradient: 'from-emerald-500/18 via-cyan-600/10 to-transparent',
    accentText: 'text-emerald-300',
    badgeBg: 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200',
    glow: 'rgba(16, 185, 129, 0.26)',
    barClass: 'from-emerald-400 to-cyan-400',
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
      className="cv-section relative overflow-hidden bg-[#0b1424] py-24 sm:py-28 border-b border-cyan-500/15"
    >
      {/* Ambient lighting */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -top-24 left-1/4 h-96 w-96 rounded-full bg-cyan-500/8 blur-3xl" />
        <div className="absolute bottom-0 right-1/4 h-96 w-96 rounded-full bg-purple-500/10 blur-3xl" />
        <div className="arena-grid-bg absolute inset-0 opacity-45" />
      </div>

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        {/* Section Heading */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p
              className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              Structured Curriculum
            </p>
            <h2
              className="mt-3 text-3xl sm:text-5xl font-bold tracking-tight text-white text-balance"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Four Core <span className="cyber-shimmer-text">Learning Paths</span>
            </h2>
            <p className="mt-4 text-base sm:text-lg leading-relaxed text-slate-300">
              Build real security instincts step by step across networking, Linux, Python
              scripting, and web defense—each backed by guided rooms and safe browser labs.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/25 bg-[#060b16]/85 px-4 py-2.5 text-xs font-medium text-slate-300 self-start">
            <Layers className="h-4 w-4 text-cyan-300" />
            <span>Hover cards for 3D depth · Click to launch</span>
          </div>
        </div>

        {/* 4 Large Interactive 3D Path Cards */}
        <div className="mt-14 grid grid-cols-1 md:grid-cols-2 gap-7 lg:gap-8">
          {courses.map((course) => {
            const style = PATH_STYLES[course.id] ?? PATH_STYLES['networking-fundamentals'];
            const Icon = style.Icon;
            const pathRooms = getRoomsForPath(style.pathId);
            const doneLessons = progress.completedLessons[course.id]?.length ?? 0;
            const totalLessons = course.lessons.length;
            const pct = totalLessons > 0 ? Math.round((doneLessons / totalLessons) * 100) : 0;
            const hasFailedImg = failedImages[course.id];

            return (
              <CyberCard3D
                key={course.id}
                maxTilt={6}
                glowColor={style.glow}
                className="cyber-animated-border group flex flex-col rounded-3xl bg-[#070e1c] shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)]"
              >
                {/* Illustration Header with rich gradient overlay */}
                <div className="relative h-56 sm:h-60 overflow-hidden border-b border-white/[0.06]">
                  {!hasFailedImg ? (
                    <img
                      src={course.image}
                      alt={course.imageAlt}
                      width={960}
                      height={717}
                      loading="lazy"
                      decoding="async"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [course.id]: true }))
                      }
                      className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105 opacity-75"
                    />
                  ) : (
                    <div
                      className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${style.gradient} bg-[#060b16]`}
                    >
                      <Icon className={`h-24 w-24 opacity-40 ${style.accentText}`} strokeWidth={1} />
                    </div>
                  )}

                  {/* Rich colored gradient overlay */}
                  <div
                    className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${style.gradient}`}
                    aria-hidden="true"
                  />
                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070e1c] via-[#070e1c]/45 to-transparent"
                    aria-hidden="true"
                  />

                  {/* Top floating meta badges */}
                  <div className="absolute inset-x-5 top-5 flex items-center justify-between gap-3">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider bg-[#060b16]/85 ${style.badgeBg}`}
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      PATH {course.index}
                    </span>

                    <span className="rounded-lg border border-white/15 bg-[#060b16]/85 px-2.5 py-1 text-[11px] font-semibold text-slate-100">
                      {course.level}
                    </span>
                  </div>

                  {/* Bottom icon pedestal floating over artwork */}
                  <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-4">
                    <div>
                      <p
                        className={`text-[11px] font-medium uppercase tracking-[0.14em] ${style.accentText}`}
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {style.tagline}
                      </p>
                      <h3
                        className="mt-1 text-2xl sm:text-[1.7rem] font-bold tracking-tight text-white"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {course.title}
                      </h3>
                    </div>
                  </div>
                </div>

                {/* Card Body */}
                <div className="relative flex flex-1 flex-col justify-between p-6 sm:p-7">
                  <div>
                    <p className="text-sm sm:text-[15px] leading-relaxed text-slate-300">
                      {course.description}
                    </p>

                    {/* Real metrics row */}
                    <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400 tabular-nums">
                      <span className="inline-flex items-center gap-1.5">
                        <Layers className={`h-3.5 w-3.5 ${style.accentText}`} />
                        <strong className="text-slate-100">{pathRooms.length}</strong> Training Rooms
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className={`h-3.5 w-3.5 ${style.accentText}`} />
                        <strong className="text-slate-100">{course.duration}</strong>
                      </span>
                      <span>
                        <strong className="text-slate-100">{totalLessons}</strong> Guided Lessons
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-5">
                      <div className="flex items-center justify-between text-xs tabular-nums">
                        <span className="text-slate-400">Your lesson progress</span>
                        <span className={`font-semibold ${style.accentText}`}>
                          {doneLessons}/{totalLessons} ({pct}%)
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#13223b]">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${style.barClass} transition-transform duration-500 ease-out origin-left`}
                          style={{ transform: `scaleX(${Math.max(pct / 100, 0.02)})` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        onExploreRoomsForPath
                          ? onExploreRoomsForPath(style.pathId)
                          : onSelectCourse(course)
                      }
                      className="cyber-glow-btn-primary inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 text-sm font-bold text-[#040812] whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                    >
                      <span>Explore Path</span>
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectCourse(course)}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#233d63] bg-[#0b1424] px-4 text-sm font-medium text-slate-200 hover:border-cyan-400/60 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Syllabus
                    </button>
                  </div>
                </div>
              </CyberCard3D>
            );
          })}
        </div>
      </div>
    </section>
  );
});
