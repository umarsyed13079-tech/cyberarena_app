import {
  ArrowRight,
  Award,
  CheckCircle2,
  Flame,
  Layers,
  Shield,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  ACADEMY_LABS,
  ACADEMY_TIERS,
  WEEKLY_CHALLENGES,
  isLabUnlocked,
  type AcademyLab,
  type AcademyTier,
  type VulnCategory,
} from '../../data/academyData';
import type { AcademyStorageState } from '../../hooks/useAcademyState';

interface AcademyDashboardViewProps {
  state: AcademyStorageState;
  derived: {
    totalAcademyXp: number;
    streak: number;
    currentSkillLevel: AcademyTier;
    tierProgress: (tier: AcademyTier) => {
      labsCompleted: number;
      labsTotal: number;
      modulesCompleted: number;
      modulesTotal: number;
      percent: number;
    };
    topicMastery: (cat: VulnCategory) => { done: number; total: number; percent: number };
    passedExamsCount: number;
    badges: Array<{ id: string; title: string; description: string; requirement: string; accent: string; unlocked: boolean }>;
    unlockedBadgesCount: number;
  };
  onStartLab: (lab: AcademyLab, isMystery?: boolean) => void;
  onNavigateTab: (tab: 'paths' | 'library' | 'mystery' | 'exams' | 'toolkit') => void;
}

const MASTERY_TOPICS: VulnCategory[] = [
  'SQL Injection',
  'Cross-Site Scripting',
  'Access Control',
  'Authentication',
  'CSRF',
  'SSRF',
  'JWT',
  'API Security',
];

export function AcademyDashboardView({
  state,
  derived,
  onStartLab,
  onNavigateTab,
}: AcademyDashboardViewProps) {
  const recommendedLabs = ACADEMY_LABS.filter(
    (lab) => !state.completedLabIds.includes(lab.id) && isLabUnlocked(lab, state.completedLabIds),
  ).slice(0, 3);

  const continueLab = recommendedLabs[0] ?? ACADEMY_LABS[0];

  const weeklyProgress = (type: string) => {
    if (type === 'labs') return state.completedLabIds.length;
    if (type === 'no-hint') return state.noHintLabIds.length;
    if (type === 'mystery') return state.solvedMysteryIds.length;
    return derived.passedExamsCount;
  };

  return (
    <div className="space-y-8">
      {/* Top Hero KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-cyan-500/25 bg-[#0b1424] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Labs Completed</span>
            <Target className="h-4 w-4 text-cyan-300" />
          </div>
          <p className="mt-2 text-3xl font-bold text-white tabular-nums" style={{ fontFamily: 'var(--font-display)' }}>
            {state.completedLabIds.length}
            <span className="text-base font-medium text-slate-400"> / {ACADEMY_LABS.length}</span>
          </p>
        </div>

        <div className="rounded-2xl border border-blue-500/25 bg-[#0b1424] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Current Skill Level</span>
            <Layers className="h-4 w-4 text-blue-300" />
          </div>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-cyan-300" style={{ fontFamily: 'var(--font-display)' }}>
            {derived.currentSkillLevel}
          </p>
        </div>

        <div className="rounded-2xl border border-purple-500/25 bg-[#0b1424] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Academy XP</span>
            <Zap className="h-4 w-4 text-purple-300" />
          </div>
          <p className="mt-2 text-3xl font-bold text-white tabular-nums" style={{ fontFamily: 'var(--font-display)' }}>
            {derived.totalAcademyXp.toLocaleString()}
          </p>
        </div>

        <div className="rounded-2xl border border-amber-500/25 bg-[#0b1424] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Learning Streak</span>
            <Flame className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 text-3xl font-bold text-white tabular-nums" style={{ fontFamily: 'var(--font-display)' }}>
            {derived.streak}
            <span className="text-base font-medium text-slate-400"> days</span>
          </p>
        </div>
      </div>

      {/* Continue Learning + 3-Tier Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 cyber-animated-border rounded-3xl bg-[#070f1f] p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-300" style={{ fontFamily: 'var(--font-mono)' }}>
              Continue Learning
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
              {continueLab.title}
            </h2>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">{continueLab.description}</p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              <span className="rounded-lg border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-1 font-semibold text-cyan-200">
                {continueLab.tier}
              </span>
              <span className="rounded-lg border border-purple-400/35 bg-purple-500/10 px-2.5 py-1 font-semibold text-purple-200">
                {continueLab.category}
              </span>
              <span className="rounded-lg border border-[#1d3356] bg-[#0b1424] px-2.5 py-1 text-slate-300">
                +{continueLab.xp} XP (+{continueLab.noHintBonusXp} no-hint bonus)
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onStartLab(continueLab)}
              className="cyber-glow-btn-primary inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-6 py-2.5 text-sm font-bold text-[#040812] cursor-pointer"
            >
              <span>Launch Lab</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('toolkit')}
              className="inline-flex items-center gap-2 rounded-xl border border-[#233d63] bg-[#0b1424] px-5 py-2.5 text-sm font-semibold text-slate-200 hover:border-cyan-400/60 cursor-pointer"
            >
              Open Security Toolkit
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-3xl border border-cyan-500/20 bg-[#0b1424] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">Learning Tiers</h3>
            <button
              type="button"
              onClick={() => onNavigateTab('paths')}
              className="text-xs font-semibold text-cyan-300 hover:text-cyan-200 cursor-pointer"
            >
              View Paths →
            </button>
          </div>
          {ACADEMY_TIERS.map((tier) => {
            const p = derived.tierProgress(tier);
            const bar =
              tier === 'Apprentice'
                ? 'from-cyan-400 to-blue-500'
                : tier === 'Practitioner'
                  ? 'from-blue-400 to-purple-500'
                  : 'from-purple-400 to-rose-500';
            return (
              <div key={tier} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span className="font-semibold text-slate-100">{tier}</span>
                  <span className="text-slate-400">
                    {p.labsCompleted}/{p.labsTotal} labs · {p.modulesCompleted}/{p.modulesTotal} modules
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#13223b]">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${bar} origin-left transition-transform duration-500`}
                    style={{ transform: `scaleX(${Math.max(p.percent / 100, 0.02)})` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Topic Mastery + Recommended Labs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-3xl border border-cyan-500/20 bg-[#0b1424] p-6">
          <h3 className="text-sm font-bold uppercase tracking-wider text-white mb-4 flex items-center gap-2">
            <Shield className="h-4 w-4 text-cyan-300" />
            Topic Mastery
          </h3>
          <div className="space-y-3">
            {MASTERY_TOPICS.map((topic) => {
              const m = derived.topicMastery(topic);
              return (
                <div key={topic}>
                  <div className="flex justify-between text-xs mb-1 tabular-nums">
                    <span className="text-slate-200">{topic}</span>
                    <span className="text-cyan-300 font-semibold">{m.percent}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#13223b] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-purple-500 origin-left"
                      style={{ transform: `scaleX(${Math.max(m.percent / 100, 0.015)})` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 rounded-3xl border border-cyan-500/20 bg-[#0b1424] p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-purple-300" />
              Recommended Next Labs
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('library')}
              className="text-xs font-semibold text-cyan-300 hover:text-cyan-200 cursor-pointer"
            >
              Browse All →
            </button>
          </div>
          <div className="space-y-3">
            {recommendedLabs.map((lab) => (
              <div
                key={lab.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#1d3356] bg-[#070f1f] p-4"
              >
                <div>
                  <p className="text-[11px] font-bold text-cyan-300" style={{ fontFamily: 'var(--font-mono)' }}>
                    {lab.code} · {lab.tier} · {lab.category}
                  </p>
                  <h4 className="mt-0.5 text-sm font-bold text-white">{lab.title}</h4>
                  <p className="text-xs text-slate-400 mt-0.5">{lab.estimatedMinutes} min · +{lab.xp} XP</p>
                </div>
                <button
                  type="button"
                  onClick={() => onStartLab(lab)}
                  className="rounded-xl bg-cyan-400 px-4 py-2 text-xs font-bold text-[#040812] hover:bg-cyan-300 transition-colors cursor-pointer"
                >
                  START LAB
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Weekly Challenges + Recent Activity + Badges */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-3xl border border-cyan-500/20 bg-[#0b1424] p-6">
          <h3 className="text-sm font-bold uppercase tracking-wider text-white mb-4 flex items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-300" />
            Weekly Challenges
          </h3>
          <div className="space-y-3">
            {WEEKLY_CHALLENGES.map((wk) => {
              const current = Math.min(weeklyProgress(wk.targetType), wk.targetCount);
              const done = current >= wk.targetCount;
              return (
                <div key={wk.id} className="rounded-xl border border-[#1d3356] bg-[#070f1f] p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white flex items-center gap-1.5">
                      {done && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
                      {wk.title}
                    </span>
                    <span className="text-cyan-300 font-semibold tabular-nums">+{wk.xp} XP</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">{wk.description}</p>
                  <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400 tabular-nums">
                    <span>{current}/{wk.targetCount}</span>
                    <span>{done ? 'Completed' : wk.resetLabel}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-3xl border border-cyan-500/20 bg-[#0b1424] p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
                <Award className="h-4 w-4 text-cyan-300" />
                Achievement Badges ({derived.unlockedBadgesCount}/{derived.badges.length})
              </h3>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {derived.badges.map((b) => (
                <div
                  key={b.id}
                  className={`rounded-xl border p-3 ${
                    b.unlocked
                      ? 'border-cyan-400/45 bg-cyan-500/10 text-white'
                      : 'border-[#1d3356] bg-[#070f1f] text-slate-500 opacity-70'
                  }`}
                >
                  <Award className={`h-4 w-4 mb-1.5 ${b.unlocked ? 'text-cyan-300' : 'text-slate-600'}`} />
                  <p className="text-xs font-bold leading-snug">{b.title}</p>
                  <p className="text-[10px] mt-1">{b.requirement}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-cyan-500/20 bg-[#0b1424] p-6">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white mb-3">
              Recently Completed Activity
            </h3>
            {state.recentActivity.length === 0 ? (
              <p className="text-xs text-slate-400">
                Complete any module, interactive lab, mystery mission, or exam to see live activity here.
              </p>
            ) : (
              <ul className="divide-y divide-white/[0.06]">
                {state.recentActivity.slice(0, 5).map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                    <span className="text-slate-200 truncate">{item.label}</span>
                    <span className="font-bold text-emerald-300 tabular-nums shrink-0">
                      +{item.xp} XP
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
