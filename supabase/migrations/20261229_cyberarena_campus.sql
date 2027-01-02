-- ==============================================================================
-- CyberArena Campus — Multi-Tenant Institutional Education Management Migration
-- Project: https://jdwmigwmjrbbjaehumil.supabase.co
-- Run this in Supabase Dashboard -> SQL Editor AFTER:
--   1. Existing base schema (profiles, user_progress, growth_events, etc.)
--   2. supabase/migrations/20261229_auth_profile_trigger_fix.sql
--   3. supabase/migrations/20261229_growth_analytics_production.sql
--
-- Safety guarantees:
--   - 100% idempotent (safe to re-run).
--   - Does NOT drop existing tables or overwrite existing learner data.
--   - Strict multi-tenant Row Level Security (RLS) on every campus table.
--   - Privileged operations enforced inside SECURITY DEFINER RPC functions.
--   - Unapproved institutions cannot manage students, teachers, or classes.
--   - Client requests can never self-assign college_admin or super_admin roles.
-- ==============================================================================

create extension if not exists pgcrypto;

-- ------------------------------------------------------------------------------
-- 1. Configurable Subscription Plan Catalog (pricing-ready, no billing active)
-- ------------------------------------------------------------------------------
create table if not exists public.institution_plans (
  id text primary key,
  name text not null,
  description text not null default '',
  max_students int not null check (max_students > 0),
  max_teachers int not null check (max_teachers > 0),
  max_classes int not null check (max_classes > 0),
  storage_mb int not null check (storage_mb > 0),
  analytics_tier text not null check (analytics_tier in ('basic', 'advanced', 'enterprise')),
  monthly_price_cents int not null default 0 check (monthly_price_cents >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.institution_plans (
  id, name, description, max_students, max_teachers, max_classes, storage_mb, analytics_tier, monthly_price_cents
)
values
  (
    'free_campus',
    'Free Campus',
    'Launch cybersecurity cohorts with essential classroom management and core analytics.',
    100, 10, 10, 500, 'basic', 0
  ),
  (
    'campus_pro',
    'Campus Pro',
    'Scale across departments with expanded cohorts, CSV reporting, and advanced analytics.',
    1000, 75, 100, 5120, 'advanced', 29900
  ),
  (
    'campus_enterprise',
    'Campus Enterprise',
    'University-wide deployment with custom capacity, priority verification, and full reporting.',
    25000, 1000, 2000, 51200, 'enterprise', 0
  )
on conflict (id) do nothing;

-- ------------------------------------------------------------------------------
-- 2. Platform Settings (single-row configuration managed by super_admin)
-- ------------------------------------------------------------------------------
create table if not exists public.campus_platform_settings (
  id int primary key default 1 check (id = 1),
  registrations_open boolean not null default true,
  require_manual_verification boolean not null default true,
  default_plan_id text not null default 'free_campus' references public.institution_plans(id),
  support_email text not null default 'campus@cyberarena.example',
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

insert into public.campus_platform_settings (id)
values (1)
on conflict (id) do nothing;

-- ------------------------------------------------------------------------------
-- 3. Institutions (Colleges, Universities, Schools, Institutes, Training Centers)
-- ------------------------------------------------------------------------------
create table if not exists public.institutions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 160),
  slug text not null unique,
  logo_url text,
  institution_type text not null check (
    institution_type in ('College', 'University', 'School', 'Technical Institute', 'Training Center')
  ),
  official_email text not null,
  contact_number text not null default '',
  country text not null,
  city text not null,
  address text not null default '',
  website text,
  description text not null default '',
  plan_id text not null default 'free_campus' references public.institution_plans(id),
  verification_status text not null default 'pending' check (
    verification_status in ('pending', 'approved', 'rejected', 'suspended')
  ),
  rejection_reason text,
  applicant_user_id uuid not null references public.profiles(id) on delete restrict,
  admin_full_name text not null,
  admin_email text not null,
  verified_by uuid references public.profiles(id) on delete set null,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint institutions_logo_url_safe check (
    logo_url is null or logo_url = '' or logo_url ~* '^https?://'
  ),
  constraint institutions_website_safe check (
    website is null or website = '' or website ~* '^https?://'
  )
);

create index if not exists idx_institutions_status on public.institutions (verification_status, created_at desc);
create index if not exists idx_institutions_applicant on public.institutions (applicant_user_id);

-- ------------------------------------------------------------------------------
-- 4. Departments & Academic Years (strictly tenant-scoped)
-- ------------------------------------------------------------------------------
create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 2 and 120),
  code text not null default '',
  description text not null default '',
  created_at timestamptz not null default now(),
  unique (institution_id, name)
);

create index if not exists idx_departments_institution on public.departments (institution_id);

create table if not exists public.academic_years (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete cascade,
  label text not null check (char_length(trim(label)) between 2 and 60),
  starts_on date,
  ends_on date,
  is_current boolean not null default false,
  created_at timestamptz not null default now(),
  unique (institution_id, label)
);

create index if not exists idx_academic_years_institution on public.academic_years (institution_id);

-- ------------------------------------------------------------------------------
-- 5. Institution Memberships & Invitations
-- ------------------------------------------------------------------------------
create table if not exists public.institution_members (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('college_admin', 'teacher', 'student')),
  status text not null default 'active' check (status in ('active', 'inactive')),
  department_id uuid references public.departments(id) on delete set null,
  student_code text,
  title text not null default '',
  email text not null default '',
  joined_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (institution_id, user_id)
);

create index if not exists idx_inst_members_user on public.institution_members (user_id);
create index if not exists idx_inst_members_inst_role on public.institution_members (institution_id, role, status);
create unique index if not exists idx_inst_members_student_code
  on public.institution_members (institution_id, lower(student_code))
  where student_code is not null and student_code <> '';

-- ------------------------------------------------------------------------------
-- 6. Classes, Enrollments & Teaching Assignments
-- ------------------------------------------------------------------------------
create table if not exists public.campus_classes (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete cascade,
  department_id uuid references public.departments(id) on delete set null,
  academic_year_id uuid references public.academic_years(id) on delete set null,
  name text not null check (char_length(trim(name)) between 2 and 120),
  section text not null default 'A',
  group_label text not null default '',
  description text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_campus_classes_institution on public.campus_classes (institution_id, is_active);

create table if not exists public.institution_invitations (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role text not null check (role in ('teacher', 'student')),
  department_id uuid references public.departments(id) on delete set null,
  class_id uuid references public.campus_classes(id) on delete set null,
  student_code text,
  invite_code text not null unique,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked', 'expired')),
  invited_by uuid references public.profiles(id) on delete set null,
  accepted_by uuid references public.profiles(id) on delete set null,
  accepted_at timestamptz,
  expires_at timestamptz not null default (now() + interval '30 days'),
  created_at timestamptz not null default now()
);

create index if not exists idx_inst_invites_inst_status on public.institution_invitations (institution_id, status, created_at desc);
create unique index if not exists idx_inst_invites_unique_pending_email
  on public.institution_invitations (institution_id, lower(email))
  where status = 'pending';

create table if not exists public.class_students (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete cascade,
  class_id uuid not null references public.campus_classes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  enrolled_at timestamptz not null default now(),
  unique (class_id, user_id)
);

create index if not exists idx_class_students_inst_class on public.class_students (institution_id, class_id);
create index if not exists idx_class_students_user on public.class_students (user_id);

create table if not exists public.class_teachers (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete cascade,
  class_id uuid not null references public.campus_classes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  assigned_at timestamptz not null default now(),
  unique (class_id, user_id)
);

create index if not exists idx_class_teachers_inst_class on public.class_teachers (institution_id, class_id);
create index if not exists idx_class_teachers_user on public.class_teachers (user_id);

-- ------------------------------------------------------------------------------
-- 7. Course Assignments, Assessments, Submissions & Activity Audit Log
-- ------------------------------------------------------------------------------
create table if not exists public.course_assignments (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete cascade,
  class_id uuid not null references public.campus_classes(id) on delete cascade,
  course_id text not null check (
    course_id in (
      'networking-fundamentals',
      'linux-fundamentals',
      'python-for-cybersecurity',
      'web-security-fundamentals'
    )
  ),
  title text not null check (char_length(trim(title)) between 2 and 140),
  learning_goal text not null default '',
  goal_xp int not null default 200 check (goal_xp >= 0 and goal_xp <= 10000),
  due_date timestamptz,
  assigned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (class_id, course_id)
);

create index if not exists idx_course_assignments_inst on public.course_assignments (institution_id, class_id);

create table if not exists public.campus_assignments (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete cascade,
  class_id uuid not null references public.campus_classes(id) on delete cascade,
  target_type text not null check (target_type in ('course', 'room', 'ctf', 'custom')),
  target_id text not null default '',
  title text not null check (char_length(trim(title)) between 2 and 160),
  instructions text not null default '',
  due_date timestamptz,
  max_points int not null default 100 check (max_points >= 0 and max_points <= 1000),
  xp_reward int not null default 100 check (xp_reward >= 0 and xp_reward <= 2000),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_campus_assignments_inst_class on public.campus_assignments (institution_id, class_id, due_date);

create table if not exists public.assignment_submissions (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete cascade,
  assignment_id uuid not null references public.campus_assignments(id) on delete cascade,
  student_user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'not_started' check (
    status in ('not_started', 'in_progress', 'submitted', 'reviewed')
  ),
  submission_note text not null default '',
  feedback text not null default '',
  score int check (score is null or (score >= 0 and score <= 1000)),
  submitted_at timestamptz,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (assignment_id, student_user_id)
);

create index if not exists idx_assignment_subs_inst on public.assignment_submissions (institution_id, assignment_id);
create index if not exists idx_assignment_subs_student on public.assignment_submissions (student_user_id);

create table if not exists public.institution_activity (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid references public.institutions(id) on delete cascade,
  actor_user_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null default 'institution',
  entity_id text,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_inst_activity_inst_created on public.institution_activity (institution_id, created_at desc);

-- ------------------------------------------------------------------------------
-- 8. Updated-at & Cross-Tenant Integrity Triggers
-- ------------------------------------------------------------------------------
create or replace function public.campus_set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_institutions_updated_at on public.institutions;
create trigger trg_institutions_updated_at
  before update on public.institutions
  for each row execute function public.campus_set_updated_at();

drop trigger if exists trg_inst_members_updated_at on public.institution_members;
create trigger trg_inst_members_updated_at
  before update on public.institution_members
  for each row execute function public.campus_set_updated_at();

drop trigger if exists trg_campus_classes_updated_at on public.campus_classes;
create trigger trg_campus_classes_updated_at
  before update on public.campus_classes
  for each row execute function public.campus_set_updated_at();

drop trigger if exists trg_campus_assignments_updated_at on public.campus_assignments;
create trigger trg_campus_assignments_updated_at
  before update on public.campus_assignments
  for each row execute function public.campus_set_updated_at();

drop trigger if exists trg_assignment_subs_updated_at on public.assignment_submissions;
create trigger trg_assignment_subs_updated_at
  before update on public.assignment_submissions
  for each row execute function public.campus_set_updated_at();

-- Prevent cross-tenant ID injection on class enrollments & assignments
create or replace function public.enforce_same_institution_class_ref()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_class_inst uuid;
begin
  select institution_id into v_class_inst
  from public.campus_classes
  where id = new.class_id;

  if v_class_inst is null then
    raise exception 'Referenced class does not exist.' using errcode = '23503';
  end if;

  if v_class_inst <> new.institution_id then
    raise exception 'Cross-institution reference rejected.' using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_class_students_tenant on public.class_students;
create trigger trg_class_students_tenant
  before insert or update on public.class_students
  for each row execute function public.enforce_same_institution_class_ref();

drop trigger if exists trg_class_teachers_tenant on public.class_teachers;
create trigger trg_class_teachers_tenant
  before insert or update on public.class_teachers
  for each row execute function public.enforce_same_institution_class_ref();

drop trigger if exists trg_course_assignments_tenant on public.course_assignments;
create trigger trg_course_assignments_tenant
  before insert or update on public.course_assignments
  for each row execute function public.enforce_same_institution_class_ref();

drop trigger if exists trg_campus_assignments_tenant on public.campus_assignments;
create trigger trg_campus_assignments_tenant
  before insert or update on public.campus_assignments
  for each row execute function public.enforce_same_institution_class_ref();

create or replace function public.enforce_same_institution_submission()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_assign_inst uuid;
begin
  select institution_id into v_assign_inst
  from public.campus_assignments
  where id = new.assignment_id;

  if v_assign_inst is null then
    raise exception 'Referenced assignment does not exist.' using errcode = '23503';
  end if;

  if v_assign_inst <> new.institution_id then
    raise exception 'Cross-institution submission rejected.' using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_assignment_subs_tenant on public.assignment_submissions;
create trigger trg_assignment_subs_tenant
  before insert or update on public.assignment_submissions
  for each row execute function public.enforce_same_institution_submission();

-- ------------------------------------------------------------------------------
-- 9. Role & Security Verification Helpers (SECURITY DEFINER, safe search_path)
-- ------------------------------------------------------------------------------
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role in ('admin', 'super_admin')
  );
$$;

-- Keep legacy helper aligned with super_admin support
create or replace function public.is_cyberarena_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_super_admin();
$$;

create or replace function public.prevent_profile_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and new.role is distinct from old.role then
    if not public.is_super_admin() then
      raise exception 'Only CyberArena super administrators can change platform roles.'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_profile_role_escalation on public.profiles;
create trigger trg_prevent_profile_role_escalation
  before update on public.profiles
  for each row execute function public.prevent_profile_role_escalation();

create or replace function public.is_institution_approved(p_institution_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.institutions
    where id = p_institution_id
      and verification_status = 'approved'
  );
$$;

create or replace function public.my_institution_role(p_institution_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.institution_members
  where institution_id = p_institution_id
    and user_id = auth.uid()
    and status = 'active'
  limit 1;
$$;

create or replace function public.is_college_admin(p_institution_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_super_admin() or (
    public.is_institution_approved(p_institution_id)
    and public.my_institution_role(p_institution_id) = 'college_admin'
  );
$$;

create or replace function public.is_institution_member(p_institution_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_super_admin() or exists (
    select 1
    from public.institution_members
    where institution_id = p_institution_id
      and user_id = auth.uid()
      and status = 'active'
  );
$$;

create or replace function public.is_institution_staff(p_institution_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_super_admin() or (
    public.is_institution_approved(p_institution_id)
    and public.my_institution_role(p_institution_id) in ('college_admin', 'teacher')
  );
$$;

create or replace function public.teacher_can_access_class(p_class_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.campus_classes c
    join public.class_teachers ct on ct.class_id = c.id
    where c.id = p_class_id
      and ct.user_id = auth.uid()
      and public.is_institution_approved(c.institution_id)
      and public.my_institution_role(c.institution_id) = 'teacher'
  );
$$;

create or replace function public.member_can_access_class(p_class_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.campus_classes c
    where c.id = p_class_id
      and (
        public.is_college_admin(c.institution_id)
        or public.teacher_can_access_class(c.id)
        or (
          public.is_institution_approved(c.institution_id)
          and exists (
            select 1 from public.class_students cs
            where cs.class_id = c.id and cs.user_id = auth.uid()
          )
        )
      )
  );
$$;

create or replace function public.teacher_can_access_student(
  p_institution_id uuid,
  p_student_user_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.class_teachers ct
    join public.class_students cs on cs.class_id = ct.class_id
    where ct.institution_id = p_institution_id
      and cs.institution_id = p_institution_id
      and ct.user_id = auth.uid()
      and cs.user_id = p_student_user_id
      and public.is_institution_approved(p_institution_id)
      and public.my_institution_role(p_institution_id) = 'teacher'
  );
$$;

-- Prevent students from modifying grading fields on assignment_submissions
create or replace function public.guard_submission_updates()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  if public.is_college_admin(new.institution_id)
     or public.teacher_can_access_student(new.institution_id, new.student_user_id) then
    return new;
  end if;

  -- Student updating their own submission: lock down score, feedback, reviewed_*
  if auth.uid() = old.student_user_id then
    if new.score is distinct from old.score
       or new.feedback is distinct from old.feedback
       or new.reviewed_by is distinct from old.reviewed_by
       or new.reviewed_at is distinct from old.reviewed_at
       or new.status = 'reviewed' then
      raise exception 'Students cannot modify scores, feedback, or review status.'
        using errcode = '42501';
    end if;
    return new;
  end if;

  raise exception 'Not authorized to update this submission.' using errcode = '42501';
end;
$$;

drop trigger if exists trg_guard_submission_updates on public.assignment_submissions;
create trigger trg_guard_submission_updates
  before update on public.assignment_submissions
  for each row execute function public.guard_submission_updates();

revoke all on function public.is_super_admin() from public;
grant execute on function public.is_super_admin() to authenticated;
revoke all on function public.is_institution_approved(uuid) from public;
grant execute on function public.is_institution_approved(uuid) to authenticated;
revoke all on function public.my_institution_role(uuid) from public;
grant execute on function public.my_institution_role(uuid) to authenticated;
revoke all on function public.is_college_admin(uuid) from public;
grant execute on function public.is_college_admin(uuid) to authenticated;
revoke all on function public.is_institution_member(uuid) from public;
grant execute on function public.is_institution_member(uuid) to authenticated;
revoke all on function public.is_institution_staff(uuid) from public;
grant execute on function public.is_institution_staff(uuid) to authenticated;
revoke all on function public.teacher_can_access_class(uuid) from public;
grant execute on function public.teacher_can_access_class(uuid) to authenticated;
revoke all on function public.member_can_access_class(uuid) from public;
grant execute on function public.member_can_access_class(uuid) to authenticated;
revoke all on function public.teacher_can_access_student(uuid, uuid) from public;
grant execute on function public.teacher_can_access_student(uuid, uuid) to authenticated;

-- ------------------------------------------------------------------------------
-- 10. Enable Strict Multi-Tenant Row Level Security on All Campus Tables
-- ------------------------------------------------------------------------------
alter table public.institution_plans enable row level security;
alter table public.campus_platform_settings enable row level security;
alter table public.institutions enable row level security;
alter table public.departments enable row level security;
alter table public.academic_years enable row level security;
alter table public.institution_members enable row level security;
alter table public.campus_classes enable row level security;
alter table public.institution_invitations enable row level security;
alter table public.class_students enable row level security;
alter table public.class_teachers enable row level security;
alter table public.course_assignments enable row level security;
alter table public.campus_assignments enable row level security;
alter table public.assignment_submissions enable row level security;
alter table public.institution_activity enable row level security;

-- Plans: readable publicly so registration/landing page can show pricing tiers
drop policy if exists "Plans readable by everyone" on public.institution_plans;
create policy "Plans readable by everyone" on public.institution_plans
  for select using (is_active = true or public.is_super_admin());

drop policy if exists "Super admin manages plans" on public.institution_plans;
create policy "Super admin manages plans" on public.institution_plans
  for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

-- Platform settings
drop policy if exists "Authenticated read platform settings" on public.campus_platform_settings;
create policy "Authenticated read platform settings" on public.campus_platform_settings
  for select to anon, authenticated using (true);

drop policy if exists "Super admin updates platform settings" on public.campus_platform_settings;
create policy "Super admin updates platform settings" on public.campus_platform_settings
  for update to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

-- Institutions: strictly visible to own members, applicant, or super_admin
drop policy if exists "Read own or super_admin institutions" on public.institutions;
create policy "Read own or super_admin institutions" on public.institutions
  for select to authenticated
  using (
    public.is_super_admin()
    or applicant_user_id = auth.uid()
    or public.is_institution_member(id)
  );

drop policy if exists "College admin updates own institution profile" on public.institutions;
create policy "College admin updates own institution profile" on public.institutions
  for update to authenticated
  using (public.is_college_admin(id))
  with check (
    public.is_super_admin()
    or (
      public.is_college_admin(id)
      and verification_status = (select i.verification_status from public.institutions i where i.id = institutions.id)
      and plan_id = (select i.plan_id from public.institutions i where i.id = institutions.id)
    )
  );

-- Direct client INSERT into institutions is blocked; use submit_institution_application() RPC
drop policy if exists "No direct client institution inserts" on public.institutions;
create policy "No direct client institution inserts" on public.institutions
  for insert to authenticated
  with check (false);

-- Departments
drop policy if exists "Members read own institution departments" on public.departments;
create policy "Members read own institution departments" on public.departments
  for select to authenticated
  using (public.is_super_admin() or (public.is_institution_approved(institution_id) and public.is_institution_member(institution_id)));

drop policy if exists "College admin manages departments" on public.departments;
create policy "College admin manages departments" on public.departments
  for all to authenticated
  using (public.is_college_admin(institution_id))
  with check (public.is_college_admin(institution_id));

-- Academic Years
drop policy if exists "Members read own academic years" on public.academic_years;
create policy "Members read own academic years" on public.academic_years
  for select to authenticated
  using (public.is_super_admin() or (public.is_institution_approved(institution_id) and public.is_institution_member(institution_id)));

drop policy if exists "College admin manages academic years" on public.academic_years;
create policy "College admin manages academic years" on public.academic_years
  for all to authenticated
  using (public.is_college_admin(institution_id))
  with check (public.is_college_admin(institution_id));

-- Institution Members
drop policy if exists "Scoped read institution members" on public.institution_members;
create policy "Scoped read institution members" on public.institution_members
  for select to authenticated
  using (
    public.is_super_admin()
    or user_id = auth.uid()
    or public.is_college_admin(institution_id)
    or public.teacher_can_access_student(institution_id, user_id)
  );

drop policy if exists "College admin manages members" on public.institution_members;
create policy "College admin manages members" on public.institution_members
  for all to authenticated
  using (public.is_college_admin(institution_id))
  with check (
    public.is_super_admin()
    or (
      public.is_college_admin(institution_id)
      and role in ('teacher', 'student')
    )
  );

-- Campus Classes
drop policy if exists "Scoped read campus classes" on public.campus_classes;
create policy "Scoped read campus classes" on public.campus_classes
  for select to authenticated
  using (public.member_can_access_class(id));

drop policy if exists "College admin manages classes" on public.campus_classes;
create policy "College admin manages classes" on public.campus_classes
  for all to authenticated
  using (public.is_college_admin(institution_id))
  with check (public.is_college_admin(institution_id));

-- Invitations: only college_admin or super_admin (or teacher creating student invites for own class)
drop policy if exists "College admin reads invitations" on public.institution_invitations;
create policy "College admin reads invitations" on public.institution_invitations
  for select to authenticated
  using (public.is_college_admin(institution_id));

drop policy if exists "College admin manages invitations" on public.institution_invitations;
create policy "College admin manages invitations" on public.institution_invitations
  for all to authenticated
  using (public.is_college_admin(institution_id))
  with check (public.is_college_admin(institution_id) and role in ('teacher', 'student'));

-- Class Students
drop policy if exists "Scoped read class students" on public.class_students;
create policy "Scoped read class students" on public.class_students
  for select to authenticated
  using (
    public.is_college_admin(institution_id)
    or user_id = auth.uid()
    or public.teacher_can_access_class(class_id)
  );

drop policy if exists "College admin manages class students" on public.class_students;
create policy "College admin manages class students" on public.class_students
  for all to authenticated
  using (public.is_college_admin(institution_id))
  with check (public.is_college_admin(institution_id));

-- Class Teachers
drop policy if exists "Scoped read class teachers" on public.class_teachers;
create policy "Scoped read class teachers" on public.class_teachers
  for select to authenticated
  using (
    public.is_college_admin(institution_id)
    or user_id = auth.uid()
    or public.member_can_access_class(class_id)
  );

drop policy if exists "College admin manages class teachers" on public.class_teachers;
create policy "College admin manages class teachers" on public.class_teachers
  for all to authenticated
  using (public.is_college_admin(institution_id))
  with check (public.is_college_admin(institution_id));

-- Course Assignments
drop policy if exists "Scoped read course assignments" on public.course_assignments;
create policy "Scoped read course assignments" on public.course_assignments
  for select to authenticated
  using (public.member_can_access_class(class_id));

drop policy if exists "Staff manages course assignments" on public.course_assignments;
create policy "Staff manages course assignments" on public.course_assignments
  for all to authenticated
  using (public.is_college_admin(institution_id) or public.teacher_can_access_class(class_id))
  with check (public.is_college_admin(institution_id) or public.teacher_can_access_class(class_id));

-- Campus Assignments
drop policy if exists "Scoped read campus assignments" on public.campus_assignments;
create policy "Scoped read campus assignments" on public.campus_assignments
  for select to authenticated
  using (public.member_can_access_class(class_id));

drop policy if exists "Staff manages campus assignments" on public.campus_assignments;
create policy "Staff manages campus assignments" on public.campus_assignments
  for all to authenticated
  using (public.is_college_admin(institution_id) or public.teacher_can_access_class(class_id))
  with check (public.is_college_admin(institution_id) or public.teacher_can_access_class(class_id));

-- Assignment Submissions
drop policy if exists "Scoped read assignment submissions" on public.assignment_submissions;
create policy "Scoped read assignment submissions" on public.assignment_submissions
  for select to authenticated
  using (
    student_user_id = auth.uid()
    or public.is_college_admin(institution_id)
    or public.teacher_can_access_student(institution_id, student_user_id)
  );

drop policy if exists "Student inserts own submission" on public.assignment_submissions;
create policy "Student inserts own submission" on public.assignment_submissions
  for insert to authenticated
  with check (
    student_user_id = auth.uid()
    and status in ('in_progress', 'submitted')
    and score is null
    and feedback = ''
    and reviewed_by is null
    and exists (
      select 1
      from public.campus_assignments a
      where a.id = assignment_id
        and a.institution_id = institution_id
        and public.member_can_access_class(a.class_id)
    )
  );

drop policy if exists "Scoped update assignment submissions" on public.assignment_submissions;
create policy "Scoped update assignment submissions" on public.assignment_submissions
  for update to authenticated
  using (
    student_user_id = auth.uid()
    or public.is_college_admin(institution_id)
    or public.teacher_can_access_student(institution_id, student_user_id)
  )
  with check (
    student_user_id = auth.uid()
    or public.is_college_admin(institution_id)
    or public.teacher_can_access_student(institution_id, student_user_id)
  );

-- Institution Activity
drop policy if exists "Scoped read institution activity" on public.institution_activity;
create policy "Scoped read institution activity" on public.institution_activity
  for select to authenticated
  using (
    public.is_super_admin()
    or (institution_id is not null and public.is_college_admin(institution_id))
  );

drop policy if exists "Scoped insert institution activity" on public.institution_activity;
create policy "Scoped insert institution activity" on public.institution_activity
  for insert to authenticated
  with check (
    actor_user_id = auth.uid()
    and (
      public.is_super_admin()
      or (institution_id is not null and public.is_institution_staff(institution_id))
    )
  );

-- ------------------------------------------------------------------------------
-- 11. Secure Privileged Database Functions (RPCs)
-- ------------------------------------------------------------------------------

-- 11a. Submit institution registration application (ALWAYS forces pending)
create or replace function public.submit_institution_application(
  p_name text,
  p_institution_type text,
  p_official_email text,
  p_contact_number text,
  p_country text,
  p_city text,
  p_address text,
  p_website text,
  p_logo_url text,
  p_description text,
  p_admin_full_name text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_open boolean;
  v_default_plan text;
  v_slug text;
  v_inst_id uuid;
begin
  if v_uid is null then
    raise exception 'Please sign in before submitting an institution application.' using errcode = '42501';
  end if;

  select registrations_open, default_plan_id
  into v_open, v_default_plan
  from public.campus_platform_settings where id = 1;

  if coalesce(v_open, true) = false then
    raise exception 'New institution registrations are temporarily paused.' using errcode = '42501';
  end if;

  select email into v_email from auth.users where id = v_uid;

  if p_name is null or char_length(trim(p_name)) < 2 then
    raise exception 'Institution name must be at least 2 characters.' using errcode = '22023';
  end if;

  if p_institution_type not in ('College', 'University', 'School', 'Technical Institute', 'Training Center') then
    raise exception 'Invalid institution type.' using errcode = '22023';
  end if;

  if p_official_email is null or p_official_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Please enter a valid official email address.' using errcode = '22023';
  end if;

  if nullif(trim(coalesce(p_website, '')), '') is not null and trim(p_website) !~* '^https?://' then
    raise exception 'Website URL must start with http:// or https://.' using errcode = '22023';
  end if;

  if nullif(trim(coalesce(p_logo_url, '')), '') is not null and trim(p_logo_url) !~* '^https?://' then
    raise exception 'Logo URL must start with http:// or https://.' using errcode = '22023';
  end if;

  -- Prevent duplicate pending applications by the same user
  if exists (
    select 1 from public.institutions
    where applicant_user_id = v_uid and verification_status = 'pending'
  ) then
    raise exception 'You already have a pending institution verification application.' using errcode = '23505';
  end if;

  v_slug := lower(regexp_replace(trim(p_name), '[^a-zA-Z0-9]+', '-', 'g'));
  v_slug := trim(both '-' from left(v_slug, 48)) || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6);

  insert into public.institutions (
    name,
    slug,
    logo_url,
    institution_type,
    official_email,
    contact_number,
    country,
    city,
    address,
    website,
    description,
    plan_id,
    verification_status,
    applicant_user_id,
    admin_full_name,
    admin_email
  )
  values (
    trim(p_name),
    v_slug,
    nullif(trim(coalesce(p_logo_url, '')), ''),
    p_institution_type,
    lower(trim(p_official_email)),
    trim(coalesce(p_contact_number, '')),
    trim(p_country),
    trim(p_city),
    trim(coalesce(p_address, '')),
    nullif(trim(coalesce(p_website, '')), ''),
    trim(coalesce(p_description, '')),
    coalesce(v_default_plan, 'free_campus'),
    'pending',
    v_uid,
    coalesce(nullif(trim(p_admin_full_name), ''), 'Administrator'),
    coalesce(v_email, lower(trim(p_official_email)))
  )
  returning id into v_inst_id;

  -- Assign applicant membership as college_admin inside this PENDING institution.
  -- RLS & RPCs strictly block management actions until super_admin approves.
  insert into public.institution_members (institution_id, user_id, role, status, email, title)
  values (v_inst_id, v_uid, 'college_admin', 'active', coalesce(v_email, lower(trim(p_official_email))), 'Institution Administrator')
  on conflict (institution_id, user_id) do nothing;

  insert into public.institution_activity (institution_id, actor_user_id, action, entity_type, entity_id, meta)
  values (
    v_inst_id,
    v_uid,
    'application_submitted',
    'institution',
    v_inst_id::text,
    jsonb_build_object('name', trim(p_name), 'type', p_institution_type)
  );

  return jsonb_build_object(
    'id', v_inst_id,
    'slug', v_slug,
    'verification_status', 'pending'
  );
end;
$$;

revoke all on function public.submit_institution_application(text, text, text, text, text, text, text, text, text, text, text) from public;
grant execute on function public.submit_institution_application(text, text, text, text, text, text, text, text, text, text, text) to authenticated;

-- 11b. Return server-verified Campus context for the signed-in user
create or replace function public.get_my_campus_context()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_super boolean := public.is_super_admin();
  v_memberships jsonb := '[]'::jsonb;
  v_settings jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('isSuperAdmin', false, 'memberships', '[]'::jsonb);
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'membershipId', m.id,
    'institutionId', i.id,
    'role', m.role,
    'status', m.status,
    'departmentId', m.department_id,
    'studentCode', m.student_code,
    'institution', jsonb_build_object(
      'id', i.id,
      'name', i.name,
      'slug', i.slug,
      'logoUrl', i.logo_url,
      'institutionType', i.institution_type,
      'officialEmail', i.official_email,
      'contactNumber', i.contact_number,
      'country', i.country,
      'city', i.city,
      'address', i.address,
      'website', i.website,
      'description', i.description,
      'planId', i.plan_id,
      'verificationStatus', i.verification_status,
      'rejectionReason', i.rejection_reason,
      'adminFullName', i.admin_full_name,
      'adminEmail', i.admin_email,
      'verifiedAt', i.verified_at,
      'createdAt', i.created_at
    ),
    'plan', jsonb_build_object(
      'id', pl.id,
      'name', pl.name,
      'maxStudents', pl.max_students,
      'maxTeachers', pl.max_teachers,
      'maxClasses', pl.max_classes,
      'storageMb', pl.storage_mb,
      'analyticsTier', pl.analytics_tier
    )
  ) order by i.created_at desc), '[]'::jsonb)
  into v_memberships
  from public.institution_members m
  join public.institutions i on i.id = m.institution_id
  join public.institution_plans pl on pl.id = i.plan_id
  where m.user_id = v_uid;

  select jsonb_build_object(
    'registrationsOpen', registrations_open,
    'requireManualVerification', require_manual_verification,
    'defaultPlanId', default_plan_id,
    'supportEmail', support_email
  )
  into v_settings
  from public.campus_platform_settings where id = 1;

  return jsonb_build_object(
    'isSuperAdmin', v_super,
    'memberships', v_memberships,
    'platformSettings', coalesce(v_settings, '{}'::jsonb)
  );
end;
$$;

revoke all on function public.get_my_campus_context() from public;
grant execute on function public.get_my_campus_context() to authenticated;

-- 11c. Accept an institution invitation code safely (with seat-limit check)
create or replace function public.accept_institution_invite(p_invite_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_inv public.institution_invitations%rowtype;
  v_inst public.institutions%rowtype;
  v_plan public.institution_plans%rowtype;
  v_count int;
begin
  if v_uid is null then
    raise exception 'Please sign in before redeeming an invitation code.' using errcode = '42501';
  end if;

  select * into v_inv
  from public.institution_invitations
  where upper(invite_code) = upper(trim(coalesce(p_invite_code, '')))
  for update;

  if v_inv.id is null then
    raise exception 'Invitation code not found.' using errcode = 'P0002';
  end if;

  if v_inv.status <> 'pending' then
    raise exception 'This invitation code is no longer active (%).', v_inv.status using errcode = '22023';
  end if;

  if v_inv.expires_at < now() then
    update public.institution_invitations set status = 'expired' where id = v_inv.id;
    raise exception 'This invitation code has expired.' using errcode = '22023';
  end if;

  select * into v_inst from public.institutions where id = v_inv.institution_id;
  if v_inst.verification_status <> 'approved' then
    raise exception 'This institution is not currently active.' using errcode = '42501';
  end if;

  select * into v_plan from public.institution_plans where id = v_inst.plan_id;
  select count(*) into v_count
  from public.institution_members
  where institution_id = v_inv.institution_id and role = v_inv.role and status = 'active';

  if v_inv.role = 'student' and v_count >= v_plan.max_students then
    raise exception 'Institution has reached its student plan limit.' using errcode = '42501';
  end if;

  if v_inv.role = 'teacher' and v_count >= v_plan.max_teachers then
    raise exception 'Institution has reached its teacher plan limit.' using errcode = '42501';
  end if;

  select email into v_email from auth.users where id = v_uid;

  if v_email is null or lower(trim(v_email)) <> lower(trim(v_inv.email)) then
    raise exception 'This invitation code was issued to a different email address.' using errcode = '42501';
  end if;

  insert into public.institution_members (
    institution_id, user_id, role, status, department_id, student_code, email
  )
  values (
    v_inv.institution_id, v_uid, v_inv.role, 'active', v_inv.department_id, v_inv.student_code, coalesce(v_email, v_inv.email)
  )
  on conflict (institution_id, user_id) do update
    set status = 'active',
        department_id = coalesce(excluded.department_id, institution_members.department_id),
        student_code = coalesce(excluded.student_code, institution_members.student_code);

  if v_inv.class_id is not null then
    if v_inv.role = 'student' then
      insert into public.class_students (institution_id, class_id, user_id)
      values (v_inv.institution_id, v_inv.class_id, v_uid)
      on conflict (class_id, user_id) do nothing;
    elsif v_inv.role = 'teacher' then
      insert into public.class_teachers (institution_id, class_id, user_id)
      values (v_inv.institution_id, v_inv.class_id, v_uid)
      on conflict (class_id, user_id) do nothing;
    end if;
  end if;

  update public.institution_invitations
  set status = 'accepted', accepted_by = v_uid, accepted_at = now()
  where id = v_inv.id;

  insert into public.institution_activity (institution_id, actor_user_id, action, entity_type, entity_id, meta)
  values (
    v_inv.institution_id, v_uid, 'invitation_accepted', 'member', v_uid::text,
    jsonb_build_object('role', v_inv.role, 'class_id', v_inv.class_id)
  );

  return jsonb_build_object(
    'institutionId', v_inv.institution_id,
    'institutionName', v_inst.name,
    'role', v_inv.role
  );
end;
$$;

revoke all on function public.accept_institution_invite(text) from public;
grant execute on function public.accept_institution_invite(text) to authenticated;

-- 11d. Super Admin: review / approve / reject / suspend / reactivate institutions
create or replace function public.super_admin_review_institution(
  p_institution_id uuid,
  p_decision text,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if not public.is_super_admin() then
    raise exception 'Super admin privileges required.' using errcode = '42501';
  end if;

  if p_decision not in ('approved', 'rejected', 'suspended', 'pending') then
    raise exception 'Invalid verification status decision.' using errcode = '22023';
  end if;

  update public.institutions
  set verification_status = p_decision,
      rejection_reason = case when p_decision in ('rejected', 'suspended') then nullif(trim(coalesce(p_reason, '')), '') else null end,
      verified_by = case when p_decision = 'approved' then v_uid else verified_by end,
      verified_at = case when p_decision = 'approved' then now() else verified_at end
  where id = p_institution_id;

  if not found then
    raise exception 'Institution not found.' using errcode = 'P0002';
  end if;

  insert into public.institution_activity (institution_id, actor_user_id, action, entity_type, entity_id, meta)
  values (
    p_institution_id,
    v_uid,
    'status_changed_' || p_decision,
    'institution',
    p_institution_id::text,
    jsonb_build_object('reason', nullif(trim(coalesce(p_reason, '')), ''))
  );

  return jsonb_build_object('id', p_institution_id, 'verification_status', p_decision);
end;
$$;

revoke all on function public.super_admin_review_institution(uuid, text, text) from public;
grant execute on function public.super_admin_review_institution(uuid, text, text) to authenticated;

-- 11e. Super Admin: change institution plan (no billing active yet)
create or replace function public.super_admin_update_institution_plan(
  p_institution_id uuid,
  p_plan_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_super_admin() then
    raise exception 'Super admin privileges required.' using errcode = '42501';
  end if;

  if not exists (select 1 from public.institution_plans where id = p_plan_id) then
    raise exception 'Unknown institution plan.' using errcode = '22023';
  end if;

  update public.institutions set plan_id = p_plan_id where id = p_institution_id;
  if not found then
    raise exception 'Institution not found.' using errcode = 'P0002';
  end if;

  insert into public.institution_activity (institution_id, actor_user_id, action, entity_type, entity_id, meta)
  values (p_institution_id, auth.uid(), 'plan_updated', 'institution', p_institution_id::text, jsonb_build_object('plan_id', p_plan_id));

  return jsonb_build_object('id', p_institution_id, 'plan_id', p_plan_id);
end;
$$;

revoke all on function public.super_admin_update_institution_plan(uuid, text) from public;
grant execute on function public.super_admin_update_institution_plan(uuid, text) to authenticated;

-- 11f. Super Admin platform-wide analytics & institution listing
create or replace function public.get_super_admin_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_summary jsonb;
  v_growth jsonb;
  v_institutions jsonb;
begin
  if not public.is_super_admin() then
    raise exception 'Super admin privileges required.' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'totalInstitutions', count(*),
    'pendingApplications', count(*) filter (where verification_status = 'pending'),
    'approvedInstitutions', count(*) filter (where verification_status = 'approved'),
    'rejectedInstitutions', count(*) filter (where verification_status = 'rejected'),
    'suspendedInstitutions', count(*) filter (where verification_status = 'suspended'),
    'totalStudents', (select count(*) from public.institution_members where role = 'student'),
    'totalTeachers', (select count(*) from public.institution_members where role = 'teacher'),
    'totalClasses', (select count(*) from public.campus_classes),
    'platformLearningEvents30d', (
      select count(*) from public.user_progress up
      join public.institution_members m on m.user_id = up.user_id
      where up.completed_at >= now() - interval '30 days'
    )
  )
  into v_summary
  from public.institutions;

  select coalesce(jsonb_agg(jsonb_build_object(
    'month', to_char(m.month, 'YYYY-MM'),
    'applications', coalesce(c.apps, 0),
    'approved', coalesce(c.approved, 0)
  ) order by m.month), '[]'::jsonb)
  into v_growth
  from generate_series(date_trunc('month', now() - interval '5 months'), date_trunc('month', now()), interval '1 month') as m(month)
  left join (
    select
      date_trunc('month', created_at) as month,
      count(*) as apps,
      count(*) filter (where verification_status = 'approved') as approved
    from public.institutions
    group by 1
  ) c on c.month = m.month;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', i.id,
    'name', i.name,
    'slug', i.slug,
    'logoUrl', i.logo_url,
    'institutionType', i.institution_type,
    'officialEmail', i.official_email,
    'contactNumber', i.contact_number,
    'country', i.country,
    'city', i.city,
    'address', i.address,
    'website', i.website,
    'description', i.description,
    'planId', i.plan_id,
    'verificationStatus', i.verification_status,
    'rejectionReason', i.rejection_reason,
    'adminFullName', i.admin_full_name,
    'adminEmail', i.admin_email,
    'verifiedAt', i.verified_at,
    'createdAt', i.created_at,
    'studentsCount', (select count(*) from public.institution_members m where m.institution_id = i.id and m.role = 'student'),
    'teachersCount', (select count(*) from public.institution_members m where m.institution_id = i.id and m.role = 'teacher'),
    'classesCount', (select count(*) from public.campus_classes cl where cl.institution_id = i.id)
  ) order by
    case i.verification_status when 'pending' then 0 when 'approved' then 1 when 'suspended' then 2 else 3 end,
    i.created_at desc
  ), '[]'::jsonb)
  into v_institutions
  from public.institutions i;

  return jsonb_build_object(
    'summary', v_summary,
    'growthSeries', v_growth,
    'institutions', v_institutions
  );
end;
$$;

revoke all on function public.get_super_admin_overview() from public;
grant execute on function public.get_super_admin_overview() to authenticated;

-- 11g. Institution-scoped Dashboard & Analytics RPC (uses REAL profiles & user_progress)
create or replace function public.get_campus_dashboard_analytics(p_institution_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_role text;
  v_is_admin boolean := public.is_super_admin() or public.is_college_admin(p_institution_id);
  v_is_teacher boolean := public.my_institution_role(p_institution_id) = 'teacher' and public.is_institution_approved(p_institution_id);
  v_summary jsonb;
  v_enrollment_series jsonb;
  v_weekly_active jsonb;
  v_course_completion jsonb;
  v_dept_performance jsonb;
  v_ctf_series jsonb;
  v_leaderboard jsonb;
  v_recent_activity jsonb;
begin
  if not (v_is_admin or v_is_teacher) then
    raise exception 'Authorized institution admin or teacher access required.' using errcode = '42501';
  end if;

  v_role := case when v_is_admin then 'admin' else 'teacher' end;

  with visible_students as (
    select m.user_id, m.department_id, m.status, m.joined_at, p.display_name, p.username, p.total_xp, p.streak_days
    from public.institution_members m
    join public.profiles p on p.id = m.user_id
    where m.institution_id = p_institution_id
      and m.role = 'student'
      and (
        v_is_admin
        or exists (
          select 1 from public.class_teachers ct
          join public.class_students cs on cs.class_id = ct.class_id
          where ct.institution_id = p_institution_id
            and ct.user_id = v_uid
            and cs.user_id = m.user_id
        )
      )
  ),
  visible_classes as (
    select c.id, c.name, c.department_id
    from public.campus_classes c
    where c.institution_id = p_institution_id
      and (
        v_is_admin
        or exists (
          select 1 from public.class_teachers ct
          where ct.class_id = c.id and ct.user_id = v_uid
        )
      )
  ),
  student_progress as (
    select up.user_id, up.item_type, up.item_id, up.xp_awarded, up.completed_at
    from public.user_progress up
    join visible_students vs on vs.user_id = up.user_id
  )
  select jsonb_build_object(
    'scope', v_role,
    'totalStudents', (select count(*) from visible_students),
    'activeStudents', (select count(*) from visible_students where status = 'active'),
    'totalTeachers', case when v_is_admin then (select count(*) from public.institution_members where institution_id = p_institution_id and role = 'teacher') else 1 end,
    'totalClasses', (select count(*) from visible_classes),
    'averageStudentXp', coalesce((select round(avg(total_xp)::numeric, 0) from visible_students), 0),
    'activeLearners7d', (select count(distinct user_id) from student_progress where completed_at >= now() - interval '7 days'),
    'totalCompletions30d', (select count(*) from student_progress where completed_at >= now() - interval '30 days'),
    'ctfSolves', (select count(*) from student_progress where item_type = 'ctf'),
    'pendingAssignments', (
      select count(*) from public.campus_assignments a
      join visible_classes vc on vc.id = a.class_id
      where a.due_date is null or a.due_date >= now()
    ),
    'courseCompletionPct', coalesce((
      select round(
        case
          when (select count(*) from visible_students) * 34 = 0 then 0
          else least(100, ((count(*) filter (where item_type = 'lesson'))::numeric / ((select count(*) from visible_students) * 34)) * 100)
        end, 1
      ) from student_progress
    ), 0)
  ) into v_summary;

  -- Monthly enrollment trend (last 6 months)
  with months as (
    select generate_series(date_trunc('month', now() - interval '5 months'), date_trunc('month', now()), interval '1 month') as month
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'period', to_char(mo.month, 'YYYY-MM'),
    'enrolled', (
      select count(*) from public.institution_members m
      where m.institution_id = p_institution_id and m.role = 'student'
        and date_trunc('month', m.joined_at) <= mo.month
    )
  ) order by mo.month), '[]'::jsonb)
  into v_enrollment_series
  from months mo;

  -- Weekly active learners (last 8 weeks)
  with weeks as (
    select generate_series(date_trunc('week', now() - interval '7 weeks'), date_trunc('week', now()), interval '1 week') as week
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'period', to_char(wk.week, 'MM/DD'),
    'activeLearners', (
      select count(distinct up.user_id)
      from public.user_progress up
      join public.institution_members m on m.user_id = up.user_id and m.institution_id = p_institution_id and m.role = 'student'
      where date_trunc('week', up.completed_at) = wk.week
    ),
    'activities', (
      select count(*)
      from public.user_progress up
      join public.institution_members m on m.user_id = up.user_id and m.institution_id = p_institution_id and m.role = 'student'
      where date_trunc('week', up.completed_at) = wk.week
    )
  ) order by wk.week), '[]'::jsonb)
  into v_weekly_active
  from weeks wk;

  -- Course completion breakdown across CyberArena's 4 real paths
  with paths(course_id, label, total_lessons) as (
    values
      ('networking-fundamentals', 'Networking', 6),
      ('linux-fundamentals', 'Linux', 10),
      ('python-for-cybersecurity', 'Python', 10),
      ('web-security-fundamentals', 'Web Security', 8)
  ),
  st as (
    select count(*) as cnt from public.institution_members
    where institution_id = p_institution_id and role = 'student'
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'courseId', p.course_id,
    'label', p.label,
    'completedLessons', (
      select count(*) from public.user_progress up
      join public.institution_members m on m.user_id = up.user_id and m.institution_id = p_institution_id and m.role = 'student'
      where up.item_type = 'lesson' and up.item_id like p.course_id || '::%'
    ),
    'completionPct', (
      select case when st.cnt = 0 then 0 else least(100, round((count(*)::numeric / (st.cnt * p.total_lessons)) * 100, 1)) end
      from public.user_progress up
      join public.institution_members m on m.user_id = up.user_id and m.institution_id = p_institution_id and m.role = 'student'
      where up.item_type = 'lesson' and up.item_id like p.course_id || '::%'
    )
  )), '[]'::jsonb)
  into v_course_completion
  from paths p, st;

  -- Department performance
  select coalesce(jsonb_agg(jsonb_build_object(
    'department', d.name,
    'students', coalesce(count(distinct m.user_id), 0),
    'avgXp', coalesce(round(avg(p.total_xp)::numeric, 0), 0)
  ) order by d.name), '[]'::jsonb)
  into v_dept_performance
  from public.departments d
  left join public.institution_members m on m.department_id = d.id and m.role = 'student' and m.institution_id = p_institution_id
  left join public.profiles p on p.id = m.user_id
  where d.institution_id = p_institution_id
  group by d.id, d.name;

  -- CTF participation (last 8 weeks)
  with weeks as (
    select generate_series(date_trunc('week', now() - interval '7 weeks'), date_trunc('week', now()), interval '1 week') as week
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'period', to_char(wk.week, 'MM/DD'),
    'flagsSolved', (
      select count(*) from public.user_progress up
      join public.institution_members m on m.user_id = up.user_id and m.institution_id = p_institution_id and m.role = 'student'
      where up.item_type = 'ctf' and date_trunc('week', up.completed_at) = wk.week
    ),
    'participants', (
      select count(distinct up.user_id) from public.user_progress up
      join public.institution_members m on m.user_id = up.user_id and m.institution_id = p_institution_id and m.role = 'student'
      where up.item_type = 'ctf' and date_trunc('week', up.completed_at) = wk.week
    )
  ) order by wk.week), '[]'::jsonb)
  into v_ctf_series
  from weeks wk;

  -- Real student leaderboard (derived from profiles + user_progress)
  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  into v_leaderboard
  from (
    select
      p.id as "userId",
      p.display_name as "displayName",
      p.username,
      coalesce(d.name, 'Unassigned') as department,
      coalesce((select sum(up.xp_awarded) from public.user_progress up where up.user_id = p.id), 0) as "verifiedXp",
      p.total_xp as "totalXp",
      p.streak_days as "streakDays",
      (select count(*) from public.user_progress up where up.user_id = p.id and up.item_type = 'ctf') as "ctfFlags",
      (select count(*) from public.user_progress up where up.user_id = p.id and up.item_type = 'lesson') as "lessonsCompleted"
    from public.institution_members m
    join public.profiles p on p.id = m.user_id
    left join public.departments d on d.id = m.department_id
    where m.institution_id = p_institution_id
      and m.role = 'student'
      and m.status = 'active'
      and (
        v_is_admin
        or exists (
          select 1 from public.class_teachers ct
          join public.class_students cs on cs.class_id = ct.class_id
          where ct.institution_id = p_institution_id
            and ct.user_id = v_uid
            and cs.user_id = m.user_id
        )
      )
    order by "verifiedXp" desc, p.total_xp desc
    limit 25
  ) t;

  -- Recent institution activity
  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  into v_recent_activity
  from (
    select
      a.id,
      a.action,
      a.entity_type as "entityType",
      a.meta,
      coalesce(p.display_name, 'System') as "actorName",
      a.created_at as "createdAt"
    from public.institution_activity a
    left join public.profiles p on p.id = a.actor_user_id
    where a.institution_id = p_institution_id
    order by a.created_at desc
    limit 20
  ) t;

  return jsonb_build_object(
    'summary', v_summary,
    'enrollmentSeries', v_enrollment_series,
    'weeklyActiveSeries', v_weekly_active,
    'courseCompletion', v_course_completion,
    'departmentPerformance', v_dept_performance,
    'ctfParticipation', v_ctf_series,
    'leaderboard', v_leaderboard,
    'recentActivity', v_recent_activity
  );
end;
$$;

revoke all on function public.get_campus_dashboard_analytics(uuid) from public;
grant execute on function public.get_campus_dashboard_analytics(uuid) to authenticated;

-- 11h. College Leaderboard (aggregate cross-institution view of APPROVED colleges only, zero student PII)
create or replace function public.get_campus_college_leaderboard()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  from (
    select
      i.id,
      i.name,
      i.institution_type as "institutionType",
      i.country,
      i.city,
      count(distinct m.user_id) filter (where m.role = 'student' and m.status = 'active') as "studentCount",
      coalesce(round(avg(p.total_xp) filter (where m.role = 'student' and m.status = 'active')::numeric, 0), 0) as "avgXp",
      coalesce(sum(up_sum.verified_xp) filter (where m.role = 'student' and m.status = 'active'), 0) as "totalVerifiedXp"
    from public.institutions i
    left join public.institution_members m on m.institution_id = i.id
    left join public.profiles p on p.id = m.user_id
    left join (
      select user_id, sum(xp_awarded) as verified_xp
      from public.user_progress
      group by user_id
    ) up_sum on up_sum.user_id = m.user_id
    where i.verification_status = 'approved'
    group by i.id, i.name, i.institution_type, i.country, i.city
    order by "totalVerifiedXp" desc, "studentCount" desc
    limit 20
  ) t;
$$;

revoke all on function public.get_campus_college_leaderboard() from public;
grant execute on function public.get_campus_college_leaderboard() to authenticated;

-- ------------------------------------------------------------------------------
-- 12. Optional Storage Bucket Note for Institution Logos
-- To enable direct file uploads in Supabase Storage later, create a public bucket
-- named `campus-logos` in Supabase Dashboard -> Storage with authenticated upload
-- rules restricted to approved college_admins.
--
-- 13. How to promote your own account to CyberArena Super Admin (run manually):
-- update public.profiles set role = 'super_admin' where id = (
--   select id from auth.users where email = 'you@example.com'
-- );
-- ------------------------------------------------------------------------------
