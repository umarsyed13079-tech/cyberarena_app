import { useCallback, useEffect, useState } from 'react';
import { Lock, ShieldAlert } from 'lucide-react';
import type { UserProfile } from '../types';
import { acceptInstitutionInvite, fetchCampusContext } from './campusService';
import { CampusShell } from './CampusShell';
import { CampusLandingPage } from './CampusLandingPage';
import { CampusRegisterPage } from './CampusRegisterPage';
import { CampusDashboardPage } from './CampusDashboardPage';
import { CampusPeoplePage } from './CampusPeoplePage';
import { CampusClassesPage } from './CampusClassesPage';
import { CampusCoursesPage } from './CampusCoursesPage';
import { CampusAssignmentsPage } from './CampusAssignmentsPage';
import { CampusAnalyticsPage } from './CampusAnalyticsPage';
import { CampusSettingsPage } from './CampusSettingsPage';
import { SuperAdminPage } from './SuperAdminPage';
import type { CampusContext, CampusRouteView } from './types';

interface CampusModuleProps {
  activeView: CampusRouteView;
  user: UserProfile | null;
  userTotalXp: number;
  userStreak: number;
  onNavigate: (view: CampusRouteView) => void;
  onOpenLogin: () => void;
  onOpenCourse?: (courseSlug: string) => void;
}

export function CampusModule({
  activeView,
  user,
  userTotalXp,
  userStreak,
  onNavigate,
  onOpenLogin,
  onOpenCourse,
}: CampusModuleProps) {
  const isRealAuth = Boolean(user && !user.isDemo);

  const [context, setContext] = useState<CampusContext | null>(null);
  const [selectedInstitutionId, setSelectedInstitutionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [contextError, setContextError] = useState<string | null>(null);

  const loadContext = useCallback(async () => {
    if (!isRealAuth) {
      setContext(null);
      setContextError(null);
      return;
    }
    setLoading(true);
    setContextError(null);
    const res = await fetchCampusContext();
    if (!res.ok) {
      setContextError(res.error ?? 'Could not load CyberArena Campus context.');
    } else if (res.data) {
      setContext(res.data);
      setSelectedInstitutionId((prev) =>
        prev && res.data?.memberships.some((m) => m.institutionId === prev)
          ? prev
          : (res.data?.memberships[0]?.institutionId ?? null),
      );
    }
    setLoading(false);
  }, [isRealAuth]);

  useEffect(() => {
    void loadContext();
  }, [loadContext]);

  const memberships = context?.memberships ?? [];
  const activeMembership =
    memberships.find((m) => m.institutionId === selectedInstitutionId) ?? memberships[0] ?? null;

  const handleRedeemInvite = async (code: string) => {
    if (!isRealAuth) {
      return { ok: false, message: 'Sign in with a real Supabase Auth account to redeem an invitation code.' };
    }
    const res = await acceptInstitutionInvite(code);
    if (!res.ok) {
      return { ok: false, message: res.error ?? 'Invitation code could not be redeemed.' };
    }
    await loadContext();
    if (res.data?.institutionId) {
      setSelectedInstitutionId(res.data.institutionId);
    }
    return {
      ok: true,
      message: `Joined ${res.data?.institutionName ?? 'institution'} as ${res.data?.role ?? 'member'}!`,
    };
  };

  const renderRequiresAuth = (title: string) => (
    <div className="mx-auto max-w-lg rounded-3xl border border-[#1c2e4d] bg-[#0b1424] p-8 text-center">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/35 bg-cyan-500/10 text-cyan-300">
        <Lock className="h-6 w-6" aria-hidden="true" />
      </span>
      <h1 className="mt-4 text-xl font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
        {title}
      </h1>
      <p className="mt-2 text-xs leading-relaxed text-slate-400">
        CyberArena Campus requires a verified Supabase Auth account (Demo Cadet preview sessions
        cannot access institutional records).
      </p>
      <button
        type="button"
        onClick={onOpenLogin}
        className="mt-5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-2.5 text-sm font-semibold text-[#040812] cursor-pointer"
      >
        Sign In / Create Account
      </button>
    </div>
  );

  const renderNoInstitution = () => (
    <div className="mx-auto max-w-lg rounded-3xl border border-[#1c2e4d] bg-[#0b1424] p-8 text-center space-y-4">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/35 bg-amber-500/10 text-amber-300">
        <ShieldAlert className="h-6 w-6" aria-hidden="true" />
      </span>
      <h1 className="text-xl font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
        No Institution Linked Yet
      </h1>
      <p className="text-xs leading-relaxed text-slate-400">
        Register your college for verification or redeem an invitation code from your campus
        administrator.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => onNavigate('campus-register')}
          className="rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-2.5 text-xs font-semibold text-[#040812] cursor-pointer"
        >
          Register Institution
        </button>
        <button
          type="button"
          onClick={() => onNavigate('campus-landing')}
          className="rounded-xl border border-[#1c2e4d] px-5 py-2.5 text-xs font-semibold text-slate-200 cursor-pointer"
        >
          Redeem Invite Code
        </button>
      </div>
    </div>
  );

  const renderRoleDenied = (required: string) => (
    <div className="mx-auto max-w-lg rounded-3xl border border-rose-500/35 bg-[#0b1424] p-8 text-center">
      <h1 className="text-xl font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
        Restricted Area
      </h1>
      <p className="mt-2 text-xs text-slate-400">
        Only approved {required} accounts can access this management view.
      </p>
    </div>
  );

  const renderBody = () => {
    if (activeView === 'campus-landing') {
      return (
        <CampusLandingPage
          signedIn={Boolean(user)}
          isDemo={Boolean(user?.isDemo)}
          context={context}
          activeMembership={activeMembership}
          onNavigate={onNavigate}
          onOpenLogin={onOpenLogin}
          onRedeemInvite={handleRedeemInvite}
        />
      );
    }

    if (activeView === 'campus-register') {
      return (
        <CampusRegisterPage
          user={user}
          onNavigate={onNavigate}
          onOpenLogin={onOpenLogin}
          onApplicationSubmitted={loadContext}
        />
      );
    }

    if (!isRealAuth || !user) {
      return renderRequiresAuth('Sign In to Access CyberArena Campus');
    }

    if (loading && !context) {
      return (
        <div className="py-16 text-center text-sm text-slate-400">
          Loading CyberArena Campus workspace…
        </div>
      );
    }

    if (activeView === 'campus-admin') {
      return (
        <SuperAdminPage
          isSuperAdmin={Boolean(context?.isSuperAdmin)}
          actorUserId={user.id}
          initialSettings={
            context?.platformSettings ?? {
              registrationsOpen: true,
              requireManualVerification: true,
              defaultPlanId: 'free_campus',
              supportEmail: 'campus@cyberarena.example',
            }
          }
          onSettingsUpdated={loadContext}
        />
      );
    }

    if (activeView === 'campus-settings') {
      return (
        <CampusSettingsPage
          membership={activeMembership}
          onProfileSaved={loadContext}
          onRedeemInvite={handleRedeemInvite}
        />
      );
    }

    if (!activeMembership) {
      return renderNoInstitution();
    }

    const isApproved = activeMembership.institution.verificationStatus === 'approved';
    const isAdmin = activeMembership.role === 'college_admin' || Boolean(context?.isSuperAdmin);
    const isStaff =
      activeMembership.role === 'college_admin' ||
      activeMembership.role === 'teacher' ||
      Boolean(context?.isSuperAdmin);

    if (activeView === 'campus-dashboard') {
      return (
        <CampusDashboardPage
          membership={activeMembership}
          userTotalXp={userTotalXp}
          userStreak={userStreak}
          onNavigate={onNavigate}
          onOpenCourse={onOpenCourse}
        />
      );
    }

    if (!isApproved && !context?.isSuperAdmin) {
      return (
        <CampusDashboardPage
          membership={activeMembership}
          userTotalXp={userTotalXp}
          userStreak={userStreak}
          onNavigate={onNavigate}
          onOpenCourse={onOpenCourse}
        />
      );
    }

    if (activeView === 'campus-students') {
      if (!isStaff) return renderRoleDenied('College Admin or Teacher');
      return <CampusPeoplePage mode="student" membership={activeMembership} actorUserId={user.id} />;
    }

    if (activeView === 'campus-teachers') {
      if (!isAdmin) return renderRoleDenied('College Admin');
      return <CampusPeoplePage mode="teacher" membership={activeMembership} actorUserId={user.id} />;
    }

    if (activeView === 'campus-classes') {
      return <CampusClassesPage membership={activeMembership} />;
    }

    if (activeView === 'campus-courses') {
      return (
        <CampusCoursesPage
          membership={activeMembership}
          actorUserId={user.id}
          onOpenCourse={onOpenCourse}
        />
      );
    }

    if (activeView === 'campus-assignments') {
      return <CampusAssignmentsPage membership={activeMembership} actorUserId={user.id} />;
    }

    if (activeView === 'campus-analytics') {
      if (!isStaff) return renderRoleDenied('College Admin or Teacher');
      return <CampusAnalyticsPage membership={activeMembership} />;
    }

    return null;
  };

  return (
    <CampusShell
      activeView={activeView}
      memberships={memberships}
      activeMembership={activeMembership}
      isSuperAdmin={Boolean(context?.isSuperAdmin)}
      onSelectInstitution={setSelectedInstitutionId}
      onNavigate={onNavigate}
    >
      {contextError && (
        <div
          role="alert"
          className="mb-6 rounded-2xl border border-amber-400/40 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-amber-100"
        >
          {contextError}
        </div>
      )}
      {renderBody()}
    </CampusShell>
  );
}
