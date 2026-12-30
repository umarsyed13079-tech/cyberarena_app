import { useEffect, useState } from 'react';
import {
  Activity,
  Award,
  BookOpen,
  ClipboardList,
  Clock,
  GraduationCap,
  RefreshCw,
  ShieldAlert,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { STATUS_BADGE_STYLES } from './constants';
import {
  fetchCampusAssignments,
  fetchCampusDashboardAnalytics,
  fetchCollegeLeaderboard,
  fetchCourseAssignments,
} from './campusService';
import type {
  CampusAssignmentRecord,
  CampusDashboardAnalytics,
  CampusMembership,
  CampusRouteView,
  CollegeLeaderboardRow,
  CourseAssignmentRecord,
} from './types';
import { COURSES } from '../data/courses';

interface CampusDashboardPageProps {
  membership: CampusMembership;
  userTotalXp: number;
  userStreak: number;
  onNavigate: (view: CampusRouteView) => void;
  onOpenCourse?: (courseSlug: string) => void;
}

export function CampusDashboardPage({
  membership,
  userTotalXp,
  userStreak,
  onNavigate,
  onOpenCourse,
}: CampusDashboardPageProps) {
  const isApproved = membership.institution.verificationStatus === 'approved';
  const isStaff = membership.role === 'college_admin' || membership.role === 'teacher';

  const [analytics, setAnalytics] = useState<CampusDashboardAnalytics | null>(null);
  const [collegeBoard, setCollegeBoard] = useState<CollegeLeaderboardRow[]>([]);
  const [studentCourses, setStudentCourses] = useState<CourseAssignmentRecord[]>([]);
  const [studentTasks, setStudentTasks] = useState<CampusAssignmentRecord[]>([]);
  const [boardTab, setBoardTab] = useState<'students' | 'colleges'>('students');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    if (!isApproved) return;
    setLoading(true);
    setError(null);

    if (isStaff) {
      const [anRes, colRes] = await Promise.all([
        fetchCampusDashboardAnalytics(membership.institutionId),
        fetchCollegeLeaderboard(),
      ]);
      if (!anRes.ok) {
        setError(anRes.error ?? 'Failed to load institutional analytics.');
      } else {
        setAnalytics(anRes.data ?? null);
      }
      if (colRes.ok) setCollegeBoard(colRes.data ?? []);
    } else {
      const [caRes, taskRes, colRes] = await Promise.all([
        fetchCourseAssignments(membership.institutionId),
        fetchCampusAssignments(membership.institutionId),
        fetchCollegeLeaderboard(),
      ]);
      if (caRes.ok) setStudentCourses(caRes.data ?? []);
      if (taskRes.ok) setStudentTasks(taskRes.data ?? []);
      if (colRes.ok) setCollegeBoard(colRes.data ?? []);
    }
    setLoading(false);
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [membership.institutionId, membership.role, isApproved]);

  if (!isApproved) {
    const statusInfo = STATUS_BADGE_STYLES[membership.institution.verificationStatus];
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-[#1c2e4d] bg-[#0b1424] p-8 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/35 bg-amber-500/10 text-amber-300">
          <ShieldAlert className="h-7 w-7" aria-hidden="true" />
        </span>
        <h1
          className="mt-5 text-2xl font-bold text-white"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {membership.institution.name}
        </h1>
        <span className={`mt-3 inline-block rounded-lg border px-3 py-1 text-xs font-semibold ${statusInfo.className}`}>
          {statusInfo.label}
        </span>
        <p className="mt-4 text-sm leading-relaxed text-slate-300">
          {membership.institution.verificationStatus === 'pending'
            ? 'Your institution application is waiting for manual review by a CyberArena super administrator. Management dashboards, student rosters, and assignments remain locked until verified.'
            : membership.institution.rejectionReason
              ? `Reason: ${membership.institution.rejectionReason}`
              : 'Access to institutional management features is currently paused for this account.'}
        </p>
      </div>
    );
  }

  // Student Campus Dashboard
  if (!isStaff) {
    return (
      <div className="space-y-6 pb-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-cyan-300">
              Student Workspace · {membership.institution.name}
            </p>
            <h1
              className="mt-1 text-2xl sm:text-3xl font-bold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              My Campus Learning Dashboard
            </h1>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('campus-assignments')}
            className="rounded-xl border border-cyan-400/45 bg-cyan-500/12 px-4 py-2 text-xs font-semibold text-cyan-200 hover:text-white cursor-pointer"
          >
            View All Assignments
          </button>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
          <div className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5">
            <dt className="flex items-center justify-between text-xs text-slate-400">
              Personal XP <Zap className="h-4 w-4 text-cyan-300" aria-hidden="true" />
            </dt>
            <dd className="mt-2 text-3xl font-bold text-cyan-300" style={{ fontFamily: 'var(--font-display)' }}>
              {userTotalXp.toLocaleString()}
            </dd>
          </div>
          <div className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5">
            <dt className="flex items-center justify-between text-xs text-slate-400">
              Active Streak <Activity className="h-4 w-4 text-emerald-300" aria-hidden="true" />
            </dt>
            <dd className="mt-2 text-3xl font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
              {userStreak}d
            </dd>
          </div>
          <div className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5">
            <dt className="flex items-center justify-between text-xs text-slate-400">
              Assigned Paths <BookOpen className="h-4 w-4 text-sky-300" aria-hidden="true" />
            </dt>
            <dd className="mt-2 text-3xl font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
              {studentCourses.length}
            </dd>
          </div>
          <div className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5">
            <dt className="flex items-center justify-between text-xs text-slate-400">
              Assigned Tasks <ClipboardList className="h-4 w-4 text-amber-300" aria-hidden="true" />
            </dt>
            <dd className="mt-2 text-3xl font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
              {studentTasks.length}
            </dd>
          </div>
        </dl>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5">
            <h2 className="text-base font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
              Assigned Learning Paths
            </h2>
            {studentCourses.length === 0 ? (
              <p className="mt-3 text-xs text-slate-400">
                No courses assigned to your classes yet. Check back once your instructor assigns a track.
              </p>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {studentCourses.map((item) => {
                  const course = COURSES.find((c) => c.id === item.courseId);
                  return (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1c2e4d] bg-[#080e1b] p-3.5"
                    >
                      <div>
                        <p className="text-sm font-semibold text-white">{item.title}</p>
                        <p className="text-xs text-slate-400">
                          {course?.title ?? item.courseId} · Goal {item.goalXp} XP
                          {item.dueDate ? ` · Due ${new Date(item.dueDate).toLocaleDateString()}` : ''}
                        </p>
                      </div>
                      {course && onOpenCourse && (
                        <button
                          type="button"
                          onClick={() => onOpenCourse(course.slug)}
                          className="rounded-lg border border-cyan-400/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:text-white cursor-pointer"
                        >
                          Open Track
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5">
            <h2 className="text-base font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
              Upcoming Assignments & Deadlines
            </h2>
            {studentTasks.length === 0 ? (
              <p className="mt-3 text-xs text-slate-400">No upcoming tasks assigned right now.</p>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {studentTasks.slice(0, 6).map((task) => (
                  <li
                    key={task.id}
                    className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] p-3.5 flex items-start justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">{task.title}</p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {task.dueDate
                          ? `Due ${new Date(task.dueDate).toLocaleDateString()}`
                          : 'No deadline set'}{' '}
                        · +{task.xpReward} XP
                      </p>
                    </div>
                    <Clock className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* College Leaderboard */}
        <section className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
            <Trophy className="h-4 w-4 text-amber-300" aria-hidden="true" />
            <span>College Leaderboard (Verified XP)</span>
          </h2>
          {collegeBoard.length === 0 ? (
            <p className="mt-3 text-xs text-slate-400">No approved institutions ranked yet.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-xs">
                <thead className="border-b border-[#1c2e4d] text-slate-400">
                  <tr>
                    <th className="py-2 pr-3">Rank</th>
                    <th className="py-2 pr-3">Institution</th>
                    <th className="py-2 pr-3">Students</th>
                    <th className="py-2 text-right">Verified XP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#15243e] tabular-nums">
                  {collegeBoard.map((row, idx) => (
                    <tr key={row.id}>
                      <td className="py-2.5 pr-3 font-semibold text-cyan-300">#{idx + 1}</td>
                      <td className="py-2.5 pr-3 font-medium text-white">
                        {row.name} <span className="text-slate-400">· {row.city}, {row.country}</span>
                      </td>
                      <td className="py-2.5 pr-3 text-slate-300">{row.studentCount}</td>
                      <td className="py-2.5 text-right font-semibold text-emerald-300">
                        {Number(row.totalVerifiedXp).toLocaleString()} XP
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    );
  }

  // College Admin / Teacher Dashboard
  const s = analytics?.summary;

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-cyan-300">
            {membership.role === 'college_admin' ? 'College Admin Console' : 'Instructor Console'} ·{' '}
            {membership.institution.name}
          </p>
          <h1
            className="mt-1 text-2xl sm:text-3xl font-bold text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Institutional Overview
          </h1>
        </div>
        <button
          type="button"
          onClick={() => void loadData()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-[#1c2e4d] bg-[#0b1424] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/50 hover:text-white disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Refresh Live Data</span>
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {/* KPI Row */}
      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        {[
          {
            label: 'Total Students',
            value: s?.totalStudents ?? 0,
            sub: `${s?.activeStudents ?? 0} active`,
            icon: GraduationCap,
            color: 'text-cyan-300',
          },
          {
            label: membership.role === 'teacher' ? 'Assigned Classes' : 'Total Teachers / Classes',
            value:
              membership.role === 'teacher'
                ? (s?.totalClasses ?? 0)
                : `${s?.totalTeachers ?? 0} / ${s?.totalClasses ?? 0}`,
            sub: `${s?.pendingAssignments ?? 0} active assignments`,
            icon: Users,
            color: 'text-sky-300',
          },
          {
            label: 'Course Completion',
            value: `${s?.courseCompletionPct ?? 0}%`,
            sub: `${s?.totalCompletions30d ?? 0} completions (30d)`,
            icon: BookOpen,
            color: 'text-emerald-300',
          },
          {
            label: 'Average Student XP',
            value: Number(s?.averageStudentXp ?? 0).toLocaleString(),
            sub: `${s?.activeLearners7d ?? 0} active learners (7d)`,
            icon: Zap,
            color: 'text-amber-300',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5">
              <dt className="flex items-center justify-between text-xs text-slate-400">
                <span>{card.label}</span>
                <Icon className={`h-4 w-4 ${card.color}`} aria-hidden="true" />
              </dt>
              <dd className="mt-2 text-3xl font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
                {card.value}
              </dd>
              <p className="mt-1.5 text-xs text-slate-400">{card.sub}</p>
            </div>
          );
        })}
      </dl>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <section className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5">
          <h2 className="text-sm font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
            Student Enrollment Trend
          </h2>
          <p className="text-xs text-slate-400">Cumulative enrolled students over 6 months</p>
          <div className="mt-4 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics?.enrollmentSeries ?? []}>
                <defs>
                  <linearGradient id="campusEnrollGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1c2e4d" />
                <XAxis dataKey="period" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#080e1b',
                    borderColor: '#1c2e4d',
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="enrolled"
                  name="Students"
                  stroke="#22d3ee"
                  fill="url(#campusEnrollGrad)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5">
          <h2 className="text-sm font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
            Weekly Active Learners & Engagement
          </h2>
          <p className="text-xs text-slate-400">Verified progress records over last 8 weeks</p>
          <div className="mt-4 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics?.weeklyActiveSeries ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1c2e4d" />
                <XAxis dataKey="period" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#080e1b',
                    borderColor: '#1c2e4d',
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="activeLearners"
                  name="Active Learners"
                  stroke="#22d3ee"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="activities"
                  name="Completions"
                  stroke="#3b82f6"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5">
          <h2 className="text-sm font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
            Course Completion by Learning Path
          </h2>
          <p className="text-xs text-slate-400">Completion percentage across all 4 core paths</p>
          <div className="mt-4 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.courseCompletion ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1c2e4d" />
                <XAxis dataKey="label" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} unit="%" domain={[0, 100]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#080e1b',
                    borderColor: '#1c2e4d',
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="completionPct" name="Completion %" fill="#22d3ee" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5">
          <h2 className="text-sm font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
            CTF Participation (Flags Solved)
          </h2>
          <p className="text-xs text-slate-400">Weekly CTF activity across institution cohorts</p>
          <div className="mt-4 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.ctfParticipation ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1c2e4d" />
                <XAxis dataKey="period" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#080e1b',
                    borderColor: '#1c2e4d',
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="flagsSolved" name="Flags Solved" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="participants" name="Participants" fill="#3b82f6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Leaderboards + Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <section className="xl:col-span-2 rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-base font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
              <Award className="h-4 w-4 text-amber-300" aria-hidden="true" />
              <span>Verified Leaderboard</span>
            </h2>
            <div className="flex rounded-lg border border-[#1c2e4d] bg-[#080e1b] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setBoardTab('students')}
                className={`rounded-md px-3 py-1 font-medium cursor-pointer ${
                  boardTab === 'students' ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-400 hover:text-white'
                }`}
              >
                Students
              </button>
              <button
                type="button"
                onClick={() => setBoardTab('colleges')}
                className={`rounded-md px-3 py-1 font-medium cursor-pointer ${
                  boardTab === 'colleges' ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-400 hover:text-white'
                }`}
              >
                Colleges
              </button>
            </div>
          </div>

          {boardTab === 'students' ? (
            (analytics?.leaderboard ?? []).length === 0 ? (
              <p className="mt-4 text-xs text-slate-400">
                No active student progress recorded yet. Invite students from the Students page to start tracking XP.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-xs">
                  <thead className="border-b border-[#1c2e4d] text-slate-400">
                    <tr>
                      <th className="py-2 pr-3">#</th>
                      <th className="py-2 pr-3">Student</th>
                      <th className="py-2 pr-3">Department</th>
                      <th className="py-2 pr-3">CTF Flags</th>
                      <th className="py-2 text-right">Verified XP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#15243e] tabular-nums">
                    {(analytics?.leaderboard ?? []).map((row, idx) => (
                      <tr key={row.userId}>
                        <td className="py-2.5 pr-3 font-semibold text-cyan-300">#{idx + 1}</td>
                        <td className="py-2.5 pr-3">
                          <span className="font-medium text-white">{row.displayName}</span>
                          <span className="ml-1.5 text-slate-400">@{row.username}</span>
                        </td>
                        <td className="py-2.5 pr-3 text-slate-300">{row.department}</td>
                        <td className="py-2.5 pr-3 text-slate-300">{row.ctfFlags}</td>
                        <td className="py-2.5 text-right font-semibold text-emerald-300">
                          {Number(row.verifiedXp).toLocaleString()} XP
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : collegeBoard.length === 0 ? (
            <p className="mt-4 text-xs text-slate-400">No approved institutions ranked yet.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[500px] text-left text-xs">
                <thead className="border-b border-[#1c2e4d] text-slate-400">
                  <tr>
                    <th className="py-2 pr-3">#</th>
                    <th className="py-2 pr-3">Institution</th>
                    <th className="py-2 pr-3">Students</th>
                    <th className="py-2 text-right">Verified XP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#15243e] tabular-nums">
                  {collegeBoard.map((row, idx) => (
                    <tr key={row.id}>
                      <td className="py-2.5 pr-3 font-semibold text-cyan-300">#{idx + 1}</td>
                      <td className="py-2.5 pr-3 text-white font-medium">{row.name}</td>
                      <td className="py-2.5 pr-3 text-slate-300">{row.studentCount}</td>
                      <td className="py-2.5 text-right font-semibold text-emerald-300">
                        {Number(row.totalVerifiedXp).toLocaleString()} XP
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5">
          <h2 className="text-base font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
            Recent Campus Activity
          </h2>
          {(analytics?.recentActivity ?? []).length === 0 ? (
            <p className="mt-4 text-xs text-slate-400">No activity recorded yet.</p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {(analytics?.recentActivity ?? []).slice(0, 8).map((item) => (
                <li
                  key={item.id}
                  className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3.5 py-2.5 text-xs"
                >
                  <p className="font-medium text-slate-100">
                    {item.action.replace(/_/g, ' ')}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {item.actorName} · {new Date(item.createdAt).toLocaleDateString()}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
