import { isSupabaseConfigured, supabase, supabaseConfigError } from '../utils/supabase';
import { generateInviteCode } from './constants';
import type {
  AcademicYearRecord,
  AssignmentSubmissionRecord,
  CampusActionResult,
  CampusAssignmentRecord,
  CampusClassRecord,
  CampusContext,
  CampusDashboardAnalytics,
  CampusInvitationRecord,
  CampusMemberRecord,
  CampusPlanId,
  CampusPlatformSettings,
  CollegeLeaderboardRow,
  CourseAssignmentRecord,
  DepartmentRecord,
  InstitutionApplicationPayload,
  SuperAdminOverview,
  VerificationStatus,
} from './types';

function formatCampusError(error: unknown, fallback = 'Campus request failed.'): string {
  if (!error) return fallback;
  const message =
    typeof error === 'string'
      ? error
      : error instanceof Error
        ? error.message
        : typeof (error as { message?: unknown }).message === 'string'
          ? (error as { message: string }).message
          : fallback;

  const lower = message.toLowerCase();
  if (
    lower.includes('could not find the function') ||
    (lower.includes('relation') && lower.includes('does not exist'))
  ) {
    return 'Campus database tables or RPC functions are not installed yet. Run supabase/migrations/20261229_cyberarena_campus.sql in your Supabase SQL Editor.';
  }
  if (lower.includes('row-level security')) {
    return 'Access denied by institution security policy. Verify your role and institution approval status.';
  }
  return message || fallback;
}

function ensureClient(): CampusActionResult<NonNullable<typeof supabase>> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      error:
        supabaseConfigError ??
        'Supabase is not configured. Configure VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to use CyberArena Campus.',
    };
  }
  return { ok: true, data: supabase };
}

export async function fetchCampusContext(): Promise<CampusActionResult<CampusContext>> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };

  const { data, error } = await client.data.rpc('get_my_campus_context');
  if (error) return { ok: false, error: formatCampusError(error) };

  const raw = (data ?? {}) as Partial<CampusContext>;
  return {
    ok: true,
    data: {
      isSuperAdmin: Boolean(raw.isSuperAdmin),
      memberships: Array.isArray(raw.memberships) ? raw.memberships : [],
      platformSettings: raw.platformSettings ?? {
        registrationsOpen: true,
        requireManualVerification: true,
        defaultPlanId: 'free_campus',
        supportEmail: 'campus@cyberarena.example',
      },
    },
  };
}

export async function submitInstitutionApplication(
  payload: InstitutionApplicationPayload,
): Promise<CampusActionResult<{ id: string; slug: string; verification_status: string }>> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };

  const { data, error } = await client.data.rpc('submit_institution_application', {
    p_name: payload.name,
    p_institution_type: payload.institutionType,
    p_official_email: payload.officialEmail,
    p_contact_number: payload.contactNumber,
    p_country: payload.country,
    p_city: payload.city,
    p_address: payload.address,
    p_website: payload.website,
    p_logo_url: payload.logoUrl,
    p_description: payload.description,
    p_admin_full_name: payload.adminFullName,
  });

  if (error) return { ok: false, error: formatCampusError(error) };
  return {
    ok: true,
    data: data as { id: string; slug: string; verification_status: string },
  };
}

export async function acceptInstitutionInvite(
  inviteCode: string,
): Promise<CampusActionResult<{ institutionId: string; institutionName: string; role: string }>> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };

  const { data, error } = await client.data.rpc('accept_institution_invite', {
    p_invite_code: inviteCode.trim().toUpperCase(),
  });

  if (error) return { ok: false, error: formatCampusError(error) };
  return {
    ok: true,
    data: data as { institutionId: string; institutionName: string; role: string },
  };
}

export async function fetchCampusDashboardAnalytics(
  institutionId: string,
): Promise<CampusActionResult<CampusDashboardAnalytics>> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };

  const { data, error } = await client.data.rpc('get_campus_dashboard_analytics', {
    p_institution_id: institutionId,
  });

  if (error) return { ok: false, error: formatCampusError(error) };
  return { ok: true, data: data as CampusDashboardAnalytics };
}

export async function fetchCollegeLeaderboard(): Promise<
  CampusActionResult<CollegeLeaderboardRow[]>
> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };

  const { data, error } = await client.data.rpc('get_campus_college_leaderboard');
  if (error) return { ok: false, error: formatCampusError(error) };
  return { ok: true, data: (Array.isArray(data) ? data : []) as CollegeLeaderboardRow[] };
}

export async function fetchDepartments(
  institutionId: string,
): Promise<CampusActionResult<DepartmentRecord[]>> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };

  const { data, error } = await client.data
    .from('departments')
    .select('id, institution_id, name, code, description, created_at')
    .eq('institution_id', institutionId)
    .order('name');

  if (error) return { ok: false, error: formatCampusError(error) };
  return {
    ok: true,
    data: (data ?? []).map((row) => ({
      id: row.id as string,
      institutionId: row.institution_id as string,
      name: row.name as string,
      code: (row.code as string) ?? '',
      description: (row.description as string) ?? '',
      createdAt: row.created_at as string,
    })),
  };
}

export async function createDepartment(
  institutionId: string,
  input: { name: string; code: string; description: string },
): Promise<CampusActionResult<DepartmentRecord>> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };

  const { data, error } = await client.data
    .from('departments')
    .insert({
      institution_id: institutionId,
      name: input.name.trim(),
      code: input.code.trim().toUpperCase(),
      description: input.description.trim(),
    })
    .select('id, institution_id, name, code, description, created_at')
    .single();

  if (error) return { ok: false, error: formatCampusError(error) };
  return {
    ok: true,
    data: {
      id: data.id as string,
      institutionId: data.institution_id as string,
      name: data.name as string,
      code: (data.code as string) ?? '',
      description: (data.description as string) ?? '',
      createdAt: data.created_at as string,
    },
  };
}

export async function deleteDepartment(departmentId: string): Promise<CampusActionResult> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };
  const { error } = await client.data.from('departments').delete().eq('id', departmentId);
  if (error) return { ok: false, error: formatCampusError(error) };
  return { ok: true };
}

export async function fetchAcademicYears(
  institutionId: string,
): Promise<CampusActionResult<AcademicYearRecord[]>> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };

  const { data, error } = await client.data
    .from('academic_years')
    .select('id, institution_id, label, starts_on, ends_on, is_current, created_at')
    .eq('institution_id', institutionId)
    .order('created_at', { ascending: false });

  if (error) return { ok: false, error: formatCampusError(error) };
  return {
    ok: true,
    data: (data ?? []).map((row) => ({
      id: row.id as string,
      institutionId: row.institution_id as string,
      label: row.label as string,
      startsOn: (row.starts_on as string | null) ?? null,
      endsOn: (row.ends_on as string | null) ?? null,
      isCurrent: Boolean(row.is_current),
      createdAt: row.created_at as string,
    })),
  };
}

export async function createAcademicYear(
  institutionId: string,
  input: { label: string; startsOn: string; endsOn: string; isCurrent: boolean },
): Promise<CampusActionResult<AcademicYearRecord>> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };

  const { data, error } = await client.data
    .from('academic_years')
    .insert({
      institution_id: institutionId,
      label: input.label.trim(),
      starts_on: input.startsOn || null,
      ends_on: input.endsOn || null,
      is_current: input.isCurrent,
    })
    .select('id, institution_id, label, starts_on, ends_on, is_current, created_at')
    .single();

  if (error) return { ok: false, error: formatCampusError(error) };
  return {
    ok: true,
    data: {
      id: data.id as string,
      institutionId: data.institution_id as string,
      label: data.label as string,
      startsOn: (data.starts_on as string | null) ?? null,
      endsOn: (data.ends_on as string | null) ?? null,
      isCurrent: Boolean(data.is_current),
      createdAt: data.created_at as string,
    },
  };
}

export async function fetchCampusClasses(
  institutionId: string,
): Promise<CampusActionResult<CampusClassRecord[]>> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };

  const [classesRes, csRes, ctRes] = await Promise.all([
    client.data
      .from('campus_classes')
      .select(
        'id, institution_id, department_id, academic_year_id, name, section, group_label, description, is_active, created_at',
      )
      .eq('institution_id', institutionId)
      .order('created_at', { ascending: false }),
    client.data
      .from('class_students')
      .select('class_id, user_id')
      .eq('institution_id', institutionId),
    client.data
      .from('class_teachers')
      .select('class_id, user_id')
      .eq('institution_id', institutionId),
  ]);

  if (classesRes.error) return { ok: false, error: formatCampusError(classesRes.error) };

  const studentsByClass = new Map<string, string[]>();
  for (const row of csRes.data ?? []) {
    const cid = row.class_id as string;
    const list = studentsByClass.get(cid) ?? [];
    list.push(row.user_id as string);
    studentsByClass.set(cid, list);
  }
  const teachersByClass = new Map<string, string[]>();
  for (const row of ctRes.data ?? []) {
    const cid = row.class_id as string;
    const list = teachersByClass.get(cid) ?? [];
    list.push(row.user_id as string);
    teachersByClass.set(cid, list);
  }

  return {
    ok: true,
    data: (classesRes.data ?? []).map((row) => ({
      id: row.id as string,
      institutionId: row.institution_id as string,
      departmentId: (row.department_id as string | null) ?? null,
      academicYearId: (row.academic_year_id as string | null) ?? null,
      name: row.name as string,
      section: (row.section as string) ?? 'A',
      groupLabel: (row.group_label as string) ?? '',
      description: (row.description as string) ?? '',
      isActive: Boolean(row.is_active),
      createdAt: row.created_at as string,
      studentIds: studentsByClass.get(row.id as string) ?? [],
      teacherIds: teachersByClass.get(row.id as string) ?? [],
    })),
  };
}

export async function createCampusClass(
  institutionId: string,
  input: {
    name: string;
    section: string;
    groupLabel: string;
    description: string;
    departmentId: string | null;
    academicYearId: string | null;
  },
): Promise<CampusActionResult<CampusClassRecord>> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };

  const { data, error } = await client.data
    .from('campus_classes')
    .insert({
      institution_id: institutionId,
      name: input.name.trim(),
      section: input.section.trim() || 'A',
      group_label: input.groupLabel.trim(),
      description: input.description.trim(),
      department_id: input.departmentId || null,
      academic_year_id: input.academicYearId || null,
    })
    .select(
      'id, institution_id, department_id, academic_year_id, name, section, group_label, description, is_active, created_at',
    )
    .single();

  if (error) return { ok: false, error: formatCampusError(error) };
  return {
    ok: true,
    data: {
      id: data.id as string,
      institutionId: data.institution_id as string,
      departmentId: (data.department_id as string | null) ?? null,
      academicYearId: (data.academic_year_id as string | null) ?? null,
      name: data.name as string,
      section: (data.section as string) ?? 'A',
      groupLabel: (data.group_label as string) ?? '',
      description: (data.description as string) ?? '',
      isActive: Boolean(data.is_active),
      createdAt: data.created_at as string,
      studentIds: [],
      teacherIds: [],
    },
  };
}

export async function fetchCampusMembers(
  institutionId: string,
): Promise<CampusActionResult<CampusMemberRecord[]>> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };

  const [membersRes, csRes, ctRes] = await Promise.all([
    client.data
      .from('institution_members')
      .select(
        'id, institution_id, user_id, role, status, department_id, student_code, title, email, joined_at, profiles(display_name, username, total_xp, streak_days)',
      )
      .eq('institution_id', institutionId)
      .order('joined_at', { ascending: false }),
    client.data
      .from('class_students')
      .select('class_id, user_id')
      .eq('institution_id', institutionId),
    client.data
      .from('class_teachers')
      .select('class_id, user_id')
      .eq('institution_id', institutionId),
  ]);

  if (membersRes.error) return { ok: false, error: formatCampusError(membersRes.error) };

  const classesByUser = new Map<string, string[]>();
  for (const row of [...(csRes.data ?? []), ...(ctRes.data ?? [])]) {
    const uid = row.user_id as string;
    const list = classesByUser.get(uid) ?? [];
    list.push(row.class_id as string);
    classesByUser.set(uid, list);
  }

  return {
    ok: true,
    data: (membersRes.data ?? []).map((row) => {
      const profileRaw = row.profiles as
        | { display_name?: string; username?: string; total_xp?: number; streak_days?: number }
        | Array<{ display_name?: string; username?: string; total_xp?: number; streak_days?: number }>
        | null;
      const profile = Array.isArray(profileRaw) ? profileRaw[0] : profileRaw;
      return {
        id: row.id as string,
        institutionId: row.institution_id as string,
        userId: row.user_id as string,
        role: row.role as CampusMemberRecord['role'],
        status: row.status as 'active' | 'inactive',
        departmentId: (row.department_id as string | null) ?? null,
        studentCode: (row.student_code as string | null) ?? null,
        title: (row.title as string) ?? '',
        email: (row.email as string) ?? '',
        joinedAt: row.joined_at as string,
        displayName: profile?.display_name ?? profile?.username ?? 'Learner',
        username: profile?.username ?? 'learner',
        totalXp: typeof profile?.total_xp === 'number' ? profile.total_xp : 0,
        streakDays: typeof profile?.streak_days === 'number' ? profile.streak_days : 0,
        lessonsCompleted: 0,
        ctfFlags: 0,
        classIds: Array.from(new Set(classesByUser.get(row.user_id as string) ?? [])),
      };
    }),
  };
}

export async function updateCampusMember(
  memberId: string,
  updates: {
    status?: 'active' | 'inactive';
    departmentId?: string | null;
    studentCode?: string | null;
    title?: string;
  },
): Promise<CampusActionResult> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };

  const patch: Record<string, unknown> = {};
  if (updates.status !== undefined) patch.status = updates.status;
  if (updates.departmentId !== undefined) patch.department_id = updates.departmentId || null;
  if (updates.studentCode !== undefined) patch.student_code = updates.studentCode?.trim() || null;
  if (updates.title !== undefined) patch.title = updates.title.trim();

  const { error } = await client.data.from('institution_members').update(patch).eq('id', memberId);
  if (error) return { ok: false, error: formatCampusError(error) };
  return { ok: true };
}

export async function assignMemberToClass(
  institutionId: string,
  classId: string,
  userId: string,
  role: 'student' | 'teacher',
): Promise<CampusActionResult> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };

  const table = role === 'student' ? 'class_students' : 'class_teachers';
  const { error } = await client.data.from(table).upsert(
    {
      institution_id: institutionId,
      class_id: classId,
      user_id: userId,
    },
    { onConflict: 'class_id,user_id', ignoreDuplicates: true },
  );
  if (error) return { ok: false, error: formatCampusError(error) };
  return { ok: true };
}

export async function removeMemberFromClass(
  classId: string,
  userId: string,
  role: 'student' | 'teacher',
): Promise<CampusActionResult> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };
  const table = role === 'student' ? 'class_students' : 'class_teachers';
  const { error } = await client.data
    .from(table)
    .delete()
    .eq('class_id', classId)
    .eq('user_id', userId);
  if (error) return { ok: false, error: formatCampusError(error) };
  return { ok: true };
}

export async function fetchInvitations(
  institutionId: string,
): Promise<CampusActionResult<CampusInvitationRecord[]>> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };

  const { data, error } = await client.data
    .from('institution_invitations')
    .select(
      'id, institution_id, email, full_name, role, department_id, class_id, student_code, invite_code, status, expires_at, created_at',
    )
    .eq('institution_id', institutionId)
    .order('created_at', { ascending: false });

  if (error) return { ok: false, error: formatCampusError(error) };
  return {
    ok: true,
    data: (data ?? []).map((row) => ({
      id: row.id as string,
      institutionId: row.institution_id as string,
      email: row.email as string,
      fullName: (row.full_name as string) ?? '',
      role: row.role as 'teacher' | 'student',
      departmentId: (row.department_id as string | null) ?? null,
      classId: (row.class_id as string | null) ?? null,
      studentCode: (row.student_code as string | null) ?? null,
      inviteCode: row.invite_code as string,
      status: row.status as CampusInvitationRecord['status'],
      expiresAt: row.expires_at as string,
      createdAt: row.created_at as string,
    })),
  };
}

export async function createInvitation(
  institutionId: string,
  input: {
    email: string;
    fullName: string;
    role: 'teacher' | 'student';
    departmentId: string | null;
    classId: string | null;
    studentCode?: string;
  },
  actorUserId?: string,
): Promise<CampusActionResult<CampusInvitationRecord>> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };

  const email = input.email.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return { ok: false, error: 'Please provide a valid email address.' };
  }

  const inviteCode = generateInviteCode(input.role === 'teacher' ? 'TCH' : 'STU');
  const { data, error } = await client.data
    .from('institution_invitations')
    .insert({
      institution_id: institutionId,
      email,
      full_name: input.fullName.trim(),
      role: input.role,
      department_id: input.departmentId || null,
      class_id: input.classId || null,
      student_code: input.studentCode?.trim() || null,
      invite_code: inviteCode,
      invited_by: actorUserId ?? null,
    })
    .select(
      'id, institution_id, email, full_name, role, department_id, class_id, student_code, invite_code, status, expires_at, created_at',
    )
    .single();

  if (error) {
    if (error.code === '23505') {
      return { ok: false, error: `A pending invitation already exists for ${email}.` };
    }
    return { ok: false, error: formatCampusError(error) };
  }

  return {
    ok: true,
    data: {
      id: data.id as string,
      institutionId: data.institution_id as string,
      email: data.email as string,
      fullName: (data.full_name as string) ?? '',
      role: data.role as 'teacher' | 'student',
      departmentId: (data.department_id as string | null) ?? null,
      classId: (data.class_id as string | null) ?? null,
      studentCode: (data.student_code as string | null) ?? null,
      inviteCode: data.invite_code as string,
      status: data.status as CampusInvitationRecord['status'],
      expiresAt: data.expires_at as string,
      createdAt: data.created_at as string,
    },
  };
}

export async function revokeInvitation(inviteId: string): Promise<CampusActionResult> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };
  const { error } = await client.data
    .from('institution_invitations')
    .update({ status: 'revoked' })
    .eq('id', inviteId);
  if (error) return { ok: false, error: formatCampusError(error) };
  return { ok: true };
}

export async function fetchCourseAssignments(
  institutionId: string,
): Promise<CampusActionResult<CourseAssignmentRecord[]>> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };

  const { data, error } = await client.data
    .from('course_assignments')
    .select(
      'id, institution_id, class_id, course_id, title, learning_goal, goal_xp, due_date, created_at',
    )
    .eq('institution_id', institutionId)
    .order('created_at', { ascending: false });

  if (error) return { ok: false, error: formatCampusError(error) };
  return {
    ok: true,
    data: (data ?? []).map((row) => ({
      id: row.id as string,
      institutionId: row.institution_id as string,
      classId: row.class_id as string,
      courseId: row.course_id as string,
      title: row.title as string,
      learningGoal: (row.learning_goal as string) ?? '',
      goalXp: typeof row.goal_xp === 'number' ? row.goal_xp : 200,
      dueDate: (row.due_date as string | null) ?? null,
      createdAt: row.created_at as string,
    })),
  };
}

export async function createCourseAssignment(
  institutionId: string,
  input: {
    classId: string;
    courseId: string;
    title: string;
    learningGoal: string;
    goalXp: number;
    dueDate: string | null;
  },
  actorUserId?: string,
): Promise<CampusActionResult<CourseAssignmentRecord>> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };

  const { data, error } = await client.data
    .from('course_assignments')
    .insert({
      institution_id: institutionId,
      class_id: input.classId,
      course_id: input.courseId,
      title: input.title.trim(),
      learning_goal: input.learningGoal.trim(),
      goal_xp: Math.max(0, Math.min(10000, Math.round(input.goalXp))),
      due_date: input.dueDate || null,
      assigned_by: actorUserId ?? null,
    })
    .select(
      'id, institution_id, class_id, course_id, title, learning_goal, goal_xp, due_date, created_at',
    )
    .single();

  if (error) {
    if (error.code === '23505') {
      return { ok: false, error: 'That learning path is already assigned to this class.' };
    }
    return { ok: false, error: formatCampusError(error) };
  }

  return {
    ok: true,
    data: {
      id: data.id as string,
      institutionId: data.institution_id as string,
      classId: data.class_id as string,
      courseId: data.course_id as string,
      title: data.title as string,
      learningGoal: (data.learning_goal as string) ?? '',
      goalXp: typeof data.goal_xp === 'number' ? data.goal_xp : 200,
      dueDate: (data.due_date as string | null) ?? null,
      createdAt: data.created_at as string,
    },
  };
}

export async function fetchCampusAssignments(
  institutionId: string,
): Promise<CampusActionResult<CampusAssignmentRecord[]>> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };

  const { data, error } = await client.data
    .from('campus_assignments')
    .select(
      'id, institution_id, class_id, target_type, target_id, title, instructions, due_date, max_points, xp_reward, created_at',
    )
    .eq('institution_id', institutionId)
    .order('created_at', { ascending: false });

  if (error) return { ok: false, error: formatCampusError(error) };
  return {
    ok: true,
    data: (data ?? []).map((row) => ({
      id: row.id as string,
      institutionId: row.institution_id as string,
      classId: row.class_id as string,
      targetType: row.target_type as CampusAssignmentRecord['targetType'],
      targetId: (row.target_id as string) ?? '',
      title: row.title as string,
      instructions: (row.instructions as string) ?? '',
      dueDate: (row.due_date as string | null) ?? null,
      maxPoints: typeof row.max_points === 'number' ? row.max_points : 100,
      xpReward: typeof row.xp_reward === 'number' ? row.xp_reward : 100,
      createdAt: row.created_at as string,
    })),
  };
}

export async function createCampusAssignment(
  institutionId: string,
  input: {
    classId: string;
    targetType: CampusAssignmentRecord['targetType'];
    targetId: string;
    title: string;
    instructions: string;
    dueDate: string | null;
    maxPoints: number;
    xpReward: number;
  },
  actorUserId?: string,
): Promise<CampusActionResult<CampusAssignmentRecord>> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };

  const { data, error } = await client.data
    .from('campus_assignments')
    .insert({
      institution_id: institutionId,
      class_id: input.classId,
      target_type: input.targetType,
      target_id: input.targetId.trim(),
      title: input.title.trim(),
      instructions: input.instructions.trim(),
      due_date: input.dueDate || null,
      max_points: Math.max(0, Math.min(1000, Math.round(input.maxPoints))),
      xp_reward: Math.max(0, Math.min(2000, Math.round(input.xpReward))),
      created_by: actorUserId ?? null,
    })
    .select(
      'id, institution_id, class_id, target_type, target_id, title, instructions, due_date, max_points, xp_reward, created_at',
    )
    .single();

  if (error) return { ok: false, error: formatCampusError(error) };
  return {
    ok: true,
    data: {
      id: data.id as string,
      institutionId: data.institution_id as string,
      classId: data.class_id as string,
      targetType: data.target_type as CampusAssignmentRecord['targetType'],
      targetId: (data.target_id as string) ?? '',
      title: data.title as string,
      instructions: (data.instructions as string) ?? '',
      dueDate: (data.due_date as string | null) ?? null,
      maxPoints: typeof data.max_points === 'number' ? data.max_points : 100,
      xpReward: typeof data.xp_reward === 'number' ? data.xp_reward : 100,
      createdAt: data.created_at as string,
    },
  };
}

export async function fetchAssignmentSubmissions(
  institutionId: string,
): Promise<CampusActionResult<AssignmentSubmissionRecord[]>> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };

  const { data, error } = await client.data
    .from('assignment_submissions')
    .select(
      'id, institution_id, assignment_id, student_user_id, status, submission_note, feedback, score, submitted_at, reviewed_at, profiles!assignment_submissions_student_user_id_fkey(display_name, username)',
    )
    .eq('institution_id', institutionId)
    .order('updated_at', { ascending: false });

  if (error) return { ok: false, error: formatCampusError(error) };
  return {
    ok: true,
    data: (data ?? []).map((row) => {
      const profileRaw = row.profiles as
        | { display_name?: string; username?: string }
        | Array<{ display_name?: string; username?: string }>
        | null;
      const profile = Array.isArray(profileRaw) ? profileRaw[0] : profileRaw;
      return {
        id: row.id as string,
        institutionId: row.institution_id as string,
        assignmentId: row.assignment_id as string,
        studentUserId: row.student_user_id as string,
        studentName: profile?.display_name ?? profile?.username ?? 'Student',
        studentUsername: profile?.username ?? '',
        status: row.status as AssignmentSubmissionRecord['status'],
        submissionNote: (row.submission_note as string) ?? '',
        feedback: (row.feedback as string) ?? '',
        score: typeof row.score === 'number' ? row.score : null,
        submittedAt: (row.submitted_at as string | null) ?? null,
        reviewedAt: (row.reviewed_at as string | null) ?? null,
      };
    }),
  };
}

export async function submitStudentAssignment(
  institutionId: string,
  assignmentId: string,
  studentUserId: string,
  note: string,
): Promise<CampusActionResult> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };

  const { error } = await client.data.from('assignment_submissions').upsert(
    {
      institution_id: institutionId,
      assignment_id: assignmentId,
      student_user_id: studentUserId,
      status: 'submitted',
      submission_note: note.trim(),
      submitted_at: new Date().toISOString(),
    },
    { onConflict: 'assignment_id,student_user_id' },
  );

  if (error) return { ok: false, error: formatCampusError(error) };
  return { ok: true };
}

export async function reviewStudentSubmission(
  submissionId: string,
  reviewerUserId: string,
  score: number | null,
  feedback: string,
): Promise<CampusActionResult> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };

  const { error } = await client.data
    .from('assignment_submissions')
    .update({
      status: 'reviewed',
      score,
      feedback: feedback.trim(),
      reviewed_by: reviewerUserId,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', submissionId);

  if (error) return { ok: false, error: formatCampusError(error) };
  return { ok: true };
}

export async function updateInstitutionProfile(
  institutionId: string,
  updates: {
    name: string;
    officialEmail: string;
    contactNumber: string;
    country: string;
    city: string;
    address: string;
    website: string;
    logoUrl: string;
    description: string;
  },
): Promise<CampusActionResult> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };

  const { error } = await client.data
    .from('institutions')
    .update({
      name: updates.name.trim(),
      official_email: updates.officialEmail.trim().toLowerCase(),
      contact_number: updates.contactNumber.trim(),
      country: updates.country.trim(),
      city: updates.city.trim(),
      address: updates.address.trim(),
      website: updates.website.trim() || null,
      logo_url: updates.logoUrl.trim() || null,
      description: updates.description.trim(),
    })
    .eq('id', institutionId);

  if (error) return { ok: false, error: formatCampusError(error) };
  return { ok: true };
}

// Super Admin APIs
export async function fetchSuperAdminOverview(): Promise<CampusActionResult<SuperAdminOverview>> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };

  const { data, error } = await client.data.rpc('get_super_admin_overview');
  if (error) return { ok: false, error: formatCampusError(error) };
  return { ok: true, data: data as SuperAdminOverview };
}

export async function superAdminReviewInstitution(
  institutionId: string,
  decision: VerificationStatus,
  reason?: string,
): Promise<CampusActionResult> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };

  const { error } = await client.data.rpc('super_admin_review_institution', {
    p_institution_id: institutionId,
    p_decision: decision,
    p_reason: reason?.trim() || null,
  });

  if (error) return { ok: false, error: formatCampusError(error) };
  return { ok: true };
}

export async function superAdminUpdateInstitutionPlan(
  institutionId: string,
  planId: CampusPlanId,
): Promise<CampusActionResult> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };

  const { error } = await client.data.rpc('super_admin_update_institution_plan', {
    p_institution_id: institutionId,
    p_plan_id: planId,
  });

  if (error) return { ok: false, error: formatCampusError(error) };
  return { ok: true };
}

export async function superAdminUpdatePlatformSettings(
  settings: CampusPlatformSettings,
  actorUserId: string,
): Promise<CampusActionResult> {
  const client = ensureClient();
  if (!client.ok || !client.data) return { ok: false, error: client.error };

  const { error } = await client.data
    .from('campus_platform_settings')
    .update({
      registrations_open: settings.registrationsOpen,
      require_manual_verification: settings.requireManualVerification,
      default_plan_id: settings.defaultPlanId,
      support_email: settings.supportEmail.trim(),
      updated_by: actorUserId,
      updated_at: new Date().toISOString(),
    })
    .eq('id', 1);

  if (error) return { ok: false, error: formatCampusError(error) };
  return { ok: true };
}
