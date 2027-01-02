import { useMemo, useState } from 'react';
import { ArrowLeft, Search, X } from 'lucide-react';
import { CatalogCourseCard } from './CatalogCourseCard';
import type { ArenaProgress, CatalogFilter, Course } from '../types';

interface CoursesPageProps {
  courses: Course[];
  progress: ArenaProgress;
  onSelectCourse: (course: Course) => void;
  onOpenLab: (course: Course) => void;
  onBackHome: () => void;
}

const CATEGORY_FILTERS: { id: CatalogFilter; label: string }[] = [
  { id: 'all', label: 'All Courses' },
  { id: 'networking', label: 'Networking' },
  { id: 'linux', label: 'Linux' },
  { id: 'python', label: 'Python' },
  { id: 'web-security', label: 'Web Security' },
];

export function CoursesPage({
  courses,
  progress,
  onSelectCourse,
  onOpenLab,
  onBackHome,
}: CoursesPageProps) {
  const [selectedFilter, setSelectedFilter] = useState<CatalogFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const totalLessons = useMemo(
    () => courses.reduce((sum, course) => sum + course.lessonCount, 0),
    [courses],
  );

  const completedLessonsCount = useMemo(
    () =>
      Object.values(progress.completedLessons).reduce((sum, ids) => sum + ids.length, 0),
    [progress.completedLessons],
  );

  const filteredCourses = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return courses.filter((course) => {
      const matchesCategory = selectedFilter === 'all' || course.topic === selectedFilter;
      if (!matchesCategory) return false;
      if (!query) return true;
      return (
        course.title.toLowerCase().includes(query) ||
        course.catalogDescription.toLowerCase().includes(query) ||
        course.topicLabel.toLowerCase().includes(query) ||
        course.lessons.some((lesson) => lesson.title.toLowerCase().includes(query))
      );
    });
  }, [courses, selectedFilter, searchQuery]);

  const handleResetFilters = () => {
    setSelectedFilter('all');
    setSearchQuery('');
  };

  return (
    <div className="bg-[#111111] min-h-[calc(100vh-4rem)]">
      {/* Page Header */}
      <section className="relative overflow-hidden border-b border-[#2E2E2E] bg-gradient-to-b from-[#071124] via-[#111111] to-[#111111]">
        <div
          className="pointer-events-none absolute -top-28 right-0 h-72 w-72 rounded-full bg-[#34D399]/8 hidden"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute top-16 left-0 h-56 w-56 rounded-full bg-[#34D399]/10 hidden"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-6xl px-5 sm:px-8 pt-10 pb-12 sm:pt-14 sm:pb-16">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A8A29E] hover:text-[#34D399] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] rounded"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Home</span>
          </button>

          <div className="mt-6 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-medium tracking-wide text-[#34D399]">
                Learn. Practice. Defend.
              </p>
              <h1
                className="mt-3 text-balance font-bold tracking-tight text-white"
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'clamp(2.1rem, 4.2vw, 3.25rem)',
                  lineHeight: 1.1,
                }}
              >
                Explore Cybersecurity Courses
              </h1>
              <p className="mt-4 text-base sm:text-lg leading-relaxed text-[#A8A29E]">
                Build your cybersecurity skills from beginner to intermediate level.
              </p>
            </div>

            {/* Quiet learner progress summary */}
            <dl className="grid grid-cols-3 gap-6 border-t border-[#2E2E2E] pt-6 lg:border-t-0 lg:border-l lg:pl-8 lg:pt-0 tabular-nums shrink-0">
              <div>
                <dt className="text-xs text-[#A8A29E]">Courses</dt>
                <dd
                  className="mt-1 text-2xl font-semibold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {courses.length}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#A8A29E]">Lessons done</dt>
                <dd
                  className="mt-1 text-2xl font-semibold text-[#34D399]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {completedLessonsCount}
                  <span className="text-sm font-normal text-[#A8A29E]">/{totalLessons}</span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#A8A29E]">Labs solved</dt>
                <dd
                  className="mt-1 text-2xl font-semibold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {progress.completedLabs.length}
                  <span className="text-sm font-normal text-[#A8A29E]">/{courses.length}</span>
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Filter Toolbar & Course Grid */}
      <section className="mx-auto max-w-6xl px-5 sm:px-8 py-12 sm:py-16">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          {/* Category Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter courses by category"
            className="flex flex-wrap items-center gap-1 rounded-lg border border-[#2E2E2E] bg-[#111111] p-1"
          >
            {CATEGORY_FILTERS.map((filter) => {
              const isActive = selectedFilter === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedFilter(filter.id)}
                  className={`min-h-[38px] rounded-md px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] ${
                    isActive
                      ? 'bg-[#34D399] #111111]'
                      : 'text-[#A8A29E] hover:text-white hover:bg-[#1A1A1A]'
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>

          {/* Live Search Input */}
          <div className="relative w-full lg:w-72">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A8A29E]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search courses or topics"
              aria-label="Search courses"
              className="min-h-[44px] w-full rounded-lg border border-[#2E2E2E] bg-[#111111] pl-10 pr-9 text-sm text-white placeholder:text-[#A8A29E] focus:border-[#34D399] focus:outline-none focus:ring-2 focus:ring-[#34D399]/30"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[#A8A29E] hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Result count */}
        <div className="mt-6 flex items-center justify-between text-xs text-[#A8A29E] tabular-nums">
          <span>
            Showing {filteredCourses.length} of {courses.length} courses
          </span>
          {(selectedFilter !== 'all' || searchQuery.trim() !== '') && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="font-medium text-[#34D399] hover:text-[#34D399] transition-colors cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>

        {/* Grid */}
        {filteredCourses.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
            {filteredCourses.map((course) => (
              <CatalogCourseCard
                key={course.id}
                course={course}
                completedLessons={progress.completedLessons[course.id] ?? []}
                labCompleted={progress.completedLabs.includes(course.id)}
                onStartLearning={onSelectCourse}
                onOpenLab={onOpenLab}
              />
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] px-6 py-16 text-center">
            <p className="text-base font-semibold text-white">No matching courses found</p>
            <p className="mt-2 text-sm text-[#A8A29E] max-w-md mx-auto">
              Try a different keyword or select another category to view available CyberArena
              tracks.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-6 min-h-[44px] rounded-lg bg-[#34D399] px-5 py-2.5 text-sm font-semibold text-[#111111] hover:bg-[#6EE7B7] transition-colors cursor-pointer"
            >
              Show All Courses
            </button>
          </div>
        )}

        {/* Quiet study order note */}
        <div className="mt-16 border-t border-[#2E2E2E] pt-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          <div className="md:col-span-4">
            <h2
              className="text-lg font-semibold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Recommended Learning Order
            </h2>
          </div>
          <div className="md:col-span-8 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-[#A8A29E]">
            {courses.map((course, idx) => (
              <span key={course.id} className="inline-flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onSelectCourse(course)}
                  className="hover:text-[#34D399] transition-colors cursor-pointer"
                >
                  <span className="text-[#34D399] font-medium tabular-nums mr-1.5">
                    {course.index}.
                  </span>
                  <span>{course.shortTitle}</span>
                </button>
                {idx < courses.length - 1 && (
                  <span aria-hidden="true" className="text-[#A8A29E]">
                    →
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
