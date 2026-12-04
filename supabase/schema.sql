-- Solicitor Apprenticeship Tracker — database schema
-- Run this once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
-- It is safe to re-run: it uses "if not exists" / "or replace" throughout.
--
-- Differences from the brief's starter SQL (all additive):
--   • ON DELETE CASCADE on user references, so "Delete account" removes all rows.
--   • applications.drafts (jsonb): draft answers to each firm's application questions.
--   • checklist_items.updated_at: needed for "newer updated_at wins" when merging.
--   • profile: nearby_cities, theme, reminders_opt_in, ics_token, updated_at.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.applications (
  user_id uuid references auth.users on delete cascade not null default auth.uid(),
  firm_id text not null,
  favourite boolean not null default false,
  stages boolean[] not null default '{false,false,false,false,false,false,false}',
  outcome text check (outcome in ('Offer accepted','Offer declined','Rejected','Withdrawn')),
  notes text not null default '',
  priority smallint check (priority between 1 and 3),
  my_deadline date,              -- optional personal target date, earlier than the real deadline
  drafts jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, firm_id),
  constraint stages_length check (array_length(stages, 1) = 7)
);

create table if not exists public.checklist_items (   -- per-firm to-dos, e.g. "Draft 500-word answer"
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null default auth.uid(),
  firm_id text not null,
  label text not null,
  done boolean not null default false,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists checklist_items_user_firm on public.checklist_items (user_id, firm_id);

create table if not exists public.profile (
  user_id uuid primary key references auth.users on delete cascade default auth.uid(),
  display_name text,
  home_town text default 'Southend-on-Sea',
  predicted_grades text,
  default_view text default 'table',
  reminder_days int default 7 check (reminder_days between 1 and 60),
  nearby_cities text[] default '{London,Chelmsford,"Tunbridge Wells",Guildford}',
  theme text default 'system' check (theme in ('system','light','dark')),
  reminders_opt_in boolean not null default false,
  ics_token uuid not null default gen_random_uuid() unique,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- updated_at trigger
-- The client sends the time the change was made (so an edit made offline
-- keeps its real time). The trigger:
--   • fills updated_at in when it is missing,
--   • bumps it when an update doesn't change it,
--   • ignores a write that is OLDER than what is stored, so when two devices
--     edit the same firm, the newer change wins even if it arrives first.
-- ---------------------------------------------------------------------------

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  if new.updated_at is null then
    new.updated_at := now();
  end if;
  if tg_op = 'UPDATE' then
    if new.updated_at < old.updated_at then
      return null; -- stale write from a device that was offline: keep the newer row
    end if;
    if new.updated_at = old.updated_at then
      new.updated_at := now();
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists applications_touch on public.applications;
create trigger applications_touch before insert or update on public.applications
  for each row execute function public.touch_updated_at();

drop trigger if exists checklist_items_touch on public.checklist_items;
create trigger checklist_items_touch before insert or update on public.checklist_items
  for each row execute function public.touch_updated_at();

drop trigger if exists profile_touch on public.profile;
create trigger profile_touch before insert or update on public.profile
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security: each user can read and write only their own rows.
-- ---------------------------------------------------------------------------

alter table public.applications enable row level security;
alter table public.checklist_items enable row level security;
alter table public.profile enable row level security;

drop policy if exists "own applications" on public.applications;
create policy "own applications" on public.applications
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "own checklist items" on public.checklist_items;
create policy "own checklist items" on public.checklist_items
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "own profile" on public.profile;
create policy "own profile" on public.profile
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Signed-in users may use the tables (RLS above still limits them to their own
-- rows). Newer Supabase projects don't always grant this automatically.
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.applications, public.checklist_items, public.profile to authenticated;

-- No grants to the anon role on the tables: signed-out visitors can't read anything.
revoke all on public.applications, public.checklist_items, public.profile from anon;

-- ---------------------------------------------------------------------------
-- Realtime: lets an open tab on another device update within a second or two.
-- ---------------------------------------------------------------------------

do $$
begin
  begin
    alter publication supabase_realtime add table public.applications;
  exception when others then null; -- already added, or realtime not available
  end;
  begin
    alter publication supabase_realtime add table public.checklist_items;
  exception when others then null; -- already added, or realtime not available
  end;
  begin
    alter publication supabase_realtime add table public.profile;
  exception when others then null; -- already added, or realtime not available
  end;
end $$;

-- ---------------------------------------------------------------------------
-- Calendar feed: /api/ics/<token> calls this with the anon key.
-- SECURITY DEFINER lets it read past RLS, but it only ever returns the
-- favourites (firm id + personal target date) of the profile whose secret
-- token matches. Nothing else is exposed.
-- ---------------------------------------------------------------------------

create or replace function public.ics_feed(feed_token uuid)
returns table (firm_id text, my_deadline date)
language sql
stable
security definer
set search_path = public
as $$
  select a.firm_id, a.my_deadline
  from public.applications a
  join public.profile p on p.user_id = a.user_id
  where p.ics_token = feed_token
    and a.favourite = true;
$$;

revoke all on function public.ics_feed(uuid) from public;
grant execute on function public.ics_feed(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Delete account: removes the signed-in user; their rows go via ON DELETE CASCADE.
-- ---------------------------------------------------------------------------

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public;
grant execute on function public.delete_my_account() to authenticated;

-- Make the API notice the new tables and permissions straight away.
notify pgrst, 'reload schema';
