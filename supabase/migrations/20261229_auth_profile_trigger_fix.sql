-- ==============================================================================
-- CyberArena Supabase Auth Profile Trigger & RLS Verification Migration
-- Run this in Supabase Dashboard -> SQL Editor for project:
--   https://jdwmigwmjrbbjaehumil.supabase.co
-- Safe & idempotent: does NOT delete data or create duplicate triggers.
-- ==============================================================================

-- 1. Repair / create public.handle_new_user() safely
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  raw_username text;
  final_username text;
  raw_display_name text;
  raw_focus_track text;
  generated_ref text;
  attempt int := 0;
begin
  raw_username := lower(regexp_replace(
    coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1), 'learner'),
    '[^a-zA-Z0-9_.-]',
    '',
    'g'
  ));

  if char_length(raw_username) < 3 then
    raw_username := 'cadet_' || substr(replace(new.id::text, '-', ''), 1, 6);
  end if;

  raw_username := left(raw_username, 20);
  final_username := raw_username;

  -- Prevent duplicate username collisions without blocking Auth signup
  while exists (select 1 from public.profiles where username = final_username) and attempt < 5 loop
    attempt := attempt + 1;
    final_username := left(raw_username, 17) || '_' || lpad((floor(random() * 900) + 100)::int::text, 3, '0');
  end loop;

  if exists (select 1 from public.profiles where username = final_username) then
    final_username := 'u_' || substr(replace(new.id::text, '-', ''), 1, 12);
  end if;

  raw_display_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), '');
  if raw_display_name is null then
    raw_display_name := final_username;
  end if;

  raw_focus_track := coalesce(new.raw_user_meta_data ->> 'focus_track', 'networking');
  if raw_focus_track not in ('networking', 'linux', 'python', 'web-security') then
    raw_focus_track := 'networking';
  end if;

  generated_ref := upper(regexp_replace(final_username, '[^A-Z0-9_-]', '', 'g'));

  insert into public.profiles (
    id,
    username,
    display_name,
    role,
    focus_track,
    referral_code,
    total_xp,
    streak_days
  )
  values (
    new.id,
    final_username,
    raw_display_name,
    'learner',
    raw_focus_track,
    generated_ref,
    0,
    0
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

-- 2. Safely recreate trigger (prevents duplicate triggers)
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. Backfill any existing auth.users rows missing a public.profiles row
insert into public.profiles (
  id,
  username,
  display_name,
  role,
  focus_track,
  referral_code,
  total_xp,
  streak_days
)
select
  u.id,
  'u_' || substr(replace(u.id::text, '-', ''), 1, 12),
  coalesce(nullif(trim(u.raw_user_meta_data ->> 'display_name'), ''), split_part(u.email, '@', 1), 'Learner'),
  'learner',
  case
    when (u.raw_user_meta_data ->> 'focus_track') in ('networking', 'linux', 'python', 'web-security')
      then u.raw_user_meta_data ->> 'focus_track'
    else 'networking'
  end,
  upper('U_' || substr(replace(u.id::text, '-', ''), 1, 10)),
  0,
  0
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null
on conflict (id) do nothing;

-- 4. Verify RLS and ensure own-row policies exist on profiles & user_progress
alter table public.profiles enable row level security;
alter table public.user_progress enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles' and policyname = 'Public profiles are readable'
  ) then
    create policy "Public profiles are readable" on public.profiles
      for select using (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles' and policyname = 'Users update own profile'
  ) then
    create policy "Users update own profile" on public.profiles
      for update using (auth.uid() = id) with check (auth.uid() = id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'user_progress' and policyname = 'Users read own progress'
  ) then
    create policy "Users read own progress" on public.user_progress
      for select using (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'user_progress' and policyname = 'Users insert own progress'
  ) then
    create policy "Users insert own progress" on public.user_progress
      for insert with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'user_progress' and policyname = 'Users update own progress'
  ) then
    create policy "Users update own progress" on public.user_progress
      for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'user_progress' and policyname = 'Users delete own progress'
  ) then
    create policy "Users delete own progress" on public.user_progress
      for delete using (auth.uid() = user_id);
  end if;
end $$;

-- 5. Safe read-only verification queries (run to confirm setup)
-- select tgname, tgrelid::regclass from pg_trigger where tgname = 'on_auth_user_created';
-- select proname from pg_proc where proname = 'handle_new_user';
-- select tablename, policyname, cmd from pg_policies where schemaname = 'public' and tablename in ('profiles', 'user_progress');
-- select conname, contype from pg_constraint where conrelid = 'public.user_progress'::regclass;
