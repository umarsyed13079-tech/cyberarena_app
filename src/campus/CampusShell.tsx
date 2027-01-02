import { type ReactNode, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Building2,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  Menu,
  School,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { STATUS_BADGE_STYLES, isSafeHttpUrl } from './constants';
import type { CampusMembership, CampusRouteView } from './types';

interface CampusShellProps {
  activeView: CampusRouteView;
  memberships: CampusMembership[];
  activeMembership: CampusMembership | null;
  isSuperAdmin: boolean;
  onSelectInstitution: (institutionId: string) => void;
  onNavigate: (view: CampusRouteView) => void;
  children: ReactNode;
}

interface NavEntry {
  view: CampusRouteView;
  label: string;
  icon: typeof LayoutDashboard;
  visible: boolean;
}

export function CampusShell({
  activeView,
  memberships,
  activeMembership,
  isSuperAdmin,
  onSelectInstitution,
  onNavigate,
  children,
}: CampusShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const role = activeMembership?.role ?? null;
  const isApproved = activeMembership?.institution.verificationStatus === 'approved';
  const isCollegeAdmin = (role === 'college_admin' && isApproved) || isSuperAdmin;
  const isStaff = (role === 'college_admin' || role === 'teacher') && isApproved;

  const rawNavItems: NavEntry[] = [
    { view: 'campus-landing', label: 'Campus Home', icon: School, visible: true },
    {
      view: 'campus-dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      visible: Boolean(activeMembership),
    },
    {
      view: 'campus-students',
      label: 'Students',
      icon: GraduationCap,
      visible: isStaff,
    },
    {
      view: 'campus-teachers',
      label: 'Teachers',
      icon: Users,
      visible: isCollegeAdmin && Boolean(activeMembership),
    },
    {
      view: 'campus-classes',
      label: 'Classes & Depts',
      icon: Building2,
      visible: isStaff || (role === 'student' && isApproved),
    },
    {
      view: 'campus-courses',
      label: 'Course Paths',
      icon: BookOpen,
      visible: Boolean(activeMembership) && isApproved,
    },
    {
      view: 'campus-assignments',
      label: 'Assignments',
      icon: ClipboardList,
      visible: Boolean(activeMembership) && isApproved,
    },
    {
      view: 'campus-analytics',
      label: 'Reports & Analytics',
      icon: BarChart3,
      visible: isStaff,
    },
    {
      view: 'campus-settings',
      label: 'Campus Settings',
      icon: Settings,
      visible: Boolean(activeMembership) || isSuperAdmin,
    },
    {
      view: 'campus-admin',
      label: 'Super Admin Console',
      icon: ShieldCheck,
      visible: isSuperAdmin,
    },
  ];
  const navItems = rawNavItems.filter((item) => item.visible);

  const roleLabel = isSuperAdmin && !activeMembership
    ? 'Super Admin'
    : role === 'college_admin'
      ? 'College Admin'
      : role === 'teacher'
        ? 'Teacher'
        : role === 'student'
          ? 'Student'
          : 'Visitor';

  const handleSelect = (view: CampusRouteView) => {
    setSidebarOpen(false);
    onNavigate(view);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col gap-5 p-4">
      {/* Header badge */}
      <div className="flex items-center justify-between gap-2 border-b border-[#2E2E2E] pb-4">
        <div className="flex items-center gap-2.5 min-w-0">
          {activeMembership && isSafeHttpUrl(activeMembership.institution.logoUrl) ? (
            <img
              src={activeMembership.institution.logoUrl ?? ''}
              alt={`${activeMembership.institution.name} logo`}
              className="h-9 w-9 rounded-xl border border-[#2E2E2E] object-cover shrink-0 bg-[#111111]"
            />
          ) : (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#34D399]/35 bg-[#34D399]/10 text-[#34D399]">
              <Building2 className="h-4 w-4" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0">
            <p
              className="text-xs font-bold tracking-wide text-white truncate"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {activeMembership ? activeMembership.institution.name : 'CyberArena Campus'}
            </p>
            <p className="text-[11px] text-[#34D399] truncate">{roleLabel}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close campus sidebar"
          className="lg:hidden rounded-lg p-1.5 text-[#A8A29E] hover:bg-[#1A1A1A] hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Institution Switcher */}
      {memberships.length > 1 && activeMembership && (
        <div>
          <label htmlFor="campus-inst-switch" className="block text-[10px] font-semibold uppercase tracking-wider text-[#A8A29E] mb-1.5">
            Active Institution
          </label>
          <select
            id="campus-inst-switch"
            value={activeMembership.institutionId}
            onChange={(e) => onSelectInstitution(e.target.value)}
            className="w-full rounded-xl border border-[#2E2E2E] bg-[#111111] px-3 py-2 text-xs text-[#F5F5F4] focus:border-[#34D399] focus:outline-none"
          >
            {memberships.map((m) => (
              <option key={m.institutionId} value={m.institutionId}>
                {m.institution.name} ({m.role.replace('_', ' ')})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Status pill for non-approved institution */}
      {activeMembership && activeMembership.institution.verificationStatus !== 'approved' && (
        <div
          className={`rounded-xl border px-3 py-2.5 text-[11px] leading-relaxed ${
            STATUS_BADGE_STYLES[activeMembership.institution.verificationStatus].className
          }`}
        >
          <p className="font-semibold">
            {STATUS_BADGE_STYLES[activeMembership.institution.verificationStatus].label}
          </p>
          <p className="mt-0.5 opacity-90">
            Management features unlock once a CyberArena super admin approves this institution.
          </p>
        </div>
      )}

      {/* Nav links */}
      <nav aria-label="Campus navigation" className="flex-1 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.view;
          return (
            <button
              key={item.view}
              type="button"
              onClick={() => handleSelect(item.view)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] ${
                isActive
                  ? 'border border-[#34D399]/40 bg-[#34D399]/12 text-[#34D399]'
                  : 'border border-transparent text-[#A8A29E] hover:bg-[#1A1A1A] hover:text-white'
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#34D399]' : 'text-[#A8A29E]'}`} aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Register institution footer shortcut */}
      <div className="border-t border-[#2E2E2E] pt-3 space-y-2">
        <button
          type="button"
          onClick={() => handleSelect('campus-register')}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#2E2E2E] bg-[#111111] px-3 py-2 text-[11px] font-semibold text-[#34D399] hover:border-[#34D399]/60 hover:text-white transition-colors cursor-pointer"
        >
          <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Register Institution</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#111111] text-[#F5F5F4]">
      {/* Mobile top bar */}
      <div className="sticky top-16 z-30 flex items-center justify-between border-b border-[#2E2E2E] bg-[#111111]/95 px-4 py-2.5 lg:hidden">
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg border border-[#2E2E2E] bg-[#1A1A1A] px-3 py-1.5 text-xs font-medium text-[#F5F5F4] cursor-pointer"
        >
          <Menu className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
          <span>Campus Menu</span>
        </button>
        <span className="text-xs font-semibold text-[#34D399] truncate max-w-[200px]">
          {activeMembership ? activeMembership.institution.name : 'CyberArena Campus'}
        </span>
      </div>

      {/* Mobile slide-over drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[#111111] border-r border-[#2E2E2E] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="mx-auto flex max-w-[1440px]">
        {/* Desktop persistent sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 border-r border-[#2E2E2E]/80 bg-[#111111]/75 sticky top-16 h-[calc(100vh-4rem)]">
          {sidebarContent}
        </aside>

        {/* Main Campus workspace */}
        <div className="min-w-0 flex-1 px-5 py-7 sm:px-8 lg:px-10">
          {children}
        </div>
      </div>
    </div>
  );
}
