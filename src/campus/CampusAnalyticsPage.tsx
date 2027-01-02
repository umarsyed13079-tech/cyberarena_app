import { useEffect, useState } from 'react';
import { BarChart3, Download, RefreshCw } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { downloadCsv } from './constants';
import { fetchCampusDashboardAnalytics } from './campusService';
import type { CampusDashboardAnalytics, CampusMembership } from './types';

interface CampusAnalyticsPageProps {
  membership: CampusMembership;
}

export function CampusAnalyticsPage({ membership }: CampusAnalyticsPageProps) {
  const isApproved = membership.institution.verificationStatus === 'approved';
  const [data, setData] = useState<CampusDashboardAnalytics | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    if (!isApproved) return;
    setLoading(true);
    setError(null);
    const res = await fetchCampusDashboardAnalytics(membership.institutionId);
    if (!res.ok) setError(res.error ?? 'Failed to load analytics.');
    else setData(res.data ?? null);
    setLoading(false);
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [membership.institutionId, isApproved]);

  const dateStamp = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#34D399]">
            Performance Reports · {membership.institution.name}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
            Analytics & CSV Exports
          </h1>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] px-3.5 py-2 text-xs font-medium text-[#F5F5F4] cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border -[#F87171]/40 -[#F87171]/10 px-4 py-3 text-xs text-[#F87171]">
          {error}
        </div>
      )}

      {/* Exportable Report Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          {
            title: 'Student Performance',
            desc: 'Verified XP, streaks, lessons, and CTF flags per student.',
            onExport: () =>
              downloadCsv(
                `campus-students-${dateStamp}.csv`,
                ['Student', 'Username', 'Department', 'Verified XP', 'Streak', 'Lessons', 'CTF Flags'],
                (data?.leaderboard ?? []).map((r) => [
                  r.displayName,
                  r.username,
                  r.department,
                  r.verifiedXp,
                  r.streakDays,
                  r.lessonsCompleted,
                  r.ctfFlags,
                ]),
              ),
          },
          {
            title: 'Department Report',
            desc: 'Enrolled headcount and average student XP by department.',
            onExport: () =>
              downloadCsv(
                `campus-departments-${dateStamp}.csv`,
                ['Department', 'Students', 'Average XP'],
                (data?.departmentPerformance ?? []).map((r) => [r.department, r.students, r.avgXp]),
              ),
          },
          {
            title: 'Course Completion',
            desc: 'Completed lessons and completion percentage per learning path.',
            onExport: () =>
              downloadCsv(
                `campus-courses-${dateStamp}.csv`,
                ['Path', 'Completed Lessons', 'Completion %'],
                (data?.courseCompletion ?? []).map((r) => [r.label, r.completedLessons, r.completionPct]),
              ),
          },
          {
            title: 'CTF Participation',
            desc: 'Weekly flags solved and active student participants.',
            onExport: () =>
              downloadCsv(
                `campus-ctf-${dateStamp}.csv`,
                ['Week', 'Flags Solved', 'Participants'],
                (data?.ctfParticipation ?? []).map((r) => [r.period, r.flagsSolved, r.participants]),
              ),
          },
        ].map((card) => (
          <div key={card.title} className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-5 flex flex-col">
            <h2 className="text-sm font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
              {card.title}
            </h2>
            <p className="mt-1.5 text-xs text-[#A8A29E] flex-1">{card.desc}</p>
            <button
              type="button"
              onClick={card.onExport}
              disabled={!data}
              className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#34D399]/40 bg-[#34D399]/10 px-3 py-2 text-xs font-semibold text-[#34D399] hover:text-white disabled:opacity-50 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </button>
          </div>
        ))}
      </section>

      {/* Department Performance Chart */}
      <section className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-5">
        <h2 className="flex items-center gap-2 text-sm font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
          <BarChart3 className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
          <span>Department Average XP</span>
        </h2>
        {(data?.departmentPerformance ?? []).length === 0 ? (
          <p className="mt-4 text-xs text-[#A8A29E]">Add departments and enroll students to view department comparisons.</p>
        ) : (
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.departmentPerformance ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2E2E2E" />
                <XAxis dataKey="department" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111111',
                    borderColor: '#2E2E2E',
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="avgXp" name="Avg XP" fill="#34D399" radius={[6, 6, 0, 0]} />
                <Bar dataKey="students" name="Students" fill="#34D399" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}
