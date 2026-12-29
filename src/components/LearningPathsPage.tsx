import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Code2,
  Globe,
  Layers,
  Network,
  TerminalSquare,
} from 'lucide-react';
import {
  LEARNING_PATHS,
  getRoomsForPath,
  type RoomPathId,
  type TrainingRoom,
} from '../data/roomsData';

interface LearningPathsPageProps {
  getPathProgress: (pathId: RoomPathId) => {
    totalRooms: number;
    completedRooms: number;
    doneTasks: number;
    totalTasks: number;
    percent: number;
    nextRoom: TrainingRoom | null;
  };
  onOpenRoom: (slug: string) => void;
  onViewAllRooms: (pathFilter?: RoomPathId) => void;
  onBackToLearn: () => void;
}

const ICON_MAP = {
  networking: Network,
  linux: TerminalSquare,
  python: Code2,
  'web-security': Globe,
};

export function LearningPathsPage({
  getPathProgress,
  onOpenRoom,
  onViewAllRooms,
  onBackToLearn,
}: LearningPathsPageProps) {
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#080e1b] text-slate-100">
      <section className="relative overflow-hidden border-b border-[#1e2f4d] bg-gradient-to-b from-[#0b152a] to-[#080e1b]">
        <div className="arena-grid-bg absolute inset-0 pointer-events-none" aria-hidden="true" />
        <div className="relative mx-auto max-w-6xl px-5 sm:px-8 pt-12 pb-12">
          <button
            type="button"
            onClick={onBackToLearn}
            className="text-xs font-medium text-[#22d3ee] hover:text-cyan-200 cursor-pointer"
          >
            ← Back to Learn Hub
          </button>
          <h1
            className="mt-3 text-3xl sm:text-5xl font-bold tracking-tight text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Learning Paths
          </h1>
          <p className="mt-3 max-w-2xl text-base text-slate-300 leading-relaxed">
            Follow structured, room-by-room cybersecurity tracks designed for beginners. Every path
            pairs clear theory with safe simulated labs and XP rewards.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 sm:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {LEARNING_PATHS.map((path) => {
            const Icon = ICON_MAP[path.id];
            const stats = getPathProgress(path.id);
            const rooms = getRoomsForPath(path.id);
            const isComplete = stats.percent === 100 && stats.totalRooms > 0;
            const hasStarted = stats.doneTasks > 0;

            return (
              <article
                key={path.id}
                className={`arena-card-interactive flex flex-col rounded-2xl border bg-[#101a2b] p-6 sm:p-7 ${
                  isComplete ? 'border-[#22c55e]/50' : 'border-[#1e2f4d]'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <span
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border ${
                        isComplete
                          ? 'border-[#22c55e]/45 bg-[#22c55e]/15 text-[#22c55e]'
                          : 'border-[#22d3ee]/40 bg-[#22d3ee]/10 text-[#22d3ee]'
                      }`}
                    >
                      <Icon className="h-6 w-6" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-[#22d3ee] tabular-nums">
                        Path {path.index} · {path.difficulty}
                      </p>
                      <h2
                        className="text-xl font-bold text-white mt-0.5"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {path.title}
                      </h2>
                    </div>
                  </div>
                  <span
                    className={`text-sm font-bold tabular-nums shrink-0 ${
                      isComplete ? 'text-[#22c55e]' : 'text-[#22d3ee]'
                    }`}
                  >
                    {stats.percent}%
                  </span>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-slate-300">{path.description}</p>

                {/* Path Metadata */}
                <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-400 tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-[#22d3ee]" />
                    <span>{path.estimatedTime}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-[#22d3ee]" />
                    <span>
                      {stats.completedRooms} / {stats.totalRooms} rooms complete
                    </span>
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#1a2944]">
                  <div
                    className={`h-full rounded-full transition-transform duration-300 origin-left ${
                      isComplete
                        ? 'bg-[#22c55e]'
                        : 'bg-gradient-to-r from-blue-500 to-[#22d3ee]'
                    }`}
                    style={{ transform: `scaleX(${stats.percent / 100})` }}
                  />
                </div>

                {/* Key Highlights */}
                <ul className="mt-5 space-y-1.5 text-xs text-slate-300">
                  {path.highlights.map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#22c55e] shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                {/* Room list preview */}
                <div className="mt-5 border-t border-[#1e2f4d] pt-4">
                  <p className="text-xs text-slate-400 mb-2">Included rooms:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {rooms.map((room) => (
                      <button
                        key={room.id}
                        type="button"
                        onClick={() => onOpenRoom(room.slug)}
                        className="rounded-md border border-[#1e2f4d] bg-[#080e1b] px-2.5 py-1 text-[11px] text-slate-300 hover:border-[#22d3ee]/60 hover:text-cyan-200 transition-colors cursor-pointer"
                      >
                        {room.title}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-auto pt-6 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onViewAllRooms(path.id)}
                    className="text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    Browse rooms
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (stats.nextRoom) onOpenRoom(stats.nextRoom.slug);
                    }}
                    className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-5 text-xs font-semibold transition-colors cursor-pointer ${
                      isComplete
                        ? 'border border-[#22c55e]/50 bg-[#22c55e]/15 text-[#22c55e] hover:bg-[#22c55e]/25'
                        : 'bg-[#22d3ee] text-[#080e1b] hover:bg-cyan-300'
                    }`}
                  >
                    <span>
                      {isComplete ? 'Review Path' : hasStarted ? 'Continue Path' : 'Start Path'}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
