-- Fix9ja report plus block step.
-- Run this once in the Supabase SQL editor for the Fix9ja project.
-- A block stops new bookings plus chat between the two people.
-- Talk on a paid active job still works so dispute talk stays open.
-- A report goes to the admin only. The reported user gets no notice.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.user_blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table if not exists public.user_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reported_id uuid not null references public.profiles (id) on delete cascade,
  job_id uuid references public.jobs (id) on delete set null,
  reason text not null
    check (reason in (
      'harassment',
      'scam',
      'outside_payment',
      'fake_profile',
      'bad_work',
      'other'
    )),
  details text check (details is null or char_length(details) <= 1000),
  status text not null default 'open'
    check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  admin_note text check (admin_note is null or char_length(admin_note) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (reporter_id <> reported_id)
);

create index if not exists user_blocks_blocked_idx
  on public.user_blocks (blocked_id);
create index if not exists user_reports_status_created_idx
  on public.user_reports (status, created_at desc);
create index if not exists user_reports_reported_idx
  on public.user_reports (reported_id, created_at desc);
create index if not exists user_reports_reporter_idx
  on public.user_reports (reporter_id, created_at desc);

-- One live report per reporter plus reported person plus job.
-- A fresh report is allowed after the admin closes the old one.
create unique index if not exists user_reports_one_live_with_job_idx
  on public.user_reports (reporter_id, reported_id, job_id)
  where job_id is not null and status in ('open', 'reviewing');
create unique index if not exists user_reports_one_live_without_job_idx
  on public.user_reports (reporter_id, reported_id)
  where job_id is null and status in ('open', 'reviewing');

-- ---------------------------------------------------------------------------
-- Helper functions
-- ---------------------------------------------------------------------------

-- True when either side blocked the other.
create or replace function public.is_blocked_between(first_id uuid, second_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_blocks
    where (blocker_id = first_id and blocked_id = second_id)
       or (blocker_id = second_id and blocked_id = first_id)
  );
$$;

-- Safe names plus photos for people the caller blocked.
-- Profiles stay private. Phone plus email never leave through here.
create or replace function public.my_blocks()
returns table (
  blocked_id uuid,
  full_name text,
  photo_url text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select b.blocked_id, p.full_name, p.photo_url, b.created_at
  from public.user_blocks b
  join public.profiles p on p.id = b.blocked_id
  where b.blocker_id = auth.uid()
  order by b.created_at desc;
$$;

revoke execute on function public.is_blocked_between(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.my_blocks() from public, anon;
grant execute on function public.my_blocks() to authenticated;

-- ---------------------------------------------------------------------------
-- Report guards
-- Insert: a report always starts open with no admin note.
-- A report tied to a job must name the other person on that job.
-- Update: admin may change status plus admin note only.
-- ---------------------------------------------------------------------------

create or replace function public.guard_report_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  job_row public.jobs%rowtype;
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.reporter_id <> auth.uid() then
      raise exception 'You can only report as yourself.';
    end if;
    if public.is_suspended_user() then
      raise exception 'This account is suspended. Please contact Fix9ja support.';
    end if;
    new.status := 'open';
    new.admin_note := null;
  end if;

  if new.job_id is not null then
    select * into job_row from public.jobs where id = new.job_id;
    if not found then
      raise exception 'This job could not be found.';
    end if;
    if auth.uid() is not null and not public.is_admin() then
      if new.reporter_id not in (job_row.homeowner_id, job_row.artisan_id)
         or new.reported_id not in (job_row.homeowner_id, job_row.artisan_id) then
        raise exception 'A report on a job must name the other person on that job.';
      end if;
    end if;
  end if;

  new.details := nullif(trim(coalesce(new.details, '')), '');
  return new;
end;
$$;
drop trigger if exists user_reports_guard_insert on public.user_reports;
create trigger user_reports_guard_insert
  before insert on public.user_reports
  for each row execute function public.guard_report_insert();

create or replace function public.guard_report_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null then
    if not public.is_admin() then
      raise exception 'Only the Fix9ja admin can update a report.';
    end if;
    new.id := old.id;
    new.reporter_id := old.reporter_id;
    new.reported_id := old.reported_id;
    new.job_id := old.job_id;
    new.reason := old.reason;
    new.details := old.details;
    new.created_at := old.created_at;
    new.updated_at := old.updated_at;
    new.admin_note := nullif(trim(coalesce(new.admin_note, '')), '');
  end if;
  return new;
end;
$$;
drop trigger if exists user_reports_guard_update on public.user_reports;
create trigger user_reports_guard_update
  before update on public.user_reports
  for each row execute function public.guard_report_update();

drop trigger if exists user_reports_set_updated_at on public.user_reports;
create trigger user_reports_set_updated_at
  before update on public.user_reports
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Block enforcement on bookings plus chat
-- ---------------------------------------------------------------------------

create or replace function public.block_job_when_blocked()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  if public.is_blocked_between(new.homeowner_id, new.artisan_id) then
    raise exception 'This booking cannot go through because a block is in place between you two.';
  end if;
  return new;
end;
$$;
drop trigger if exists jobs_block_check on public.jobs;
create trigger jobs_block_check
  before insert on public.jobs
  for each row execute function public.block_job_when_blocked();

-- Chat stops when a block is in place.
-- A paid active job still allows talk. Work in progress, a done
-- request inside the check window plus an open dispute need talk.
create or replace function public.block_message_when_blocked()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  job_row public.jobs%rowtype;
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  select * into job_row from public.jobs where id = new.job_id;
  if not found then
    return new;
  end if;
  if new.sender_id not in (job_row.homeowner_id, job_row.artisan_id) then
    return new;
  end if;
  if job_row.status in ('in_progress', 'done_requested', 'disputed') then
    return new;
  end if;
  if public.is_blocked_between(job_row.homeowner_id, job_row.artisan_id) then
    raise exception 'You cannot message this person because a block is in place between you two.';
  end if;
  return new;
end;
$$;
drop trigger if exists messages_block_check on public.messages;
create trigger messages_block_check
  before insert on public.messages
  for each row execute function public.block_message_when_blocked();

-- ---------------------------------------------------------------------------
-- Admin notice for a new report
-- The reported user gets no notice.
-- ---------------------------------------------------------------------------

create or replace function public.notify_admins_of_report()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.notifications (user_id, type, title, body, job_id)
  select p.id, 'report', 'New report',
    'A user sent a report for review. Open the admin panel to read it.',
    new.job_id
  from public.profiles p
  where p.role = 'admin'
    and p.suspended = false
    and p.id <> new.reporter_id;
  return new;
end;
$$;
drop trigger if exists user_reports_notify_admins on public.user_reports;
create trigger user_reports_notify_admins
  after insert on public.user_reports
  for each row execute function public.notify_admins_of_report();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.user_blocks enable row level security;
alter table public.user_reports enable row level security;

revoke all on public.user_blocks from anon;
revoke all on public.user_reports from anon;
grant select, insert, delete on public.user_blocks to authenticated;
grant select, insert, update on public.user_reports to authenticated;

drop policy if exists "blocks read own or admin" on public.user_blocks;
create policy "blocks read own or admin"
  on public.user_blocks for select
  to authenticated
  using (blocker_id = auth.uid() or public.is_admin());

drop policy if exists "blocks insert own" on public.user_blocks;
create policy "blocks insert own"
  on public.user_blocks for insert
  to authenticated
  with check (
    blocker_id = auth.uid()
    and blocked_id <> auth.uid()
    and not public.is_suspended_user()
  );

drop policy if exists "blocks delete own" on public.user_blocks;
create policy "blocks delete own"
  on public.user_blocks for delete
  to authenticated
  using (blocker_id = auth.uid());

-- No update policy for blocks. A block is made or removed only.

drop policy if exists "reports read own or admin" on public.user_reports;
create policy "reports read own or admin"
  on public.user_reports for select
  to authenticated
  using (reporter_id = auth.uid() or public.is_admin());

drop policy if exists "reports insert own" on public.user_reports;
create policy "reports insert own"
  on public.user_reports for insert
  to authenticated
  with check (
    reporter_id = auth.uid()
    and reported_id <> auth.uid()
    and not public.is_suspended_user()
  );

drop policy if exists "reports update admin only" on public.user_reports;
create policy "reports update admin only"
  on public.user_reports for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- No delete policy for reports. Report history stays for review.

-- ---------------------------------------------------------------------------
-- Realtime for reports so the admin panel can refresh live later.
-- Safe if already added.
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'user_reports'
  ) then
    alter publication supabase_realtime add table public.user_reports;
  end if;
end
$$;
