import { useState } from 'react';
import { ArrowRight, CheckCircle2, Circle, Clock, Layers } from 'lucide-react';
import {
  ACADEMY_LABS,
  ACADEMY_MODULES,
  ACADEMY_TIERS,
  type AcademyLab,
  type AcademyTier,
} from '../../data/academyData';
import type { AcademyStorageState } from '../../hooks/useAcademyState';

interface AcademyPathsViewProps {
  state: AcademyStorageState;
  onToggleModule: (moduleId: string) => void;
  onStartLab: (lab: AcademyLab) => void;
}

export function AcademyPathsView({
  state,
  onToggleModule,
  onStartLab,
}: AcademyPathsViewProps) {
  const [selectedTier, setSelectedTier] = useState<AcademyTier>('Apprentice');
  const modules = ACADEMY_MODULES.filter((m) => m.tier === selectedTier);

  return (
    <div className="space-y-6">
      {/* Tier Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {ACADEMY_TIERS.map((tier) => {
          const tierMods = ACADEMY_MODULES.filter((m) => m.tier === tier);
          const doneMods = tierMods.filter((m) => state.completedModuleIds.includes(m.id)).length;
          const active = selectedTier === tier;
          const desc =
            tier === 'Apprentice'
              ? 'Fundamentals, HTTP, Auth, SQLi intro, XSS intro & Access Control.'
              : tier === 'Practitioner'
                ? 'Advanced SQLi, XSS variants, CSRF, CORS, SSRF, XXE, JWT, Upload & APIs.'
                : 'Business logic, Race conditions, Smuggling, Cache, OAuth, WS, GraphQL & Web LLM.';
          return (
            <button
              key={tier}
              type="button"
              onClick={() => setSelectedTier(tier)}
              className={`rounded-2xl border p-5 text-left transition-all cursor-pointer ${
                active
                  ? 'border-cyan-400 bg-cyan-500/12 shadow-[0_0_28px_-10px_rgba(34,211,238,0.6)]'
                  : 'border-[#1d3356] bg-[#0b1424] hover:border-cyan-400/45'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-lg font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
                  {tier}
                </span>
                <span className="text-xs font-bold text-cyan-300 tabular-nums">
                  {doneMods}/{tierMods.length}
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-300 leading-relaxed">{desc}</p>
            </button>
          );
        })}
      </div>

      {/* Modules List */}
      <div className="space-y-4">
        {modules.map((mod, idx) => {
          const done = state.completedModuleIds.includes(mod.id);
          const linkedLabs = mod.linkedLabIds
            .map((id) => ACADEMY_LABS.find((l) => l.id === id))
            .filter((l): l is AcademyLab => Boolean(l));

          return (
            <div
              key={mod.id}
              className={`rounded-2xl border p-5 sm:p-6 transition-colors ${
                done
                  ? 'border-emerald-500/40 bg-emerald-500/[0.05]'
                  : 'border-cyan-500/20 bg-[#0b1424]'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                    <span className="text-cyan-300" style={{ fontFamily: 'var(--font-mono)' }}>
                      MODULE {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="rounded bg-[#060b16] border border-[#1d3356] px-2 py-0.5 text-slate-300">
                      {mod.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      <Clock className="h-3 w-3" /> {mod.estimatedMinutes} min
                    </span>
                    <span className="text-purple-300">+{mod.xp} XP</span>
                  </div>
                  <h3 className="mt-2 text-xl font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
                    {mod.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-300">{mod.summary}</p>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleModule(mod.id)}
                  className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold cursor-pointer ${
                    done
                      ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                      : 'border-[#233d63] bg-[#070f1f] text-slate-200 hover:border-cyan-400'
                  }`}
                >
                  {done ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
                  {done ? 'Completed' : 'Mark Complete'}
                </button>
              </div>

              <ul className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {mod.lessonPoints.map((pt) => (
                  <li
                    key={pt}
                    className="rounded-xl border border-white/[0.06] bg-[#070f1f] p-3 text-xs text-slate-300 leading-relaxed"
                  >
                    {pt}
                  </li>
                ))}
              </ul>

              {linkedLabs.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-2 pt-4 border-t border-white/[0.06]">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 inline-flex items-center gap-1 mr-1">
                    <Layers className="h-3 w-3 text-cyan-300" /> Linked Labs:
                  </span>
                  {linkedLabs.map((lab) => {
                    const labDone = state.completedLabIds.includes(lab.id);
                    return (
                      <button
                        key={lab.id}
                        type="button"
                        onClick={() => onStartLab(lab)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                          labDone
                            ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200'
                            : 'border-cyan-400/40 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20'
                        }`}
                      >
                        <span>{lab.title}</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
