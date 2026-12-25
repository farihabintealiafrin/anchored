-- Anchored · push reminders (for when the app is closed)
-- Paste this whole file into Supabase → SQL Editor → New query → Run.
-- Easiest: copy it from Anchored → Settings → Reminders → "Set up push", where your
-- project address is already filled in. Safe to run more than once.
--
-- What it makes:
--   push_subscription  the devices that agreed to notifications (one row per device)
--   push_schedule      the next two weeks of reminder times, written by the app
--   push_config        server-only: the push keys and a random password for the timer
--   a timer (pg_cron) that asks the anchored-push function every minute to send what's due
-- Every table follows the same rule as `records`: your own rows, two-step sign-in only.

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Devices that agreed to notifications --------------------------------------------
create table if not exists public.push_subscription (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint    text not null unique,
  p256dh      text not null,
  auth        text not null,
  device      text,
  created_at  timestamptz not null default now()
);

alter table public.push_subscription enable row level security;
alter table public.push_subscription force row level security;

drop policy if exists "push_subscription: own, two-step only" on public.push_subscription;
create policy "push_subscription: own, two-step only"
  on public.push_subscription for all
  to authenticated
  using (user_id = (select auth.uid()) and (select auth.jwt() ->> 'aal') = 'aal2')
  with check (user_id = (select auth.uid()) and (select auth.jwt() ->> 'aal') = 'aal2');

revoke all on public.push_subscription from anon, authenticated;
grant select, insert, update, delete on public.push_subscription to authenticated;

-- When each reminder should ring ---------------------------------------------------
create table if not exists public.push_schedule (
  user_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  key       text not null,
  fire_at   timestamptz not null,
  title     text not null,
  body      text,
  route     text,
  sent_at   timestamptz,
  primary key (user_id, key)
);

create index if not exists push_schedule_due on public.push_schedule (fire_at) where sent_at is null;

alter table public.push_schedule enable row level security;
alter table public.push_schedule force row level security;

drop policy if exists "push_schedule: own, two-step only" on public.push_schedule;
create policy "push_schedule: own, two-step only"
  on public.push_schedule for all
  to authenticated
  using (user_id = (select auth.uid()) and (select auth.jwt() ->> 'aal') = 'aal2')
  with check (user_id = (select auth.uid()) and (select auth.jwt() ->> 'aal') = 'aal2');

revoke all on public.push_schedule from anon, authenticated;
grant select, insert, update, delete on public.push_schedule to authenticated;

-- Server-only settings -------------------------------------------------------------
-- Row Level Security is on with no rules, and nobody signed in can touch it:
-- only the timer and the anchored-push function (on the server) read it.
create table if not exists public.push_config (
  id           int primary key default 1 check (id = 1),
  cron_secret  text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  vapid        jsonb
);
insert into public.push_config (id) values (1) on conflict (id) do nothing;

alter table public.push_config enable row level security;
alter table public.push_config force row level security;
revoke all on public.push_config from anon, authenticated;

-- The app asks for the public half of the push key (safe to share) -----------------
create or replace function public.anchored_push_key()
returns text
language sql
security definer
set search_path = ''
as $$
  select case
    when (select auth.jwt() ->> 'aal') = 'aal2'
    then (select c.vapid ->> 'applicationServerKey' from public.push_config c where c.id = 1)
  end;
$$;

revoke all on function public.anchored_push_key() from public, anon;
grant execute on function public.anchored_push_key() to authenticated;

-- What the anchored-push function may do ------------------------------------------
-- The function runs with only the public (publishable) key, like the app. It can't read
-- any table. It can only call these three, and each one first checks the timer's random
-- password, which only the timer has. No secret Supabase key is used anywhere.

create or replace function public.anchored_push_ok(p_secret text)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select coalesce(length(p_secret) >= 32 and p_secret = (select c.cron_secret from public.push_config c where c.id = 1), false);
$$;
revoke all on function public.anchored_push_ok(text) from public, anon, authenticated;

-- Keeps the push keys the function makes on its first run (only if none are kept yet).
create or replace function public.anchored_push_save_keys(p_secret text, p_vapid jsonb)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.anchored_push_ok(p_secret) then
    return false;
  end if;
  update public.push_config set vapid = p_vapid where id = 1 and (vapid is null or vapid ->> 'privateKey' is null);
  return true;
end;
$$;

-- Hands over what is due now (and marks it sent, so it never goes twice), with the
-- devices to send it to and the push keys. Also tidies rows older than two days.
create or replace function public.anchored_push_take_due(p_secret text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_due jsonb;
  v_subs jsonb;
  v_vapid jsonb;
begin
  if not public.anchored_push_ok(p_secret) then
    return null;
  end if;
  delete from public.push_schedule where fire_at < now() - interval '2 days';
  with due as (
    update public.push_schedule s
       set sent_at = now()
     where s.sent_at is null
       and s.fire_at <= now()
       and s.fire_at >= now() - interval '15 minutes'
    returning s.user_id, s.key, s.title, s.body, s.route
  )
  select coalesce(jsonb_agg(to_jsonb(due)), '[]'::jsonb) into v_due from due;
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'user_id', p.user_id, 'endpoint', p.endpoint, 'p256dh', p.p256dh, 'auth', p.auth)), '[]'::jsonb)
    into v_subs
    from public.push_subscription p
   where p.user_id in (select (d ->> 'user_id')::uuid from jsonb_array_elements(v_due) d);
  select c.vapid into v_vapid from public.push_config c where c.id = 1;
  return jsonb_build_object('due', v_due, 'subs', v_subs, 'vapid', v_vapid);
end;
$$;

-- Forgets devices whose browser said the subscription is gone.
create or replace function public.anchored_push_forget(p_secret text, p_ids uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.anchored_push_ok(p_secret) then
    delete from public.push_subscription where id = any (p_ids);
  end if;
end;
$$;

revoke all on function public.anchored_push_save_keys(text, jsonb) from public;
revoke all on function public.anchored_push_take_due(text) from public;
revoke all on function public.anchored_push_forget(text, uuid[]) from public;
grant execute on function public.anchored_push_save_keys(text, jsonb) to anon;
grant execute on function public.anchored_push_take_due(text) to anon;
grant execute on function public.anchored_push_forget(text, uuid[]) to anon;

-- The timer: every minute, ask the function to send what's due ---------------------
select cron.unschedule(jobid) from cron.job where jobname = 'anchored-push';
select cron.schedule(
  'anchored-push',
  '* * * * *',
  $job$
  select net.http_post(
    url := 'https://YOUR-PROJECT.supabase.co/functions/v1/anchored-push',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-anchored-cron', (select cron_secret from public.push_config where id = 1)
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
  $job$
);
