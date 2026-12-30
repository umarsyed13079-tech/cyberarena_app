export type CourseCategory = 'foundations' | 'code-web';

export type CourseTopic = 'networking' | 'linux' | 'python' | 'web-security';

export type CourseFilter = 'all' | CourseCategory | 'in-progress';

export type CatalogFilter = 'all' | CourseTopic;

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type AppView =
  | 'home'
  | 'welcome'
  | 'learn'
  | 'learn-paths'
  | 'rooms'
  | 'room-detail'
  | 'courses'
  | 'course-detail'
  | 'lesson'
  | 'practice'
  | 'ctf'
  | 'academy'
  | 'community'
  | 'skills'
  | 'pricing'
  | 'profile'
  | 'guides'
  | 'analytics'
  | 'appsec-lab'
  | 'campus-landing'
  | 'campus-register'
  | 'campus-dashboard'
  | 'campus-students'
  | 'campus-teachers'
  | 'campus-classes'
  | 'campus-courses'
  | 'campus-assignments'
  | 'campus-analytics'
  | 'campus-settings'
  | 'campus-admin'
  | 'dashboard'
  | 'login';

export interface RouteState {
  view: AppView;
  courseSlug?: string;
  lessonSlug?: string;
  roomSlug?: string;
  profileUsername?: string;
}

export interface CtfChallenge {
  id: string;
  title: string;
  category: string;
  difficulty: DifficultyLevel;
  xp: number;
  scenario: string;
  prompt: string;
  artifactLabel: string;
  artifactCode: string;
  flagPlaceholder: string;
  acceptedFlags: string[];
  hint: string;
  explanation: string;
}

export interface TerminalMission {
  id: string;
  title: string;
  difficulty: DifficultyLevel;
  xp: number;
  objective: string;
  hint: string;
  completionDetail: string;
}

export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
}

export interface ActivityEntry {
  id: string;
  label: string;
  category: 'lesson' | 'lab' | 'challenge' | 'terminal' | 'mission';
  xpDelta: number;
  timestamp: string;
}

export interface LevelInfo {
  level: number;
  title: string;
  minXp: number;
  nextXp: number | null;
}

export interface LessonContent {
  overview: string;
  keyPoints: string[];
  exampleLabel: string;
  exampleCode: string;
  takeaway: string;
}

export interface CourseLesson {
  id: string;
  slug: string;
  title: string;
  duration: string;
  summary: string;
  content?: LessonContent;
}

export interface PracticeLab {
  title: string;
  scenario: string;
  prompt: string;
  artifactLabel: string;
  artifactCode: string;
  inputPlaceholder: string;
  expectedAnswers: string[];
  hint: string;
  successMessage: string;
  explanation: string;
  mode: 'terminal' | 'code' | 'http';
}

export interface Course {
  id: string;
  slug: CourseTopic;
  index: string;
  title: string;
  shortTitle: string;
  topic: CourseTopic;
  topicLabel: string;
  category: CourseCategory;
  categoryLabel: string;
  level: string;
  catalogLevel: string;
  duration: string;
  lessonCount: number;
  image: string;
  imageAlt: string;
  description: string;
  catalogDescription: string;
  outcomes: string[];
  lessons: CourseLesson[];
  lab: PracticeLab;
}

export type AvatarAccent = 'cyan' | 'blue' | 'emerald' | 'indigo' | 'amber';

export interface PasswordStrength {
  score: number;
  percent: number;
  label: 'Very Weak' | 'Weak' | 'Fair' | 'Strong' | 'Very Strong';
  entropyBits: number;
  crackTimeLabel: string;
  checks: {
    length: boolean;
    longLength: boolean;
    uppercase: boolean;
    lowercase: boolean;
    number: boolean;
    symbol: boolean;
    noCommonPattern: boolean;
    noPersonalInfo: boolean;
  };
  warnings: string[];
  suggestion: string;
}

export interface LocalAccountRecord {
  id: string;
  name: string;
  username: string;
  email: string;
  role: string;
  bio: string;
  focusTrack: CourseTopic;
  avatarAccent: AvatarAccent;
  passwordSalt: string;
  passwordHash: string;
  recoverySalt: string;
  recoveryHash: string;
  joinedAt: string;
  lastLoginAt: string;
}

export interface AuthResult {
  ok: boolean;
  error?: string;
  message?: string;
  requiresEmailConfirmation?: boolean;
  recoveryCode?: string;
  lockedSeconds?: number;
}

export interface UserProfile {
  id: string;
  name: string;
  username: string;
  email: string;
  role: string;
  bio: string;
  focusTrack: CourseTopic;
  avatarAccent: AvatarAccent;
  joinedAt: string;
  lastLoginAt: string;
  isDemo?: boolean;
  referralCode?: string;
  totalXp?: number;
  streakDays?: number;
}

export interface ArenaProgress {
  completedLessons: Record<string, string[]>;
  completedLabs: string[];
  solvedChallenges: string[];
  completedTerminalMissions: string[];
  completedAppSecChallenges: string[];
  claimedDailyMissions: Record<string, string[]>;
  dailyStats: Record<
    string,
    {
      lessons: number;
      challenges: number;
      terminalCommands: number;
    }
  >;
  activeDates: string[];
  activityLog: ActivityEntry[];
  activeCourseId: string | null;
}
