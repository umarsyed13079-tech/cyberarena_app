-- ==============================================================================
-- CyberArena Production Growth Analytics Migration (Idempotent & Safe)
-- Project: https://jdwmigwmjrbbjaehumil.supabase.co
-- Run this in Supabase Dashboard -> SQL Editor AFTER schema.sql and
-- 20261229_auth_profile_trigger_fix.sql.
--
-- What this migration adds:
--   1. Reuses existing public.growth_events table (adds safe indexes only).
--   2. Protects public.profiles.role from client-side self-escalation.
--   3. Adds public.is_cyberarena_admin() helper (SECURITY DEFINER, safe search_path).
--   4. Locks down RLS on public.growth_events (no public reads/updates/deletes).
--   5. Adds public.track_growth_event(...) RPC for validated anon + auth ingestion
--      (allowlisted event types, bounded metadata JSON, zero PII required).
--   6. Adds public.get_growth_analytics(p_start, p_end) admin-only RPC returning
--      aggregated real metrics (visitors, page views, registrations, DAU/MAU,
--      returning visitors, conversion, completion rate, CTF, paths, trends).
--   7. Adds public.get_my_admin_status() helper so the UI verifies role server-side.
--
-- Does NOT drop tables, delete existing rows, or expose service-role secrets.
-- ==============================================================================

-- 1. Ensure public.growth_events exists with expected columns (non-destructive)
create table if not exists public.growth_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  event_type text not null,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Performance indexes for date-range & aggregation analytics queries
create index if not exists idx_growth_events_created_at
  on public.growth_events (created_at desc);

create index if not exists idx_growth_events_type_created_at
  on public.growth_events (event_type, created_at desc);

create index if not exists idx_growth_events_user_created_at
  on public.growth_events (user_id, created_at desc)
  where user_id is not null;

create index if not exists idx_growth_events_visitor_id
  on public.growth_events ((meta ->> 'visitor_id'))
  where (meta ? 'visitor_id');

create index if not exists idx_user_progress_completed_at
  on public.user_progress (completed_at desc);

create index if not exists idx_profiles_created_at
  on public.profiles (created_at desc);

-- 2. Prevent users from self-escalating profiles.role via client UPDATE
create or replace function public.prevent_profile_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Allow service_role / postgres SQL editor to modify roles freely
  if auth.uid() is not null and new.role is distinct from old.role then
    if not exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    ) then
      raise exception 'Only administrators can change account roles.'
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

-- 3. Server-side admin role verification helper
create or replace function public.is_cyberarena_admin()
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
      and role = 'admin'
  );
$$;

revoke all on function public.is_cyberarena_admin() from public;
grant execute on function public.is_cyberarena_admin() to authenticated;

create or replace function public.get_my_admin_status()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_cyberarena_admin();
$$;

revoke all on function public.get_my_admin_status() from public;
grant execute on function public.get_my_admin_status() to authenticated;

-- 4. Lock down Row Level Security on public.growth_events
alter table public.growth_events enable row level security;

drop policy if exists "Admins read growth analytics" on public.growth_events;
create policy "Admins read growth analytics"
  on public.growth_events
  for select
  to authenticated
  using (public.is_cyberarena_admin());

drop policy if exists "No direct client updates to growth_events" on public.growth_events;
create policy "No direct client updates to growth_events"
  on public.growth_events
  for update
  using (false);

drop policy if exists "Admins delete growth_events" on public.growth_events;
create policy "Admins delete growth_events"
  on public.growth_events
  for delete
  to authenticated
  using (public.is_cyberarena_admin());

-- Allow direct inserts strictly for authenticated own rows or anonymous null user_id
-- (Clients normally call public.track_growth_event() RPC below for stricter checks.)
drop policy if exists "Validated growth event insert" on public.growth_events;
create policy "Validated growth event insert"
  on public.growth_events
  for insert
  to anon, authenticated
  with check (
    (user_id is null or user_id = auth.uid())
    and pg_column_size(meta) <= 2048
    and event_type in (
      'visit',
      'page_view',
      'session_start',
      'registration',
      'login',
      'onboarding_completed',
      'lesson_start',
      'lesson_complete',
      'first_lesson',
      'first_lab',
      'course_lab_complete',
      'room_complete',
      'ctf_attempt',
      'ctf_flag',
      'daily_challenge',
      'community_post',
      'team_created',
      'referral_converted',
      'pro_waitlist'
    )
  );

-- 5. Validated first-party event ingestion RPC (usable by anon & authenticated)
create or replace function public.track_growth_event(
  p_event_type text,
  p_meta jsonb default '{}'::jsonb
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  allowed_types constant text[] := array[
    'visit',
    'page_view',
    'session_start',
    'registration',
    'login',
    'onboarding_completed',
    'lesson_start',
    'lesson_complete',
    'first_lesson',
    'first_lab',
    'course_lab_complete',
    'room_complete',
    'ctf_attempt',
    'ctf_flag',
    'daily_challenge',
    'community_post',
    'team_created',
    'referral_converted',
    'pro_waitlist'
  ];
  clean_meta jsonb;
begin
  if p_event_type is null or not (p_event_type = any(allowed_types)) then
    return false;
  end if;

  if p_meta is null or jsonb_typeof(p_meta) <> 'object' then
    clean_meta := '{}'::jsonb;
  else
    clean_meta := p_meta;
  end if;

  if octet_length(clean_meta::text) > 2048 then
    raise exception 'Analytics metadata exceeds 2 KB limit.'
      using errcode = '22023';
  end if;

  -- Strip any accidental sensitive keys before persisting
  clean_meta := clean_meta - array['email', 'password', 'token', 'access_token', 'refresh_token', 'ip', 'ip_address'];

  insert into public.growth_events (user_id, event_type, meta)
  values (auth.uid(), p_event_type, clean_meta);

  return true;
end;
$$;

revoke all on function public.track_growth_event(text, jsonb) from public;
grant execute on function public.track_growth_event(text, jsonb) to anon, authenticated;

-- 6. Admin-only aggregated analytics RPC (never leaks raw PII or unauthorized rows)
create or replace function public.get_growth_analytics(
  p_start timestamptz,
  p_end timestamptz
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_start timestamptz := least(coalesce(p_start, now() - interval '30 days'), now());
  v_end timestamptz := coalesce(p_end, now());
  v_total_visitors bigint := 0;
  v_unique_visitors bigint := 0;
  v_total_page_views bigint := 0;
  v_returning_visitors bigint := 0;
  v_new_registrations bigint := 0;
  v_total_learners bigint := 0;
  v_dau bigint := 0;
  v_mau bigint := 0;
  v_active_in_range bigint := 0;
  v_total_activity_events bigint := 0;
  v_lessons_completed bigint := 0;
  v_lessons_started bigint := 0;
  v_rooms_completed bigint := 0;
  v_ctf_attempts bigint := 0;
  v_ctf_flags bigint := 0;
  v_ctf_participants bigint := 0;
  v_daily_challenge_solves bigint := 0;
  v_total_xp_awarded bigint := 0;
  v_avg_streak numeric := 0;
  v_daily_series jsonb := '[]'::jsonb;
  v_weekly_series jsonb := '[]'::jsonb;
  v_monthly_series jsonb := '[]'::jsonb;
  v_popular_pages jsonb := '[]'::jsonb;
  v_popular_paths jsonb := '[]'::jsonb;
  v_referrers jsonb := '[]'::jsonb;
  v_recent_events jsonb := '[]'::jsonb;
begin
  -- Strict server-side authorization gate
  if not public.is_cyberarena_admin() then
    raise exception 'Admin privileges required to read growth analytics.'
      using errcode = '42501';
  end if;

  if v_end < v_start then
    v_end := v_start + interval '1 day';
  end if;

  -- Limit maximum query range to 366 days for predictable performance
  if v_end - v_start > interval '366 days' then
    v_start := v_end - interval '366 days';
  end if;

  -- Website visitor metrics (anonymous + signed-in sessions tracked via visitor_id)
  select
    count(*) filter (where event_type in ('session_start', 'visit')),
    count(distinct nullif(meta ->> 'visitor_id', '')) filter (where event_type in ('session_start', 'visit', 'page_view')),
    count(*) filter (where event_type = 'page_view'),
    count(distinct nullif(meta ->> 'visitor_id', '')) filter (
      where event_type in ('session_start', 'visit')
        and (meta ->> 'is_returning') = 'true'
    )
  into v_total_visitors, v_unique_visitors, v_total_page_views, v_returning_visitors
  from public.growth_events
  where created_at >= v_start and created_at <= v_end;

  -- Authenticated learner metrics from real profiles & user_progress
  select count(*) into v_new_registrations
  from public.profiles
  where created_at >= v_start and created_at <= v_end;

  select count(*), coalesce(round(avg(streak_days)::numeric, 1), 0)
  into v_total_learners, v_avg_streak
  from public.profiles;

  -- DAU (past 24h) & MAU (past 30d) based on real progress + learner events
  with activity_actors as (
    select user_id, completed_at as ts from public.user_progress
    union all
    select user_id, created_at as ts from public.growth_events
    where user_id is not null and event_type in (
      'login', 'lesson_start', 'lesson_complete', 'first_lesson',
      'first_lab', 'course_lab_complete', 'room_complete',
      'ctf_attempt', 'ctf_flag', 'daily_challenge'
    )
  )
  select
    count(distinct user_id) filter (where ts >= now() - interval '1 day'),
    count(distinct user_id) filter (where ts >= now() - interval '30 days'),
    count(distinct user_id) filter (where ts >= v_start and ts <= v_end)
  into v_dau, v_mau, v_active_in_range
  from activity_actors;

  -- Progress table stats within range
  select
    count(*),
    count(*) filter (where item_type = 'lesson'),
    count(*) filter (where item_type = 'room'),
    count(*) filter (where item_type = 'ctf'),
    count(distinct user_id) filter (where item_type = 'ctf'),
    count(*) filter (where item_type = 'daily_challenge'),
    coalesce(sum(xp_awarded), 0)
  into
    v_total_activity_events,
    v_lessons_completed,
    v_rooms_completed,
    v_ctf_flags,
    v_ctf_participants,
    v_daily_challenge_solves,
    v_total_xp_awarded
  from public.user_progress
  where completed_at >= v_start and completed_at <= v_end;

  select
    count(*) filter (where event_type = 'lesson_start'),
    count(*) filter (where event_type = 'ctf_attempt')
  into v_lessons_started, v_ctf_attempts
  from public.growth_events
  where created_at >= v_start and created_at <= v_end;

  -- Daily series (visitors, unique visitors, page views, registrations, active learners, engagement events)
  with days as (
    select generate_series(date_trunc('day', v_start), date_trunc('day', v_end), interval '1 day') as day
  ),
  ev_daily as (
    select
      date_trunc('day', created_at) as day,
      count(*) filter (where event_type in ('session_start', 'visit')) as sessions,
      count(distinct nullif(meta ->> 'visitor_id', '')) filter (where event_type in ('session_start', 'visit', 'page_view')) as unique_visitors,
      count(*) filter (where event_type = 'page_view') as page_views,
      count(*) filter (where event_type in ('lesson_start', 'lesson_complete', 'room_complete', 'ctf_attempt', 'ctf_flag', 'daily_challenge')) as engagement_events
    from public.growth_events
    where created_at >= v_start and created_at <= v_end
    group by 1
  ),
  reg_daily as (
    select date_trunc('day', created_at) as day, count(*) as registrations
    from public.profiles
    where created_at >= v_start and created_at <= v_end
    group by 1
  ),
  prog_daily as (
    select date_trunc('day', completed_at) as day, count(distinct user_id) as active_learners, count(*) as completions
    from public.user_progress
    where completed_at >= v_start and completed_at <= v_end
    group by 1
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'date', to_char(d.day, 'YYYY-MM-DD'),
    'sessions', coalesce(e.sessions, 0),
    'uniqueVisitors', coalesce(e.unique_visitors, 0),
    'pageViews', coalesce(e.page_views, 0),
    'registrations', coalesce(r.registrations, 0),
    'activeLearners', coalesce(p.active_learners, 0),
    'engagement', coalesce(e.engagement_events, 0) + coalesce(p.completions, 0)
  ) order by d.day), '[]'::jsonb)
  into v_daily_series
  from days d
  left join ev_daily e on e.day = d.day
  left join reg_daily r on r.day = d.day
  left join prog_daily p on p.day = d.day;

  -- Weekly traffic trend (last 12 weeks)
  select coalesce(jsonb_agg(jsonb_build_object(
    'period', to_char(w.week, 'YYYY-MM-DD'),
    'visitors', coalesce(e.unique_visitors, 0),
    'pageViews', coalesce(e.page_views, 0),
    'registrations', coalesce(r.registrations, 0)
  ) order by w.week), '[]'::jsonb)
  into v_weekly_series
  from generate_series(date_trunc('week', now() - interval '11 weeks'), date_trunc('week', now()), interval '1 week') as w(week)
  left join (
    select
      date_trunc('week', created_at) as week,
      count(distinct nullif(meta ->> 'visitor_id', '')) filter (where event_type in ('session_start', 'visit', 'page_view')) as unique_visitors,
      count(*) filter (where event_type = 'page_view') as page_views
    from public.growth_events
    where created_at >= now() - interval '12 weeks'
    group by 1
  ) e on e.week = w.week
  left join (
    select date_trunc('week', created_at) as week, count(*) as registrations
    from public.profiles
    where created_at >= now() - interval '12 weeks'
    group by 1
  ) r on r.week = w.week;

  -- Monthly traffic trend (last 6 months)
  select coalesce(jsonb_agg(jsonb_build_object(
    'period', to_char(m.month, 'YYYY-MM'),
    'visitors', coalesce(e.unique_visitors, 0),
    'pageViews', coalesce(e.page_views, 0),
    'registrations', coalesce(r.registrations, 0)
  ) order by m.month), '[]'::jsonb)
  into v_monthly_series
  from generate_series(date_trunc('month', now() - interval '5 months'), date_trunc('month', now()), interval '1 month') as m(month)
  left join (
    select
      date_trunc('month', created_at) as month,
      count(distinct nullif(meta ->> 'visitor_id', '')) filter (where event_type in ('session_start', 'visit', 'page_view')) as unique_visitors,
      count(*) filter (where event_type = 'page_view') as page_views
    from public.growth_events
    where created_at >= now() - interval '6 months'
    group by 1
  ) e on e.month = m.month
  left join (
    select date_trunc('month', created_at) as month, count(*) as registrations
    from public.profiles
    where created_at >= now() - interval '6 months'
    group by 1
  ) r on r.month = m.month;

  -- Most popular pages
  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  into v_popular_pages
  from (
    select
      coalesce(nullif(meta ->> 'path', ''), '/') as path,
      count(*) as views,
      count(distinct nullif(meta ->> 'visitor_id', '')) as unique_visitors
    from public.growth_events
    where event_type = 'page_view'
      and created_at >= v_start and created_at <= v_end
    group by 1
    order by views desc
    limit 10
  ) t;

  -- Most popular learning paths (combining profile focus_track + progress activity)
  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  into v_popular_paths
  from (
    select
      coalesce(nullif(focus_track, ''), 'networking') as track,
      count(*) as learners,
      coalesce(sum(total_xp), 0) as total_xp
    from public.profiles
    group by 1
    order by learners desc, total_xp desc
  ) t;

  -- Referral sources (hostname only)
  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  into v_referrers
  from (
    select
      coalesce(nullif(meta ->> 'referrer', ''), 'Direct') as source,
      count(*) as visits
    from public.growth_events
    where event_type in ('session_start', 'visit')
      and created_at >= v_start and created_at <= v_end
    group by 1
    order by visits desc
    limit 8
  ) t;

  -- Recent recorded events (sanitized — no raw emails or private keys)
  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  into v_recent_events
  from (
    select
      e.id,
      e.event_type as "eventType",
      coalesce(p.username, 'anonymous') as actor,
      (e.user_id is not null) as "isAuthenticated",
      e.meta,
      e.created_at as "createdAt"
    from public.growth_events e
    left join public.profiles p on p.id = e.user_id
    where e.created_at >= v_start and e.created_at <= v_end
    order by e.created_at desc
    limit 40
  ) t;

  return jsonb_build_object(
    'rangeStart', v_start,
    'rangeEnd', v_end,
    'summary', jsonb_build_object(
      'totalVisitors', v_total_visitors,
      'uniqueVisitors', v_unique_visitors,
      'totalPageViews', v_total_page_views,
      'returningVisitors', v_returning_visitors,
      'newRegistrations', v_new_registrations,
      'totalLearners', v_total_learners,
      'dailyActiveLearners', v_dau,
      'monthlyActiveLearners', v_mau,
      'activeLearnersInRange', v_active_in_range,
      'avgLearningActivity', case when v_active_in_range > 0 then round(v_total_activity_events::numeric / v_active_in_range, 2) else 0 end,
      'lessonsCompleted', v_lessons_completed,
      'lessonsStarted', v_lessons_started,
      'courseCompletionRate', case when v_lessons_started > 0 then least(100, round((v_lessons_completed::numeric / v_lessons_started) * 100, 1)) else null end,
      'roomsCompleted', v_rooms_completed,
      'ctfAttempts', v_ctf_attempts,
      'ctfFlags', v_ctf_flags,
      'ctfParticipants', v_ctf_participants,
      'dailyChallengeSolves', v_daily_challenge_solves,
      'totalXpAwarded', v_total_xp_awarded,
      'avgStreakDays', v_avg_streak,
      'visitorToSignupRate', case when v_unique_visitors > 0 then least(100, round((v_new_registrations::numeric / v_unique_visitors) * 100, 1)) else null end
    ),
    'dailySeries', v_daily_series,
    'weeklySeries', v_weekly_series,
    'monthlySeries', v_monthly_series,
    'popularPages', v_popular_pages,
    'popularPaths', v_popular_paths,
    'referrers', v_referrers,
    'recentEvents', v_recent_events
  );
end;
$$;

revoke all on function public.get_growth_analytics(timestamptz, timestamptz) from public;
grant execute on function public.get_growth_analytics(timestamptz, timestamptz) to authenticated;

-- 7. How to promote your own account to admin (run manually in SQL Editor):
-- update public.profiles set role = 'admin' where id = (
--   select id from auth.users where email = 'you@example.com'
-- );
