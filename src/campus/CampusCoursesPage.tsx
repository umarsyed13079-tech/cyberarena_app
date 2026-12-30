import { type FormEvent, useEffect, useState } from 'react';
import { ArrowRight, BookOpen, Calendar, Target } from 'lucide-react';
import { COURSES } from '../data/courses';
import {
  createCourseAssignment,
  fetchCampusClasses,
  fetchCourseAssignments,
} from './campusService';
import type { CampusClassRecord, CampusMembership, CourseAssignmentRecord } from './types';

interface CampusCoursesPageProps {
  membership: CampusMembership;
  actorUserId: string;
  onOpenCourse?: (courseSlug: string) => void;
}

export function CampusCoursesPage({
  membership,
  actorUserId,
  onOpenCourse,
}: CampusCoursesPageProps) {
  const isApproved = membership.institution.verificationStatus === 'approved';
  const isStaff = membership.role === 'college_admin' || membership.role === 'teacher';

  const [classes, setClasses] = useState<CampusClassRecord[]>([]);
  const [assignments, setAssignments] = useState<CourseAssignmentRecord[]>([]);
  const [classId, setClassId] = useState('');
  const [courseId, setCourseId] = useState(COURSES[0]?.id ?? 'networking-fundamentals');
  const [title, setTitle] = useState('');
  const [learningGoal, setLearningGoal] = useState('');
  const [goalXp, setGoalXp] = useState(250);
  const [dueDate, setDueDate] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const loadAll = async () => {
    if (!isApproved) return;
    const [cRes, caRes] = await Promise.all([
      fetchCampusClasses(membership.institutionId),
      fetchCourseAssignments(membership.institutionId),
    ]);
    if (cRes.ok) {
      const list = cRes.data ?? [];
      setClasses(list);
      if (!classId && list[0]) setClassId(list[0].id);
    }
    if (caRes.ok) setAssignments(caRes.data ?? []);
  };

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [membership.institutionId, isApproved]);

  const handleAssign = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (!classId) {
      setMsg({ ok: false, text: 'Create a class first before assigning a learning path.' });
      return;
    }
    const course = COURSES.find((c) => c.id === courseId);
    const res = await createCourseAssignment(
      membership.institutionId,
      {
        classId,
        courseId,
        title: title.trim() || `${course?.shortTitle ?? 'Cybersecurity'} Track Goal`,
        learningGoal,
        goalXp,
        dueDate: dueDate ? new Date(dueDate).toISOString() : null,
      },
      actorUserId,
    );
    if (!res.ok) {
      setMsg({ ok: false, text: res.error ?? 'Failed to assign learning path.' });
      return;
    }
    setTitle('');
    setLearningGoal('');
    setDueDate('');
    setMsg({ ok: true, text: 'Learning path assigned to class successfully.' });
    await loadAll();
  };

  const classById = new Map(classes.map((c) => [c.id, `${c.name} (${c.section})`]));

  return (
    <div className="space-y-6 pb-12">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-cyan-300">
          {membership.institution.name}
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
          Assigned Learning Paths
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-400">
          Directly connects CyberArena’s existing curriculum—no duplicated courses or separate content.
        </p>
      </div>

      {/* Existing 4 Learning Paths Reference Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {COURSES.map((course) => (
          <div key={course.id} className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-4 flex flex-col">
            <span className="text-[11px] font-semibold text-cyan-300">{course.level}</span>
            <h2 className="mt-1 text-sm font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
              {course.title}
            </h2>
            <p className="mt-1 text-[11px] text-slate-400 flex-1">
              {course.lessonCount} lessons · {course.duration}
            </p>
            {onOpenCourse && (
              <button
                type="button"
                onClick={() => onOpenCourse(course.slug)}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-white cursor-pointer"
              >
                <span>Open Curriculum</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Assign Form (Admin / Teacher) */}
      {isStaff && (
        <section className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
            <Target className="h-4 w-4 text-cyan-300" aria-hidden="true" />
            <span>Assign Learning Path to a Class</span>
          </h2>
          <form onSubmit={(e) => void handleAssign(e)} className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white"
            >
              {classes.length === 0 && <option value="">No classes available</option>}
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.section})</option>
              ))}
            </select>
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white"
            >
              {COURSES.map((c) => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white"
            />
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Milestone title (e.g. Week 3 Networking Check)"
              className="md:col-span-2 rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white"
            />
            <input
              type="number"
              min={0}
              max={10000}
              value={goalXp}
              onChange={(e) => setGoalXp(Number(e.target.value))}
              placeholder="Target XP"
              className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white"
            />
            <input
              value={learningGoal}
              onChange={(e) => setLearningGoal(e.target.value)}
              placeholder="Learning goal notes (optional)"
              className="md:col-span-2 rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-2 text-xs font-semibold text-[#040812] cursor-pointer"
            >
              Assign Track
            </button>
          </form>
          {msg && (
            <p role="status" className={`mt-3 text-xs ${msg.ok ? 'text-emerald-300' : 'text-rose-300'}`}>
              {msg.text}
            </p>
          )}
        </section>
      )}

      {/* Assigned Course Table */}
      <section className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead className="border-b border-[#1c2e4d] bg-[#080e1b]/80 text-slate-400">
              <tr>
                <th className="px-4 py-3">Assignment</th>
                <th className="px-4 py-3">Learning Path</th>
                <th className="px-4 py-3">Class</th>
                <th className="px-4 py-3">XP Goal</th>
                <th className="px-4 py-3">Deadline</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#15243e] tabular-nums">
              {assignments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    No learning paths assigned yet.
                  </td>
                </tr>
              ) : (
                assignments.map((row) => {
                  const course = COURSES.find((c) => c.id === row.courseId);
                  return (
                    <tr key={row.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-white">{row.title}</p>
                        {row.learningGoal && (
                          <p className="text-[11px] text-slate-400">{row.learningGoal}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-cyan-300 inline-flex items-center gap-1.5">
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        {course?.shortTitle ?? row.courseId}
                      </td>
                      <td className="px-4 py-3 text-slate-300">{classById.get(row.classId) ?? '—'}</td>
                      <td className="px-4 py-3 text-emerald-300 font-semibold">{row.goalXp} XP</td>
                      <td className="px-4 py-3 text-slate-300">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                          {row.dueDate ? new Date(row.dueDate).toLocaleDateString() : 'Flexible'}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
