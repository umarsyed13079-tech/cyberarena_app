import { useEffect } from 'react';
import { COURSES } from '../data/courses';
import { getRoomBySlug } from '../data/roomsData';
import type { RouteState } from '../types';

interface RouteMeta {
  title: string;
  description: string;
}

function getRouteMeta(route: RouteState): RouteMeta {
  switch (route.view) {
    case 'home':
      return {
        title: 'CyberArena — Learn. Practice. Defend.',
        description:
          'Master cybersecurity through immersive missions, hands-on browser labs, CTF challenges, and beginner-friendly courses in Networking, Linux, Python, and Web Security.',
      };
    case 'welcome':
      return {
        title: 'Start Your Cyber Journey | CyberArena',
        description:
          'Pick your experience level and interests to get a personalized beginner cybersecurity learning roadmap and complete your first mission.',
      };
    case 'learn':
      return {
        title: '3D Cyber Command Center | CyberArena',
        description:
          'Explore CyberArena interactive training zones for Networking, Linux, Python, and Web Security inside a futuristic 3D cyber training world.',
      };
    case 'learn-paths':
      return {
        title: 'Cybersecurity Learning Paths | CyberArena',
        description:
          'Follow guided beginner-to-practitioner cybersecurity paths across Networking, Linux, Python scripting, and Web Security fundamentals.',
      };
    case 'rooms':
      return {
        title: 'Interactive Training Rooms | CyberArena',
        description:
          'Practice hands-on cybersecurity skills in 20 guided TryHackMe-style training rooms featuring safe simulated terminals, hints, and quizzes.',
      };
    case 'room-detail': {
      const room = route.roomSlug ? getRoomBySlug(route.roomSlug) : null;
      return room
        ? {
            title: `${room.title} — Training Room | CyberArena`,
            description: `${room.description} Complete guided exercises, simulated terminal tasks, and security checks in this ${room.difficulty} CyberArena room.`,
          }
        : {
            title: 'Training Room | CyberArena',
            description: 'Interactive cybersecurity training room with safe simulated labs and quizzes.',
          };
    }
    case 'courses':
      return {
        title: 'Free Cybersecurity Courses | CyberArena',
        description:
          'Browse free beginner cybersecurity courses covering Networking Fundamentals, Linux Essentials, Python Scripting, and Web Security.',
      };
    case 'course-detail': {
      const course = COURSES.find((c) => c.slug === route.courseSlug);
      return course
        ? {
            title: `${course.title} | CyberArena`,
            description: course.catalogDescription,
          }
        : {
            title: 'Course Overview | CyberArena',
            description: 'Structured beginner cybersecurity course with lessons and hands-on lab.',
          };
    }
    case 'lesson': {
      const course = COURSES.find((c) => c.slug === route.courseSlug);
      const lesson = course?.lessons.find((l) => l.slug === route.lessonSlug);
      return course && lesson
        ? {
            title: `${lesson.title} — ${course.shortTitle} | CyberArena`,
            description: lesson.summary,
          }
        : {
            title: 'Cybersecurity Lesson | CyberArena',
            description: 'Step-by-step beginner cybersecurity lesson with interactive examples.',
          };
    }
    case 'academy':
      return {
        title: 'Web Security Academy | CyberArena',
        description:
          'Train across Apprentice, Practitioner, and Expert web security labs featuring simulated vulnerable apps, proxy tools, mystery labs, and exams.',
      };
    case 'ctf':
      return {
        title: 'CTF Arena — Capture The Flag | CyberArena',
        description:
          'Solve beginner-to-intermediate Capture The Flag cybersecurity challenges across web, networking, Linux, forensics, and scripting.',
      };
    case 'practice':
      return {
        title: 'Practice Labs & Terminal Sandbox | CyberArena',
        description:
          'Run safe simulated Linux and networking commands and validate your cybersecurity problem-solving skills directly in your browser.',
      };
    case 'community':
      return {
        title: 'Cybersecurity Community, Q&A & Teams | CyberArena',
        description:
          'Ask questions, join cybersecurity teams, collaborate on weekly community challenges, invite friends, and grow together on CyberArena.',
      };
    case 'skills':
      return {
        title: 'Interactive Cybersecurity Skill Tree | CyberArena',
        description:
          'Map your cybersecurity mastery across Networking, Linux, Python, Web Security, and CTF nodes with progress rings and guided unlocks.',
      };
    case 'guides':
      return {
        title: 'Beginner Cybersecurity Guides | CyberArena',
        description:
          'Read clear, practical beginner tutorials on IP addressing, Linux commands, Python security scripts, and OWASP web vulnerabilities.',
      };
    case 'pricing':
      return {
        title: 'Free & Pro Plans | CyberArena',
        description:
          'Start learning cybersecurity for free forever. Compare CyberArena Free core training against planned Pro lab and analytics upgrades.',
      };
    case 'profile':
      return {
        title: 'Achievement Profile & Certificates | CyberArena',
        description:
          'Showcase your cybersecurity XP, unlocked badges, challenge results, and downloadable CyberArena completion certificates.',
      };
    case 'analytics':
      return {
        title: 'Growth Analytics (Admin) | CyberArena',
        description: 'Local growth funnel analytics view for CyberArena administrators.',
      };
    case 'appsec-lab':
      return {
        title: 'AppSec Defense Lab — XSS & Password Entropy | CyberArena',
        description:
          'Practice browser-only application security defenses: compare simulated vulnerable HTML vs escaped output for XSS payloads and calculate live password entropy and crack times.',
      };
    case 'campus-landing':
      return {
        title: 'CyberArena Campus — Institutional Cybersecurity Platform',
        description:
          'Multi-tenant cybersecurity education management for colleges, universities, schools, and training centers.',
      };
    case 'campus-register':
      return {
        title: 'Register Your Institution | CyberArena Campus',
        description:
          'Submit your college or training institution application for verification on CyberArena Campus.',
      };
    case 'campus-dashboard':
    case 'campus-students':
    case 'campus-teachers':
    case 'campus-classes':
    case 'campus-courses':
    case 'campus-assignments':
    case 'campus-analytics':
    case 'campus-settings':
    case 'campus-admin':
      return {
        title: 'Campus Management Console | CyberArena Campus',
        description:
          'Manage cohorts, classes, teachers, assignments, analytics, and institutional verification securely on CyberArena Campus.',
      };
    case 'dashboard':
      return {
        title: 'Student Dashboard | CyberArena',
        description:
          'Track your cybersecurity XP, daily challenges, learning streaks, weekly goals, and personalized next lessons in CyberArena.',
      };
    case 'login':
      return {
        title: 'Sign In or Create Account | CyberArena',
        description:
          'Create a free CyberArena learner profile to save progress, earn badges, join teams, and track your cybersecurity streak.',
      };
  }
}

function upsertMeta(selector: string, attribute: 'name' | 'property', key: string, content: string) {
  let tag = document.querySelector<HTMLMetaElement>(selector);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attribute, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

export function useRouteMeta(route: RouteState) {
  useEffect(() => {
    const meta = getRouteMeta(route);
    document.title = meta.title;
    upsertMeta('meta[name="description"]', 'name', 'description', meta.description);
    upsertMeta('meta[property="og:title"]', 'property', 'og:title', meta.title);
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', meta.description);
    upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', meta.title);
    upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', meta.description);

    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    const ogImageUrl = `${window.location.origin}/og-image.jpg`;
    upsertMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
    upsertMeta('meta[property="og:image"]', 'property', 'og:image', ogImageUrl);
    upsertMeta('meta[name="twitter:image"]', 'name', 'twitter:image', ogImageUrl);

    let canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', canonicalUrl);
  }, [route]);
}
