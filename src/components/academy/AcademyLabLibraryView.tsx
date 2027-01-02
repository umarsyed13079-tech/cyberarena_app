import { useMemo, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Clock,
  Lock,
  Search,
  Zap,
} from 'lucide-react';
import {
  ACADEMY_LABS,
  ACADEMY_TIERS,
  ALL_VULN_CATEGORIES,
  isLabUnlocked,
  type AcademyLab,
  type AcademyTier,
  type VulnCategory,
} from '../../data/academyData';
import type { AcademyStorageState } from '../../hooks/useAcademyState';

interface AcademyLabLibraryViewProps {
  state: AcademyStorageState;
  onStartLab: (lab: AcademyLab) => void;
  onToggleBookmark: (labId: string) => void;
}

type StatusFilter = 'all' | 'completed' | 'incomplete' | 'bookmarked' | 'unlocked';
type SortOption = 'newest' | 'easiest' | 'hardest' | 'xp';

const TIER_RANK: Record<AcademyTier, number> = {
  Apprentice: 1,
  Practitioner: 2,
  Expert: 3,
};

export function AcademyLabLibraryView({
  state,
  onStartLab,
  onToggleBookmark,
}: AcademyLabLibraryViewProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'all' | VulnCategory>('all');
  const [tier, setTier] = useState<'all' | AcademyTier>('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const filteredLabs = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = ACADEMY_LABS.filter((lab) => {
      if (q && !`${lab.title} ${lab.description} ${lab.category} ${lab.code}`.toLowerCase().includes(q)) {
        return false;
      }
      if (category !== 'all' && lab.category !== category) return false;
      if (tier !== 'all' && lab.tier !== tier) return false;
      const done = state.completedLabIds.includes(lab.id);
      const bookmarked = state.bookmarkedLabIds.includes(lab.id);
      const unlocked = isLabUnlocked(lab, state.completedLabIds);
      if (status === 'completed' && !done) return false;
      if (status === 'incomplete' && done) return false;
      if (status === 'bookmarked' && !bookmarked) return false;
      if (status === 'unlocked' && !unlocked) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'newest') return b.createdOrder - a.createdOrder;
      if (sortBy === 'easiest') return TIER_RANK[a.tier] - TIER_RANK[b.tier] || a.xp - b.xp;
      if (sortBy === 'hardest') return TIER_RANK[b.tier] - TIER_RANK[a.tier] || b.xp - a.xp;
      return b.xp - a.xp;
    });
  }, [search, category, tier, status, sortBy, state.completedLabIds, state.bookmarkedLabIds]);

  return (
    <div className="space-y-6">
      {/* Filters & Search Bar */}
      <div className="rounded-xl border border-[#34D399]/20 bg-[#1A1A1A] p-4 sm:p-5 space-y-4">
        <div className="relative">
          <Search className="h-4 w-4 text-[#A8A29E] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search labs by name, code, or vulnerability..."
            className="w-full rounded-xl border border-[#2E2E2E] bg-[#111111] pl-10 pr-4 py-2.5 text-sm text-white placeholder-[#A8A29E] focus:border-[#34D399] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as 'all' | VulnCategory)}
            className="rounded-xl border border-[#2E2E2E] bg-[#111111] px-3 py-2 text-xs text-[#F5F5F4]"
          >
            <option value="all">All Categories</option>
            {ALL_VULN_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={tier}
            onChange={(e) => setTier(e.target.value as 'all' | AcademyTier)}
            className="rounded-xl border border-[#2E2E2E] bg-[#111111] px-3 py-2 text-xs text-[#F5F5F4]"
          >
            <option value="all">All Difficulties</option>
            {ACADEMY_TIERS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as StatusFilter)}
            className="rounded-xl border border-[#2E2E2E] bg-[#111111] px-3 py-2 text-xs text-[#F5F5F4]"
          >
            <option value="all">All Status</option>
            <option value="unlocked">Unlocked</option>
            <option value="incomplete">Incomplete</option>
            <option value="completed">Completed</option>
            <option value="bookmarked">Bookmarked</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="rounded-xl border border-[#2E2E2E] bg-[#111111] px-3 py-2 text-xs text-[#F5F5F4]"
          >
            <option value="newest">Sort: Newest</option>
            <option value="easiest">Sort: Easiest</option>
            <option value="hardest">Sort: Hardest</option>
            <option value="xp">Sort: Highest XP</option>
          </select>
        </div>
      </div>

      {/* Results count */}
      <p className="text-xs text-[#A8A29E] tabular-nums">
        Showing <strong className="text-white">{filteredLabs.length}</strong> of {ACADEMY_LABS.length} interactive sandbox labs
      </p>

      {/* Lab Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filteredLabs.map((lab) => {
          const done = state.completedLabIds.includes(lab.id);
          const bookmarked = state.bookmarkedLabIds.includes(lab.id);
          const unlocked = isLabUnlocked(lab, state.completedLabIds);
          const tierBadge =
            lab.tier === 'Apprentice'
              ? 'text-[#34D399] border-[#34D399]/35 bg-[#34D399]/10'
              : lab.tier === 'Practitioner'
                ? 'text-[#34D399] border-[#34D399]/35 bg-[#34D399]/10'
                : 'text-[#34D399] border-[#2E2E2E]/35 bg-[#34D399]/10';

          return (
            <div
              key={lab.id}
              className={`flex flex-col justify-between rounded-xl border p-5 transition-all ${
                done
                  ? '-[#34D399]/40 bg-[#07151b]'
                  : unlocked
                    ? 'border-[#34D399]/20 bg-[#1A1A1A] hover:border-[#34D399]/50'
                    : 'border-[#1a2942] bg-[#070d18] opacity-80'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase ${tierBadge}`}>
                      {lab.tier}
                    </span>
                    <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-semibold text-[#A8A29E]">
                      {lab.category}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleBookmark(lab.id)}
                    aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark lab'}
                    className={`cursor-pointer ${bookmarked ? 'text-[#FBBF24]' : 'text-[#A8A29E] hover:-[#FBBF24]'}`}
                  >
                    <Bookmark className="h-4 w-4" fill={bookmarked ? 'currentColor' : 'none'} />
                  </button>
                </div>

                <h3 className="mt-3 text-base font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
                  {lab.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#A8A29E] line-clamp-2">
                  {lab.description}
                </p>

                {!unlocked && lab.prerequisites.length > 0 && (
                  <p className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] text-[#FBBF24]">
                    <Lock className="h-3 w-3" />
                    Requires: {lab.prerequisites.join(', ')}
                  </p>
                )}
              </div>

              <div className="mt-5 pt-4 border-t border-white/[0.06] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-[11px] text-[#A8A29E] tabular-nums">
                  <span className="inline-flex items-center gap-1 text-[#34D399] font-bold">
                    <Zap className="h-3.5 w-3.5" /> {lab.xp} XP
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {lab.estimatedMinutes}m
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onStartLab(lab)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
                    done
                      ? 'border -[#34D399]/40 -[#34D399]/15 text-[#34D399]'
                      : unlocked
                        ? 'bg-[#34D399] text-[#111111] hover:bg-[#6EE7B7]'
                        : 'border border-[#404040] bg-[#1A1A1A] text-[#A8A29E] hover:border-[#34D399]/50'
                  }`}
                >
                  {done ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" /> Review
                    </>
                  ) : (
                    'START LAB'
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
