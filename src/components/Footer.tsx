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
    <footer className="footer-stable relative min-h-[420px] overflow-hidden bg-[#060b16] pt-16 pb-12 border-t border-cyan-500/15">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/45 to-transparent" />
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/[0.08]">
          {/* Brand Column */}
          <div className="md:col-span-4">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="flex items-center gap-2.5 text-lg font-bold text-white cursor-pointer"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              <span className="flex items-center justify-center rounded-lg border border-cyan-400/30 bg-cyan-500/10 p-1.5 shadow-[0_0_18px_-4px_rgba(34,211,238,0.6)]">
                <BrandMark className="h-5 w-5" />
              </span>
              <span className="tracking-[0.04em]">
                CYBER<span className="text-cyan-300">ARENA</span>
              </span>
            </button>
            <p className="mt-3 text-sm font-semibold text-cyan-300">Learn. Practice. Defend.</p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-400">
              An interactive cybersecurity training platform built around hands-on missions,
              safe browser labs, and structured learning paths.
            </p>

            {/* Social / Community Links */}
            <div className="mt-6 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('learn')}
                aria-label="Explore CyberArena 3D World"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#1d3356] bg-[#0b1424] text-slate-300 hover:border-cyan-400/60 hover:text-cyan-300 transition-colors cursor-pointer"
              >
                <Globe className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('rooms')}
                aria-label="Open Training Rooms"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#1d3356] bg-[#0b1424] text-slate-300 hover:border-cyan-400/60 hover:text-cyan-300 transition-colors cursor-pointer"
              >
                <TerminalSquare className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('ctf')}
                aria-label="Share CTF Arena"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#1d3356] bg-[#0b1424] text-slate-300 hover:border-cyan-400/60 hover:text-cyan-300 transition-colors cursor-pointer"
              >
                <Share2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('community')}
                aria-label="Get help in CyberArena Community"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#1d3356] bg-[#0b1424] text-slate-300 hover:border-cyan-400/60 hover:text-cyan-300 transition-colors cursor-pointer"
              >
                <Mail className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Learning Paths Column */}
          <div className="md:col-span-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Learning Paths
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              {courses.map((course) => (
                <li key={course.id}>
                  <button
                    type="button"
                    onClick={() => onSelectCourse(course)}
                    className="hover:text-cyan-300 transition-colors cursor-pointer text-left"
                  >
                    {course.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Training Resources Column */}
          <div className="md:col-span-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Training Resources
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('academy')}
                  className="hover:text-cyan-300 transition-colors cursor-pointer"
                >
                  Web Security Academy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('learn')}
                  className="hover:text-cyan-300 transition-colors cursor-pointer"
                >
                  3D Training World
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('rooms')}
                  className="hover:text-cyan-300 transition-colors cursor-pointer"
                >
                  Training Rooms
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('ctf')}
                  className="hover:text-cyan-300 transition-colors cursor-pointer"
                >
                  CTF Arena
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('practice')}
                  className="hover:text-cyan-300 transition-colors cursor-pointer"
                >
                  Practice Labs
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('appsec-lab')}
                  className="hover:text-cyan-300 transition-colors cursor-pointer"
                >
                  AppSec Defense Lab
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('leaderboard')}
                  className="hover:text-cyan-300 transition-colors cursor-pointer"
                >
                  Leaderboard Preview
                </button>
              </li>
            </ul>
          </div>

          {/* Platform & Contact Column */}
          <div className="md:col-span-2">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="hover:text-cyan-300 transition-colors cursor-pointer"
                >
                  About
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="hover:text-cyan-300 transition-colors cursor-pointer"
                >
                  Student Dashboard
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('welcome')}
                  className="hover:text-cyan-300 transition-colors cursor-pointer"
                >
                  Welcome Guide
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="hover:text-cyan-300 transition-colors cursor-pointer"
                >
                  Login / Get Started
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('community')}
                  className="hover:text-cyan-300 transition-colors cursor-pointer"
                >
                  Help &amp; Support
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('skills')}
                  className="hover:text-cyan-300 transition-colors cursor-pointer"
                >
                  Skill Tree
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('guides')}
                  className="hover:text-cyan-300 transition-colors cursor-pointer"
                >
                  Beginner Guides
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('community')}
                  className="hover:text-cyan-300 transition-colors cursor-pointer"
                >
                  Community
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('pricing')}
                  className="hover:text-cyan-300 transition-colors cursor-pointer"
                >
                  Free Plan &amp; Status
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('profile')}
                  className="hover:text-cyan-300 transition-colors cursor-pointer"
                >
                  Certificates
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('analytics')}
                  className="hover:text-cyan-300 transition-colors cursor-pointer"
                >
                  Growth Analytics (Admin)
                </button>
              </li>
              {onOpenDeployChecklist && (
                <li>
                  <button
                    type="button"
                    onClick={onOpenDeployChecklist}
                    className="hover:text-cyan-300 transition-colors cursor-pointer"
                  >
                    Deploy Checklist
                  </button>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {CURRENT_YEAR} CyberArena. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <p>Controlled, authorized cybersecurity education · All labs run in safe browser simulations.</p>
            {onOpenAnalyticsPreferences && (
              <button
                type="button"
                onClick={onOpenAnalyticsPreferences}
                className="text-slate-300 underline decoration-slate-600 underline-offset-4 hover:text-cyan-300 hover:decoration-cyan-400/60 transition-colors cursor-pointer"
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
