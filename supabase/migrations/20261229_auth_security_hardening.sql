-- ==============================================================================
-- CyberArena Authentication & RLS Security Hardening Migration (Idempotent)
--
-- Run manually in Supabase Dashboard -> SQL Editor AFTER:
--   1. supabase/schema.sql
--   2. supabase/migrations/20261229_auth_profile_trigger_fix.sql
--   3. supabase/migrations/20261229_growth_analytics_production.sql
--
-- Safe & non-destructive:
--   - Does NOT drop tables, delete rows, or alter existing migrations.
--   - Does NOT touch or activate CyberArena Campus tables/migrations.
--   - Uses NOT VALID check constraints so existing legacy rows never block setup.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Harden public.profiles constraints, RLS, and update guard trigger
-- ------------------------------------------------------------------------------
alter table public.profiles enable row level security;

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_total_xp_nonneg'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_total_xp_nonneg
      check (total_xp >= 0) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_streak_days_nonneg'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_streak_days_nonneg
      check (streak_days >= 0) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_username_format'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_username_format
      check (username ~ '^[a-z0-9_.-]{3,24}$') not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_focus_track_allowed'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_focus_track_allowed
      check (focus_track in ('networking', 'linux', 'python', 'web-security')) not valid;
  end if;
end $$;

create or replace function public.guard_profile_updates()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_caller_is_admin boolean := false;
begin
  -- Normalize username on updates so uniqueness checks stay consistent
  if new.username is not null then
    new.username := lower(trim(new.username));
  end if;

  if new.display_name is not null then
    new.display_name := left(trim(new.display_name), 80);
    if char_length(new.display_name) < 1 then
      raise exception 'Display name cannot be empty.'
        using errcode = '22023';
    end if;
  end if;

  -- Allow trusted server/service_role/SQL editor maintenance
  if auth.uid() is null then
    return new;
  end if;

  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  ) into v_caller_is_admin;

  if new.id is distinct from old.id then
    raise exception 'Profile ID cannot be changed.'
      using errcode = '42501';
  end if;

  if new.created_at is distinct from old.created_at then
    raise exception 'Profile creation timestamp cannot be changed.'
      using errcode = '42501';
  end if;

  -- Defense-in-depth against role self-escalation (even if other triggers are absent)
  if new.role is distinct from old.role and not v_caller_is_admin then
    raise exception 'Only administrators can change account roles.'
      using errcode = '42501';
  end if;

  -- Prevent self-referral or overwriting an existing referral attribution
  if new.referred_by is not null and new.referred_by = new.id then
    raise exception 'A profile cannot refer itself.'
      using errcode = '22023';
  end if;

  if old.referred_by is not null
     and new.referred_by is distinct from old.referred_by
     and not v_caller_is_admin then
    raise exception 'Referral attribution cannot be reassigned.'
      using errcode = '42501';
  end if;

  -- Guard numeric bounds on learner stats
  if coalesce(new.total_xp, 0) < 0 or coalesce(new.streak_days, 0) < 0 then
    raise exception 'XP and streak values cannot be negative.'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_profile_updates on public.profiles;
create trigger trg_guard_profile_updates
  before update on public.profiles
  for each row execute function public.guard_profile_updates();

-- Optional boolean-only helper for checking username availability without exposing profile columns.
-- Note: The current frontend still falls back safely to profiles SELECT until this RPC is adopted.
create or replace function public.is_username_available(p_username text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    case
      when p_username is null then false
      when lower(trim(p_username)) !~ '^[a-z0-9_.-]{3,24}$' then false
      else not exists (
        select 1
        from public.profiles
        where username = lower(trim(p_username))
      )
    end;
$$;

revoke all on function public.is_username_available(text) from public;
grant execute on function public.is_username_available(text) to anon, authenticated;

-- ------------------------------------------------------------------------------
-- 2. Harden public.user_progress RLS and write-bounds trigger
-- ------------------------------------------------------------------------------
alter table public.user_progress enable row level security;

drop policy if exists "Users read own progress" on public.user_progress;
create policy "Users read own progress"
  on public.user_progress
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users insert own progress" on public.user_progress;
create policy "Users insert own progress"
  on public.user_progress
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users update own progress" on public.user_progress;
create policy "Users update own progress"
  on public.user_progress
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own progress" on public.user_progress;
create policy "Users delete own progress"
  on public.user_progress
  for delete
  to authenticated
  using (auth.uid() = user_id);

create or replace function public.guard_user_progress_writes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.item_id is null or char_length(trim(new.item_id)) not between 1 and 160 then
    raise exception 'Invalid progress item identifier.'
      using errcode = '22023';
  end if;

  if new.xp_awarded is null or new.xp_awarded < 0 or new.xp_awarded > 2000 then
    raise exception 'XP reward is outside the allowed range (0–2000).'
      using errcode = '22023';
  end if;

  if tg_op = 'UPDATE' and auth.uid() is not null and new.user_id is distinct from old.user_id then
    raise exception 'Progress ownership cannot be reassigned.'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_user_progress_writes on public.user_progress;
create trigger trg_guard_user_progress_writes
  before insert or update on public.user_progress
  for each row execute function public.guard_user_progress_writes();

-- ------------------------------------------------------------------------------
-- 3. Complete RLS policies for referrals, forum, teams, and moderation tables
-- ------------------------------------------------------------------------------
alter table public.referrals enable row level security;

drop policy if exists "Users read own referrals" on public.referrals;
create policy "Users read own referrals"
  on public.referrals
  for select
  to authenticated
  using (auth.uid() = referrer_id or auth.uid() = referred_user_id);

-- Forum posts: own-row edit/delete + moderator/admin moderation guard
alter table public.forum_posts enable row level security;

drop policy if exists "Authors update own forum posts" on public.forum_posts;
create policy "Authors update own forum posts"
  on public.forum_posts
  for update
  to authenticated
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id);

drop policy if exists "Authors delete own forum posts" on public.forum_posts;
create policy "Authors delete own forum posts"
  on public.forum_posts
  for delete
  to authenticated
  using (auth.uid() = author_id);

drop policy if exists "Moderators and admins moderate forum posts" on public.forum_posts;
create policy "Moderators and admins moderate forum posts"
  on public.forum_posts
  for update
  to authenticated
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('moderator', 'admin')
    )
  )
  with check (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('moderator', 'admin')
    )
  );

create or replace function public.guard_forum_post_moderation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_is_mod boolean := false;
begin
  if auth.uid() is null then
    return new;
  end if;

  if new.author_id is distinct from old.author_id then
    raise exception 'Forum post author cannot be changed.'
      using errcode = '42501';
  end if;

  if new.hidden_by_moderator is distinct from old.hidden_by_moderator then
    select exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('moderator', 'admin')
    ) into v_is_mod;

    if not v_is_mod then
      raise exception 'Only moderators or administrators can change post visibility.'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_forum_post_moderation on public.forum_posts;
create trigger trg_guard_forum_post_moderation
  before update on public.forum_posts
  for each row execute function public.guard_forum_post_moderation();

-- Forum comments: own-row edit/delete
alter table public.forum_comments enable row level security;

drop policy if exists "Authors update own forum comments" on public.forum_comments;
create policy "Authors update own forum comments"
  on public.forum_comments
  for update
  to authenticated
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id);

drop policy if exists "Authors delete own forum comments" on public.forum_comments;
create policy "Authors delete own forum comments"
  on public.forum_comments
  for delete
  to authenticated
  using (auth.uid() = author_id);

-- Team memberships: require explicit WITH CHECK matching auth.uid()
alter table public.team_members enable row level security;

drop policy if exists "Users manage own team membership" on public.team_members;
create policy "Users manage own team membership"
  on public.team_members
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Moderation reports: restrict status updates to moderators/admins only
alter table public.moderation_reports enable row level security;

drop policy if exists "Moderators and admins update reports" on public.moderation_reports;
create policy "Moderators and admins update reports"
  on public.moderation_reports
  for update
  to authenticated
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('moderator', 'admin')
    )
  )
  with check (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('moderator', 'admin')
    )
  );

-- ------------------------------------------------------------------------------
-- 4. Safe read-only verification queries (run manually after applying)
-- ------------------------------------------------------------------------------
-- select tablename, rowsecurity from pg_tables where schemaname = 'public' order by tablename;
-- select tablename, policyname, cmd, roles from pg_policies where schemaname = 'public' order by tablename, policyname;
-- select tgname, tgrelid::regclass from pg_trigger where tgname in (
--   'trg_guard_profile_updates',
--   'trg_prevent_profile_role_escalation',
--   'trg_guard_user_progress_writes',
--   'trg_guard_forum_post_moderation',
--   'on_auth_user_created'
-- );
-- select proname from pg_proc where proname in ('is_username_available', 'is_cyberarena_admin', 'get_my_admin_status');
