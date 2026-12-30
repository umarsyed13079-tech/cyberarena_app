import { type FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Search,
  Trash2,
  Upload,
  UserPlus,
} from 'lucide-react';
import { downloadCsv, parseCsvLines } from './constants';
import {
  assignMemberToClass,
  createInvitation,
  fetchCampusClasses,
  fetchCampusMembers,
  fetchDepartments,
  fetchInvitations,
  revokeInvitation,
  updateCampusMember,
} from './campusService';
import type {
  CampusClassRecord,
  CampusInvitationRecord,
  CampusMemberRecord,
  CampusMembership,
  DepartmentRecord,
} from './types';

interface CampusPeoplePageProps {
  mode: 'student' | 'teacher';
  membership: CampusMembership;
  actorUserId: string;
}

export function CampusPeoplePage({ mode, membership, actorUserId }: CampusPeoplePageProps) {
  const isApproved = membership.institution.verificationStatus === 'approved';
  const isAdmin = membership.role === 'college_admin';
  const label = mode === 'student' ? 'Student' : 'Teacher';

  const [members, setMembers] = useState<CampusMemberRecord[]>([]);
  const [invites, setInvites] = useState<CampusInvitationRecord[]>([]);
  const [departments, setDepartments] = useState<DepartmentRecord[]>([]);
  const [classes, setClasses] = useState<CampusClassRecord[]>([]);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [studentCode, setStudentCode] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [classId, setClassId] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [selectedMember, setSelectedMember] = useState<CampusMemberRecord | null>(null);
  const [csvFeedback, setCsvFeedback] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const loadAll = async () => {
    if (!isApproved) return;
    const [mRes, dRes, cRes, iRes] = await Promise.all([
      fetchCampusMembers(membership.institutionId),
      fetchDepartments(membership.institutionId),
      fetchCampusClasses(membership.institutionId),
      isAdmin ? fetchInvitations(membership.institutionId) : Promise.resolve({ ok: true, data: [] }),
    ]);
    if (mRes.ok) setMembers((mRes.data ?? []).filter((m) => m.role === mode));
    if (dRes.ok) setDepartments(dRes.data ?? []);
    if (cRes.ok) setClasses(cRes.data ?? []);
    if (iRes.ok) setInvites((iRes.data ?? []).filter((i) => i.role === mode));
  };

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [membership.institutionId, mode, isApproved]);

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (deptFilter !== 'all' && m.departmentId !== deptFilter) return false;
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.displayName.toLowerCase().includes(q) ||
        m.username.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        (m.studentCode ?? '').toLowerCase().includes(q)
      );
    });
  }, [members, search, deptFilter, statusFilter]);

  const deptNameById = useMemo(
    () => new Map(departments.map((d) => [d.id, d.name])),
    [departments],
  );

  const handleInviteSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setBusy(true);
    const res = await createInvitation(
      membership.institutionId,
      {
        email,
        fullName,
        role: mode,
        departmentId: departmentId || null,
        classId: classId || null,
        studentCode: mode === 'student' ? studentCode : undefined,
      },
      actorUserId,
    );
    setBusy(false);
    if (!res.ok) {
      setMessage({ ok: false, text: res.error ?? 'Failed to create invitation.' });
      return;
    }
    setEmail('');
    setFullName('');
    setStudentCode('');
    setMessage({
      ok: true,
      text: `Invitation generated: ${res.data?.inviteCode}. Share this code so the ${label.toLowerCase()} can join with their Supabase Auth account.`,
    });
    await loadAll();
  };

  const handleCsvUpload = async (file: File | null) => {
    if (!file) return;
    setCsvFeedback(null);
    if (file.size > 1024 * 1024) {
      setCsvFeedback('CSV file must be smaller than 1 MB.');
      return;
    }
    const text = await file.text();
    const rows = parseCsvLines(text);
    if (rows.length < 2) {
      setCsvFeedback('CSV must include a header row and at least one student row (email,full_name,student_code).');
      return;
    }

    const header = rows[0].map((h) => h.toLowerCase().trim());
    const emailIdx = header.indexOf('email');
    const nameIdx = header.indexOf('full_name') >= 0 ? header.indexOf('full_name') : header.indexOf('name');
    const codeIdx = header.indexOf('student_code');
    if (emailIdx < 0) {
      setCsvFeedback('Missing required "email" column in CSV header.');
      return;
    }

    const seenEmails = new Set(invites.filter((i) => i.status === 'pending').map((i) => i.email.toLowerCase()));
    let created = 0;
    let skipped = 0;
    for (let i = 1; i < Math.min(rows.length, 201); i += 1) {
      const r = rows[i];
      const rowEmail = (r[emailIdx] ?? '').toLowerCase().trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(rowEmail) || seenEmails.has(rowEmail)) {
        skipped += 1;
        continue;
      }
      seenEmails.add(rowEmail);
      const res = await createInvitation(
        membership.institutionId,
        {
          email: rowEmail,
          fullName: nameIdx >= 0 ? (r[nameIdx] ?? '') : '',
          role: mode,
          departmentId: departmentId || null,
          classId: classId || null,
          studentCode: codeIdx >= 0 ? (r[codeIdx] ?? '') : undefined,
        },
        actorUserId,
      );
      if (res.ok) created += 1;
      else skipped += 1;
    }

    setCsvFeedback(`Imported ${created} invitation${created === 1 ? '' : 's'} (${skipped} duplicate or invalid rows skipped).`);
    await loadAll();
  };

  const handleToggleStatus = async (member: CampusMemberRecord) => {
    const next = member.status === 'active' ? 'inactive' : 'active';
    const res = await updateCampusMember(member.id, { status: next });
    if (res.ok) {
      setMembers((prev) => prev.map((m) => (m.id === member.id ? { ...m, status: next } : m)));
      if (selectedMember?.id === member.id) setSelectedMember({ ...member, status: next });
    }
  };

  const handleExportCsv = () => {
    downloadCsv(
      `cyberarena-${mode}s-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Name', 'Username', 'Email', 'Department', 'Student Code', 'Status', 'Total XP', 'Streak Days'],
      filteredMembers.map((m) => [
        m.displayName,
        m.username,
        m.email,
        m.departmentId ? (deptNameById.get(m.departmentId) ?? '') : 'Unassigned',
        m.studentCode ?? '',
        m.status,
        m.totalXp,
        m.streakDays,
      ]),
    );
  };

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode(null), 1600);
    } catch {
      setCopiedCode(null);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-cyan-300">
            {membership.institution.name}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
            {label} Management
          </h1>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-xl border border-[#1c2e4d] bg-[#0b1424] px-4 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-400/50 hover:text-white cursor-pointer"
        >
          <Download className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
          <span>Export CSV Report</span>
        </button>
      </div>

      {/* Invite & Bulk CSV Import (Admin only) */}
      {isAdmin && (
        <section className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
              <UserPlus className="h-4 w-4 text-cyan-300" aria-hidden="true" />
              <span>Invite {label}s (Unique Code · Real Supabase Auth)</span>
            </h2>
            {mode === 'student' && (
              <label className="inline-flex items-center gap-2 rounded-lg border border-cyan-400/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:text-white cursor-pointer">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Bulk Import CSV</span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={(e) => {
                    void handleCsvUpload(e.target.files?.[0] ?? null);
                    e.target.value = '';
                  }}
                />
              </label>
            )}
          </div>

          <form onSubmit={(e) => void handleInviteSubmit(e)} className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={`${mode}@college.edu`}
              className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
            />
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Full name"
              className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
            />
            <select
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
            >
              <option value="">No department</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
            >
              <option value="">No class assigned</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.section})</option>
              ))}
            </select>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-2 text-xs font-semibold text-[#040812] disabled:opacity-60 cursor-pointer"
            >
              {busy ? 'Creating…' : 'Generate Invite'}
            </button>
          </form>

          {mode === 'student' && (
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
              <span>Optional Student ID:</span>
              <input
                value={studentCode}
                onChange={(e) => setStudentCode(e.target.value)}
                placeholder="CS-2026-001"
                className="rounded-lg border border-[#1c2e4d] bg-[#080e1b] px-2.5 py-1 text-xs text-white focus:border-cyan-400 focus:outline-none"
              />
              <span>CSV columns: <code className="text-cyan-300">email,full_name,student_code</code></span>
            </div>
          )}

          {message && (
            <p role="status" className={`text-xs ${message.ok ? 'text-emerald-300' : 'text-rose-300'}`}>
              {message.text}
            </p>
          )}
          {csvFeedback && <p className="text-xs text-cyan-200">{csvFeedback}</p>}
        </section>
      )}

      {/* Search & Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" aria-hidden="true" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${mode}s by name, username, email, or code…`}
            className="w-full rounded-xl border border-[#1c2e4d] bg-[#0b1424] py-2.5 pl-9 pr-3 text-xs text-white focus:border-cyan-400 focus:outline-none"
          />
        </div>
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="rounded-xl border border-[#1c2e4d] bg-[#0b1424] px-3 py-2 text-xs text-white"
        >
          <option value="all">All departments</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
          className="rounded-xl border border-[#1c2e4d] bg-[#0b1424] px-3 py-2 text-xs text-white"
        >
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {/* Roster Table */}
      <section className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead className="border-b border-[#1c2e4d] bg-[#080e1b]/80 text-slate-400">
              <tr>
                <th className="px-4 py-3">{label}</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Classes</th>
                <th className="px-4 py-3">XP / Streak</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#15243e] tabular-nums">
              {filteredMembers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    No {mode}s match the current filters.
                  </td>
                </tr>
              ) : (
                filteredMembers.map((m) => (
                  <tr key={m.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-white">{m.displayName}</p>
                      <p className="text-[11px] text-slate-400">
                        @{m.username} {m.studentCode ? `· ${m.studentCode}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-300">
                      {m.departmentId ? (deptNameById.get(m.departmentId) ?? '—') : 'Unassigned'}
                    </td>
                    <td className="px-4 py-3 text-slate-300">{m.classIds.length}</td>
                    <td className="px-4 py-3 text-cyan-300 font-semibold">
                      {m.totalXp.toLocaleString()} XP <span className="text-slate-400 font-normal">· {m.streakDays}d</span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                          m.status === 'active'
                            ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200'
                            : 'border-slate-500/40 bg-slate-500/10 text-slate-300'
                        }`}
                      >
                        {m.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => setSelectedMember(m)}
                        className="rounded-lg border border-[#1c2e4d] bg-[#080e1b] px-2.5 py-1 text-[11px] text-cyan-200 hover:border-cyan-400/50 cursor-pointer"
                      >
                        Profile
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => void handleToggleStatus(m)}
                          className="rounded-lg border border-[#1c2e4d] bg-[#080e1b] px-2.5 py-1 text-[11px] text-slate-200 hover:border-amber-400/50 cursor-pointer"
                        >
                          {m.status === 'active' ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Pending Invitations */}
      {isAdmin && invites.length > 0 && (
        <section className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5">
          <h2 className="text-sm font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
            Invitation Codes ({invites.length})
          </h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead className="border-b border-[#1c2e4d] text-slate-400">
                <tr>
                  <th className="py-2 pr-3">Email</th>
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Invite Code</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#15243e]">
                {invites.map((inv) => (
                  <tr key={inv.id}>
                    <td className="py-2.5 pr-3 text-slate-200">{inv.email}</td>
                    <td className="py-2.5 pr-3 text-slate-400">{inv.fullName || '—'}</td>
                    <td className="py-2.5 pr-3">
                      <code className="text-cyan-300 font-semibold" style={{ fontFamily: 'var(--font-mono)' }}>
                        {inv.inviteCode}
                      </code>
                    </td>
                    <td className="py-2.5 pr-3 capitalize text-slate-300">{inv.status}</td>
                    <td className="py-2.5 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => void handleCopy(inv.inviteCode)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#1c2e4d] bg-[#080e1b] px-2 py-1 text-[11px] text-slate-200 hover:border-cyan-400/50 cursor-pointer"
                      >
                        {copiedCode === inv.inviteCode ? (
                          <Check className="h-3 w-3 text-emerald-300" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        {copiedCode === inv.inviteCode ? 'Copied' : 'Copy'}
                      </button>
                      {inv.status === 'pending' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await revokeInvitation(inv.id);
                            await loadAll();
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2 py-1 text-[11px] text-rose-200 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                          Revoke
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Individual Profile / Class Assign Modal */}
      {selectedMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#22395f] bg-[#0b1424] p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
                  {selectedMember.displayName}
                </h3>
                <p className="text-xs text-slate-400">
                  @{selectedMember.username} · {selectedMember.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                className="text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
              <div className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] p-3">
                <span className="text-slate-400">Total XP</span>
                <p className="mt-0.5 text-lg font-bold text-cyan-300">{selectedMember.totalXp.toLocaleString()}</p>
              </div>
              <div className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] p-3">
                <span className="text-slate-400">Streak</span>
                <p className="mt-0.5 text-lg font-bold text-white">{selectedMember.streakDays} days</p>
              </div>
            </div>

            {isAdmin && classes.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Assign to Class
                </label>
                <div className="flex gap-2">
                  <select
                    id="assign-class-select"
                    defaultValue=""
                    onChange={async (e) => {
                      const val = e.target.value;
                      if (!val) return;
                      await assignMemberToClass(membership.institutionId, val, selectedMember.userId, mode);
                      e.target.value = '';
                      await loadAll();
                    }}
                    className="flex-1 rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white"
                  >
                    <option value="">Select class to add…</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>{c.name} ({c.section})</option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
