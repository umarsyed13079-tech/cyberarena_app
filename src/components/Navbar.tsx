import { memo, useState, useEffect, useRef } from 'react';
import { Menu, X, LogOut, Settings, ChevronDown, LayoutDashboard, Sparkles, ShieldCheck } from 'lucide-react';
import { BrandMark } from './BrandMark';
import type { UserProfile } from '../types';
import { AVATAR_ACCENT_STYLES, getInitials } from '../utils/localAuth';

interface NavbarProps {
  activeSection: string;
  user: UserProfile | null;
  completedLessonsTotal: number;
  totalLessons: number;
  totalXp: number;
  cloudSyncStatus?: 'idle' | 'syncing' | 'synced' | 'error';
  onNavigate: (sectionId: string) => void;
  onOpenLogin: () => void;
  onOpenSettings: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'academy', label: 'Web Academy' },
  { id: 'learn-paths', label: 'Learning Paths' },
  { id: 'rooms', label: 'Training Rooms' },
  { id: 'ctf', label: 'CTF Arena' },
  { id: 'community', label: 'Community' },
  { id: 'leaderboard', label: 'Leaderboard' },
];

export const Navbar = memo(function Navbar({
  activeSection,
  user,
  completedLessonsTotal,
  totalLessons,
  totalXp,
  cloudSyncStatus = 'idle',
  onNavigate,
  onOpenLogin,
  onOpenSettings,
  onSignOut,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAccountMenuOpen(false);
        setMobileOpen(false);
      }
    };
    if (accountMenuOpen || mobileOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [accountMenuOpen, mobileOpen]);

  const handleLinkClick = (id: string) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-all duration-300 ${
        scrolled
          ? 'bg-[#060b16]/94 border-b border-cyan-500/20 shadow-[0_8px_32px_-16px_rgba(0,0,0,0.9)]'
          : 'bg-[#060b16]/82 border-b border-white/[0.06]'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-5 sm:px-8">
        {/* Zone 1: Glowing CyberArena brand wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('home')}
          className="group flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-md cursor-pointer"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          <span className="relative flex items-center justify-center rounded-lg border border-cyan-400/30 bg-cyan-500/10 p-1.5 shadow-[0_0_20px_-4px_rgba(34,211,238,0.65)] transition-shadow duration-200 group-hover:shadow-[0_0_28px_-2px_rgba(34,211,238,0.9)]">
            <BrandMark className="h-5 w-5 shrink-0" />
          </span>
          <span className="tracking-[0.04em]">
            CYBER<span className="text-cyan-300">ARENA</span>
          </span>
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-5 xl:gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive =
              activeSection === item.id ||
              (item.id === 'learn-paths' && activeSection === 'courses') ||
              (item.id === 'home' && activeSection === 'learn');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLinkClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`group relative py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded ${
                  isActive ? 'text-cyan-300' : 'text-slate-300 hover:text-white'
                }`}
              >
                {item.label}
                <span
                  className={`absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-400 transition-all duration-200 ${
                    isActive
                      ? 'opacity-100 scale-x-100 shadow-[0_0_10px_rgba(34,211,238,0.8)]'
                      : 'opacity-0 scale-x-50 group-hover:opacity-70 group-hover:scale-x-100'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Login / Get Started or signed-in account dropdown */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          {user ? (
            <div className="relative" ref={menuRef}>
              {(() => {
                const accent = AVATAR_ACCENT_STYLES[user.avatarAccent];
                return (
                  <button
                    type="button"
                    onClick={() => setAccountMenuOpen((prev) => !prev)}
                    aria-haspopup="menu"
                    aria-expanded={accountMenuOpen}
                    className="flex items-center gap-2.5 rounded-xl border border-[#1d3356] bg-[#0b1424]/95 pl-2 pr-3 py-1.5 text-sm font-medium text-slate-100 hover:border-cyan-400/55 hover:shadow-[0_0_18px_-8px_rgba(34,211,238,0.65)] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-lg border text-xs font-bold shrink-0 ${accent.bg} ${accent.border} ${accent.text}`}
                    >
                      {getInitials(user.name)}
                    </span>
                    <span className="max-w-[130px] truncate">{user.name}</span>
                    <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                  </button>
                );
              })()}
              {accountMenuOpen && (
                <div
                  role="menu"
                  aria-label="Account menu"
                  className="absolute right-0 mt-2.5 w-72 rounded-2xl border border-[#213a61] bg-[#0b1424] p-4 shadow-2xl shadow-black/70"
                >
                  <div className="border-b border-[#1c3255] pb-3">
                    <p className="text-sm font-semibold text-white truncate">{user.name}</p>
                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      @{user.username} ·{' '}
                      {user.isDemo
                        ? 'Local demo preview'
                        : cloudSyncStatus === 'syncing'
                          ? 'Syncing to cloud…'
                          : cloudSyncStatus === 'error'
                            ? 'Cloud sync issue'
                            : cloudSyncStatus === 'synced'
                              ? 'Cloud synced'
                              : user.role}
                    </p>
                  </div>
                  <div className="py-3 space-y-1.5 text-xs text-slate-300 tabular-nums border-b border-[#1c3255]">
                    <div className="flex items-center justify-between">
                      <span>Total XP</span>
                      <span className="text-cyan-300 font-semibold">{totalXp} XP</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Lessons completed</span>
                      <span className="text-slate-100 font-medium">
                        {completedLessonsTotal} / {totalLessons}
                      </span>
                    </div>
                  </div>
                  <div className="pt-3 space-y-1.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        handleLinkClick('dashboard');
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-200 hover:bg-[#111f38] hover:text-white transition-colors cursor-pointer"
                    >
                      <LayoutDashboard className="h-3.5 w-3.5 text-cyan-300" />
                      <span>Open Student Dashboard</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        handleLinkClick('learn');
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-200 hover:bg-[#111f38] hover:text-white transition-colors cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-purple-300" />
                      <span>3D Training World</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        handleLinkClick('skills');
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-200 hover:bg-[#111f38] hover:text-white transition-colors cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
                      <span>Interactive Skill Tree</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        handleLinkClick('profile');
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-200 hover:bg-[#111f38] hover:text-white transition-colors cursor-pointer"
                    >
                      <LayoutDashboard className="h-3.5 w-3.5 text-emerald-300" />
                      <span>Public Profile &amp; Certificates</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        handleLinkClick('appsec-lab');
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-200 hover:bg-[#111f38] hover:text-white transition-colors cursor-pointer"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-cyan-300" />
                      <span>AppSec Defense Lab</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        handleLinkClick('analytics');
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-200 hover:bg-[#111f38] hover:text-white transition-colors cursor-pointer"
                    >
                      <Settings className="h-3.5 w-3.5 text-amber-300" />
                      <span>Growth Analytics (Admin)</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        onOpenSettings();
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-200 hover:bg-[#111f38] hover:text-white transition-colors cursor-pointer"
                    >
                      <Settings className="h-3.5 w-3.5 text-cyan-300" />
                      <span>Account Settings</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        onSignOut();
                      }}
                      className="flex w-full items-center gap-2 rounded-lg border border-[#1c3255] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-[#111f38] hover:text-white transition-colors cursor-pointer mt-1"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="cyber-glow-btn-primary rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-500 px-5 py-2 text-sm font-semibold text-[#040812] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#060b16]"
            >
              Login / Get Started
            </button>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          className="flex lg:hidden h-11 w-11 items-center justify-center rounded-xl border border-[#1d3356] bg-[#0b1424] text-slate-200 hover:text-white hover:border-cyan-400/50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="lg:hidden border-b border-cyan-500/20 bg-[#060b16] px-5 pb-6 pt-3 shadow-2xl shadow-black/70 max-h-[calc(100dvh-4rem)] overflow-y-auto"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col divide-y divide-[#1c3255]/60">
            {NAV_ITEMS.map((item) => {
              const isActive =
                activeSection === item.id ||
                (item.id === 'learn-paths' && activeSection === 'courses') ||
                (item.id === 'home' && activeSection === 'learn');
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => handleLinkClick(item.id)}
                  className={`flex min-h-[48px] items-center justify-between text-left text-base font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded ${
                    isActive ? 'text-cyan-300' : 'text-slate-200 hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.9)]" aria-hidden="true" />
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleLinkClick('dashboard')}
              className={`flex min-h-[48px] items-center justify-between text-left text-base font-medium transition-colors cursor-pointer ${
                activeSection === 'dashboard' ? 'text-cyan-300' : 'text-slate-200 hover:text-white'
              }`}
            >
              <span>Student Dashboard</span>
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('appsec-lab')}
              className={`flex min-h-[48px] items-center justify-between text-left text-base font-medium transition-colors cursor-pointer ${
                activeSection === 'appsec-lab' ? 'text-cyan-300' : 'text-slate-200 hover:text-white'
              }`}
            >
              <span>AppSec Defense Lab</span>
            </button>
          </nav>
          <div className="mt-5">
            {user ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3 text-sm text-slate-300">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-lg border text-xs font-bold shrink-0 ${AVATAR_ACCENT_STYLES[user.avatarAccent].bg} ${AVATAR_ACCENT_STYLES[user.avatarAccent].border} ${AVATAR_ACCENT_STYLES[user.avatarAccent].text}`}
                  >
                    {getInitials(user.name)}
                  </span>
                  <div className="min-w-0">
                    <span className="font-semibold text-white block truncate">{user.name}</span>
                    <span className="block text-xs text-slate-400 tabular-nums">
                      @{user.username} · {completedLessonsTotal}/{totalLessons} lessons ·{' '}
                      {user.isDemo
                        ? 'Local demo'
                        : cloudSyncStatus === 'synced'
                          ? 'Cloud synced'
                          : cloudSyncStatus === 'syncing'
                            ? 'Syncing…'
                            : cloudSyncStatus === 'error'
                              ? 'Sync issue'
                              : user.role}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleLinkClick('profile')}
                    className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#1d3356] bg-[#0b1424] px-3 text-xs font-medium text-slate-100 hover:border-cyan-400/50 transition-colors cursor-pointer"
                  >
                    <LayoutDashboard className="h-3.5 w-3.5 text-emerald-300" />
                    <span>Certificates</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick('skills')}
                    className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#1d3356] bg-[#0b1424] px-3 text-xs font-medium text-slate-100 hover:border-cyan-400/50 transition-colors cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
                    <span>Skill Tree</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenSettings();
                    }}
                    className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#1d3356] bg-[#0b1424] px-3 text-xs font-medium text-slate-100 hover:border-cyan-400/50 transition-colors cursor-pointer"
                  >
                    <Settings className="h-3.5 w-3.5" />
                    <span>Settings</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onSignOut();
                    }}
                    className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#1d3356] bg-[#0b1424] px-3 text-xs font-medium text-slate-100 hover:border-cyan-400/50 transition-colors cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenLogin();
                }}
                className="cyber-glow-btn-primary flex min-h-[46px] w-full items-center justify-center rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-500 px-5 text-sm font-semibold text-[#040812] cursor-pointer"
              >
                Login / Get Started
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
});
