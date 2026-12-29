import { ArrowRight, CheckCircle2, EyeOff, Sparkles, Zap } from 'lucide-react';
import {
  ACADEMY_LABS,
  MYSTERY_LAB_IDS,
  MYSTERY_MISSIONS,
  type AcademyLab,
} from '../../data/academyData';
import type { AcademyStorageState } from '../../hooks/useAcademyState';

interface AcademyMysteryLabsViewProps {
  state: AcademyStorageState;
  onStartMysteryLab: (lab: AcademyLab) => void;
}

export function AcademyMysteryLabsView({
  state,
  onStartMysteryLab,
}: AcademyMysteryLabsViewProps) {
  const mysteryLabs = MYSTERY_LAB_IDS.map((id) =>
    ACADEMY_LABS.find((l) => l.id === id),
  ).filter((l): l is AcademyLab => Boolean(l));

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-purple-500/30 bg-gradient-to-br from-[#121232] via-[#0b1424] to-[#071222] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-purple-300 flex items-center gap-1.5" style={{ fontFamily: 'var(--font-mono)' }}>
              <EyeOff className="h-3.5 w-3.5" /> Blind Assessment Mode
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
              Mystery Labs
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Vulnerability categories are intentionally concealed until you solve each challenge.
              Investigate the simulated app, submit your finding, and earn <strong className="text-emerald-300">+75 bonus XP</strong> for mystery completion plus extra XP for solving without hints.
            </p>
          </div>
          <div className="rounded-2xl border border-purple-400/35 bg-purple-500/10 px-5 py-3 text-center tabular-nums">
            <p className="text-2xl font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
              {state.solvedMysteryIds.length} / {mysteryLabs.length}
            </p>
            <p className="text-[11px] text-purple-200">Mysteries Solved</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {mysteryLabs.map((lab, idx) => {
          const solved = state.solvedMysteryIds.includes(lab.id);
          return (
            <div
              key={lab.id}
              className={`cyber-animated-border flex flex-col justify-between rounded-2xl p-6 ${
                solved ? 'bg-[#07181d]' : 'bg-[#0b1424]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-xs font-bold uppercase tracking-wider text-purple-300"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    CASE #{String(idx + 1).padStart(2, '0')}
                  </span>
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase ${
                      solved
                        ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                        : 'border-purple-400/40 bg-purple-500/15 text-purple-200'
                    }`}
                  >
                    {solved ? `Revealed: ${lab.category}` : 'Category Hidden'}
                  </span>
                </div>

                <h3 className="mt-3 text-lg font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
                  {solved ? lab.title : `Classified Target ${idx + 1}`}
                </h3>
                <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-300">
                  {MYSTERY_MISSIONS[lab.id] ?? lab.missionObjective}
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-white/[0.06] pt-4">
                <div className="flex items-center gap-3 text-xs tabular-nums">
                  <span className="inline-flex items-center gap-1 font-bold text-cyan-300">
                    <Zap className="h-3.5 w-3.5" /> +{lab.xp + 75} XP
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-400">
                    <Sparkles className="h-3 w-3 text-emerald-300" /> +{lab.noHintBonusXp} no-hint
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onStartMysteryLab(lab)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
                    solved
                      ? 'border border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                      : 'bg-gradient-to-r from-purple-500 to-cyan-400 text-white'
                  }`}
                >
                  {solved ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" /> Revisit
                    </>
                  ) : (
                    <>
                      Investigate <ArrowRight className="h-3.5 w-3.5" />
                    </>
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
