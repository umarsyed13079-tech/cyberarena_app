import { memo, useState, useEffect, useRef } from 'react';
import { Menu, X, LogOut, Settings, ChevronDown, LayoutDashboard, ShieldCheck, Compass } from 'lucide-react';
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
    const onScroll = () => setScrolled(window.scrollY > 16);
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
      className={`sticky top-0 z-40 w-full border-b bg-[var(--bg-primary)] transition-colors duration-200 ${
        scrolled ? 'border-[var(--border-subtle)]' : 'border-[var(--border-subtle)]/70'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-8">
        {/* Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('home')}
          className="flex items-center gap-2 text-lg font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          <BrandMark className="h-6 w-6 shrink-0" />
          <span>
            Cyber<span className="text-[var(--accent)]">Arena</span>
          </span>
        </button>

        {/* Primary Navigation Links */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-6">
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
                className={`relative py-2 text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                  isActive
                    ? 'text-[var(--accent)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[var(--accent)]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Account / Primary Action */}
        <div className="hidden lg:flex items-center gap-4 shrink-0">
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
                    className="flex min-h-[40px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] pl-2 pr-3 py-1.5 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                  >
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-lg border text-xs font-bold shrink-0 ${accent.bg} ${accent.border} ${accent.text}`}
                    >
                      {getInitials(user.name)}
                    </span>
                    <span className="max-w-[130px] truncate">{user.name}</span>
                    <ChevronDown className="h-4 w-4 text-[var(--text-secondary)] shrink-0" aria-hidden="true" />
                  </button>
                );
              })()}
              {accountMenuOpen && (
                <div
                  role="menu"
                  aria-label="Account menu"
                  className="absolute right-0 mt-2 w-72 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 shadow-xl shadow-black/40"
                >
                  <div className="border-b border-[var(--border-subtle)] pb-3">
                    <p className="text-sm font-semibold text-[var(--text-primary)] truncate">{user.name}</p>
                    <p className="text-xs text-[var(--text-secondary)] truncate mt-1">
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
                  <div className="py-3 space-y-2 text-xs text-[var(--text-secondary)] tabular-nums border-b border-[var(--border-subtle)]">
                    <div className="flex items-center justify-between">
                      <span>Total XP</span>
                      <span className="text-[var(--accent)] font-semibold">{totalXp} XP</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Lessons completed</span>
                      <span className="text-[var(--text-primary)] font-medium">
                        {completedLessonsTotal} / {totalLessons}
                      </span>
                    </div>
                  </div>
                  <div className="pt-3 space-y-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        handleLinkClick('dashboard');
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-primary)] transition-colors duration-150 cursor-pointer"
                    >
                      <LayoutDashboard className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                      <span>Open Student Dashboard</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        handleLinkClick('learn');
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-primary)] transition-colors duration-150 cursor-pointer"
                    >
                      <Compass className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                      <span>3D Training World</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        handleLinkClick('skills');
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-primary)] transition-colors duration-150 cursor-pointer"
                    >
                      <Compass className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                      <span>Interactive Skill Tree</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        handleLinkClick('profile');
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-primary)] transition-colors duration-150 cursor-pointer"
                    >
                      <LayoutDashboard className="h-4 w-4 text-[var(--badge-amber)]" aria-hidden="true" />
                      <span>Public Profile &amp; Certificates</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        handleLinkClick('appsec-lab');
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-primary)] transition-colors duration-150 cursor-pointer"
                    >
                      <ShieldCheck className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                      <span>AppSec Defense Lab</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        handleLinkClick('analytics');
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-primary)] transition-colors duration-150 cursor-pointer"
                    >
                      <Settings className="h-4 w-4 text-[var(--text-secondary)]" aria-hidden="true" />
                      <span>Growth Analytics (Admin)</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        onOpenSettings();
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-primary)] transition-colors duration-150 cursor-pointer"
                    >
                      <Settings className="h-4 w-4 text-[var(--text-secondary)]" aria-hidden="true" />
                      <span>Account Settings</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        onSignOut();
                      }}
                      className="mt-2 flex w-full items-center gap-2 rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors duration-150 cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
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
              className="min-h-[40px] rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-text)] hover:bg-[var(--accent-hover)] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-primary)]"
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
          className="flex lg:hidden h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="lg:hidden border-b border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 pb-6 pt-2 max-h-[calc(100dvh-4rem)] overflow-y-auto"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col divide-y divide-[var(--border-subtle)]">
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
                  className={`flex min-h-[48px] items-center justify-between text-left text-base font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded ${
                    isActive
                      ? 'text-[var(--accent)]'
                      : 'text-[var(--text-primary)] hover:text-[var(--accent)]'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && <span className="text-xs font-medium text-[var(--accent)]">Current</span>}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleLinkClick('dashboard')}
              className={`flex min-h-[48px] items-center justify-between text-left text-base font-medium transition-colors duration-150 cursor-pointer ${
                activeSection === 'dashboard'
                  ? 'text-[var(--accent)]'
                  : 'text-[var(--text-primary)] hover:text-[var(--accent)]'
              }`}
            >
              <span>Student Dashboard</span>
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('appsec-lab')}
              className={`flex min-h-[48px] items-center justify-between text-left text-base font-medium transition-colors duration-150 cursor-pointer ${
                activeSection === 'appsec-lab'
                  ? 'text-[var(--accent)]'
                  : 'text-[var(--text-primary)] hover:text-[var(--accent)]'
              }`}
            >
              <span>AppSec Defense Lab</span>
            </button>
          </nav>
          <div className="mt-6">
            {user ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3 text-sm text-[var(--text-secondary)]">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-lg border text-xs font-bold shrink-0 ${AVATAR_ACCENT_STYLES[user.avatarAccent].bg} ${AVATAR_ACCENT_STYLES[user.avatarAccent].border} ${AVATAR_ACCENT_STYLES[user.avatarAccent].text}`}
                  >
                    {getInitials(user.name)}
                  </span>
                  <div className="min-w-0">
                    <span className="font-semibold text-[var(--text-primary)] block truncate">{user.name}</span>
                    <span className="block text-xs text-[var(--text-secondary)] tabular-nums">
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
                    className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors duration-150 cursor-pointer"
                  >
                    <LayoutDashboard className="h-4 w-4 text-[var(--badge-amber)]" aria-hidden="true" />
                    <span>Certificates</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick('skills')}
                    className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors duration-150 cursor-pointer"
                  >
                    <Compass className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                    <span>Skill Tree</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenSettings();
                    }}
                    className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors duration-150 cursor-pointer"
                  >
                    <Settings className="h-4 w-4" aria-hidden="true" />
                    <span>Settings</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onSignOut();
                    }}
                    className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors duration-150 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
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
                className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-text)] hover:bg-[var(--accent-hover)] transition-colors duration-150 cursor-pointer"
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
