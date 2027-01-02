-- ==============================================================================
-- CyberArena Platform Integrity, Server-Validated XP, Achievements,
-- Admin Controls & Privacy-Safe Security Audit Log Migration (Idempotent)
--
-- Run manually in Supabase Dashboard -> SQL Editor AFTER:
--   1. supabase/schema.sql
--   2. supabase/migrations/20261229_auth_profile_trigger_fix.sql
--   3. supabase/migrations/20261229_growth_analytics_production.sql
--   4. supabase/migrations/20261229_auth_security_hardening.sql
--
-- Safe & non-destructive:
--   - Does NOT drop tables, delete learner rows, or alter prior migrations.
--   - Does NOT touch or activate CyberArena Campus tables/migrations.
--   - Uses pgcrypto (extensions schema) for SHA-256 answer verification.
--   - Never stores plaintext flags, passwords, tokens, IPs, or raw emails.
-- ==============================================================================

create extension if not exists pgcrypto with schema extensions;

-- ------------------------------------------------------------------------------
-- 1. Expand user_progress item_type allowlist safely (supports new server items)
-- ------------------------------------------------------------------------------
do $$
declare
  c record;
begin
  for c in
    select conname
    from pg_constraint
    where conrelid = 'public.user_progress'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%item_type%'
  loop
    execute format('alter table public.user_progress drop constraint %I', c.conname);
  end loop;

  alter table public.user_progress
    add constraint user_progress_item_type_check
    check (item_type in (
      'lesson',
      'course_lab',
      'room',
      'academy_lab',
      'ctf',
      'daily_challenge',
      'terminal_mission',
      'appsec_challenge'
    ));
end $$;

-- ------------------------------------------------------------------------------
-- 2. Canonical server-side learning catalog (answer hashes never readable by clients)
-- ------------------------------------------------------------------------------
create table if not exists public.learning_catalog (
  item_type text not null check (item_type in (
    'lesson', 'course_lab', 'room', 'academy_lab', 'ctf',
    'daily_challenge', 'terminal_mission', 'appsec_challenge'
  )),
  item_id text not null check (char_length(item_id) between 1 and 160),
  xp_reward integer not null check (xp_reward between 0 and 1000),
  title text not null,
  accepted_answer_hashes text[],
  active boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key (item_type, item_id)
);

alter table public.learning_catalog enable row level security;

-- Deliberately no SELECT policy for anon/authenticated so accepted_answer_hashes
-- are never exposed over the REST API. Only SECURITY DEFINER RPCs read this table.
drop policy if exists "Admins manage learning catalog" on public.learning_catalog;
create policy "Admins manage learning catalog"
  on public.learning_catalog
  for all
  to authenticated
  using (public.is_cyberarena_admin())
  with check (public.is_cyberarena_admin());

insert into public.learning_catalog (item_type, item_id, xp_reward, title, accepted_answer_hashes, active)
values
  ('lesson', 'networking-fundamentals::net-intro', 50, 'Introduction to Computer Networks', null, true),
  ('lesson', 'networking-fundamentals::net-ip', 50, 'IP Addresses', null, true),
  ('lesson', 'networking-fundamentals::net-dns', 50, 'DNS Fundamentals', null, true),
  ('lesson', 'networking-fundamentals::net-tcp-udp', 50, 'TCP and UDP', null, true),
  ('lesson', 'networking-fundamentals::net-ports', 50, 'Network Ports', null, true),
  ('lesson', 'networking-fundamentals::net-security', 50, 'Network Security Basics', null, true),
  ('course_lab', 'networking-fundamentals', 150, 'Port Scan Triage', ARRAY['535fa30d7e25dd8a49f1536779734ec8286108d115da5045d77f3b4185d8f790', '580abeddc273ce0524f531d8fc84cd06d3de6a097986d318d226cc2e831ab063', '5a4f77d09a9b2832e2e548152026ceb71b9bcea7d2cadf4b44cc8d23c428001d']::text[], true),
  ('lesson', 'linux-fundamentals::lin-intro', 50, 'Introduction to Linux', null, true),
  ('lesson', 'linux-fundamentals::lin-distros', 50, 'Linux Distributions', null, true),
  ('lesson', 'linux-fundamentals::lin-terminal', 50, 'Linux Terminal Basics', null, true),
  ('lesson', 'linux-fundamentals::lin-fs', 50, 'Linux File System', null, true),
  ('lesson', 'linux-fundamentals::lin-commands', 50, 'Basic Linux Commands', null, true),
  ('lesson', 'linux-fundamentals::lin-perms', 50, 'File Permissions', null, true),
  ('lesson', 'linux-fundamentals::lin-users', 50, 'Users and Groups', null, true),
  ('lesson', 'linux-fundamentals::lin-processes', 50, 'Process Management', null, true),
  ('lesson', 'linux-fundamentals::lin-packages', 50, 'Package Management', null, true),
  ('lesson', 'linux-fundamentals::lin-security', 50, 'Basic Linux Security', null, true),
  ('course_lab', 'linux-fundamentals', 150, 'Fix Exposed SSH Key Permissions', ARRAY['43d83b02f942d5c4ce5015e28729dc96806f3d4305634c542e622a364df54cf4', '9e89e9b9fbcd3b71129997c43dbcb7d666665b8ad184512e943f80dd10bf17ce', 'd1044b61daa7474807c5ba94330dd3639b9563108091b5aba838222a8edbf480', '284b7e6d788f363f910f7beb1910473e23ce9d6c871f1ce0f31f22a982d48ad4']::text[], true),
  ('lesson', 'python-for-cybersecurity::py-intro', 50, 'Introduction to Python', null, true),
  ('lesson', 'python-for-cybersecurity::py-install', 50, 'Installing and Running Python', null, true),
  ('lesson', 'python-for-cybersecurity::py-vars', 50, 'Python Variables and Data Types', null, true),
  ('lesson', 'python-for-cybersecurity::py-control', 50, 'Conditions and Loops', null, true),
  ('lesson', 'python-for-cybersecurity::py-functions', 50, 'Functions in Python', null, true),
  ('lesson', 'python-for-cybersecurity::py-collections', 50, 'Lists and Dictionaries', null, true),
  ('lesson', 'python-for-cybersecurity::py-files', 50, 'Working with Files', null, true),
  ('lesson', 'python-for-cybersecurity::py-networking', 50, 'Python Networking Basics', null, true),
  ('lesson', 'python-for-cybersecurity::py-automation', 50, 'Automating Security Tasks', null, true),
  ('lesson', 'python-for-cybersecurity::py-projects', 50, 'Python for Cybersecurity Projects', null, true),
  ('course_lab', 'python-for-cybersecurity', 150, 'Count Repeated Failed Logins', ARRAY['00699f600cf5a0ff57479ad90a83a32a0f993732fce1b33adc551556c35d066c', 'c7da42e81b1a1d2e025af0447d5fe2d4ce95bc68dd295f31a73b4d90fec38248']::text[], true),
  ('lesson', 'web-security-fundamentals::web-intro', 50, 'Introduction to Web Security', null, true),
  ('lesson', 'web-security-fundamentals::web-how', 50, 'How Websites Work', null, true),
  ('lesson', 'web-security-fundamentals::web-http', 50, 'HTTP and HTTPS', null, true),
  ('lesson', 'web-security-fundamentals::web-auth', 50, 'Authentication and Authorization', null, true),
  ('lesson', 'web-security-fundamentals::web-sqli', 50, 'Understanding SQL Injection', null, true),
  ('lesson', 'web-security-fundamentals::web-xss', 50, 'Cross-Site Scripting (XSS)', null, true),
  ('lesson', 'web-security-fundamentals::web-csrf', 50, 'Cross-Site Request Forgery (CSRF)', null, true),
  ('lesson', 'web-security-fundamentals::web-passwords', 50, 'Password Security', null, true),
  ('lesson', 'web-security-fundamentals::web-secure-dev', 50, 'Secure Web Development', null, true),
  ('lesson', 'web-security-fundamentals::web-best', 50, 'Web Security Best Practices', null, true),
  ('course_lab', 'web-security-fundamentals', 150, 'Audit a Missing Response Header', ARRAY['33d8ce420e65b03cd89a4de87decd82e0c0358e10e96a31738ee16f0c41059b6', '8d69dd7de6de1908e8a6df3e43acbc1c1213a1b07e0944d015955d7658c78035', '6122cd2c766bad27fbf8404d0c93a68163700d96ffcb1b36fa5e0752b37c54f8']::text[], true),
  ('ctf', 'ctf-base64-note', 100, 'Encoded Incident Note', ARRAY['a247caa81aa7317e1626148f6457a30487299287032f4a384d75863b7b444eff']::text[], true),
  ('ctf', 'ctf-dns-record', 100, 'Suspicious DNS Lookup', ARRAY['0904c6f378efd9053e6d12ce30b0aa6089dc512622c239517a6c8e8abda28872']::text[], true),
  ('ctf', 'ctf-http-cookie', 175, 'Exposed Session Cookie', ARRAY['ce4c117d70cb10eb2490ae5c99f2d9ce50a46047c92db48b135e0e0958791f3b']::text[], true),
  ('ctf', 'ctf-python-caesar', 175, 'Shift-3 Log Obfuscation', ARRAY['46574c186f61bff0055c1b7e715e8e0d140c2b15b96c83c4b83c3a81c1342aa5']::text[], true),
  ('ctf', 'ctf-linux-cron', 250, 'Persistence in Cron', ARRAY['0d388fc93e23f9d33fae25b7aa8ba7afd25f712072b5c9f7a50d27052eaf1e14']::text[], true),
  ('ctf', 'ctf-sqli-fix', 250, 'Hardening a Vulnerable Query', ARRAY['f8e3c4deaf2f7b3504a35771ea87cd2328d3ceff0629919e61fae42a80e79ae2']::text[], true),
  ('room', 'room-net-fundamentals', 340, 'Network Fundamentals', null, true),
  ('room', 'room-net-ip', 350, 'Understanding IP Addresses', null, true),
  ('room', 'room-net-dns', 350, 'DNS Discovery', null, true),
  ('room', 'room-net-tcp-udp', 270, 'TCP and UDP', null, true),
  ('room', 'room-net-ports', 300, 'Network Ports', null, true),
  ('room', 'room-lin-intro', 250, 'Linux Introduction', null, true),
  ('room', 'room-lin-commands', 270, 'Linux Commands', null, true),
  ('room', 'room-lin-files', 270, 'Files and Directories', null, true),
  ('room', 'room-lin-perms', 280, 'Linux Permissions', null, true),
  ('room', 'room-py-basics', 250, 'Python Security Basics', null, true),
  ('room', 'room-py-logs', 280, 'Log Parsing with Python', null, true),
  ('room', 'room-web-how', 200, 'How Websites Work', null, true),
  ('room', 'room-web-http', 270, 'HTTP Fundamentals', null, true),
  ('room', 'room-web-basics', 290, 'Web Security Basics', null, true),
  ('room', 'room-lin-processes', 450, 'Processes', null, true),
  ('room', 'room-py-vars', 390, 'Variables and Data Types', null, true),
  ('room', 'room-py-loops', 410, 'Loops', null, true),
  ('room', 'room-py-funcs', 410, 'Functions', null, true),
  ('room', 'room-web-auth', 440, 'Authentication', null, true),
  ('room', 'room-web-input', 445, 'Input Validation', null, true),
  ('academy_lab', 'wsa-app-01', 120, 'Hidden Admin Toggle in Storefront', null, true),
  ('academy_lab', 'wsa-app-02', 110, 'Missing Security Header Audit', null, true),
  ('academy_lab', 'wsa-app-03', 130, 'Username Enumeration via Login Errors', null, true),
  ('academy_lab', 'wsa-app-04', 150, 'SQL Injection Login Bypass (Simulated)', null, true),
  ('academy_lab', 'wsa-app-05', 140, 'Reflected XSS Context Detection', null, true),
  ('academy_lab', 'wsa-app-06', 150, 'Horizontal IDOR on Profile Viewer', null, true),
  ('academy_lab', 'wsa-prac-01', 220, 'UNION-Based Catalog Injection', null, true),
  ('academy_lab', 'wsa-prac-02', 210, 'DOM XSS Sink Analysis', null, true),
  ('academy_lab', 'wsa-prac-03', 230, 'Cross-Site Request Forgery Transfer', null, true),
  ('academy_lab', 'wsa-prac-04', 220, 'Permissive CORS Credential Reflection', null, true),
  ('academy_lab', 'wsa-prac-05', 250, 'SSRF Against Internal Metadata Stub', null, true),
  ('academy_lab', 'wsa-prac-06', 240, 'XXE External Entity Disclosure', null, true),
  ('academy_lab', 'wsa-prac-07', 240, 'JWT Algorithm None Confusion', null, true),
  ('academy_lab', 'wsa-prac-08', 210, 'Unrestricted Avatar File Upload', null, true),
  ('academy_lab', 'wsa-prac-09', 220, 'Path Traversal in Document Download', null, true),
  ('academy_lab', 'wsa-prac-10', 240, 'API Mass Assignment Privilege Escalation', null, true),
  ('academy_lab', 'wsa-exp-01', 310, 'Negative Quantity Checkout Logic Flaw', null, true),
  ('academy_lab', 'wsa-exp-02', 340, 'Concurrent Coupon Race Condition', null, true),
  ('academy_lab', 'wsa-exp-03', 360, 'CL.TE HTTP Request Smuggling Trace', null, true),
  ('academy_lab', 'wsa-exp-04', 330, 'Unkeyed Header Web Cache Poisoning', null, true),
  ('academy_lab', 'wsa-exp-05', 340, 'OAuth Open Redirect & State Fixation', null, true),
  ('academy_lab', 'wsa-exp-06', 330, 'Client-Side Prototype Pollution Guard', null, true),
  ('academy_lab', 'wsa-exp-07', 320, 'Cross-Site WebSocket Hijacking Check', null, true),
  ('academy_lab', 'wsa-exp-08', 330, 'GraphQL Introspection & Over-Fetching', null, true),
  ('academy_lab', 'wsa-exp-09', 360, 'Indirect Prompt Injection in Web LLM', null, true),
  ('terminal_mission', 'term-hidden-flag', 150, 'Find the Hidden Config Flag', null, true),
  ('terminal_mission', 'term-grep-log', 150, 'Investigate Failed SSH Logins', null, true),
  ('terminal_mission', 'term-chmod-key', 150, 'Harden Private SSH Key', null, true),
  ('appsec_challenge', 'appsec-xss-defense', 80, 'XSS Output Encoding Challenge', null, true),
  ('appsec_challenge', 'appsec-password-entropy', 80, 'Strong Passphrase Entropy Challenge', null, true)
on conflict (item_type, item_id) do update
set
  xp_reward = excluded.xp_reward,
  title = excluded.title,
  accepted_answer_hashes = excluded.accepted_answer_hashes,
  active = excluded.active,
  updated_at = now();

-- ------------------------------------------------------------------------------
-- 3. Server-verified achievements table (read-only for owners & admins)
-- ------------------------------------------------------------------------------
create table if not exists public.user_achievements (
  user_id uuid not null references public.profiles (id) on delete cascade,
  badge_id text not null check (char_length(badge_id) between 2 and 64),
  title text not null,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, badge_id)
);

alter table public.user_achievements enable row level security;

drop policy if exists "Users read own achievements" on public.user_achievements;
create policy "Users read own achievements"
  on public.user_achievements
  for select
  to authenticated
  using (auth.uid() = user_id or public.is_cyberarena_admin());

-- No direct client INSERT/UPDATE/DELETE policies: server RPCs exclusively grant badges.

-- ------------------------------------------------------------------------------
-- 4. Privacy-conscious append-only security & admin audit log
-- ------------------------------------------------------------------------------
create table if not exists public.security_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references public.profiles (id) on delete set null,
  event_type text not null check (char_length(event_type) between 2 and 64),
  severity text not null default 'info' check (severity in ('info', 'warning', 'critical')),
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.security_audit_logs enable row level security;

-- Strictly admin-readable; no direct client INSERT/UPDATE/DELETE policies.
drop policy if exists "Admins read security audit logs" on public.security_audit_logs;
create policy "Admins read security audit logs"
  on public.security_audit_logs
  for select
  to authenticated
  using (public.is_cyberarena_admin());

-- ------------------------------------------------------------------------------
-- 5. Performance indexes for progress, security logs, moderation & forums
-- ------------------------------------------------------------------------------
create index if not exists idx_user_progress_user_type_completed
  on public.user_progress (user_id, item_type, completed_at desc);

create index if not exists idx_user_achievements_user_unlocked
  on public.user_achievements (user_id, unlocked_at desc);

create index if not exists idx_security_audit_created_at
  on public.security_audit_logs (created_at desc);

create index if not exists idx_security_audit_type_created
  on public.security_audit_logs (event_type, created_at desc);

create index if not exists idx_security_audit_actor_type_created
  on public.security_audit_logs (actor_user_id, event_type, created_at desc)
  where actor_user_id is not null;

create index if not exists idx_forum_posts_created_at
  on public.forum_posts (created_at desc)
  where not hidden_by_moderator;

create index if not exists idx_moderation_reports_status_created
  on public.moderation_reports (status, created_at desc);

-- ------------------------------------------------------------------------------
-- 6. Safe public leaderboard view (excludes role, referral_code, referred_by)
-- ------------------------------------------------------------------------------
create or replace view public.public_leaderboard_profiles
with (security_invoker = true) as
  select
    id,
    username,
    display_name,
    focus_track,
    total_xp,
    streak_days,
    created_at
  from public.profiles;

grant select on public.public_leaderboard_profiles to anon, authenticated;

-- ------------------------------------------------------------------------------
-- 7. Internal sanitizer & security event logger
-- ------------------------------------------------------------------------------
create or replace function public._sanitize_security_meta(p_meta jsonb)
returns jsonb
language plpgsql
immutable
set search_path = public
as $$
declare
  v_clean jsonb;
begin
  if p_meta is null or jsonb_typeof(p_meta) <> 'object' then
    return '{}'::jsonb;
  end if;
  v_clean := p_meta - array[
    'email', 'password', 'new_password', 'current_password',
    'token', 'access_token', 'refresh_token', 'secret',
    'api_key', 'apikey', 'ip', 'ip_address', 'flag', 'answer',
    'authorization', 'cookie'
  ];
  if octet_length(v_clean::text) > 2048 then
    return jsonb_build_object('truncated', true);
  end if;
  return v_clean;
end;
$$;

create or replace function public._record_security_event(
  p_actor_user_id uuid,
  p_event_type text,
  p_severity text,
  p_meta jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.security_audit_logs (actor_user_id, event_type, severity, meta)
  values (
    p_actor_user_id,
    left(coalesce(nullif(trim(p_event_type), ''), 'unknown_event'), 64),
    case when p_severity in ('info', 'warning', 'critical') then p_severity else 'info' end,
    public._sanitize_security_meta(p_meta)
  );
end;
$$;

revoke all on function public._record_security_event(uuid, text, text, jsonb) from public;

-- Allowlisted client-callable security event reporter (rate-limited per user)
create or replace function public.log_security_event(
  p_event_type text,
  p_meta jsonb default '{}'::jsonb
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_allowed constant text[] := array[
    'auth_sign_out',
    'auth_password_changed',
    'auth_link_error',
    'auth_session_expired',
    'auth_resend_confirmation',
    'profile_updated'
  ];
  v_recent_count int := 0;
begin
  if p_event_type is null or not (p_event_type = any(v_allowed)) then
    return false;
  end if;

  -- Simple per-user burst guard (max 30 client-reported events per 10 minutes)
  if v_uid is not null then
    select count(*) into v_recent_count
    from public.security_audit_logs
    where actor_user_id = v_uid
      and created_at >= now() - interval '10 minutes';
    if v_recent_count >= 30 then
      return false;
    end if;
  end if;

  perform public._record_security_event(v_uid, p_event_type, 'info', p_meta);
  return true;
end;
$$;

revoke all on function public.log_security_event(text, jsonb) from public;
grant execute on function public.log_security_event(text, jsonb) to anon, authenticated;

-- ------------------------------------------------------------------------------
-- 8. Server-side XP recalculation & achievement grant helpers
-- ------------------------------------------------------------------------------
create or replace function public._recalculate_user_xp_and_badges(p_user_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total_xp integer := 0;
  v_lessons_count integer := 0;
  v_labs_count integer := 0;
  v_ctf_count integer := 0;
  v_terminal_count integer := 0;
begin
  select
    coalesce(sum(xp_awarded), 0),
    count(*) filter (where item_type = 'lesson'),
    count(*) filter (where item_type in ('course_lab', 'academy_lab')),
    count(*) filter (where item_type = 'ctf'),
    count(*) filter (where item_type = 'terminal_mission')
  into v_total_xp, v_lessons_count, v_labs_count, v_ctf_count, v_terminal_count
  from public.user_progress
  where user_id = p_user_id;

  update public.profiles
  set total_xp = v_total_xp
  where id = p_user_id;

  if v_lessons_count >= 1 then
    insert into public.user_achievements (user_id, badge_id, title)
    values (p_user_id, 'first-lesson', 'First Lesson')
    on conflict (user_id, badge_id) do nothing;
  end if;

  if v_ctf_count >= 1 then
    insert into public.user_achievements (user_id, badge_id, title)
    values (p_user_id, 'ctf-starter', 'CTF Starter')
    on conflict (user_id, badge_id) do nothing;
  end if;

  if v_terminal_count >= 1 then
    insert into public.user_achievements (user_id, badge_id, title)
    values (p_user_id, 'shell-navigator', 'Shell Navigator')
    on conflict (user_id, badge_id) do nothing;
  end if;

  if v_labs_count >= 2 or v_total_xp >= 600 then
    insert into public.user_achievements (user_id, badge_id, title)
    values (p_user_id, 'cyber-defender', 'Cyber Defender')
    on conflict (user_id, badge_id) do nothing;
  end if;

  return v_total_xp;
end;
$$;

revoke all on function public._recalculate_user_xp_and_badges(uuid) from public;

create or replace function public.recalculate_my_profile_xp()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  return public._recalculate_user_xp_and_badges(v_uid);
end;
$$;

revoke all on function public.recalculate_my_profile_xp() from public;
grant execute on function public.recalculate_my_profile_xp() to authenticated;

-- ------------------------------------------------------------------------------
-- 9. Atomic, idempotent, server-validated progress claim & removal RPCs
-- ------------------------------------------------------------------------------
create or replace function public.award_verified_progress(
  p_item_type text,
  p_item_id text,
  p_answer text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_item_id text := trim(coalesce(p_item_id, ''));
  v_canonical_xp integer;
  v_answer_hashes text[];
  v_submitted_hash text;
  v_recent_fails integer := 0;
  v_inserted_id uuid;
  v_total_xp integer;
begin
  if v_uid is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  if p_item_type = 'daily_challenge' then
    -- Validate YYYY-MM-DD::<challenge_id> format, recent UTC date window, and one award per day
    if v_item_id !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}::[a-zA-Z0-9_-]{3,80}$' then
      perform public._record_security_event(
        v_uid,
        'suspicious_xp_attempt',
        'warning',
        jsonb_build_object('item_type', p_item_type, 'reason', 'invalid_daily_format')
      );
      return jsonb_build_object('ok', false, 'error', 'Invalid daily challenge identifier.');
    end if;

    if not (
      substring(v_item_id from 6 for 2)::int between 1 and 12
      and substring(v_item_id from 9 for 2)::int between 1 and 31
    ) then
      perform public._record_security_event(
        v_uid,
        'suspicious_xp_attempt',
        'warning',
        jsonb_build_object('item_type', p_item_type, 'reason', 'invalid_daily_calendar_date')
      );
      return jsonb_build_object('ok', false, 'error', 'Invalid daily challenge date.');
    end if;

    begin
      if (left(v_item_id, 10)::date) < (current_date - 1) or (left(v_item_id, 10)::date) > (current_date + 1) then
        perform public._record_security_event(
          v_uid,
          'suspicious_xp_attempt',
          'warning',
          jsonb_build_object('item_type', p_item_type, 'reason', 'daily_date_out_of_window')
        );
        return jsonb_build_object('ok', false, 'error', 'Daily challenge is only valid for the current day.');
      end if;
    exception when datetime_field_overflow or invalid_datetime_format then
      perform public._record_security_event(
        v_uid,
        'suspicious_xp_attempt',
        'warning',
        jsonb_build_object('item_type', p_item_type, 'reason', 'invalid_daily_calendar_date')
      );
      return jsonb_build_object('ok', false, 'error', 'Invalid daily challenge date.');
    end;

    if exists (
      select 1 from public.user_progress
      where user_id = v_uid
        and item_type = 'daily_challenge'
        and left(item_id, 10) = left(v_item_id, 10)
        and item_id <> v_item_id
    ) then
      perform public._record_security_event(
        v_uid,
        'duplicate_reward_blocked',
        'info',
        jsonb_build_object('item_type', p_item_type, 'reason', 'daily_cap_reached')
      );
      return jsonb_build_object('ok', true, 'already_completed', true, 'xp_awarded', 0);
    end if;

    v_canonical_xp := 50;
    v_answer_hashes := null;
  else
    select xp_reward, accepted_answer_hashes
    into v_canonical_xp, v_answer_hashes
    from public.learning_catalog
    where item_type = p_item_type
      and item_id = v_item_id
      and active = true;

    if not found then
      perform public._record_security_event(
        v_uid,
        'suspicious_xp_attempt',
        'warning',
        jsonb_build_object('item_type', p_item_type, 'item_id', left(v_item_id, 64), 'reason', 'unknown_catalog_item')
      );
      return jsonb_build_object('ok', false, 'error', 'Unknown or inactive learning item.');
    end if;
  end if;

  -- Server-side challenge answer verification + DB brute-force cooldown
  if v_answer_hashes is not null and array_length(v_answer_hashes, 1) > 0 then
    select count(*) into v_recent_fails
    from public.security_audit_logs
    where actor_user_id = v_uid
      and event_type = 'invalid_challenge_attempt'
      and created_at >= now() - interval '5 minutes';

    if v_recent_fails >= 12 then
      perform public._record_security_event(
        v_uid,
        'rate_limit_triggered',
        'warning',
        jsonb_build_object('scope', 'challenge_submit', 'item_type', p_item_type, 'item_id', left(v_item_id, 64))
      );
      return jsonb_build_object(
        'ok', false,
        'rate_limited', true,
        'error', 'Too many incorrect attempts. Please wait a few minutes and try again.'
      );
    end if;

    v_submitted_hash := encode(extensions.digest(lower(trim(coalesce(p_answer, ''))), 'sha256'), 'hex');
    if not (v_submitted_hash = any(v_answer_hashes)) then
      perform public._record_security_event(
        v_uid,
        'invalid_challenge_attempt',
        'info',
        jsonb_build_object('item_type', p_item_type, 'item_id', left(v_item_id, 64))
      );
      return jsonb_build_object('ok', false, 'error', 'Incorrect answer or flag. Double-check and try again.');
    end if;
  end if;

  -- Atomic idempotent insert prevents duplicate XP awards even under concurrent calls
  insert into public.user_progress (user_id, item_type, item_id, xp_awarded, completed_at)
  values (v_uid, p_item_type, v_item_id, v_canonical_xp, now())
  on conflict (user_id, item_type, item_id) do nothing
  returning id into v_inserted_id;

  v_total_xp := public._recalculate_user_xp_and_badges(v_uid);

  if v_inserted_id is null then
    perform public._record_security_event(
      v_uid,
      'duplicate_reward_blocked',
      'info',
      jsonb_build_object('item_type', p_item_type, 'item_id', left(v_item_id, 64))
    );
    return jsonb_build_object(
      'ok', true,
      'already_completed', true,
      'xp_awarded', 0,
      'total_xp', v_total_xp
    );
  end if;

  return jsonb_build_object(
    'ok', true,
    'already_completed', false,
    'xp_awarded', v_canonical_xp,
    'total_xp', v_total_xp
  );
end;
$$;

revoke all on function public.award_verified_progress(text, text, text) from public;
grant execute on function public.award_verified_progress(text, text, text) to authenticated;

create or replace function public.remove_my_progress_item(
  p_item_type text,
  p_item_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_deleted int := 0;
  v_total_xp integer;
begin
  if v_uid is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  delete from public.user_progress
  where user_id = v_uid
    and item_type = p_item_type
    and item_id = trim(coalesce(p_item_id, ''));
  get diagnostics v_deleted = row_count;

  v_total_xp := public._recalculate_user_xp_and_badges(v_uid);
  return jsonb_build_object('ok', true, 'deleted', v_deleted > 0, 'total_xp', v_total_xp);
end;
$$;

revoke all on function public.remove_my_progress_item(text, text) from public;
grant execute on function public.remove_my_progress_item(text, text) to authenticated;

-- ------------------------------------------------------------------------------
-- 10. Lock down direct client writes to user_progress & profiles.total_xp
-- ------------------------------------------------------------------------------
drop policy if exists "Users insert own progress" on public.user_progress;
create policy "No direct client insert on user_progress"
  on public.user_progress
  for insert
  to authenticated
  with check (false);

drop policy if exists "Users update own progress" on public.user_progress;
create policy "No direct client update on user_progress"
  on public.user_progress
  for update
  to authenticated
  using (false)
  with check (false);

drop policy if exists "Users delete own progress" on public.user_progress;
create policy "No direct client delete on user_progress"
  on public.user_progress
  for delete
  to authenticated
  using (false);

-- Reinforce profile guard trigger so direct client updates cannot spoof total_xp
create or replace function public.guard_profile_updates()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_caller_is_admin boolean := false;
begin
  if new.username is not null then
    new.username := lower(trim(new.username));
  end if;

  if new.display_name is not null then
    new.display_name := left(trim(new.display_name), 80);
    if char_length(new.display_name) < 1 then
      raise exception 'Display name cannot be empty.' using errcode = '22023';
    end if;
  end if;

  -- Allow trusted SECURITY DEFINER RPCs, triggers, service_role, and SQL editor
  if current_user <> 'authenticated' or auth.uid() is null then
    return new;
  end if;

  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  ) into v_caller_is_admin;

  if new.id is distinct from old.id then
    raise exception 'Profile ID cannot be changed.' using errcode = '42501';
  end if;

  if new.created_at is distinct from old.created_at then
    raise exception 'Profile creation timestamp cannot be changed.' using errcode = '42501';
  end if;

  if new.role is distinct from old.role and not v_caller_is_admin then
    perform public._record_security_event(
      auth.uid(), 'suspicious_xp_attempt', 'critical',
      jsonb_build_object('reason', 'attempted_role_escalation')
    );
    raise exception 'Only administrators can change account roles.' using errcode = '42501';
  end if;

  -- Block direct client tampering with total_xp (must flow through server RPCs)
  if new.total_xp is distinct from old.total_xp and not v_caller_is_admin then
    perform public._record_security_event(
      auth.uid(), 'suspicious_xp_attempt', 'warning',
      jsonb_build_object('reason', 'direct_total_xp_update_blocked')
    );
    raise exception 'XP can only be updated by verified server reward operations.' using errcode = '42501';
  end if;

  if new.referred_by is not null and new.referred_by = new.id then
    raise exception 'A profile cannot refer itself.' using errcode = '22023';
  end if;

  if old.referred_by is not null and new.referred_by is distinct from old.referred_by and not v_caller_is_admin then
    raise exception 'Referral attribution cannot be reassigned.' using errcode = '42501';
  end if;

  if coalesce(new.streak_days, 0) < 0 or coalesce(new.streak_days, 0) > 3650 then
    raise exception 'Streak days value is out of range.' using errcode = '22023';
  end if;

  return new;
end;
$$;

-- ------------------------------------------------------------------------------
-- 11. Audited administrator RPCs (verified server-side via is_cyberarena_admin)
-- ------------------------------------------------------------------------------
create or replace function public.admin_get_security_summary()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_suspicious_24h bigint := 0;
  v_duplicates_24h bigint := 0;
  v_rate_limits_24h bigint := 0;
  v_invalid_attempts_24h bigint := 0;
  v_admin_actions_7d bigint := 0;
  v_total_catalog_items bigint := 0;
  v_verified_achievements bigint := 0;
begin
  if not public.is_cyberarena_admin() then
    raise exception 'Admin privileges required.' using errcode = '42501';
  end if;

  select
    count(*) filter (where event_type = 'suspicious_xp_attempt' and created_at >= now() - interval '24 hours'),
    count(*) filter (where event_type = 'duplicate_reward_blocked' and created_at >= now() - interval '24 hours'),
    count(*) filter (where event_type = 'rate_limit_triggered' and created_at >= now() - interval '24 hours'),
    count(*) filter (where event_type = 'invalid_challenge_attempt' and created_at >= now() - interval '24 hours'),
    count(*) filter (where event_type like 'admin_%' and created_at >= now() - interval '7 days')
  into v_suspicious_24h, v_duplicates_24h, v_rate_limits_24h, v_invalid_attempts_24h, v_admin_actions_7d
  from public.security_audit_logs;

  select count(*) into v_total_catalog_items from public.learning_catalog where active = true;
  select count(*) into v_verified_achievements from public.user_achievements;

  return jsonb_build_object(
    'suspiciousAttempts24h', v_suspicious_24h,
    'duplicateRewardsBlocked24h', v_duplicates_24h,
    'rateLimitsTriggered24h', v_rate_limits_24h,
    'invalidChallengeAttempts24h', v_invalid_attempts_24h,
    'adminActions7d', v_admin_actions_7d,
    'activeCatalogItems', v_total_catalog_items,
    'verifiedAchievementsTotal', v_verified_achievements
  );
end;
$$;

revoke all on function public.admin_get_security_summary() from public;
grant execute on function public.admin_get_security_summary() to authenticated;

create or replace function public.admin_get_security_audit_logs(p_limit integer default 40)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_limit integer := least(greatest(coalesce(p_limit, 40), 1), 150);
  v_rows jsonb := '[]'::jsonb;
begin
  if not public.is_cyberarena_admin() then
    raise exception 'Admin privileges required.' using errcode = '42501';
  end if;

  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  into v_rows
  from (
    select
      l.id,
      l.event_type as "eventType",
      l.severity,
      coalesce(p.username, 'system') as "actorUsername",
      l.meta,
      l.created_at as "createdAt"
    from public.security_audit_logs l
    left join public.profiles p on p.id = l.actor_user_id
    order by l.created_at desc
    limit v_limit
  ) t;

  return v_rows;
end;
$$;

revoke all on function public.admin_get_security_audit_logs(integer) from public;
grant execute on function public.admin_get_security_audit_logs(integer) to authenticated;

create or replace function public.admin_list_users(
  p_search text default '',
  p_limit integer default 50
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_limit integer := least(greatest(coalesce(p_limit, 50), 1), 100);
  v_pattern text := '%' || lower(trim(coalesce(p_search, ''))) || '%';
  v_rows jsonb := '[]'::jsonb;
begin
  if not public.is_cyberarena_admin() then
    raise exception 'Admin privileges required.' using errcode = '42501';
  end if;

  perform public._record_security_event(
    auth.uid(), 'admin_user_list_view', 'info',
    jsonb_build_object('search_active', char_length(trim(coalesce(p_search, ''))) > 0)
  );

  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  into v_rows
  from (
    select
      id,
      username,
      display_name as "displayName",
      role,
      focus_track as "focusTrack",
      total_xp as "totalXp",
      streak_days as "streakDays",
      created_at as "createdAt"
    from public.profiles
    where v_pattern = '%%'
       or lower(username) like v_pattern
       or lower(display_name) like v_pattern
    order by created_at desc
    limit v_limit
  ) t;

  return v_rows;
end;
$$;

revoke all on function public.admin_list_users(text, integer) from public;
grant execute on function public.admin_list_users(text, integer) to authenticated;

create or replace function public.admin_set_user_role(
  p_target_user_id uuid,
  p_new_role text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_old_role text;
  v_admin_count bigint := 0;
begin
  if not public.is_cyberarena_admin() then
    raise exception 'Admin privileges required.' using errcode = '42501';
  end if;

  if p_new_role not in ('learner', 'moderator', 'admin') then
    raise exception 'Invalid role specified.' using errcode = '22023';
  end if;

  select role into v_old_role from public.profiles where id = p_target_user_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'User profile not found.');
  end if;

  if p_target_user_id = v_uid and p_new_role <> 'admin' then
    return jsonb_build_object('ok', false, 'error', 'Admins cannot demote their own active account.');
  end if;

  if v_old_role = 'admin' and p_new_role <> 'admin' then
    select count(*) into v_admin_count from public.profiles where role = 'admin';
    if v_admin_count <= 1 then
      return jsonb_build_object('ok', false, 'error', 'Cannot demote the last remaining administrator.');
    end if;
  end if;

  update public.profiles
  set role = p_new_role
  where id = p_target_user_id;

  perform public._record_security_event(
    v_uid,
    'admin_role_change',
    'warning',
    jsonb_build_object(
      'target_user_id', p_target_user_id::text,
      'old_role', v_old_role,
      'new_role', p_new_role
    )
  );

  return jsonb_build_object('ok', true, 'role', p_new_role);
end;
$$;

revoke all on function public.admin_set_user_role(uuid, text) from public;
grant execute on function public.admin_set_user_role(uuid, text) to authenticated;

-- ------------------------------------------------------------------------------
-- 12. Optional safe read-only verification queries (run manually after applying)
-- ------------------------------------------------------------------------------
-- select item_type, count(*) from public.learning_catalog group by item_type order by item_type;
-- select tablename, rowsecurity from pg_tables where schemaname = 'public' order by tablename;
-- select tablename, policyname, cmd from pg_policies where schemaname = 'public' and tablename in ('learning_catalog', 'user_progress', 'user_achievements', 'security_audit_logs');
