export type InstitutionType =
  | 'College'
  | 'University'
  | 'School'
  | 'Technical Institute'
  | 'Training Center';

export type VerificationStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export type CampusMemberRole = 'college_admin' | 'teacher' | 'student';

export type CampusPlanId = 'free_campus' | 'campus_pro' | 'campus_enterprise';

export type CampusRouteView =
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
  | 'campus-admin';

export interface InstitutionPlan {
  id: CampusPlanId;
  name: string;
  description?: string;
  maxStudents: number;
  maxTeachers: number;
  maxClasses: number;
  storageMb: number;
  analyticsTier: 'basic' | 'advanced' | 'enterprise';
  monthlyPriceCents?: number;
}

export interface InstitutionSummary {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  institutionType: InstitutionType;
  officialEmail: string;
  contactNumber: string;
  country: string;
  city: string;
  address: string;
  website: string | null;
  description: string;
  planId: CampusPlanId;
  verificationStatus: VerificationStatus;
  rejectionReason: string | null;
  adminFullName: string;
  adminEmail: string;
  verifiedAt: string | null;
  createdAt: string;
}

export interface CampusMembership {
  membershipId: string;
  institutionId: string;
  role: CampusMemberRole;
  status: 'active' | 'inactive';
  departmentId: string | null;
  studentCode: string | null;
  institution: InstitutionSummary;
  plan: InstitutionPlan;
}

export interface CampusPlatformSettings {
  registrationsOpen: boolean;
  requireManualVerification: boolean;
  defaultPlanId: CampusPlanId;
  supportEmail: string;
}

export interface CampusContext {
  isSuperAdmin: boolean;
  memberships: CampusMembership[];
  platformSettings: CampusPlatformSettings;
}

export interface DepartmentRecord {
  id: string;
  institutionId: string;
  name: string;
  code: string;
  description: string;
  createdAt: string;
}

export interface AcademicYearRecord {
  id: string;
  institutionId: string;
  label: string;
  startsOn: string | null;
  endsOn: string | null;
  isCurrent: boolean;
  createdAt: string;
}

export interface CampusClassRecord {
  id: string;
  institutionId: string;
  departmentId: string | null;
  academicYearId: string | null;
  name: string;
  section: string;
  groupLabel: string;
  description: string;
  isActive: boolean;
  createdAt: string;
  studentIds: string[];
  teacherIds: string[];
}

export interface CampusMemberRecord {
  id: string;
  institutionId: string;
  userId: string;
  role: CampusMemberRole;
  status: 'active' | 'inactive';
  departmentId: string | null;
  studentCode: string | null;
  title: string;
  email: string;
  joinedAt: string;
  displayName: string;
  username: string;
  totalXp: number;
  streakDays: number;
  lessonsCompleted: number;
  ctfFlags: number;
  classIds: string[];
}

export interface CampusInvitationRecord {
  id: string;
  institutionId: string;
  email: string;
  fullName: string;
  role: 'teacher' | 'student';
  departmentId: string | null;
  classId: string | null;
  studentCode: string | null;
  inviteCode: string;
  status: 'pending' | 'accepted' | 'revoked' | 'expired';
  expiresAt: string;
  createdAt: string;
}

export interface CourseAssignmentRecord {
  id: string;
  institutionId: string;
  classId: string;
  courseId: string;
  title: string;
  learningGoal: string;
  goalXp: number;
  dueDate: string | null;
  createdAt: string;
}

export interface CampusAssignmentRecord {
  id: string;
  institutionId: string;
  classId: string;
  targetType: 'course' | 'room' | 'ctf' | 'custom';
  targetId: string;
  title: string;
  instructions: string;
  dueDate: string | null;
  maxPoints: number;
  xpReward: number;
  createdAt: string;
}

export interface AssignmentSubmissionRecord {
  id: string;
  institutionId: string;
  assignmentId: string;
  studentUserId: string;
  studentName?: string;
  studentUsername?: string;
  status: 'not_started' | 'in_progress' | 'submitted' | 'reviewed';
  submissionNote: string;
  feedback: string;
  score: number | null;
  submittedAt: string | null;
  reviewedAt: string | null;
}

export interface CampusDashboardAnalytics {
  summary: {
    scope: 'admin' | 'teacher';
    totalStudents: number;
    activeStudents: number;
    totalTeachers: number;
    totalClasses: number;
    averageStudentXp: number;
    activeLearners7d: number;
    totalCompletions30d: number;
    ctfSolves: number;
    pendingAssignments: number;
    courseCompletionPct: number;
  };
  enrollmentSeries: Array<{ period: string; enrolled: number }>;
  weeklyActiveSeries: Array<{ period: string; activeLearners: number; activities: number }>;
  courseCompletion: Array<{
    courseId: string;
    label: string;
    completedLessons: number;
    completionPct: number;
  }>;
  departmentPerformance: Array<{ department: string; students: number; avgXp: number }>;
  ctfParticipation: Array<{ period: string; flagsSolved: number; participants: number }>;
  leaderboard: Array<{
    userId: string;
    displayName: string;
    username: string;
    department: string;
    verifiedXp: number;
    totalXp: number;
    streakDays: number;
    ctfFlags: number;
    lessonsCompleted: number;
  }>;
  recentActivity: Array<{
    id: string;
    action: string;
    entityType: string;
    meta: Record<string, unknown>;
    actorName: string;
    createdAt: string;
  }>;
}

export interface CollegeLeaderboardRow {
  id: string;
  name: string;
  institutionType: InstitutionType;
  country: string;
  city: string;
  studentCount: number;
  avgXp: number;
  totalVerifiedXp: number;
}

export interface SuperAdminInstitutionRow extends InstitutionSummary {
  studentsCount: number;
  teachersCount: number;
  classesCount: number;
}

export interface SuperAdminOverview {
  summary: {
    totalInstitutions: number;
    pendingApplications: number;
    approvedInstitutions: number;
    rejectedInstitutions: number;
    suspendedInstitutions: number;
    totalStudents: number;
    totalTeachers: number;
    totalClasses: number;
    platformLearningEvents30d: number;
  };
  growthSeries: Array<{ month: string; applications: number; approved: number }>;
  institutions: SuperAdminInstitutionRow[];
}

export interface CampusActionResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
}

export interface InstitutionApplicationPayload {
  name: string;
  institutionType: InstitutionType;
  officialEmail: string;
  contactNumber: string;
  country: string;
  city: string;
  address: string;
  website: string;
  logoUrl: string;
  description: string;
  adminFullName: string;
}
