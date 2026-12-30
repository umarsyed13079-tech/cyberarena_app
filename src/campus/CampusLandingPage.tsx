import { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Building2,
  CheckCircle2,
  ClipboardList,
  GraduationCap,
  KeyRound,
  Lock,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { CAMPUS_PLANS, STATUS_BADGE_STYLES } from './constants';
import type { CampusContext, CampusMembership, CampusRouteView } from './types';

interface CampusLandingPageProps {
  signedIn: boolean;
  isDemo: boolean;
  context: CampusContext | null;
  activeMembership: CampusMembership | null;
  onNavigate: (view: CampusRouteView) => void;
  onOpenLogin: () => void;
  onRedeemInvite: (code: string) => Promise<{ ok: boolean; message: string }>;
}

export function CampusLandingPage({
  signedIn,
  isDemo,
  context,
  activeMembership,
  onNavigate,
  onOpenLogin,
  onRedeemInvite,
}: CampusLandingPageProps) {
  const [inviteCode, setInviteCode] = useState('');
  const [inviteBusy, setInviteBusy] = useState(false);
  const [inviteStatus, setInviteStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const handleJoin = async () => {
    if (!inviteCode.trim()) {
      setInviteStatus({ ok: false, text: 'Enter the invitation code provided by your college.' });
      return;
    }
    setInviteBusy(true);
    setInviteStatus(null);
    const res = await onRedeemInvite(inviteCode);
    setInviteBusy(false);
    setInviteStatus({ ok: res.ok, text: res.message });
    if (res.ok) setInviteCode('');
  };

  return (
    <div className="space-y-12 pb-12">
      {/* Hero */}
      <section className="rounded-3xl border border-[#1c2e4d] bg-gradient-to-br from-[#0b1424] via-[#0e1b33] to-[#081224] p-7 sm:p-10 shadow-2xl shadow-black/40">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-cyan-300">
            <Building2 className="h-4 w-4" aria-hidden="true" />
            <span>CyberArena Campus · Institutional Edition</span>
          </div>
          <h1
            className="mt-3 text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Run Your Institution’s Cybersecurity Cohorts on CyberArena
          </h1>
          <p className="mt-4 text-sm sm:text-base leading-relaxed text-slate-300">
            Manage colleges, departments, classes, instructors, and students inside one secure
            multi-tenant platform powered by Supabase Authentication and strict Row Level
            Security. Individual learners keep using CyberArena freely as always.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('campus-register')}
              className="cyber-glow-btn-primary inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-500 px-5 py-3 text-sm font-semibold text-[#040812] cursor-pointer"
            >
              <span>Register Institution</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            {activeMembership && (
              <button
                type="button"
                onClick={() => onNavigate('campus-dashboard')}
                className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/45 bg-cyan-500/12 px-5 py-3 text-sm font-semibold text-cyan-200 hover:border-cyan-300 hover:text-white transition-colors cursor-pointer"
              >
                <span>Open Campus Dashboard</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            {context?.isSuperAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('campus-admin')}
                className="inline-flex items-center gap-2 rounded-xl border border-amber-400/45 bg-amber-500/12 px-5 py-3 text-sm font-semibold text-amber-200 hover:border-amber-300 transition-colors cursor-pointer"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Super Admin Console</span>
              </button>
            )}
          </div>
        </div>

        {/* Active membership banner */}
        {activeMembership && (
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#22395f] bg-[#080e1b]/85 px-5 py-4">
            <div>
              <p className="text-xs text-slate-400">Your linked institution</p>
              <p className="mt-0.5 text-sm font-bold text-white">
                {activeMembership.institution.name}{' '}
                <span className="font-normal text-slate-400">
                  · {activeMembership.role.replace('_', ' ')}
                </span>
              </p>
            </div>
            <span
              className={`rounded-lg border px-3 py-1 text-xs font-semibold ${
                STATUS_BADGE_STYLES[activeMembership.institution.verificationStatus].className
              }`}
            >
              {STATUS_BADGE_STYLES[activeMembership.institution.verificationStatus].label}
            </span>
          </div>
        )}
      </section>

      {/* Join via Invitation Code */}
      <section className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <h2
              className="flex items-center gap-2 text-lg font-bold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              <KeyRound className="h-4 w-4 text-cyan-300" aria-hidden="true" />
              <span>Have a student or teacher invitation code?</span>
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-400">
              Sign in with your CyberArena Supabase Auth account and redeem your unique college
              code to join your department and classes automatically.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto">
            {signedIn && !isDemo ? (
              <>
                <input
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="STU-ABCD-1234"
                  aria-label="Institution invitation code"
                  className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-4 py-2.5 text-sm text-cyan-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none uppercase sm:w-52"
                  style={{ fontFamily: 'var(--font-mono)' }}
                />
                <button
                  type="button"
                  disabled={inviteBusy}
                  onClick={() => void handleJoin()}
                  className="rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-[#040812] hover:brightness-110 disabled:opacity-60 transition cursor-pointer whitespace-nowrap"
                >
                  {inviteBusy ? 'Joining…' : 'Join Institution'}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onOpenLogin}
                className="rounded-xl border border-cyan-400/45 bg-cyan-500/12 px-5 py-2.5 text-sm font-semibold text-cyan-200 hover:text-white cursor-pointer"
              >
                Sign In to Redeem Code
              </button>
            )}
          </div>
        </div>
        {inviteStatus && (
          <p
            role="status"
            className={`mt-3 text-xs ${inviteStatus.ok ? 'text-emerald-300' : 'text-rose-300'}`}
          >
            {inviteStatus.text}
          </p>
        )}
      </section>

      {/* Capabilities Grid */}
      <section>
        <h2
          className="text-xl sm:text-2xl font-bold text-white"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Built for Colleges, Universities & Cyber Academies
        </h2>
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[
            {
              icon: Lock,
              title: 'Strict Multi-Tenant Isolation',
              desc: 'Every table is protected by Supabase Row Level Security. Institutions can never view or modify another college’s cohorts.',
            },
            {
              icon: GraduationCap,
              title: 'Student & Invite Management',
              desc: 'Invite individually or bulk import CSV rosters, generate unique codes, assign departments, and export formula-safe CSV reports.',
            },
            {
              icon: Users,
              title: 'Teacher Scoped Access',
              desc: 'Instructors see strictly their assigned classes, students, submissions, and performance charts.',
            },
            {
              icon: BookOpen,
              title: 'Existing Learning Path Integration',
              desc: 'Assign Networking, Linux, Python, and Web Security tracks directly with deadlines and XP goals—zero duplicated content.',
            },
            {
              icon: ClipboardList,
              title: 'Assignments & Grading Workflow',
              desc: 'Track submissions, leave instructor feedback, award scores safely, and protect grading fields from student tampering.',
            },
            {
              icon: BarChart3,
              title: 'Verified Real-Time Analytics',
              desc: 'Live enrollment trends, weekly active learners, department averages, CTF participation, and college leaderboards from Supabase.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-500/10 text-cyan-300">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <h3
                  className="mt-4 text-base font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Pricing-Ready Plans */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2
              className="text-xl sm:text-2xl font-bold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Institutional Plans (Billing Ready)
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-400">
              No payment processing is active yet. All newly verified institutions start on Free
              Campus while limits remain configurable by CyberArena administrators.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-3 gap-4">
          {CAMPUS_PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`rounded-2xl border p-6 flex flex-col ${
                plan.id === 'campus_pro'
                  ? 'border-cyan-400/55 bg-gradient-to-b from-[#0e1d36] to-[#0b1424]'
                  : 'border-[#1c2e4d] bg-[#0b1424]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3
                  className="text-lg font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {plan.name}
                </h3>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                  {plan.analyticsTier}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">{plan.description}</p>
              <ul className="mt-5 space-y-2 text-xs text-slate-200 tabular-nums flex-1">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  Up to <strong>{plan.maxStudents.toLocaleString()}</strong> students
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  Up to <strong>{plan.maxTeachers.toLocaleString()}</strong> teachers
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  Up to <strong>{plan.maxClasses.toLocaleString()}</strong> classes
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  <strong>{(plan.storageMb / 1024).toFixed(1)} GB</strong> storage quota ready
                </li>
              </ul>
              <p className="mt-5 pt-4 border-t border-[#1c2e4d] text-xs font-semibold text-slate-300">
                {plan.id === 'free_campus'
                  ? '$0 / month — Default on approval'
                  : plan.id === 'campus_pro'
                    ? 'Planned subscription tier (no charge today)'
                    : 'Custom university deployment'}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
