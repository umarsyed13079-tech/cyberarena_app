-- CyberArena Production Supabase Schema Blueprint (Optional Reference)
-- NOTE: No Supabase backend is currently connected in this client-only build.
-- Run this schema in a fresh Supabase PostgreSQL project when ready to move
-- from local browser demo storage to multi-user cloud persistence.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique not null check (char_length(username) between 3 and 24),
  display_name text not null,
  role text not null default 'learner' check (role in ('learner', 'moderator', 'admin')),
  focus_track text not null default 'networking',
  referral_code text unique not null,
  referred_by uuid references public.profiles (id) on delete set null,
  total_xp integer not null default 0,
  streak_days integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.user_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  item_type text not null check (item_type in ('lesson', 'course_lab', 'room', 'academy_lab', 'ctf', 'daily_challenge', 'terminal_mission', 'appsec_challenge')),
  item_id text not null,
  xp_awarded integer not null default 0 check (xp_awarded >= 0),
  completed_at timestamptz not null default now(),
  unique (user_id, item_type, item_id)
);

create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references public.profiles (id) on delete cascade,
  referred_user_id uuid unique not null references public.profiles (id) on delete cascade,
  verified boolean not null default false,
  xp_rewarded integer not null default 0,
  created_at timestamptz not null default now(),
  check (referrer_id <> referred_user_id)
);

create table if not exists public.forum_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  category text not null check (category in ('Question', 'Lab Help', 'Writeup', 'Study Tip', 'CTF Team')),
  title text not null,
  body text not null,
  hidden_by_moderator boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.forum_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.forum_posts (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  motto text not null default 'Learn. Practice. Defend.',
  focus text not null default 'General Defense',
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.team_members (
  team_id uuid not null references public.teams (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (team_id, user_id)
);

create table if not exists public.moderation_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.forum_posts (id) on delete cascade,
  reported_by uuid not null references public.profiles (id) on delete cascade,
  reason text not null,
  status text not null default 'open' check (status in ('open', 'dismissed', 'removed')),
  created_at timestamptz not null default now()
);

create table if not exists public.growth_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  event_type text not null,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security (RLS) on every table
alter table public.profiles enable row level security;
alter table public.user_progress enable row level security;
alter table public.referrals enable row level security;
alter table public.forum_posts enable row level security;
alter table public.forum_comments enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.moderation_reports enable row level security;
alter table public.growth_events enable row level security;

-- Core Policies
create policy "Public profiles are readable" on public.profiles for select using (true);
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "Users read own progress" on public.user_progress for select using (auth.uid() = user_id);
create policy "Users insert own progress" on public.user_progress for insert with check (auth.uid() = user_id);

create policy "Public forum posts readable" on public.forum_posts for select using (not hidden_by_moderator);
create policy "Authenticated users create posts" on public.forum_posts for insert with check (auth.uid() = author_id);
create policy "Public comments readable" on public.forum_comments for select using (true);
create policy "Authenticated users comment" on public.forum_comments for insert with check (auth.uid() = author_id);

create policy "Teams are readable" on public.teams for select using (true);
create policy "Authenticated users create teams" on public.teams for insert with check (auth.uid() = created_by);
create policy "Team memberships readable" on public.team_members for select using (true);
create policy "Users manage own team membership" on public.team_members for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Authenticated users report posts" on public.moderation_reports for insert with check (auth.uid() = reported_by);
create policy "Moderators and admins review reports" on public.moderation_reports for select
  using (exists (select 1 from public.profiles where id = auth.uid() and role in ('moderator', 'admin')));

create policy "Admins read growth analytics" on public.growth_events for select
  using (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));
