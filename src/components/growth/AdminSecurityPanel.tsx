import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  fetchAdminSecurityLogs,
  fetchAdminSecuritySummary,
  fetchAdminUsers,
  setAdminUserRole,
  type AdminSecurityLogEntry,
  type AdminSecuritySummary,
  type AdminUserRow,
} from '../../utils/cloudProgress';

interface AdminSecurityPanelProps {
  currentAdminUserId: string;
}

type ManagedRole = 'learner' | 'moderator' | 'admin';

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatAuditMeta(meta: Record<string, unknown> | null | undefined): string {
  if (!meta || typeof meta !== 'object') return '—';
  const entries = Object.entries(meta)
    .filter(([, v]) => v !== null && v !== undefined && v !== '')
    .slice(0, 3)
    .map(([k, v]) => `${k}: ${String(v)}`);
  return entries.length > 0 ? entries.join(' · ') : '—';
}

function severityClass(severity: AdminSecurityLogEntry['severity']): string {
  if (severity === 'critical') return 'text-[#F87171]';
  if (severity === 'warning') return 'text-[#FBBF24]';
  return 'text-[#34D399]';
}

export function AdminSecurityPanel({ currentAdminUserId }: AdminSecurityPanelProps) {
  const [summary, setSummary] = useState<AdminSecuritySummary | null>(null);
  const [logs, setLogs] = useState<AdminSecurityLogEntry[]>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [migrationRequired, setMigrationRequired] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [pendingRole, setPendingRole] = useState<{
    userId: string;
    username: string;
    nextRole: ManagedRole;
  } | null>(null);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);
  const [roleFeedback, setRoleFeedback] = useState<{
    tone: 'emerald' | 'rose';
    message: string;
  } | null>(null);

  const loadPanelData = useCallback(async (searchQuery: string) => {
    setLoading(true);
    setError(null);
    setMigrationRequired(false);

    const [summaryRes, logsRes, usersRes] = await Promise.all([
      fetchAdminSecuritySummary(),
      fetchAdminSecurityLogs(40),
      fetchAdminUsers(searchQuery, 50),
    ]);

    if (
      summaryRes.migrationRequired ||
      logsRes.migrationRequired ||
      usersRes.migrationRequired
    ) {
      setMigrationRequired(true);
      setLoading(false);
      return;
    }

    const firstError = summaryRes.error || logsRes.error || usersRes.error;
    if (firstError && !summaryRes.ok && !logsRes.ok && !usersRes.ok) {
      setError(firstError);
      setLoading(false);
      return;
    }

    if (summaryRes.ok && summaryRes.data) setSummary(summaryRes.data);
    if (logsRes.ok && logsRes.data) setLogs(logsRes.data);
    if (usersRes.ok && usersRes.data) setUsers(usersRes.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadPanelData(activeSearch);
  }, [activeSearch, loadPanelData]);

  const handleSearchSubmit = (event: FormEvent) => {
    event.preventDefault();
    setActiveSearch(searchInput.trim());
  };

  const handleConfirmRoleChange = async () => {
    if (!pendingRole) return;
    setUpdatingUserId(pendingRole.userId);
    setRoleFeedback(null);

    const res = await setAdminUserRole(pendingRole.userId, pendingRole.nextRole);
    setUpdatingUserId(null);

    if (!res.ok) {
      setRoleFeedback({
        tone: 'rose',
        message: res.error ?? 'Role change failed. Verify admin permissions and try again.',
      });
      setPendingRole(null);
      return;
    }

    setUsers((prev) =>
      prev.map((row) =>
        row.id === pendingRole.userId ? { ...row, role: pendingRole.nextRole } : row,
      ),
    );
    setRoleFeedback({
      tone: 'emerald',
      message: `Updated @${pendingRole.username} to ${pendingRole.nextRole}. Logged in security audit trail.`,
    });
    setPendingRole(null);
    void loadPanelData(activeSearch);
  };

  return (
    <section
      aria-labelledby="admin-security-panel-title"
      className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-6 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#34D399]">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Verified Admin Controls</span>
          </div>
          <h2
            id="admin-security-panel-title"
            className="text-xl font-bold text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Security Monitoring &amp; Role Management
          </h2>
          <p className="text-xs text-[#A8A29E]">
            Server-side audit events, duplicate-XP protection telemetry, and audited role updates.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadPanelData(activeSearch)}
          disabled={loading}
          className="inline-flex min-h-[38px] items-center justify-center gap-2 rounded-xl border border-[#2E2E2E] bg-[#111111] px-3.5 text-xs font-medium text-[#F5F5F4] hover:border-[#34D399]/50 hover:text-white disabled:opacity-50 transition-colors cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Security</span>
        </button>
      </div>

      {migrationRequired ? (
        <div className="flex items-start gap-3 rounded-xl border -[#FBBF24]/35 bg-[#1A1A1A]/25 px-4 py-3.5 text-xs text-[#F5F5F4]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FBBF24]" />
          <div className="space-y-1">
            <p className="font-semibold -[#FBBF24]">
              Platform Integrity Migration Not Applied Yet
            </p>
            <p className="text-[#F5F5F4]/85 leading-relaxed">
              Run <code className="font-mono -[#FBBF24]">supabase/migrations/20261230_platform_integrity_and_security_audit.sql</code> in your Supabase SQL Editor to activate server-verified XP rewards, security audit logs, and audited role controls.
            </p>
          </div>
        </div>
      ) : error ? (
        <div className="flex items-center gap-2.5 rounded-xl border -[#F87171]/35 bg-[#1A1A1A]/25 px-4 py-3 text-xs text-[#F87171]">
          <ShieldAlert className="h-4 w-4 shrink-0 text-[#F87171]" />
          <span>{error}</span>
        </div>
      ) : (
        <>
          {/* Summary KPIs */}
          {summary && (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 tabular-nums">
              {[
                {
                  label: 'Suspicious (24h)',
                  value: summary.suspiciousAttempts24h,
                  accent: summary.suspiciousAttempts24h > 0 ? 'text-[#F87171]' : 'text-white',
                },
                {
                  label: 'Dup XP Blocked (24h)',
                  value: summary.duplicateRewardsBlocked24h,
                  accent: '-[#FBBF24]',
                },
                {
                  label: 'Rate Limits (24h)',
                  value: summary.rateLimitsTriggered24h,
                  accent: summary.rateLimitsTriggered24h > 0 ? 'text-[#FBBF24]' : 'text-white',
                },
                {
                  label: 'Invalid Flags (24h)',
                  value: summary.invalidChallengeAttempts24h,
                  accent: 'text-[#F5F5F4]',
                },
                {
                  label: 'Admin Actions (7d)',
                  value: summary.adminActions7d,
                  accent: 'text-[#34D399]',
                },
                {
                  label: 'Catalog Items',
                  value: summary.activeCatalogItems,
                  accent: 'text-[#34D399]',
                },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-xl border border-[#2E2E2E] bg-[#111111]/80 px-3.5 py-3"
                >
                  <p className="text-[11px] text-[#A8A29E] truncate">{kpi.label}</p>
                  <p
                    className={`mt-1 text-xl font-bold ${kpi.accent}`}
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {kpi.value}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* User Role Management */}
          <div className="rounded-xl border border-[#2E2E2E] bg-[#111111]/60 p-4 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-white">
                  Learner &amp; Role Management ({users.length})
                </h3>
              </div>
              <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#A8A29E]" />
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search username or name"
                    className="h-9 w-48 sm:w-56 rounded-lg border border-[#2E2E2E] bg-[#1A1A1A] pl-8 pr-3 text-xs text-white placeholder:text-[#A8A29E] focus:border-[#34D399] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="h-9 rounded-lg bg-[#34D399]/20 px-3 text-xs font-semibold text-[#34D399] hover:bg-[#34D399]/30 transition-colors cursor-pointer"
                >
                  Search
                </button>
              </form>
            </div>

            {roleFeedback && (
              <div
                role="status"
                className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                  roleFeedback.tone === 'emerald'
                    ? '-[#34D399]/35 bg-[#1A1A1A]/25 text-[#34D399]'
                    : '-[#F87171]/35 bg-[#1A1A1A]/25 text-[#F87171]'
                }`}
              >
                {roleFeedback.tone === 'emerald' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                )}
                <span>{roleFeedback.message}</span>
              </div>
            )}

            {pendingRole && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border -[#FBBF24]/40 bg-[#1A1A1A]/25 px-4 py-3 text-xs text-[#F5F5F4]">
                <span>
                  Confirm changing <strong className="text-white">@{pendingRole.username}</strong> to{' '}
                  <strong className="uppercase -[#FBBF24]">{pendingRole.nextRole}</strong>? This action is recorded in the audit log.
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPendingRole(null)}
                    disabled={updatingUserId === pendingRole.userId}
                    className="rounded-lg border border-[#404040] px-3 py-1.5 text-xs text-[#F5F5F4] hover:bg-[#1A1A1A] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleConfirmRoleChange()}
                    disabled={updatingUserId === pendingRole.userId}
                    className="rounded-lg -[#FBBF24] px-3 py-1.5 text-xs font-semibold text-slate-950 hover:-[#FBBF24] disabled:opacity-60 cursor-pointer"
                  >
                    {updatingUserId === pendingRole.userId ? 'Saving…' : 'Confirm Role'}
                  </button>
                </div>
              </div>
            )}

            {users.length === 0 ? (
              <p className="text-xs text-[#A8A29E]">
                {loading ? 'Loading learner accounts…' : 'No matching learner profiles found.'}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs tabular-nums">
                  <thead className="border-b border-[#2E2E2E] text-[#A8A29E]">
                    <tr>
                      <th className="py-2 pr-3 font-medium">User</th>
                      <th className="py-2 px-3 font-medium">Track</th>
                      <th className="py-2 px-3 font-medium text-right">XP</th>
                      <th className="py-2 px-3 font-medium text-right">Streak</th>
                      <th className="py-2 pl-3 font-medium text-right">Role</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2E2E2E]/60">
                    {users.map((row) => {
                      const isSelf = row.id === currentAdminUserId;
                      const safeRole: ManagedRole =
                        row.role === 'admin' || row.role === 'moderator' ? row.role : 'learner';
                      return (
                        <tr key={row.id}>
                          <td className="py-2.5 pr-3">
                            <p className="font-medium text-white truncate max-w-[180px]">
                              {row.displayName || row.username}
                            </p>
                            <p className="text-[11px] font-mono text-[#A8A29E]">
                              @{row.username}
                              {isSelf ? ' (you)' : ''}
                            </p>
                          </td>
                          <td className="py-2.5 px-3 text-[#A8A29E] whitespace-nowrap">
                            {row.focusTrack}
                          </td>
                          <td className="py-2.5 px-3 text-right font-semibold text-[#34D399]">
                            {row.totalXp.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 text-right text-[#A8A29E]">
                            {row.streakDays}d
                          </td>
                          <td className="py-2.5 pl-3 text-right">
                            <select
                              aria-label={`Role for ${row.username}`}
                              value={safeRole}
                              disabled={isSelf || updatingUserId === row.id}
                              onChange={(e) => {
                                const nextRole = e.target.value as ManagedRole;
                                if (nextRole === safeRole) return;
                                setPendingRole({
                                  userId: row.id,
                                  username: row.username,
                                  nextRole,
                                });
                              }}
                              className="rounded-lg border border-[#2E2E2E] bg-[#1A1A1A] px-2.5 py-1 text-xs text-[#F5F5F4] disabled:opacity-50 focus:border-[#34D399] focus:outline-none cursor-pointer disabled:cursor-not-allowed"
                            >
                              <option value="learner">learner</option>
                              <option value="moderator">moderator</option>
                              <option value="admin">admin</option>
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Security Audit Log */}
          <div className="rounded-xl border border-[#2E2E2E] bg-[#111111]/60 p-4 space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Security Audit Log ({logs.length})
              </h3>
              <p className="text-[11px] text-[#A8A29E]">
                Append-only log. Secrets, passwords, tokens, raw emails, and answers are never recorded.
              </p>
            </div>

            {logs.length === 0 ? (
              <p className="text-xs text-[#A8A29E]">
                {loading ? 'Loading security events…' : 'No security events recorded yet.'}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#2E2E2E] text-[#A8A29E]">
                    <tr>
                      <th className="py-2 pr-3 font-medium">Event</th>
                      <th className="py-2 px-3 font-medium">Level</th>
                      <th className="py-2 px-3 font-medium">Actor</th>
                      <th className="py-2 px-3 font-medium">Context</th>
                      <th className="py-2 pl-3 font-medium text-right">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2E2E2E]/60">
                    {logs.map((entry) => (
                      <tr key={entry.id}>
                        <td className="py-2 pr-3 font-mono text-[#34D399] whitespace-nowrap">
                          {entry.eventType}
                        </td>
                        <td className={`py-2 px-3 font-medium whitespace-nowrap ${severityClass(entry.severity)}`}>
                          {entry.severity}
                        </td>
                        <td className="py-2 px-3 text-[#F5F5F4] whitespace-nowrap">
                          @{entry.actorUsername}
                        </td>
                        <td className="py-2 px-3 text-[#A8A29E] max-w-[260px] truncate">
                          {formatAuditMeta(entry.meta)}
                        </td>
                        <td className="py-2 pl-3 text-right text-[#A8A29E] tabular-nums whitespace-nowrap">
                          {formatTimestamp(entry.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
