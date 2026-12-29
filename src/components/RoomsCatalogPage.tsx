import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Lock,
  Search,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  LEARNING_PATHS,
  TRAINING_ROOMS,
  getRoomTotalXp,
  type RoomDifficulty,
  type RoomPathId,
} from '../data/roomsData';
import { DEMO_LEADERBOARD_STUDENTS } from '../data/ctfArenaData';
import type { UserProfile } from '../types';

interface RoomBadgeView {
  id: string;
  title: string;
  description: string;
  requirementLabel: string;
  unlocked: boolean;
}

interface RoomsCatalogPageProps {
  user: UserProfile | null;
  totalXp: number;
  completedRoomsCount: number;
  completedTasksCount: number;
  totalTasksCatalog: number;
  initialPathFilter?: RoomPathId | 'all';
  badges: RoomBadgeView[];
  getRoomProgress: (roomId: string) => {
    doneTasks: number;
    totalTasks: number;
    percent: number;
    completed: boolean;
  };
  onOpenRoom: (slug: string) => void;
  onExplorePaths: () => void;
}

export function RoomsCatalogPage({
  user,
  totalXp,
  completedRoomsCount,
  completedTasksCount,
  totalTasksCatalog,
  initialPathFilter = 'all',
  badges,
  getRoomProgress,
  onOpenRoom,
  onExplorePaths,
}: RoomsCatalogPageProps) {
  const [pathFilter, setPathFilter] = useState<'all' | RoomPathId>(initialPathFilter);
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | RoomDifficulty>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'todo' | 'done'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'rooms' | 'badges' | 'leaderboard'>('rooms');

  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TRAINING_ROOMS.filter((room) => {
      if (pathFilter !== 'all' && room.pathId !== pathFilter) return false;
      if (difficultyFilter !== 'all' && room.difficulty !== difficultyFilter) return false;
      const prog = getRoomProgress(room.id);
      if (statusFilter === 'done' && !prog.completed) return false;
      if (statusFilter === 'todo' && prog.completed) return false;
      if (q) {
        const hay = `${room.code} ${room.title} ${room.pathLabel} ${room.description} ${room.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [pathFilter, difficultyFilter, statusFilter, searchQuery, getRoomProgress]);

  const leaderboard = useMemo(() => {
    const current = {
      id: 'you',
      name: user ? user.name : 'You (Local Profile)',
      handle: user ? user.username : 'you_local',
      xp: totalXp,
      solvedCount: completedRoomsCount,
      isCurrentUser: true,
    };
    const peers = DEMO_LEADERBOARD_STUDENTS.map((p) => ({
      id: p.id,
      name: p.name,
      handle: p.handle,
      xp: p.xp,
      solvedCount: p.solvedCount,
      isCurrentUser: false,
    }));
    return [...peers, current]
      .sort((a, b) => b.xp - a.xp || (a.isCurrentUser ? -1 : 1))
      .map((entry, idx) => ({ ...entry, rank: idx + 1 }));
  }, [user, totalXp, completedRoomsCount]);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#080e1b] text-slate-100">
      {/* Header */}
      <section className="relative overflow-hidden border-b border-[#1e2f4d] bg-gradient-to-b from-[#0b152a] to-[#080e1b]">
        <div className="arena-grid-bg absolute inset-0 pointer-events-none" aria-hidden="true" />
        <div className="relative mx-auto max-w-6xl px-5 sm:px-8 pt-12 pb-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm font-semibold text-[#22d3ee]">Interactive Training Rooms</p>
              <h1
                className="mt-2 text-3xl sm:text-5xl font-bold tracking-tight text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                CyberArena Rooms
              </h1>
              <p className="mt-3 max-w-2xl text-sm sm:text-base text-slate-300 leading-relaxed">
                Hands-on guided rooms inspired by real security workflows. Read concise theory,
                practice inside safe browser simulators, answer knowledge checks, and earn XP.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 tabular-nums">
              <div className="rounded-xl border border-[#1e2f4d] bg-[#101a2b] px-4 py-2.5 text-center">
                <p className="text-xs text-slate-400">Rooms Cleared</p>
                <p className="text-lg font-bold text-[#22c55e]">
                  {completedRoomsCount}/{TRAINING_ROOMS.length}
                </p>
              </div>
              <div className="rounded-xl border border-[#1e2f4d] bg-[#101a2b] px-4 py-2.5 text-center">
                <p className="text-xs text-slate-400">Tasks Done</p>
                <p className="text-lg font-bold text-white">
                  {completedTasksCount}/{totalTasksCatalog}
                </p>
              </div>
              <button
                type="button"
                onClick={onExplorePaths}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#28426e] bg-[#101a2b] px-4 text-xs font-semibold text-slate-100 hover:border-[#22d3ee]/60 transition-colors cursor-pointer"
              >
                <span>View Paths</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#22d3ee]" />
              </button>
            </div>
          </div>

          {/* Section Switcher */}
          <div className="mt-8 inline-flex items-center gap-1 rounded-lg border border-[#1e2f4d] bg-[#0b1322] p-1">
            {(
              [
                { id: 'rooms', label: `All Rooms (${TRAINING_ROOMS.length})` },
                { id: 'badges', label: `Badges (${badges.filter((b) => b.unlocked).length}/${badges.length})` },
                { id: 'leaderboard', label: 'Leaderboard' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#22d3ee] text-[#080e1b]'
                    : 'text-slate-300 hover:text-white hover:bg-[#101a2b]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 sm:px-8 py-10">
        {activeTab === 'rooms' && (
          <>
            {/* Filter Controls */}
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between mb-8">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#1e2f4d] bg-[#0b1322] p-1">
                  <button
                    type="button"
                    onClick={() => setPathFilter('all')}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                      pathFilter === 'all' ? 'bg-[#22d3ee] text-[#080e1b] font-semibold' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    All Tracks
                  </button>
                  {LEARNING_PATHS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPathFilter(p.id)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                        pathFilter === p.id ? 'bg-[#22d3ee] text-[#080e1b] font-semibold' : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {p.shortTitle}
                    </button>
                  ))}
                </div>

                <select
                  value={difficultyFilter}
                  onChange={(e) => setDifficultyFilter(e.target.value as typeof difficultyFilter)}
                  aria-label="Filter by difficulty"
                  className="rounded-lg border border-[#1e2f4d] bg-[#101a2b] px-3 py-2 text-xs text-slate-200 focus:border-[#22d3ee] focus:outline-none"
                >
                  <option value="all">All Difficulties</option>
                  <option value="Beginner">Beginner</option>
                  <option value="Easy">Easy</option>
                  <option value="Intermediate">Intermediate</option>
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                  aria-label="Filter by completion status"
                  className="rounded-lg border border-[#1e2f4d] bg-[#101a2b] px-3 py-2 text-xs text-slate-200 focus:border-[#22d3ee] focus:outline-none"
                >
                  <option value="all">All Statuses</option>
                  <option value="todo">Not Completed</option>
                  <option value="done">Completed</option>
                </select>
              </div>

              <div className="relative w-full lg:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search rooms..."
                  aria-label="Search training rooms"
                  className="w-full rounded-lg border border-[#1e2f4d] bg-[#101a2b] pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#22d3ee] focus:outline-none"
                />
              </div>
            </div>

            {filteredRooms.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredRooms.map((room) => {
                  const prog = getRoomProgress(room.id);
                  const roomXp = getRoomTotalXp(room);
                  return (
                    <article
                      key={room.id}
                      className={`arena-card-interactive flex flex-col rounded-2xl border bg-[#101a2b] p-5 ${
                        prog.completed ? 'border-[#22c55e]/50' : 'border-[#1e2f4d]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                        <span className="font-semibold text-[#22d3ee]">{room.code}</span>
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            prog.completed ? 'text-[#22c55e]' : 'text-slate-400'
                          }`}
                        >
                          {prog.completed && <CheckCircle2 className="h-3.5 w-3.5" />}
                          <span>{prog.completed ? 'Completed' : room.difficulty}</span>
                        </span>
                      </div>

                      <h2
                        className="mt-2.5 text-lg font-semibold text-white"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        <button
                          type="button"
                          onClick={() => onOpenRoom(room.slug)}
                          className="text-left hover:text-cyan-200 transition-colors cursor-pointer"
                        >
                          {room.title}
                        </button>
                      </h2>
                      <p className="mt-1 text-xs text-slate-400">{room.pathLabel}</p>
                      <p className="mt-2.5 text-xs leading-relaxed text-slate-300 flex-1">
                        {room.description}
                      </p>

                      <div className="mt-4 pt-4 border-t border-[#1e2f4d]">
                        <div className="flex items-center justify-between text-[11px] text-slate-400 tabular-nums mb-1.5">
                          <span>
                            {prog.doneTasks}/{prog.totalTasks} tasks
                          </span>
                          <span className={prog.completed ? 'text-[#22c55e] font-semibold' : 'text-[#22d3ee] font-semibold'}>
                            {prog.percent}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1a2944]">
                          <div
                            className={`h-full rounded-full transition-transform duration-300 origin-left ${
                              prog.completed ? 'bg-[#22c55e]' : 'bg-[#22d3ee]'
                            }`}
                            style={{ transform: `scaleX(${prog.percent / 100})` }}
                          />
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-2 text-xs tabular-nums">
                          <div className="flex items-center gap-3 text-slate-400">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5" />
                              <span>{room.estimatedMinutes}m</span>
                            </span>
                            <span className="inline-flex items-center gap-1 text-[#22d3ee] font-medium">
                              <Zap className="h-3.5 w-3.5" />
                              <span>+{roomXp} XP</span>
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onOpenRoom(room.slug)}
                            className={`inline-flex items-center gap-1 font-semibold cursor-pointer ${
                              prog.completed ? 'text-[#22c55e] hover:text-emerald-300' : 'text-[#22d3ee] hover:text-cyan-200'
                            }`}
                          >
                            <span>{prog.completed ? 'Review' : prog.doneTasks > 0 ? 'Continue' : 'Enter Room'}</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-[#1e2f4d] bg-[#101a2b] px-6 py-14 text-center">
                <p className="text-base font-semibold text-white">No rooms match those filters.</p>
                <p className="mt-1.5 text-sm text-slate-400">
                  Clear your search or filters to browse all {TRAINING_ROOMS.length} CyberArena rooms.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setPathFilter('all');
                    setDifficultyFilter('all');
                    setStatusFilter('all');
                    setSearchQuery('');
                  }}
                  className="mt-5 rounded-lg bg-[#22d3ee] px-4 py-2 text-xs font-semibold text-[#080e1b] hover:bg-cyan-300 cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            )}
          </>
        )}

        {activeTab === 'badges' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {badges.map((badge) => (
              <div
                key={badge.id}
                className={`rounded-2xl border p-6 bg-[#101a2b] ${
                  badge.unlocked ? 'border-[#22c55e]/50' : 'border-[#1e2f4d] opacity-80'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-400">{badge.requirementLabel}</p>
                    <h3 className="mt-1 text-base font-semibold text-white">{badge.title}</h3>
                  </div>
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
                      badge.unlocked
                        ? 'border-[#22c55e]/45 bg-[#22c55e]/15 text-[#22c55e]'
                        : 'border-[#1e2f4d] bg-[#080e1b] text-slate-500'
                    }`}
                  >
                    {badge.unlocked ? <Award className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
                  </span>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-300">{badge.description}</p>
                <p className={`mt-3 text-xs font-semibold ${badge.unlocked ? 'text-[#22c55e]' : 'text-slate-500'}`}>
                  {badge.unlocked ? 'Unlocked' : 'Locked'}
                </p>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'leaderboard' && (
          <div className="rounded-2xl border border-[#1e2f4d] bg-[#101a2b] overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#1e2f4d] px-6 py-4">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-[#22d3ee]" />
                <h2 className="text-lg font-semibold text-white">Academy Leaderboard</h2>
              </div>
              <span className="text-xs text-slate-400">Demo rankings · live local XP</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm tabular-nums">
                <thead className="border-b border-[#1e2f4d] text-xs text-slate-400">
                  <tr>
                    <th className="py-3 pl-6 pr-2 font-medium w-14">#</th>
                    <th className="py-3 px-3 font-medium">Student</th>
                    <th className="py-3 px-3 font-medium text-right">Rooms / Challenges</th>
                    <th className="py-3 pl-3 pr-6 font-medium text-right">XP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e2f4d]">
                  {leaderboard.map((row) => (
                    <tr
                      key={row.id}
                      className={row.isCurrentUser ? 'bg-[#22d3ee]/10' : 'hover:bg-[#142238]'}
                    >
                      <td className="py-3.5 pl-6 pr-2 font-semibold text-slate-300">{row.rank}</td>
                      <td className="py-3.5 px-3">
                        <p className={`font-semibold ${row.isCurrentUser ? 'text-[#22d3ee]' : 'text-white'}`}>
                          {row.name}
                          {row.isCurrentUser ? ' (You)' : ''}
                        </p>
                        <p className="text-xs text-slate-400">@{row.handle}</p>
                      </td>
                      <td className="py-3.5 px-3 text-right text-slate-300">{row.solvedCount}</td>
                      <td className={`py-3.5 pl-3 pr-6 text-right font-semibold ${row.isCurrentUser ? 'text-[#22d3ee]' : 'text-white'}`}>
                        {row.xp.toLocaleString()} XP
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
