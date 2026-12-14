-- Fix9ja booking plus chat step.
-- Run this once in the Supabase SQL editor for the Fix9ja project.
-- Direct booking only. Homeowner picks one approved artisan.
-- Artisan quotes after seeing the description plus photos.
-- Negotiation happens in one chat per job.
-- Payment into escrow is the next backend step. Accepted jobs stop at
-- accepted_awaiting_payment. Work cannot start in the app before payment.
-- Phone numbers are blocked in chat by a database trigger.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  homeowner_id uuid not null references public.profiles (id) on delete cascade,
  artisan_id uuid not null references public.profiles (id) on delete cascade,
  skill text not null,
  description text not null check (char_length(trim(description)) >= 10),
  address text not null check (char_length(trim(address)) >= 5),
  state text,
  area text,
  scheduled_date date not null,
  scheduled_time time not null,
  expected_budget numeric(14, 2) check (expected_budget is null or expected_budget >= 0),
  photo_paths text[] not null default '{}',
  status text not null default 'pending_quote'
    check (status in (
      'pending_quote',
      'quoted',
      'accepted_awaiting_payment',
      'rejected_by_artisan',
      'cancelled',
      'in_progress',
      'done_requested',
      'completed',
      'disputed',
      'resolved'
    )),
  quote_amount numeric(14, 2) check (quote_amount is null or quote_amount >= 500),
  quote_note text,
  quote_at timestamptz,
  accepted_at timestamptz,
  cancelled_at timestamptz,
  cancel_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (homeowner_id <> artisan_id),
  check (coalesce(array_length(photo_paths, 1), 0) <= 5)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index if not exists jobs_homeowner_created_idx
  on public.jobs (homeowner_id, created_at desc);
create index if not exists jobs_artisan_created_idx
  on public.jobs (artisan_id, created_at desc);
create index if not exists jobs_status_created_idx
  on public.jobs (status, created_at desc);
create index if not exists messages_job_created_idx
  on public.messages (job_id, created_at asc);

-- ---------------------------------------------------------------------------
-- Helper functions
-- Security definer helpers let policies check facts that row level
-- security would otherwise hide from the caller, such as whether the
-- chosen artisan is approved. Each helper answers one narrow question.
-- ---------------------------------------------------------------------------

create or replace function public.is_approved_artisan(target_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.providers pr
    join public.profiles p on p.id = pr.id
    where pr.id = target_id
      and pr.status = 'approved'
      and p.suspended = false
  );
$$;

create or replace function public.can_access_job(target_job_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_admin() or exists (
    select 1
    from public.jobs j
    where j.id = target_job_id
      and auth.uid() in (j.homeowner_id, j.artisan_id)
  );
$$;

create or replace function public.owns_job(target_job_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.jobs j
    where j.id = target_job_id
      and j.homeowner_id = auth.uid()
  );
$$;

-- Safe parse for storage paths. Bad paths return null.
-- Policies then fail closed instead of raising a cast error.
create or replace function public.job_id_from_storage_path(object_name text)
returns uuid
language plpgsql
immutable
as $$
declare
  first_folder text;
begin
  first_folder := (storage.foldername(object_name))[1];
  if first_folder is null
     or array_length(storage.foldername(object_name), 1) is distinct from 1
     or first_folder !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then
    return null;
  end if;
  return first_folder::uuid;
exception when others then
  return null;
end;
$$;

create or replace function public.is_suspended_user()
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
      and suspended = true
  );
$$;

-- Safe names plus photos for the people on my jobs.
-- Profiles stay private. Phone plus email never leave through here.
create or replace function public.my_job_people()
returns table (
  job_id uuid,
  person_id uuid,
  full_name text,
  photo_url text,
  state text
)
language sql
stable
security definer
set search_path = public
as $$
  select j.id, p.id, p.full_name, p.photo_url, p.state
  from public.jobs j
  join public.profiles p
    on p.id in (j.homeowner_id, j.artisan_id)
  where public.is_admin()
     or auth.uid() in (j.homeowner_id, j.artisan_id);
$$;

revoke execute on function public.is_approved_artisan(uuid) from public, anon;
revoke execute on function public.can_access_job(uuid) from public, anon;
revoke execute on function public.owns_job(uuid) from public, anon;
revoke execute on function public.is_suspended_user() from public, anon;
revoke execute on function public.job_id_from_storage_path(text) from public, anon;
revoke execute on function public.my_job_people() from public, anon;
grant execute on function public.is_approved_artisan(uuid) to authenticated;
grant execute on function public.can_access_job(uuid) to authenticated;
grant execute on function public.owns_job(uuid) to authenticated;
grant execute on function public.is_suspended_user() to authenticated;
grant execute on function public.job_id_from_storage_path(text) to authenticated;
grant execute on function public.my_job_people() to authenticated;

-- ---------------------------------------------------------------------------
-- Job guard trigger
-- Row level security decides who may touch a row.
-- This trigger decides what change that person may make.
-- Rules for normal users:
--   Insert: homeowner books self to an approved artisan, never to self.
--     New jobs always start at pending_quote with no quote.
--   Homeowner while pending_quote: edit job details or cancel.
--   Homeowner while quoted: accept the quote, reject the quote back to
--     pending_quote with the quote cleared, or cancel.
--   Homeowner may add photo paths while pending_quote or quoted.
--   Artisan while pending_quote or quoted: send or update a quote of
--     at least 500, or reject the job.
--   Nobody can change homeowner_id or artisan_id.
--   Later transitions belong to the payment step. Admin can do all.
-- ---------------------------------------------------------------------------

create or replace function public.guard_job_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  caller uuid := auth.uid();
begin
  if caller is null or public.is_admin() then
    return new;
  end if;

  if public.is_suspended_user() then
    raise exception 'This account is suspended. Please contact Fix9ja support.';
  end if;

  if tg_op = 'INSERT' then
    if new.homeowner_id <> caller then
      raise exception 'You can only book a job for yourself.';
    end if;
    if new.artisan_id = caller then
      raise exception 'You cannot book yourself.';
    end if;
    if not public.is_approved_artisan(new.artisan_id) then
      raise exception 'This artisan is not approved yet.';
    end if;
    if new.scheduled_date < (now() at time zone 'Africa/Lagos')::date then
      raise exception 'Date cannot be in the past.';
    end if;
    if exists (
      select 1 from unnest(new.photo_paths) as path
      where path not like new.id::text || '/%'
    ) then
      raise exception 'Job photos must belong to this job.';
    end if;
    new.status := 'pending_quote';
    new.quote_amount := null;
    new.quote_note := null;
    new.quote_at := null;
    new.accepted_at := null;
    new.cancelled_at := null;
    new.cancel_reason := null;
    return new;
  end if;

  -- Update path. Identity fields never change.
  new.id := old.id;
  new.homeowner_id := old.homeowner_id;
  new.artisan_id := old.artisan_id;
  new.created_at := old.created_at;

  if caller = old.homeowner_id then
    if exists (
      select 1 from unnest(new.photo_paths) as path
      where path not like old.id::text || '/%'
    ) then
      raise exception 'Job photos must belong to this job.';
    end if;
    -- Homeowner never sets quote fields directly.
    if old.status = 'pending_quote' and new.status = 'pending_quote' then
      new.quote_amount := old.quote_amount;
      new.quote_note := old.quote_note;
      new.quote_at := old.quote_at;
      new.accepted_at := old.accepted_at;
      new.cancelled_at := old.cancelled_at;
      new.cancel_reason := old.cancel_reason;
      return new;
    end if;

    if old.status in ('pending_quote', 'quoted') and new.status = 'cancelled' then
      new.description := old.description;
      new.address := old.address;
      new.state := old.state;
      new.area := old.area;
      new.scheduled_date := old.scheduled_date;
      new.scheduled_time := old.scheduled_time;
      new.expected_budget := old.expected_budget;
      new.skill := old.skill;
      new.photo_paths := old.photo_paths;
      new.quote_amount := old.quote_amount;
      new.quote_note := old.quote_note;
      new.quote_at := old.quote_at;
      new.accepted_at := old.accepted_at;
      new.cancelled_at := coalesce(new.cancelled_at, now());
      return new;
    end if;

    if old.status = 'quoted' and new.status = 'accepted_awaiting_payment' then
      if old.quote_amount is null or old.quote_amount < 500 then
        raise exception 'There is no valid quote to accept yet.';
      end if;
      new.description := old.description;
      new.address := old.address;
      new.state := old.state;
      new.area := old.area;
      new.scheduled_date := old.scheduled_date;
      new.scheduled_time := old.scheduled_time;
      new.expected_budget := old.expected_budget;
      new.skill := old.skill;
      new.quote_amount := old.quote_amount;
      new.quote_note := old.quote_note;
      new.quote_at := old.quote_at;
      new.accepted_at := coalesce(new.accepted_at, now());
      new.cancelled_at := old.cancelled_at;
      new.cancel_reason := old.cancel_reason;
      return new;
    end if;

    -- Reject the quote. Job returns to pending_quote for a fresh quote.
    -- Chat stays open so both sides can keep negotiating.
    if old.status = 'quoted' and new.status = 'pending_quote' then
      new.description := old.description;
      new.address := old.address;
      new.state := old.state;
      new.area := old.area;
      new.scheduled_date := old.scheduled_date;
      new.scheduled_time := old.scheduled_time;
      new.expected_budget := old.expected_budget;
      new.skill := old.skill;
      new.quote_amount := null;
      new.quote_note := null;
      new.quote_at := null;
      new.accepted_at := null;
      new.cancelled_at := old.cancelled_at;
      new.cancel_reason := old.cancel_reason;
      return new;
    end if;

    raise exception 'This booking change is not allowed.';
  end if;

  if caller = old.artisan_id then
    if old.status in ('pending_quote', 'quoted') and new.status = 'quoted' then
      if new.quote_amount is null or new.quote_amount < 500 then
        raise exception 'Minimum quote amount is 500.';
      end if;
      new.description := old.description;
      new.address := old.address;
      new.state := old.state;
      new.area := old.area;
      new.scheduled_date := old.scheduled_date;
      new.scheduled_time := old.scheduled_time;
      new.expected_budget := old.expected_budget;
      new.skill := old.skill;
      new.photo_paths := old.photo_paths;
      new.quote_at := now();
      new.accepted_at := old.accepted_at;
      new.cancelled_at := old.cancelled_at;
      new.cancel_reason := old.cancel_reason;
      return new;
    end if;

    if old.status in ('pending_quote', 'quoted') and new.status = 'rejected_by_artisan' then
      new.description := old.description;
      new.address := old.address;
      new.state := old.state;
      new.area := old.area;
      new.scheduled_date := old.scheduled_date;
      new.scheduled_time := old.scheduled_time;
      new.expected_budget := old.expected_budget;
      new.skill := old.skill;
      new.photo_paths := old.photo_paths;
      new.quote_amount := old.quote_amount;
      new.quote_note := old.quote_note;
      new.quote_at := old.quote_at;
      new.accepted_at := old.accepted_at;
      new.cancelled_at := coalesce(new.cancelled_at, now());
      return new;
    end if;

    raise exception 'This job change is not allowed.';
  end if;

  raise exception 'You are not part of this job.';
end;
$$;

drop trigger if exists jobs_guard_change on public.jobs;
create trigger jobs_guard_change
  before insert or update on public.jobs
  for each row execute function public.guard_job_change();

drop trigger if exists jobs_set_updated_at on public.jobs;
create trigger jobs_set_updated_at
  before update on public.jobs
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Phone number blocker
-- Normalise by removing spaces, dashes, dots and brackets.
-- Then block Nigerian mobile forms plus any run of 10 or more digits.
-- The blocked message is never stored.
-- ---------------------------------------------------------------------------

create or replace function public.block_phone_in_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  cleaned text;
begin
  cleaned := regexp_replace(new.body, '[\s\-\.\(\)]', '', 'g');
  if cleaned ~ '(^|\D)0[789][01][0-9]{8}(\D|$)'
     or cleaned ~ '(^|\D)234[789][01][0-9]{8}(\D|$)'
     or cleaned ~ '[0-9]{10,}' then
    raise exception 'Phone numbers are not allowed in chat. Keep all talk inside Fix9ja so your job stays protected.';
  end if;
  return new;
end;
$$;

drop trigger if exists messages_block_phone on public.messages;
create trigger messages_block_phone
  before insert on public.messages
  for each row execute function public.block_phone_in_message();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.jobs enable row level security;
alter table public.messages enable row level security;

revoke all on public.jobs from anon;
revoke all on public.messages from anon;
grant select, insert, update on public.jobs to authenticated;
grant select, insert on public.messages to authenticated;

drop policy if exists "jobs read participants or admin" on public.jobs;
create policy "jobs read participants or admin"
  on public.jobs for select
  to authenticated
  using (
    auth.uid() in (homeowner_id, artisan_id)
    or public.is_admin()
  );

drop policy if exists "jobs insert own booking" on public.jobs;
create policy "jobs insert own booking"
  on public.jobs for insert
  to authenticated
  with check (
    homeowner_id = auth.uid()
    and artisan_id <> auth.uid()
    and public.is_approved_artisan(artisan_id)
    and not public.is_suspended_user()
  );

drop policy if exists "jobs update participants or admin" on public.jobs;
create policy "jobs update participants or admin"
  on public.jobs for update
  to authenticated
  using (
    auth.uid() in (homeowner_id, artisan_id)
    or public.is_admin()
  )
  with check (
    auth.uid() in (homeowner_id, artisan_id)
    or public.is_admin()
  );

drop policy if exists "messages read participants or admin" on public.messages;
create policy "messages read participants or admin"
  on public.messages for select
  to authenticated
  using (public.can_access_job(job_id));

drop policy if exists "messages insert participant as self" on public.messages;
create policy "messages insert participant as self"
  on public.messages for insert
  to authenticated
  with check (
    sender_id = auth.uid()
    and public.can_access_job(job_id)
    and not public.is_suspended_user()
  );

-- No update policy and no delete policy for messages.
-- Normal users cannot edit or delete chat history.

-- ---------------------------------------------------------------------------
-- Private job photo storage
-- Path shape: {job_id}/{file_name}
-- Homeowner uploads into the folder named with the job id.
-- Job participants plus admin read through signed URLs.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'job-photos',
  'job-photos',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "job photos upload by homeowner" on storage.objects;
create policy "job photos upload by homeowner"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'job-photos'
    and public.job_id_from_storage_path(name) is not null
    and public.owns_job(public.job_id_from_storage_path(name))
  );

drop policy if exists "job photos read participants or admin" on storage.objects;
create policy "job photos read participants or admin"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'job-photos'
    and public.job_id_from_storage_path(name) is not null
    and public.can_access_job(public.job_id_from_storage_path(name))
  );

drop policy if exists "job photos delete by homeowner" on storage.objects;
create policy "job photos delete by homeowner"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'job-photos'
    and public.job_id_from_storage_path(name) is not null
    and public.owns_job(public.job_id_from_storage_path(name))
  );

-- ---------------------------------------------------------------------------
-- Realtime for jobs plus messages. Safe if already added.
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'jobs'
  ) then
    alter publication supabase_realtime add table public.jobs;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end
$$;
