-- Anchored · database setup
-- Paste this whole file into Supabase → SQL Editor → New query → Run.
-- It is safe to run more than once.
--
-- One table holds everything. Every rule needs BOTH:
--   1. the row belongs to the signed-in account, and
--   2. the sign-in passed two-step verification (aal2).
-- So even someone with the password but without the 6-digit code reads nothing.

create table if not exists public.records (
  id          uuid primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  collection  text not null,
  data        jsonb not null,
  encrypted   boolean not null default false,
  updated_at  timestamptz not null default now(),
  deleted     boolean not null default false
);

create index if not exists records_user_collection_updated
  on public.records (user_id, collection, updated_at);

create index if not exists records_user_updated
  on public.records (user_id, updated_at);

-- The server stamps updated_at itself, so sync never depends on a device's clock.
create or replace function public.records_touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists records_touch_updated_at on public.records;
create trigger records_touch_updated_at
  before insert or update on public.records
  for each row execute function public.records_touch_updated_at();

-- Row Level Security: on, with no exceptions.
alter table public.records enable row level security;
alter table public.records force row level security;

drop policy if exists "records: read own, two-step only" on public.records;
create policy "records: read own, two-step only"
  on public.records for select
  to authenticated
  using (user_id = (select auth.uid()) and (select auth.jwt() ->> 'aal') = 'aal2');

drop policy if exists "records: add own, two-step only" on public.records;
create policy "records: add own, two-step only"
  on public.records for insert
  to authenticated
  with check (user_id = (select auth.uid()) and (select auth.jwt() ->> 'aal') = 'aal2');

drop policy if exists "records: change own, two-step only" on public.records;
create policy "records: change own, two-step only"
  on public.records for update
  to authenticated
  using (user_id = (select auth.uid()) and (select auth.jwt() ->> 'aal') = 'aal2')
  with check (user_id = (select auth.uid()) and (select auth.jwt() ->> 'aal') = 'aal2');

drop policy if exists "records: delete own, two-step only" on public.records;
create policy "records: delete own, two-step only"
  on public.records for delete
  to authenticated
  using (user_id = (select auth.uid()) and (select auth.jwt() ->> 'aal') = 'aal2');

-- Someone holding only the public (publishable) key gets nothing at all. Signed-in accounts
-- get exactly the four things the app does, each still checked by the rules above.
revoke all on public.records from anon, authenticated;
grant select, insert, update, delete on public.records to authenticated;
