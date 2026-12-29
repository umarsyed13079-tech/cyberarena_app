import { Award, CheckCircle2, Flame, Info, Medal, Trophy, Zap } from 'lucide-react';
import {
  ACADEMY_DEMO_LEADERBOARD,
  ACADEMY_LABS,
  type AcademyTier,
} from '../../data/academyData';
import type { AcademyStorageState } from '../../hooks/useAcademyState';

interface AcademyHallOfFameViewProps {
  state: AcademyStorageState;
  totalAcademyXp: number;
  streak: number;
  currentSkillLevel: AcademyTier;
  badges: Array<{ id: string; title: string; description: string; requirement: string; unlocked: boolean }>;
}

export function AcademyHallOfFameView({
  state,
  totalAcademyXp,
  streak,
  currentSkillLevel,
  badges,
}: AcademyHallOfFameViewProps) {
  const completedLabs = ACADEMY_LABS.filter((l) => state.completedLabIds.includes(l.id));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/35 bg-amber-500/10 px-5 py-3.5 text-xs text-amber-200">
        <span className="flex items-center gap-2">
          <Info className="h-4 w-4 shrink-0" />
          <span>
            <strong>Demonstration Data Notice:</strong> Leaderboard profiles below are sample demonstration
            entries. Your own stats reflect real local session progress.
          </span>
        </span>
      </div>

      {/* Personal Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-cyan-500/25 bg-[#0b1424] p-5">
          <p className="text-xs text-slate-400">Your Academy XP</p>
          <p className="mt-1 text-2xl font-bold text-cyan-300 tabular-nums" style={{ fontFamily: 'var(--font-display)' }}>
            {totalAcademyXp.toLocaleString()} XP
          </p>
        </div>
        <div className="rounded-2xl border border-blue-500/25 bg-[#0b1424] p-5">
          <p className="text-xs text-slate-400">Skill Tier</p>
          <p className="mt-1 text-2xl font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
            {currentSkillLevel}
          </p>
        </div>
        <div className="rounded-2xl border border-purple-500/25 bg-[#0b1424] p-5">
          <p className="text-xs text-slate-400">Hint-Free Solves</p>
          <p className="mt-1 text-2xl font-bold text-purple-300 tabular-nums" style={{ fontFamily: 'var(--font-display)' }}>
            {state.noHintLabIds.length}
          </p>
        </div>
        <div className="rounded-2xl border border-amber-500/25 bg-[#0b1424] p-5">
          <p className="text-xs text-slate-400">Active Streak</p>
          <p className="mt-1 text-2xl font-bold text-amber-300 tabular-nums flex items-center gap-1.5" style={{ fontFamily: 'var(--font-display)' }}>
            <Flame className="h-5 w-5" /> {streak}d
          </p>
        </div>
      </div>

      {/* Demo Leaderboard */}
      <div className="rounded-3xl border border-cyan-500/20 bg-[#0b1424] p-6">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-base font-bold text-white flex items-center gap-2" style={{ fontFamily: 'var(--font-display)' }}>
            <Trophy className="h-5 w-5 text-amber-300" />
            Academy Hall of Fame
          </h3>
          <span className="rounded-md border border-amber-400/35 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-200">
            Demo Data
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="border-b border-white/[0.08] text-[10px] uppercase text-slate-400">
              <tr>
                <th className="py-2.5 pr-4">Rank</th>
                <th className="py-2.5 pr-4">Researcher</th>
                <th className="py-2.5 pr-4">Tier</th>
                <th className="py-2.5 pr-4">Specialty</th>
                <th className="py-2.5 pr-4">Labs</th>
                <th className="py-2.5 text-right">XP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {ACADEMY_DEMO_LEADERBOARD.map((row, idx) => (
                <tr key={row.id} className="hover:bg-white/[0.02]">
                  <td className="py-3 pr-4">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#1d3356] bg-[#060b16] font-bold text-amber-300">
                      {idx < 3 ? <Medal className="h-3.5 w-3.5" /> : idx + 1}
                    </span>
                  </td>
                  <td className="py-3 pr-4">
                    <p className="font-bold text-white">{row.name}</p>
                    <p className="text-[11px] text-slate-400">@{row.handle}</p>
                  </td>
                  <td className="py-3 pr-4 text-slate-200">{row.tier}</td>
                  <td className="py-3 pr-4 text-purple-300">{row.specialty}</td>
                  <td className="py-3 pr-4 text-slate-300">{row.labsCompleted}</td>
                  <td className="py-3 text-right font-bold text-cyan-300">
                    <span className="inline-flex items-center gap-1">
                      <Zap className="h-3.5 w-3.5" /> {row.xp.toLocaleString()}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Badges + Completed Labs Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-3xl border border-cyan-500/20 bg-[#0b1424] p-6">
          <h3 className="text-sm font-bold uppercase tracking-wider text-white mb-4 flex items-center gap-2">
            <Award className="h-4 w-4 text-cyan-300" />
            Achievement Showcase
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {badges.map((b) => (
              <div
                key={b.id}
                className={`rounded-xl border p-3.5 ${
                  b.unlocked
                    ? 'border-cyan-400/45 bg-cyan-500/10'
                    : 'border-[#1d3356] bg-[#070f1f] opacity-60'
                }`}
              >
                <p className="text-xs font-bold text-white">{b.title}</p>
                <p className="text-[11px] text-slate-300 mt-1">{b.description}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-cyan-500/20 bg-[#0b1424] p-6">
          <h3 className="text-sm font-bold uppercase tracking-wider text-white mb-4 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-300" />
            Your Completed Labs ({completedLabs.length})
          </h3>
          {completedLabs.length === 0 ? (
            <p className="text-xs text-slate-400">Solve your first lab to display it in your personal showcase.</p>
          ) : (
            <div className="space-y-2.5">
              {completedLabs.map((lab) => (
                <div
                  key={lab.id}
                  className="flex items-center justify-between rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] px-4 py-2.5 text-xs"
                >
                  <span className="font-semibold text-white">{lab.title}</span>
                  <span className="text-emerald-300 font-bold">{lab.category}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
