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
      <section className="rounded-xl border border-[#2E2E2E] bg-gradient-to-br from-[#1A1A1A] via-[#0e1b33] to-[#111111] p-7 sm:p-10 shadow-2xl shadow-black/40">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#34D399]">
            <Building2 className="h-4 w-4" aria-hidden="true" />
            <span>CyberArena Campus · Institutional Edition</span>
          </div>
          <h1
            className="mt-3 text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Run Your Institution’s Cybersecurity Cohorts on CyberArena
          </h1>
          <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#A8A29E]">
            Manage colleges, departments, classes, instructors, and students inside one secure
            multi-tenant platform powered by Supabase Authentication and strict Row Level
            Security. Individual learners keep using CyberArena freely as always.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('campus-register')}
              className="cyber-glow-btn-primary inline-flex items-center gap-2 rounded-xl bg-[#34D399] hover:bg-[#6EE7B7] px-5 py-3 text-sm font-semibold text-[#111111] cursor-pointer"
            >
              <span>Register Institution</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            {activeMembership && (
              <button
                type="button"
                onClick={() => onNavigate('campus-dashboard')}
                className="inline-flex items-center gap-2 rounded-xl border border-[#34D399]/45 bg-[#34D399]/12 px-5 py-3 text-sm font-semibold text-[#34D399] hover:border-[#34D399] hover:text-white transition-colors cursor-pointer"
              >
                <span>Open Campus Dashboard</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            {context?.isSuperAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('campus-admin')}
                className="inline-flex items-center gap-2 rounded-xl border -[#FBBF24]/45 -[#FBBF24]/12 px-5 py-3 text-sm font-semibold -[#FBBF24] hover:-[#FBBF24] transition-colors cursor-pointer"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Super Admin Console</span>
              </button>
            )}
          </div>
        </div>

        {/* Active membership banner */}
        {activeMembership && (
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#2E2E2E] bg-[#111111]/85 px-5 py-4">
            <div>
              <p className="text-xs text-[#A8A29E]">Your linked institution</p>
              <p className="mt-0.5 text-sm font-bold text-white">
                {activeMembership.institution.name}{' '}
                <span className="font-normal text-[#A8A29E]">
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
      <section className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <h2
              className="flex items-center gap-2 text-lg font-bold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              <KeyRound className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
              <span>Have a student or teacher invitation code?</span>
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#A8A29E]">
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
                  className="rounded-xl border border-[#2E2E2E] bg-[#111111] px-4 py-2.5 text-sm text-[#F5F5F4] placeholder:text-[#A8A29E] focus:border-[#34D399] focus:outline-none uppercase sm:w-52"
                  style={{ fontFamily: 'var(--font-mono)' }}
                />
                <button
                  type="button"
                  disabled={inviteBusy}
                  onClick={() => void handleJoin()}
                  className="rounded-xl bg-[#34D399] px-5 py-2.5 text-sm font-semibold text-[#111111] hover:brightness-110 disabled:opacity-60 transition cursor-pointer whitespace-nowrap"
                >
                  {inviteBusy ? 'Joining…' : 'Join Institution'}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onOpenLogin}
                className="rounded-xl border border-[#34D399]/45 bg-[#34D399]/12 px-5 py-2.5 text-sm font-semibold text-[#34D399] hover:text-white cursor-pointer"
              >
                Sign In to Redeem Code
              </button>
            )}
          </div>
        </div>
        {inviteStatus && (
          <p
            role="status"
            className={`mt-3 text-xs ${inviteStatus.ok ? 'text-[#34D399]' : 'text-[#F87171]'}`}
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
                className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-5"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#34D399]/30 bg-[#34D399]/10 text-[#34D399]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <h3
                  className="mt-4 text-base font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#A8A29E]">{item.desc}</p>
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
            <p className="mt-1 text-xs sm:text-sm text-[#A8A29E]">
              No payment processing is active yet. All newly verified institutions start on Free
              Campus while limits remain configurable by CyberArena administrators.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-3 gap-4">
          {CAMPUS_PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`rounded-xl border p-6 flex flex-col ${
                plan.id === 'campus_pro'
                  ? 'border-[#34D399]/55 bg-gradient-to-b from-[#0e1d36] to-[#1A1A1A]'
                  : 'border-[#2E2E2E] bg-[#1A1A1A]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3
                  className="text-lg font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {plan.name}
                </h3>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#34D399]">
                  {plan.analyticsTier}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#A8A29E]">{plan.description}</p>
              <ul className="mt-5 space-y-2 text-xs text-[#F5F5F4] tabular-nums flex-1">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                  Up to <strong>{plan.maxStudents.toLocaleString()}</strong> students
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                  Up to <strong>{plan.maxTeachers.toLocaleString()}</strong> teachers
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                  Up to <strong>{plan.maxClasses.toLocaleString()}</strong> classes
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                  <strong>{(plan.storageMb / 1024).toFixed(1)} GB</strong> storage quota ready
                </li>
              </ul>
              <p className="mt-5 pt-4 border-t border-[#2E2E2E] text-xs font-semibold text-[#A8A29E]">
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
