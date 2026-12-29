import { useState } from 'react';
import {
  BookOpen,
  ClipboardCheck,
  EyeOff,
  FlaskConical,
  Layers,
  LayoutDashboard,
  Server,
  ShieldCheck,
  Trophy,
  Wrench,
} from 'lucide-react';
import { AcademyDashboardView } from './academy/AcademyDashboardView';
import { AcademyPathsView } from './academy/AcademyPathsView';
import { AcademyLabLibraryView } from './academy/AcademyLabLibraryView';
import { AcademyLabWorkspace } from './academy/AcademyLabWorkspace';
import { AcademyToolkitView } from './academy/AcademyToolkitView';
import { AcademyExploitServerView } from './academy/AcademyExploitServerView';
import { AcademyMysteryLabsView } from './academy/AcademyMysteryLabsView';
import { AcademyExamsView } from './academy/AcademyExamsView';
import { AcademyHallOfFameView } from './academy/AcademyHallOfFameView';
import { AcademyResearchView } from './academy/AcademyResearchView';
import type { AcademyLab } from '../data/academyData';
import type { SimulatedHttpRecord } from '../data/academyContentData';
import type { useAcademyState } from '../hooks/useAcademyState';

type AcademyTab =
  | 'dashboard'
  | 'paths'
  | 'library'
  | 'toolkit'
  | 'mystery'
  | 'exploit-server'
  | 'exams'
  | 'hall-of-fame'
  | 'research';

interface WebSecurityAcademyPageProps {
  academy: ReturnType<typeof useAcademyState>;
}

const TABS: Array<{ id: AcademyTab; label: string; Icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { id: 'paths', label: 'Learning Paths', Icon: Layers },
  { id: 'library', label: 'Lab Library', Icon: FlaskConical },
  { id: 'toolkit', label: 'Security Toolkit', Icon: Wrench },
  { id: 'mystery', label: 'Mystery Labs', Icon: EyeOff },
  { id: 'exploit-server', label: 'Exploit Server', Icon: Server },
  { id: 'exams', label: 'Practice Exams', Icon: ClipboardCheck },
  { id: 'hall-of-fame', label: 'Hall of Fame', Icon: Trophy },
  { id: 'research', label: 'Research Library', Icon: BookOpen },
];

export function WebSecurityAcademyPage({ academy }: WebSecurityAcademyPageProps) {
  const [activeTab, setActiveTab] = useState<AcademyTab>('dashboard');
  const [activeLab, setActiveLab] = useState<{ lab: AcademyLab; isMystery: boolean } | null>(null);

  const handleStartLab = (lab: AcademyLab, isMystery = false) => {
    setActiveLab({ lab, isMystery });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSendToRepeater = (record: SimulatedHttpRecord) => {
    academy.setRepeaterSeed(record);
    setActiveLab(null);
    setActiveTab('toolkit');
  };

  return (
    <div className="min-h-screen bg-[#060b16] text-slate-100 pb-24">
      {/* Academy Header Banner */}
      <section className="relative overflow-hidden border-b border-cyan-500/20 bg-gradient-to-b from-[#0b162a] to-[#060b16]">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="absolute right-0 top-0 h-72 w-72 rounded-full bg-purple-600/15 blur-3xl" />
          <div className="absolute left-1/4 bottom-0 h-64 w-64 rounded-full bg-cyan-500/12 blur-3xl" />
          <div className="arena-grid-bg absolute inset-0 opacity-45" />
        </div>

        <div className="relative mx-auto max-w-7xl px-5 sm:px-8 pt-10 pb-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p
                className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-cyan-300"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                <ShieldCheck className="h-4 w-4" />
                CyberArena Security Research Environment
              </p>
              <h1
                className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Web Security <span className="cyber-shimmer-text">Academy</span>
              </h1>
            </div>

            <div className="flex items-center gap-3 text-xs tabular-nums">
              <div className="rounded-xl border border-cyan-400/30 bg-[#0b1424]/90 px-4 py-2">
                <span className="text-slate-400">Tier: </span>
                <strong className="text-cyan-300">{academy.derived.currentSkillLevel}</strong>
              </div>
              <div className="rounded-xl border border-purple-400/30 bg-[#0b1424]/90 px-4 py-2">
                <span className="text-slate-400">XP: </span>
                <strong className="text-white">{academy.derived.totalAcademyXp.toLocaleString()}</strong>
              </div>
            </div>
          </div>

          {/* Horizontal Sub-Navigation Tabs */}
          <nav
            aria-label="Web Security Academy sections"
            className="mt-7 flex items-center gap-1.5 overflow-x-auto pb-2"
          >
            {TABS.map(({ id, label, Icon }) => {
              const isActive = !activeLab && activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setActiveLab(null);
                    setActiveTab(id);
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    isActive
                      ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200 shadow-[0_0_20px_-8px_rgba(34,211,238,0.65)]'
                      : 'border-white/[0.06] bg-[#0b1424]/80 text-slate-300 hover:border-cyan-400/40 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </section>

      {/* Main Content Container */}
      <div className="mx-auto max-w-7xl px-5 sm:px-8 pt-8">
        {activeLab ? (
          <AcademyLabWorkspace
            lab={activeLab.lab}
            isMystery={activeLab.isMystery}
            isCompleted={academy.state.completedLabIds.includes(activeLab.lab.id)}
            isBookmarked={academy.state.bookmarkedLabIds.includes(activeLab.lab.id)}
            hintsRevealedCount={academy.state.hintsRevealed[activeLab.lab.id] ?? 0}
            onBack={() => setActiveLab(null)}
            onRevealHint={academy.revealHint}
            onToggleBookmark={academy.toggleBookmark}
            onCompleteLab={academy.completeLab}
            onLogTraffic={academy.appendTraffic}
            onSendToRepeater={handleSendToRepeater}
          />
        ) : activeTab === 'dashboard' ? (
          <AcademyDashboardView
            state={academy.state}
            derived={academy.derived}
            onStartLab={handleStartLab}
            onNavigateTab={setActiveTab}
          />
        ) : activeTab === 'paths' ? (
          <AcademyPathsView
            state={academy.state}
            onToggleModule={academy.toggleModuleComplete}
            onStartLab={(lab) => handleStartLab(lab, false)}
          />
        ) : activeTab === 'library' ? (
          <AcademyLabLibraryView
            state={academy.state}
            onStartLab={(lab) => handleStartLab(lab, false)}
            onToggleBookmark={academy.toggleBookmark}
          />
        ) : activeTab === 'toolkit' ? (
          <AcademyToolkitView
            trafficLog={academy.trafficLog}
            repeaterSeed={academy.repeaterSeed}
            onLogTraffic={academy.appendTraffic}
          />
        ) : activeTab === 'mystery' ? (
          <AcademyMysteryLabsView
            state={academy.state}
            onStartMysteryLab={(lab) => handleStartLab(lab, true)}
          />
        ) : activeTab === 'exploit-server' ? (
          <AcademyExploitServerView />
        ) : activeTab === 'exams' ? (
          <AcademyExamsView
            history={academy.state.examHistory}
            onRecordAttempt={academy.recordExamAttempt}
          />
        ) : activeTab === 'hall-of-fame' ? (
          <AcademyHallOfFameView
            state={academy.state}
            totalAcademyXp={academy.derived.totalAcademyXp}
            streak={academy.derived.streak}
            currentSkillLevel={academy.derived.currentSkillLevel}
            badges={academy.derived.badges}
          />
        ) : (
          <AcademyResearchView />
        )}
      </div>
    </div>
  );
}
