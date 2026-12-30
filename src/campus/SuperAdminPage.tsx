import { type FormEvent, useEffect, useState } from 'react';
import {
  Ban,
  Building2,
  CheckCircle2,
  Clock,
  GraduationCap,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CAMPUS_PLANS, STATUS_BADGE_STYLES, isSafeHttpUrl } from './constants';
import {
  fetchSuperAdminOverview,
  superAdminReviewInstitution,
  superAdminUpdateInstitutionPlan,
  superAdminUpdatePlatformSettings,
} from './campusService';
import type {
  CampusPlanId,
  CampusPlatformSettings,
  SuperAdminInstitutionRow,
  SuperAdminOverview,
  VerificationStatus,
} from './types';

interface SuperAdminPageProps {
  isSuperAdmin: boolean;
  actorUserId: string;
  initialSettings: CampusPlatformSettings;
  onSettingsUpdated: () => Promise<void>;
}

export function SuperAdminPage({
  isSuperAdmin,
  actorUserId,
  initialSettings,
  onSettingsUpdated,
}: SuperAdminPageProps) {
  const [overview, setOverview] = useState<SuperAdminOverview | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | VerificationStatus>('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [reasonTarget, setReasonTarget] = useState<{
    inst: SuperAdminInstitutionRow;
    decision: 'rejected' | 'suspended';
  } | null>(null);
  const [reasonText, setReasonText] = useState('');

  const [settings, setSettings] = useState<CampusPlatformSettings>(initialSettings);
  const [savingSettings, setSavingSettings] = useState(false);

  const load = async () => {
    if (!isSuperAdmin) return;
    setLoading(true);
    setError(null);
    const res = await fetchSuperAdminOverview();
    if (!res.ok) setError(res.error ?? 'Failed to load super admin overview.');
    else setOverview(res.data ?? null);
    setLoading(false);
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSuperAdmin]);

  if (!isSuperAdmin) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-rose-500/35 bg-[#0b1424] p-8 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-400/40 bg-rose-500/10 text-rose-300">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-xl font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
          Super Admin Access Required
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-slate-400">
          This route is strictly restricted to accounts verified server-side with the{' '}
          <code className="text-cyan-300">admin</code> or <code className="text-cyan-300">super_admin</code>{' '}
          role in Supabase.
        </p>
      </div>
    );
  }

  const handleDecision = async (
    instId: string,
    decision: VerificationStatus,
    reason?: string,
  ) => {
    setFeedback(null);
    const res = await superAdminReviewInstitution(instId, decision, reason);
    if (!res.ok) {
      setError(res.error ?? 'Failed to update institution status.');
      return;
    }
    setReasonTarget(null);
    setReasonText('');
    setFeedback(`Institution status updated to ${decision}.`);
    await load();
    await onSettingsUpdated();
  };

  const handlePlanChange = async (instId: string, planId: CampusPlanId) => {
    const res = await superAdminUpdateInstitutionPlan(instId, planId);
    if (!res.ok) {
      setError(res.error ?? 'Could not change institution plan.');
      return;
    }
    setFeedback(`Plan updated to ${planId}.`);
    await load();
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setFeedback(null);
    const res = await superAdminUpdatePlatformSettings(settings, actorUserId);
    setSavingSettings(false);
    if (!res.ok) {
      setError(res.error ?? 'Could not save platform settings.');
      return;
    }
    setFeedback('Platform settings updated.');
    await onSettingsUpdated();
  };

  const s = overview?.summary;
  const rows = (overview?.institutions ?? []).filter(
    (inst) => statusFilter === 'all' || inst.verificationStatus === statusFilter,
  );

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-amber-300">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Platform Administration</span>
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
            Super Admin Console
          </h1>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-[#1c2e4d] bg-[#0b1424] px-3.5 py-2 text-xs font-medium text-slate-200 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {error}
        </p>
      )}
      {feedback && (
        <p role="status" className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
          {feedback}
        </p>
      )}

      {/* KPIs */}
      <dl className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        {[
          { label: 'Total Institutions', val: s?.totalInstitutions ?? 0, icon: Building2, color: 'text-cyan-300' },
          { label: 'Pending Review', val: s?.pendingApplications ?? 0, icon: Clock, color: 'text-amber-300' },
          { label: 'Approved / Suspended', val: `${s?.approvedInstitutions ?? 0} / ${s?.suspendedInstitutions ?? 0}`, icon: CheckCircle2, color: 'text-emerald-300' },
          { label: 'Students / Teachers', val: `${s?.totalStudents ?? 0} / ${s?.totalTeachers ?? 0}`, icon: GraduationCap, color: 'text-sky-300' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5">
              <dt className="flex items-center justify-between text-xs text-slate-400">
                <span>{card.label}</span>
                <Icon className={`h-4 w-4 ${card.color}`} aria-hidden="true" />
              </dt>
              <dd className="mt-2 text-2xl sm:text-3xl font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
                {card.val}
              </dd>
            </div>
          );
        })}
      </dl>

      {/* Growth Chart */}
      <section className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5">
        <h2 className="text-sm font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
          Institutional Growth Trend (Last 6 Months)
        </h2>
        <p className="text-xs text-slate-400">
          Platform institutional learning activity (30d):{' '}
          <strong className="text-cyan-300">{s?.platformLearningEvents30d ?? 0}</strong> completions
        </p>
        <div className="mt-4 h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={overview?.growthSeries ?? []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1c2e4d" />
              <XAxis dataKey="month" stroke="#64748b" fontSize={11} />
              <YAxis stroke="#64748b" fontSize={11} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#080e1b',
                  borderColor: '#1c2e4d',
                  borderRadius: 12,
                  fontSize: 12,
                }}
              />
              <Bar dataKey="applications" name="Applications" fill="#3b82f6" radius={[6, 6, 0, 0]} />
              <Bar dataKey="approved" name="Approved" fill="#10b981" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Institution Queue & Management */}
      <section className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
            <Users className="h-4 w-4 text-cyan-300" aria-hidden="true" />
            <span>Registered Institutions ({rows.length})</span>
          </h2>
          <div className="flex flex-wrap gap-1.5 text-xs">
            {(['all', 'pending', 'approved', 'rejected', 'suspended'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-lg border px-2.5 py-1 capitalize cursor-pointer ${
                  statusFilter === status
                    ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200'
                    : 'border-[#1c2e4d] bg-[#080e1b] text-slate-400 hover:text-white'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {rows.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">No institutions match this status filter.</p>
          ) : (
            rows.map((inst) => (
              <article
                key={inst.id}
                className="rounded-2xl border border-[#1c2e4d] bg-[#080e1b] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    {isSafeHttpUrl(inst.logoUrl) ? (
                      <img
                        src={inst.logoUrl ?? ''}
                        alt=""
                        className="h-10 w-10 rounded-xl border border-[#1c2e4d] object-cover shrink-0"
                      />
                    ) : (
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-500/10 text-cyan-300">
                        <Building2 className="h-4 w-4" aria-hidden="true" />
                      </span>
                    )}
                    <div>
                      <h3 className="text-sm font-bold text-white">{inst.name}</h3>
                      <p className="text-[11px] text-slate-400">
                        {inst.institutionType} · {inst.city}, {inst.country} · {inst.officialEmail}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-300">
                        Admin: {inst.adminFullName} ({inst.adminEmail}) ·{' '}
                        <span className="tabular-nums">
                          {inst.studentsCount} students · {inst.teachersCount} teachers · {inst.classesCount} classes
                        </span>
                      </p>
                      {inst.rejectionReason && (
                        <p className="mt-1 text-[11px] text-rose-300">
                          Note: {inst.rejectionReason}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${STATUS_BADGE_STYLES[inst.verificationStatus].className}`}>
                    {STATUS_BADGE_STYLES[inst.verificationStatus].label}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1c2e4d] pt-3">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-400">Plan:</span>
                    <select
                      value={inst.planId}
                      onChange={(e) => void handlePlanChange(inst.id, e.target.value as CampusPlanId)}
                      className="rounded-lg border border-[#1c2e4d] bg-[#0b1424] px-2.5 py-1 text-xs text-white"
                    >
                      {CAMPUS_PLANS.map((p) => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {inst.verificationStatus !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => void handleDecision(inst.id, 'approved')}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 border border-emerald-400/45 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/30 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                      </button>
                    )}
                    {inst.verificationStatus === 'pending' && (
                      <button
                        type="button"
                        onClick={() => {
                          setReasonTarget({ inst, decision: 'rejected' });
                          setReasonText('');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-500/15 border border-rose-400/45 px-3 py-1.5 text-xs font-semibold text-rose-200 cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    )}
                    {inst.verificationStatus === 'approved' && (
                      <button
                        type="button"
                        onClick={() => {
                          setReasonTarget({ inst, decision: 'suspended' });
                          setReasonText('');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-orange-500/15 border border-orange-400/45 px-3 py-1.5 text-xs font-semibold text-orange-200 cursor-pointer"
                      >
                        <Ban className="h-3.5 w-3.5" /> Suspend
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      {/* Platform Settings */}
      <section className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5">
        <h2 className="text-sm font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
          Platform Campus Settings
        </h2>
        <form onSubmit={(e) => void handleSaveSettings(e)} className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <label className="flex items-center gap-2.5 rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-4 py-3 text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.registrationsOpen}
              onChange={(e) => setSettings((s) => ({ ...s, registrationsOpen: e.target.checked }))}
              className="accent-cyan-400"
            />
            <span>Allow new institution applications</span>
          </label>
          <label className="flex items-center gap-2.5 rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-4 py-3 text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.requireManualVerification}
              onChange={(e) =>
                setSettings((s) => ({ ...s, requireManualVerification: e.target.checked }))
              }
              className="accent-cyan-400"
            />
            <span>Require manual verification before activation</span>
          </label>
          <div>
            <label className="block text-slate-400 mb-1">Default Plan on Approval</label>
            <select
              value={settings.defaultPlanId}
              onChange={(e) => setSettings((s) => ({ ...s, defaultPlanId: e.target.value as CampusPlanId }))}
              className="w-full rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-white"
            >
              {CAMPUS_PLANS.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Campus Support Email</label>
            <input
              type="email"
              value={settings.supportEmail}
              onChange={(e) => setSettings((s) => ({ ...s, supportEmail: e.target.value }))}
              className="w-full rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-white"
            />
          </div>
          <div className="md:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={savingSettings}
              className="rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-2 text-xs font-semibold text-[#040812] cursor-pointer"
            >
              {savingSettings ? 'Saving…' : 'Save Platform Settings'}
            </button>
          </div>
        </form>
      </section>

      {/* Reject / Suspend Reason Modal */}
      {reasonTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#22395f] bg-[#0b1424] p-6 space-y-4">
            <h3 className="text-lg font-bold text-white capitalize" style={{ fontFamily: 'var(--font-display)' }}>
              {reasonTarget.decision === 'rejected' ? 'Reject Application' : 'Suspend Institution'}
            </h3>
            <p className="text-xs text-slate-300">{reasonTarget.inst.name}</p>
            <textarea
              rows={3}
              value={reasonText}
              onChange={(e) => setReasonText(e.target.value)}
              placeholder="Provide a clear reason visible to the institution administrator…"
              className="w-full rounded-xl border border-[#1c2e4d] bg-[#080e1b] p-3 text-xs text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReasonTarget(null)}
                className="rounded-lg border border-[#1c2e4d] px-4 py-2 text-xs text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleDecision(reasonTarget.inst.id, reasonTarget.decision, reasonText)}
                className="rounded-lg bg-rose-500 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
