import { useMemo, useState } from 'react';
import { Activity, AlertTriangle, BarChart3, Lock, ShieldCheck, Users } from 'lucide-react';
import type { GrowthEvent } from '../../hooks/useGrowthState';

interface GrowthAnalyticsPageProps {
  localAccountsCount: number;
  events: GrowthEvent[];
  postsCount: number;
  teamsCount: number;
  reportsOpenCount: number;
  referralsCount: number;
  proWaitlistSaved: boolean;
}

export function GrowthAnalyticsPage({
  localAccountsCount,
  events,
  postsCount,
  teamsCount,
  reportsOpenCount,
  referralsCount,
  proWaitlistSaved,
}: GrowthAnalyticsPageProps) {
  const [adminConfirmed, setAdminConfirmed] = useState(false);

  const counts = useMemo(() => {
    const byType = new Map<GrowthEvent['type'], number>();
    for (const evt of events) {
      byType.set(evt.type, (byType.get(evt.type) ?? 0) + 1);
    }
    return {
      visits: byType.get('visit') ?? 0,
      registrations: byType.get('registration') ?? 0,
      onboarding: byType.get('onboarding_completed') ?? 0,
      firstLesson: byType.get('first_lesson') ?? 0,
      firstLab: byType.get('first_lab') ?? 0,
      dailyChallenges: byType.get('daily_challenge') ?? 0,
      referrals: byType.get('referral_converted') ?? 0,
    };
  }, [events]);

  const funnelRows = [
    { label: 'Session Visits', value: counts.visits, color: 'bg-cyan-400' },
    { label: 'Local Accounts Created', value: Math.max(localAccountsCount, counts.registrations), color: 'bg-sky-400' },
    { label: 'Onboarding Completed', value: counts.onboarding, color: 'bg-blue-400' },
    { label: 'First Lesson Completed', value: counts.firstLesson, color: 'bg-indigo-400' },
    { label: 'First Lab Completed', value: counts.firstLab, color: 'bg-purple-400' },
    { label: 'Daily Challenge Claims', value: counts.dailyChallenges, color: 'bg-emerald-400' },
  ];
  const maxFunnel = Math.max(1, ...funnelRows.map((r) => r.value));

  if (!adminConfirmed) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-[#060b16] text-slate-100 flex items-center justify-center px-5 py-16">
        <div className="max-w-md w-full rounded-3xl border border-cyan-500/30 bg-[#0b1424] p-8 text-center space-y-4">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/40 bg-amber-500/15 text-amber-300">
            <Lock className="h-6 w-6" />
          </span>
          <h1
            className="text-2xl font-bold text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Admin Growth Analytics
          </h1>
          <p className="text-xs leading-relaxed text-slate-300">
            This dashboard displays <strong>real local browser funnel events only</strong> — no
            synthetic traffic or mock revenue. Because no backend auth server is connected yet,
            this gate is a local preview confirmation rather than server-enforced RBAC.
          </p>
          <button
            type="button"
            onClick={() => setAdminConfirmed(true)}
            className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 text-sm font-bold text-[#040812] hover:brightness-110 transition-all cursor-pointer"
          >
            Enter Local Admin View
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#060b16] text-slate-100 pb-20">
      <section className="border-b border-cyan-500/15 bg-gradient-to-b from-[#0b162c] to-[#060b16]">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">
              Admin Only · Local Browser Data
            </p>
            <h1
              className="mt-1.5 text-3xl font-bold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Growth Analytics Dashboard
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Grounded strictly in events stored on this browser. Zero fabricated numbers.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            Server analytics not connected
          </span>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 sm:px-8 pt-8 space-y-6">
        {/* Real Local Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
          {[
            { label: 'Local Accounts', value: String(localAccountsCount), icon: Users, note: 'Real local profiles' },
            { label: 'Community Posts', value: String(postsCount), icon: Activity, note: `${teamsCount} teams · ${reportsOpenCount} open reports` },
            { label: 'Referrals Converted', value: String(referralsCount), icon: ShieldCheck, note: 'Local ?ref= signups' },
            { label: 'Pro Waitlist Flag', value: proWaitlistSaved ? 'Opted In' : '0 (This Browser)', icon: BarChart3, note: 'Billing not connected' },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.label} className="rounded-2xl border border-[#1d3356] bg-[#0b1424] p-5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>{card.label}</span>
                  <Icon className="h-4 w-4 text-cyan-300" />
                </div>
                <p className="mt-2 text-2xl font-bold text-white">{card.value}</p>
                <p className="mt-1 text-[11px] text-slate-500">{card.note}</p>
              </div>
            );
          })}
        </div>

        {/* Funnel Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-3xl border border-[#1d3356] bg-[#0b1424] p-6">
            <h2
              className="text-lg font-bold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Real Local Acquisition Funnel
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Populates live as you test Registration → Onboarding → Lesson → Lab → Daily Challenge.
            </p>
            <div className="mt-6 space-y-4 tabular-nums">
              {funnelRows.map((row) => (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-200 font-medium">{row.label}</span>
                    <span className="font-bold text-white">{row.value}</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#13223b] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${row.color}`}
                      style={{ width: `${row.value > 0 ? Math.max(8, (row.value / maxFunnel) * 100) : 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-3xl border border-[#1d3356] bg-[#0b1424] p-6 space-y-4">
            <h2
              className="text-lg font-bold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Metrics Requiring Backend
            </h2>
            <p className="text-xs text-slate-400">
              Connect Supabase + server analytics to populate cross-user production metrics:
            </p>
            <ul className="space-y-2.5 text-xs">
              {[
                'Global Total Visitors & SEO Traffic',
                'Cross-Device D1 / D7 / D30 Retention',
                'Monthly Recurring Revenue (MRR) & Upgrades',
                'Server-Verified Referral Fraud Filtering',
              ].map((item) => (
                <li
                  key={item}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#060b16] px-3.5 py-2.5 text-slate-300"
                >
                  <span>{item}</span>
                  <span className="text-[10px] font-semibold text-amber-300 whitespace-nowrap">
                    Not Connected
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Recent Local Events Log */}
        <div className="rounded-3xl border border-[#1d3356] bg-[#0b1424] p-6">
          <h2
            className="text-lg font-bold text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Recent Recorded Events ({events.length})
          </h2>
          {events.length === 0 ? (
            <p className="mt-3 text-xs text-slate-400">No events logged yet.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#1d3356] text-slate-400">
                  <tr>
                    <th className="py-2 pr-4 font-medium">Event</th>
                    <th className="py-2 px-4 font-medium">Actor</th>
                    <th className="py-2 px-4 font-medium">Detail</th>
                    <th className="py-2 pl-4 font-medium text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1d3356]/70">
                  {events.slice(0, 12).map((evt) => (
                    <tr key={evt.id}>
                      <td className="py-2.5 pr-4 font-mono text-cyan-300">{evt.type}</td>
                      <td className="py-2.5 px-4 text-slate-200">{evt.actor}</td>
                      <td className="py-2.5 px-4 text-slate-400">{evt.meta ?? '—'}</td>
                      <td className="py-2.5 pl-4 text-right text-slate-500 tabular-nums whitespace-nowrap">
                        {new Date(evt.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
