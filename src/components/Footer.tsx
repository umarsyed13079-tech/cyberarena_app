import { memo } from 'react';
import { Globe, Mail, Share2, TerminalSquare } from 'lucide-react';
import { BrandMark } from './BrandMark';
import type { Course } from '../types';

const CURRENT_YEAR = new Date().getFullYear();

interface FooterProps {
  courses: Course[];
  onNavigate: (sectionId: string) => void;
  onSelectCourse: (course: Course) => void;
  onOpenLogin: () => void;
  onOpenDeployChecklist?: () => void;
  onOpenAnalyticsPreferences?: () => void;
}

export const Footer = memo(function Footer({
  courses,
  onNavigate,
  onSelectCourse,
  onOpenLogin,
  onOpenDeployChecklist,
  onOpenAnalyticsPreferences,
}: FooterProps) {
  return (
    <footer className="footer-stable bg-[var(--bg-primary)] pt-16 pb-12 border-t border-[var(--border-subtle)]">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[var(--border-subtle)]">
          {/* Brand Column */}
          <div className="md:col-span-4">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="flex items-center gap-2 text-lg font-bold text-[var(--text-primary)] cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              <BrandMark className="h-6 w-6" />
              <span>
                Cyber<span className="text-[var(--accent)]">Arena</span>
              </span>
            </button>
            <p className="mt-2 text-sm font-medium text-[var(--accent)]">Learn. Practice. Defend.</p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[var(--text-secondary)]">
              An interactive cybersecurity training platform built around hands-on missions,
              safe browser labs, and structured learning paths.
            </p>

            <div className="mt-6 flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('learn')}
                aria-label="Explore CyberArena 3D World"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors duration-150 cursor-pointer"
              >
                <Globe className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('rooms')}
                aria-label="Open Training Rooms"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors duration-150 cursor-pointer"
              >
                <TerminalSquare className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('ctf')}
                aria-label="Share CTF Arena"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors duration-150 cursor-pointer"
              >
                <Share2 className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('community')}
                aria-label="Get help in CyberArena Community"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors duration-150 cursor-pointer"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Learning Paths */}
          <div className="md:col-span-3">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Learning Paths
            </h3>
            <ul className="mt-4 space-y-2 text-sm text-[var(--text-secondary)]">
              {courses.map((course) => (
                <li key={course.id}>
                  <button
                    type="button"
                    onClick={() => onSelectCourse(course)}
                    className="hover:text-[var(--accent)] transition-colors duration-150 cursor-pointer text-left"
                  >
                    {course.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Training Resources */}
          <div className="md:col-span-3">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Training Resources
            </h3>
            <ul className="mt-4 space-y-2 text-sm text-[var(--text-secondary)]">
              {[
                { id: 'academy', label: 'Web Security Academy' },
                { id: 'learn', label: '3D Training World' },
                { id: 'rooms', label: 'Training Rooms' },
                { id: 'ctf', label: 'CTF Arena' },
                { id: 'practice', label: 'Practice Labs' },
                { id: 'appsec-lab', label: 'AppSec Defense Lab' },
                { id: 'leaderboard', label: 'Leaderboard Preview' },
              ].map((link) => (
                <li key={link.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate(link.id)}
                    className="hover:text-[var(--accent)] transition-colors duration-150 cursor-pointer"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Platform */}
          <div className="md:col-span-2">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Platform
            </h3>
            <ul className="mt-4 space-y-2 text-sm text-[var(--text-secondary)]">
              <li>
                <button type="button" onClick={() => onNavigate('about')} className="hover:text-[var(--accent)] transition-colors duration-150 cursor-pointer">
                  About
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('privacy')} className="hover:text-[var(--accent)] transition-colors duration-150 cursor-pointer">
                  Privacy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('dashboard')} className="hover:text-[var(--accent)] transition-colors duration-150 cursor-pointer">
                  Student Dashboard
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('welcome')} className="hover:text-[var(--accent)] transition-colors duration-150 cursor-pointer">
                  Welcome Guide
                </button>
              </li>
              <li>
                <button type="button" onClick={onOpenLogin} className="hover:text-[var(--accent)] transition-colors duration-150 cursor-pointer">
                  Login / Get Started
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('community')} className="hover:text-[var(--accent)] transition-colors duration-150 cursor-pointer">
                  Help &amp; Support
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('skills')} className="hover:text-[var(--accent)] transition-colors duration-150 cursor-pointer">
                  Skill Tree
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('guides')} className="hover:text-[var(--accent)] transition-colors duration-150 cursor-pointer">
                  Beginner Guides
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('pricing')} className="hover:text-[var(--accent)] transition-colors duration-150 cursor-pointer">
                  Free Plan &amp; Status
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('profile')} className="hover:text-[var(--accent)] transition-colors duration-150 cursor-pointer">
                  Certificates
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('analytics')} className="hover:text-[var(--accent)] transition-colors duration-150 cursor-pointer">
                  Growth Analytics (Admin)
                </button>
              </li>
              {onOpenDeployChecklist && (
                <li>
                  <button type="button" onClick={onOpenDeployChecklist} className="hover:text-[var(--accent)] transition-colors duration-150 cursor-pointer">
                    Deploy Checklist
                  </button>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[var(--text-secondary)]">
          <p>© {CURRENT_YEAR} CyberArena. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-4">
            <p>Controlled, authorized cybersecurity education · All labs run in safe browser simulations.</p>
            {onOpenAnalyticsPreferences && (
              <button
                type="button"
                onClick={onOpenAnalyticsPreferences}
                className="text-[var(--accent)] underline decoration-[var(--accent)]/40 underline-offset-4 hover:decoration-[var(--accent)] transition-colors duration-150 cursor-pointer"
              >
                Analytics Privacy
              </button>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
});
