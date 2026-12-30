import { type FormEvent, useEffect, useState } from 'react';
import { CheckCircle2, ClipboardList, MessageSquare, Send } from 'lucide-react';
import { COURSES } from '../data/courses';
import { TRAINING_ROOMS } from '../data/roomsData';
import {
  createCampusAssignment,
  fetchAssignmentSubmissions,
  fetchCampusAssignments,
  fetchCampusClasses,
  reviewStudentSubmission,
  submitStudentAssignment,
} from './campusService';
import type {
  AssignmentSubmissionRecord,
  CampusAssignmentRecord,
  CampusClassRecord,
  CampusMembership,
} from './types';

interface CampusAssignmentsPageProps {
  membership: CampusMembership;
  actorUserId: string;
}

export function CampusAssignmentsPage({ membership, actorUserId }: CampusAssignmentsPageProps) {
  const isApproved = membership.institution.verificationStatus === 'approved';
  const isStaff = membership.role === 'college_admin' || membership.role === 'teacher';

  const [classes, setClasses] = useState<CampusClassRecord[]>([]);
  const [assignments, setAssignments] = useState<CampusAssignmentRecord[]>([]);
  const [submissions, setSubmissions] = useState<AssignmentSubmissionRecord[]>([]);

  const [classId, setClassId] = useState('');
  const [targetType, setTargetType] = useState<CampusAssignmentRecord['targetType']>('room');
  const [targetId, setTargetId] = useState(TRAINING_ROOMS[0]?.slug ?? '');
  const [title, setTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [xpReward, setXpReward] = useState(100);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [submitModalTask, setSubmitModalTask] = useState<CampusAssignmentRecord | null>(null);
  const [submissionNote, setSubmissionNote] = useState('');

  const [reviewSub, setReviewSub] = useState<AssignmentSubmissionRecord | null>(null);
  const [reviewScore, setReviewScore] = useState<string>('100');
  const [reviewFeedback, setReviewFeedback] = useState('');

  const loadAll = async () => {
    if (!isApproved) return;
    const [cRes, aRes, sRes] = await Promise.all([
      fetchCampusClasses(membership.institutionId),
      fetchCampusAssignments(membership.institutionId),
      fetchAssignmentSubmissions(membership.institutionId),
    ]);
    if (cRes.ok) {
      const list = cRes.data ?? [];
      setClasses(list);
      if (!classId && list[0]) setClassId(list[0].id);
    }
    if (aRes.ok) setAssignments(aRes.data ?? []);
    if (sRes.ok) setSubmissions(sRes.data ?? []);
  };

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [membership.institutionId, isApproved]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (!classId) {
      setMsg({ ok: false, text: 'Select a class first.' });
      return;
    }
    const res = await createCampusAssignment(
      membership.institutionId,
      {
        classId,
        targetType,
        targetId,
        title,
        instructions,
        dueDate: dueDate ? new Date(dueDate).toISOString() : null,
        maxPoints: 100,
        xpReward,
      },
      actorUserId,
    );
    if (!res.ok) {
      setMsg({ ok: false, text: res.error ?? 'Could not create assignment.' });
      return;
    }
    setTitle('');
    setInstructions('');
    setDueDate('');
    setMsg({ ok: true, text: 'Assignment published to class.' });
    await loadAll();
  };

  const handleStudentSubmit = async () => {
    if (!submitModalTask) return;
    const res = await submitStudentAssignment(
      membership.institutionId,
      submitModalTask.id,
      actorUserId,
      submissionNote,
    );
    if (res.ok) {
      setSubmitModalTask(null);
      setSubmissionNote('');
      await loadAll();
    } else {
      setMsg({ ok: false, text: res.error ?? 'Could not submit assignment.' });
    }
  };

  const handleReviewSubmit = async () => {
    if (!reviewSub) return;
    const parsedScore = reviewScore.trim() === '' ? null : Math.max(0, Math.min(1000, Number(reviewScore)));
    const res = await reviewStudentSubmission(reviewSub.id, actorUserId, parsedScore, reviewFeedback);
    if (res.ok) {
      setReviewSub(null);
      setReviewFeedback('');
      await loadAll();
    } else {
      setMsg({ ok: false, text: res.error ?? 'Could not save feedback.' });
    }
  };

  const classById = new Map(classes.map((c) => [c.id, `${c.name} (${c.section})`]));

  return (
    <div className="space-y-6 pb-12">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-cyan-300">
          {membership.institution.name}
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
          Assignments & Assessments
        </h1>
      </div>

      {msg && (
        <p role="status" className={`rounded-xl border px-4 py-3 text-xs ${msg.ok ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200' : 'border-rose-500/40 bg-rose-500/10 text-rose-200'}`}>
          {msg.text}
        </p>
      )}

      {/* Teacher / Admin Assignment Creator */}
      {isStaff && (
        <section className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
            <ClipboardList className="h-4 w-4 text-cyan-300" aria-hidden="true" />
            <span>Create Assignment</span>
          </h2>
          <form onSubmit={(e) => void handleCreate(e)} className="mt-4 grid grid-cols-1 md:grid-cols-4 gap-3">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Assignment title"
              className="md:col-span-2 rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white"
            />
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white"
            >
              {classes.length === 0 && <option value="">Create a class first</option>}
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.section})</option>
              ))}
            </select>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white"
            />
            <select
              value={targetType}
              onChange={(e) => {
                const next = e.target.value as CampusAssignmentRecord['targetType'];
                setTargetType(next);
                if (next === 'course') setTargetId(COURSES[0]?.id ?? '');
                else if (next === 'room') setTargetId(TRAINING_ROOMS[0]?.slug ?? '');
                else setTargetId('');
              }}
              className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white"
            >
              <option value="room">Training Room</option>
              <option value="course">Learning Path</option>
              <option value="ctf">CTF Challenge</option>
              <option value="custom">Custom Task</option>
            </select>
            {targetType === 'room' ? (
              <select
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                className="md:col-span-2 rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white"
              >
                {TRAINING_ROOMS.map((r) => (
                  <option key={r.slug} value={r.slug}>{r.title}</option>
                ))}
              </select>
            ) : targetType === 'course' ? (
              <select
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                className="md:col-span-2 rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white"
              >
                {COURSES.map((c) => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </select>
            ) : (
              <input
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                placeholder="Challenge slug or reference"
                className="md:col-span-2 rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white"
              />
            )}
            <input
              type="number"
              min={0}
              max={2000}
              value={xpReward}
              onChange={(e) => setXpReward(Number(e.target.value))}
              placeholder="XP reward"
              className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white"
            />
            <textarea
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Instructions and submission expectations"
              className="md:col-span-3 rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-2 text-xs font-semibold text-[#040812] cursor-pointer self-end"
            >
              Publish Task
            </button>
          </form>
        </section>
      )}

      {/* Assignments List */}
      <div className="space-y-4">
        {assignments.length === 0 ? (
          <p className="text-xs text-slate-400">No assignments posted yet.</p>
        ) : (
          assignments.map((task) => {
            const taskSubs = submissions.filter((s) => s.assignmentId === task.id);
            const mySub = taskSubs.find((s) => s.studentUserId === actorUserId);

            return (
              <section key={task.id} className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="uppercase tracking-wider font-semibold text-cyan-300">
                        {task.targetType}
                      </span>
                      <span className="text-slate-400">· {classById.get(task.classId) ?? 'Class'}</span>
                      <span className="text-emerald-300 font-semibold">· {task.xpReward} XP</span>
                    </div>
                    <h3 className="mt-1 text-base font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
                      {task.title}
                    </h3>
                    {task.instructions && (
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">{task.instructions}</p>
                    )}
                  </div>
                  <div className="text-right text-xs text-slate-400">
                    <p>{task.dueDate ? `Due ${new Date(task.dueDate).toLocaleDateString()}` : 'No deadline'}</p>
                    {!isStaff && (
                      <button
                        type="button"
                        onClick={() => {
                          setSubmitModalTask(task);
                          setSubmissionNote(mySub?.submissionNote ?? '');
                        }}
                        className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-cyan-400 px-3 py-1.5 text-[11px] font-semibold text-[#040812] cursor-pointer"
                      >
                        <Send className="h-3 w-3" />
                        {mySub ? 'Update Submission' : 'Submit Work'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Student status & feedback */}
                {!isStaff && mySub && (
                  <div className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] p-3.5 text-xs">
                    <p className="flex items-center gap-2 font-semibold text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Status: {mySub.status} {mySub.score !== null ? `· Score: ${mySub.score}/${task.maxPoints}` : ''}
                    </p>
                    {mySub.feedback && (
                      <p className="mt-1 text-slate-300">Feedback: {mySub.feedback}</p>
                    )}
                  </div>
                )}

                {/* Staff submissions list */}
                {isStaff && taskSubs.length > 0 && (
                  <div className="pt-2 border-t border-[#1c2e4d] space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Submissions ({taskSubs.length})
                    </p>
                    {taskSubs.map((sub) => (
                      <div
                        key={sub.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3.5 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-white">
                            {sub.studentName} <span className="font-normal text-slate-400">· {sub.status}</span>
                          </p>
                          <p className="text-slate-300 mt-0.5 truncate max-w-xl">{sub.submissionNote || 'No notes provided'}</p>
                          {sub.feedback && (
                            <p className="text-emerald-300 mt-0.5">Feedback: {sub.feedback}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setReviewSub(sub);
                            setReviewScore(sub.score !== null ? String(sub.score) : '100');
                            setReviewFeedback(sub.feedback);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/40 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-semibold text-cyan-200 cursor-pointer"
                        >
                          <MessageSquare className="h-3 w-3" />
                          Review
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })
        )}
      </div>

      {/* Student submission modal */}
      {submitModalTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#22395f] bg-[#0b1424] p-6 space-y-4">
            <h3 className="text-lg font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
              Submit: {submitModalTask.title}
            </h3>
            <textarea
              rows={4}
              value={submissionNote}
              onChange={(e) => setSubmissionNote(e.target.value)}
              placeholder="Write your summary, findings, or verification notes…"
              className="w-full rounded-xl border border-[#1c2e4d] bg-[#080e1b] p-3 text-xs text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSubmitModalTask(null)}
                className="rounded-lg border border-[#1c2e4d] px-4 py-2 text-xs text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleStudentSubmit()}
                className="rounded-lg bg-cyan-400 px-4 py-2 text-xs font-semibold text-[#040812] cursor-pointer"
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Teacher review modal */}
      {reviewSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#22395f] bg-[#0b1424] p-6 space-y-4">
            <h3 className="text-lg font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
              Review {reviewSub.studentName}
            </h3>
            <p className="text-xs text-slate-300 rounded-xl border border-[#1c2e4d] bg-[#080e1b] p-3">
              {reviewSub.submissionNote || 'No note provided.'}
            </p>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Score</label>
              <input
                type="number"
                min={0}
                max={1000}
                value={reviewScore}
                onChange={(e) => setReviewScore(e.target.value)}
                className="w-full rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Feedback</label>
              <textarea
                rows={3}
                value={reviewFeedback}
                onChange={(e) => setReviewFeedback(e.target.value)}
                className="w-full rounded-xl border border-[#1c2e4d] bg-[#080e1b] p-3 text-xs text-white"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewSub(null)}
                className="rounded-lg border border-[#1c2e4d] px-4 py-2 text-xs text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleReviewSubmit()}
                className="rounded-lg bg-cyan-400 px-4 py-2 text-xs font-semibold text-[#040812] cursor-pointer"
              >
                Save Review
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
