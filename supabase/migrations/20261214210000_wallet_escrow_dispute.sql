-- Fix9ja wallet phase one: escrow records plus disputes plus payout accounts.
-- Run this once in the Supabase SQL editor after the referral migration.
-- Safe Haven is the first payment provider. No provider keys exist yet.
-- No real money moves through this file on its own.
-- The provider webhook will call record_escrow_payment later with the
-- service role after it verifies a real payment with Safe Haven.
-- Commission is 10 percent of what the artisan earns.
-- A full refund pays no commission.
-- The homeowner gets 48 hours to check finished work.
-- The artisan gets 48 hours to answer a dispute.
-- All money columns in this file are whole naira stored as int.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Job timing columns
-- Only the internal functions in this file may set these values.
-- The guard trigger below freezes them for direct user updates.
-- ---------------------------------------------------------------------------

alter table public.jobs add column if not exists started_at timestamptz;
alter table public.jobs add column if not exists done_requested_at timestamptz;
alter table public.jobs add column if not exists confirm_deadline timestamptz;
alter table public.jobs add column if not exists completed_at timestamptz;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

-- One row for every money movement Fix9ja records.
-- Users read their own rows only. Only internal functions write rows.
-- The unique reference stops the same movement being recorded twice.
create table if not exists public.wallet_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  job_id uuid references public.jobs (id) on delete set null,
  type text not null check (type in (
    'escrow_hold',
    'escrow_release',
    'refund',
    'commission',
    'referral_bonus',
    'payout',
    'tip'
  )),
  amount int not null check (amount >= 0),
  status text not null default 'completed'
    check (status in ('pending', 'locked', 'completed', 'failed')),
  reference text not null unique,
  note text,
  created_at timestamptz not null default now()
);

-- One escrow record per job.
-- amount is the accepted quote in whole naira.
-- amount_paid is the cash the homeowner actually paid.
-- referral_credit_applied is the bonus part that reduced the cash due.
-- commission_amount plus artisan_amount are settled at release time.
create table if not exists public.escrow_payments (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null unique references public.jobs (id) on delete cascade,
  homeowner_id uuid not null references public.profiles (id) on delete cascade,
  artisan_id uuid not null references public.profiles (id) on delete cascade,
  amount int not null check (amount > 0),
  commission_amount int not null default 0 check (commission_amount >= 0),
  artisan_amount int not null default 0 check (artisan_amount >= 0),
  referral_credit_applied int not null default 0
    check (referral_credit_applied >= 0),
  amount_paid int not null default 0 check (amount_paid >= 0),
  provider text not null default 'safe_haven',
  provider_reference text unique,
  status text not null default 'awaiting_payment'
    check (status in (
      'awaiting_payment',
      'paid_locked',
      'released',
      'refunded',
      'part_released',
      'disputed'
    )),
  paid_at timestamptz,
  released_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One dispute record per complaint.
-- Escrow money stays locked while a dispute is open.
-- No dispute can open after the homeowner confirms the work.
create table if not exists public.disputes (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  opened_by uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (reason in (
    'work_not_done',
    'work_done_badly',
    'work_not_finished',
    'property_damaged',
    'different_work',
    'other'
  )),
  description text not null check (char_length(trim(description)) >= 10),
  photo_paths text[] not null default '{}'
    check (coalesce(array_length(photo_paths, 1), 0) <= 5),
  status text not null default 'open'
    check (status in (
      'open',
      'artisan_responded',
      'fix_offered',
      'fix_accepted',
      'resolved'
    )),
  artisan_response text,
  artisan_photo_paths text[] not null default '{}'
    check (coalesce(array_length(artisan_photo_paths, 1), 0) <= 5),
  resolution text check (resolution is null or resolution in (
    'full_release',
    'full_refund',
    'part_split',
    'fix_first'
  )),
  resolution_note text,
  refund_amount int check (refund_amount is null or refund_amount >= 0),
  release_amount int check (release_amount is null or release_amount >= 0),
  response_deadline timestamptz,
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  resolved_at timestamptz,
  resolved_by uuid references public.profiles (id) on delete set null
);

-- One live dispute per job.
-- fix_accepted counts as settled here so the homeowner can open a fresh
-- dispute later if the fixed work still has a problem.
create unique index if not exists disputes_one_live_per_job_idx
  on public.disputes (job_id)
  where status in ('open', 'artisan_responded', 'fix_offered');

-- Bank account for artisan payouts.
-- The account number is private. Row level security shows it to the
-- owner plus admin only.
create table if not exists public.payout_accounts (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  bank_name text,
  bank_code text,
  account_number text
    check (account_number is null or account_number ~ '^[0-9]{10}$'),
  account_name text,
  verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists wallet_ledger_user_created_idx
  on public.wallet_ledger (user_id, created_at desc);
create index if not exists wallet_ledger_job_idx
  on public.wallet_ledger (job_id);
create index if not exists escrow_payments_homeowner_idx
  on public.escrow_payments (homeowner_id, created_at desc);
create index if not exists escrow_payments_artisan_idx
  on public.escrow_payments (artisan_id, created_at desc);
create index if not exists escrow_payments_status_idx
  on public.escrow_payments (status);
create index if not exists disputes_job_idx
  on public.disputes (job_id, created_at desc);
create index if not exists disputes_status_idx
  on public.disputes (status, created_at desc);

drop trigger if exists escrow_payments_set_updated_at on public.escrow_payments;
create trigger escrow_payments_set_updated_at
  before update on public.escrow_payments
  for each row execute function public.set_updated_at();

drop trigger if exists payout_accounts_set_updated_at on public.payout_accounts;
create trigger payout_accounts_set_updated_at
  before update on public.payout_accounts
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Payout account guard
-- A normal user can never mark an account verified.
-- Changing bank details clears any earlier verification.
-- Admin plus trusted server calls pass through.
-- ---------------------------------------------------------------------------

create or replace function public.guard_payout_account_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.verified := false;
    return new;
  end if;

  new.user_id := old.user_id;
  new.created_at := old.created_at;
  if new.bank_name is distinct from old.bank_name
     or new.bank_code is distinct from old.bank_code
     or new.account_number is distinct from old.account_number
     or new.account_name is distinct from old.account_name then
    new.verified := false;
  else
    new.verified := old.verified;
  end if;
  return new;
end;
$$;

drop trigger if exists payout_accounts_guard_change on public.payout_accounts;
create trigger payout_accounts_guard_change
  before insert or update on public.payout_accounts
  for each row execute function public.guard_payout_account_change();

-- ---------------------------------------------------------------------------
-- Row level security
-- Money tables are read only for normal users.
-- Every write goes through the checked functions below.
-- ---------------------------------------------------------------------------

alter table public.wallet_ledger enable row level security;
alter table public.escrow_payments enable row level security;
alter table public.disputes enable row level security;
alter table public.payout_accounts enable row level security;

revoke all on public.wallet_ledger from anon, authenticated;
revoke all on public.escrow_payments from anon, authenticated;
revoke all on public.disputes from anon, authenticated;
revoke all on public.payout_accounts from anon, authenticated;

grant select on public.wallet_ledger to authenticated;
grant select on public.escrow_payments to authenticated;
grant select on public.disputes to authenticated;
grant select, insert, update on public.payout_accounts to authenticated;

drop policy if exists "wallet ledger read own or admin" on public.wallet_ledger;
create policy "wallet ledger read own or admin"
  on public.wallet_ledger for select
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "escrow read participants or admin" on public.escrow_payments;
create policy "escrow read participants or admin"
  on public.escrow_payments for select
  to authenticated
  using (
    auth.uid() in (homeowner_id, artisan_id)
    or public.is_admin()
  );

drop policy if exists "disputes read participants or admin" on public.disputes;
create policy "disputes read participants or admin"
  on public.disputes for select
  to authenticated
  using (public.can_access_job(job_id));

drop policy if exists "payout accounts read own or admin" on public.payout_accounts;
create policy "payout accounts read own or admin"
  on public.payout_accounts for select
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "payout accounts insert own" on public.payout_accounts;
create policy "payout accounts insert own"
  on public.payout_accounts for insert
  to authenticated
  with check (user_id = auth.uid() and not public.is_suspended_user());

drop policy if exists "payout accounts update own" on public.payout_accounts;
create policy "payout accounts update own"
  on public.payout_accounts for update
  to authenticated
  using (user_id = auth.uid() and not public.is_suspended_user())
  with check (user_id = auth.uid());

-- No insert policy plus no update policy plus no delete policy exists for
-- wallet_ledger or escrow_payments or disputes.
-- Normal users cannot write those tables directly.

-- ---------------------------------------------------------------------------
-- Job guard trigger with internal bypass
-- This keeps every rule from the booking migration exactly as it was.
-- Two things are added.
-- First the internal functions below set fix9ja.internal for their own
-- transaction so they can move a job through payment plus work plus
-- dispute states that direct user updates can never reach.
-- Second the four new timing columns stay frozen for direct updates.
-- Normal users still cannot set them by hand.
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
  if current_setting('fix9ja.internal', true) = '1' then
    return new;
  end if;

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
    new.started_at := null;
    new.done_requested_at := null;
    new.confirm_deadline := null;
    new.completed_at := null;
    return new;
  end if;

  -- Update path. Identity fields never change.
  new.id := old.id;
  new.homeowner_id := old.homeowner_id;
  new.artisan_id := old.artisan_id;
  new.created_at := old.created_at;
  new.started_at := old.started_at;
  new.done_requested_at := old.done_requested_at;
  new.confirm_deadline := old.confirm_deadline;
  new.completed_at := old.completed_at;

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

-- ---------------------------------------------------------------------------
-- Escrow record creation
-- Accepting a quote creates the escrow record straight away.
-- Commission shown here is the expected split on the full quote.
-- The final split is worked out again at release time because a dispute
-- can release only part of the money.
-- ---------------------------------------------------------------------------

create or replace function public.create_escrow_on_accept()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  quote_int int;
begin
  if new.status = 'accepted_awaiting_payment'
     and old.status is distinct from new.status
     and new.quote_amount is not null then
    quote_int := round(new.quote_amount)::int;
    insert into public.escrow_payments (
      job_id, homeowner_id, artisan_id, amount,
      commission_amount, artisan_amount
    ) values (
      new.id, new.homeowner_id, new.artisan_id, quote_int,
      round(quote_int * 0.10)::int,
      quote_int - round(quote_int * 0.10)::int
    )
    on conflict (job_id) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists jobs_create_escrow_on_accept on public.jobs;
create trigger jobs_create_escrow_on_accept
  after update on public.jobs
  for each row execute function public.create_escrow_on_accept();

-- Backfill jobs that were accepted before this file ran.
insert into public.escrow_payments (
  job_id, homeowner_id, artisan_id, amount,
  commission_amount, artisan_amount
)
select
  j.id,
  j.homeowner_id,
  j.artisan_id,
  round(j.quote_amount)::int,
  round(round(j.quote_amount) * 0.10)::int,
  round(j.quote_amount)::int - round(round(j.quote_amount) * 0.10)::int
from public.jobs j
where j.status = 'accepted_awaiting_payment'
  and j.quote_amount is not null
on conflict (job_id) do nothing;

-- ---------------------------------------------------------------------------
-- Internal helpers
-- Normal users cannot call these helpers directly.
-- The checked functions below call them as the function owner.
-- ---------------------------------------------------------------------------

create or replace function public.notify_user(
  p_user uuid,
  p_type text,
  p_title text,
  p_body text,
  p_job uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_user is null then
    return;
  end if;
  insert into public.notifications (user_id, type, title, body, job_id)
  values (p_user, p_type, p_title, p_body, p_job);
end;
$$;

-- Spend unlocked homeowner bonuses against one payment.
-- Whole bonuses are spent oldest first while they fit inside the quote.
-- A bonus that does not fit stays unlocked for the next job.
-- The only exception is a first bonus bigger than the whole quote.
-- That bonus is spent in full so the payment can drop to zero.
-- Bonuses are 500 naira each so this edge needs a quote under 500.
-- Quotes start at 500 so the edge should never happen in practice.
create or replace function public.consume_homeowner_referral_credit(
  p_homeowner uuid,
  p_job uuid,
  p_max int
)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  bonus record;
  credit int := 0;
begin
  if p_max is null or p_max <= 0 then
    return 0;
  end if;

  for bonus in
    select id, amount
    from public.referral_bonuses
    where user_id = p_homeowner
      and status = 'unlocked'
    order by created_at asc, id asc
    for update
  loop
    exit when credit >= p_max;
    if credit + bonus.amount <= p_max then
      update public.referral_bonuses
      set status = 'used'
      where id = bonus.id;
      credit := credit + bonus.amount;
    elsif credit = 0 then
      update public.referral_bonuses
      set status = 'used'
      where id = bonus.id;
      credit := p_max;
      exit;
    else
      exit;
    end if;
  end loop;

  if credit > 0 then
    insert into public.wallet_ledger (
      user_id, job_id, type, amount, status, reference, note
    ) values (
      p_homeowner, p_job, 'referral_bonus', credit, 'completed',
      'refbonus-home-' || p_job::text,
      'Referral bonus reduced the amount paid for this job.'
    )
    on conflict (reference) do nothing;
  end if;

  return credit;
end;
$$;

-- Add every unlocked artisan bonus to one payout.
-- This runs only when escrow money is released to the artisan.
create or replace function public.apply_artisan_referral_bonus(
  p_artisan uuid,
  p_job uuid
)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  total int := 0;
begin
  with spent as (
    update public.referral_bonuses
    set status = 'used'
    where user_id = p_artisan
      and status = 'unlocked'
    returning amount
  )
  select coalesce(sum(amount), 0)::int into total from spent;

  if total > 0 then
    insert into public.wallet_ledger (
      user_id, job_id, type, amount, status, reference, note
    ) values (
      p_artisan, p_job, 'referral_bonus', total, 'completed',
      'refbonus-artisan-' || p_job::text,
      'Referral bonus added to the payout for this job.'
    )
    on conflict (reference) do nothing;
  end if;

  return total;
end;
$$;

-- Settle locked escrow money.
-- Release plus refund must equal the full escrow amount.
-- Commission is 10 percent of the released part only.
-- A full refund therefore pays no commission at all.
-- The artisan referral bonus joins the payout when money is released.
-- The payout row stays pending until the provider transfer is built.
-- The refund row stays pending for the same reason.
create or replace function public.release_escrow(
  p_job_id uuid,
  p_release_amount int,
  p_refund_amount int
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  esc public.escrow_payments%rowtype;
  commission int := 0;
  artisan_net int := 0;
  bonus int := 0;
begin
  select * into esc
  from public.escrow_payments
  where job_id = p_job_id
  for update;

  if not found then
    raise exception 'Escrow record is missing for this job.';
  end if;
  if esc.status not in ('paid_locked', 'disputed') then
    raise exception 'Escrow money is not locked for this job.';
  end if;
  if p_release_amount is null or p_refund_amount is null
     or p_release_amount < 0 or p_refund_amount < 0
     or p_release_amount + p_refund_amount <> esc.amount then
    raise exception 'Release plus refund must equal the escrow amount.';
  end if;

  if p_release_amount > 0 then
    commission := round(p_release_amount * 0.10)::int;
    artisan_net := p_release_amount - commission;
    bonus := public.apply_artisan_referral_bonus(esc.artisan_id, p_job_id);
  end if;

  if artisan_net > 0 then
    insert into public.wallet_ledger (
      user_id, job_id, type, amount, status, reference, note
    ) values (
      esc.artisan_id, p_job_id, 'escrow_release', artisan_net, 'completed',
      'release-' || p_job_id::text,
      'Escrow money released for this job after commission.'
    )
    on conflict (reference) do nothing;
  end if;

  if commission > 0 then
    insert into public.wallet_ledger (
      user_id, job_id, type, amount, status, reference, note
    ) values (
      esc.artisan_id, p_job_id, 'commission', commission, 'completed',
      'commission-' || p_job_id::text,
      'Fix9ja commission of 10 percent on money earned from this job.'
    )
    on conflict (reference) do nothing;
  end if;

  if p_refund_amount > 0 then
    insert into public.wallet_ledger (
      user_id, job_id, type, amount, status, reference, note
    ) values (
      esc.homeowner_id, p_job_id, 'refund', p_refund_amount, 'pending',
      'refund-' || p_job_id::text,
      'Escrow money to be returned to the homeowner for this job.'
    )
    on conflict (reference) do nothing;
  end if;

  if artisan_net + bonus > 0 then
    insert into public.wallet_ledger (
      user_id, job_id, type, amount, status, reference, note
    ) values (
      esc.artisan_id, p_job_id, 'payout', artisan_net + bonus, 'pending',
      'payout-' || p_job_id::text,
      'Payout waiting for transfer to the artisan payout account.'
    )
    on conflict (reference) do nothing;
  end if;

  update public.escrow_payments
  set status = case
        when p_release_amount = 0 then 'refunded'
        when p_refund_amount > 0 then 'part_released'
        else 'released'
      end,
      commission_amount = commission,
      artisan_amount = artisan_net,
      released_at = now()
  where job_id = p_job_id;
end;
$$;

revoke execute on function public.notify_user(uuid, text, text, text, uuid)
  from public, anon, authenticated;
revoke execute on function public.consume_homeowner_referral_credit(uuid, uuid, int)
  from public, anon, authenticated;
revoke execute on function public.apply_artisan_referral_bonus(uuid, uuid)
  from public, anon, authenticated;
revoke execute on function public.release_escrow(uuid, int, int)
  from public, anon, authenticated;
revoke execute on function public.guard_payout_account_change()
  from public, anon, authenticated;
revoke execute on function public.create_escrow_on_accept()
  from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Checked functions the app calls
-- Each one checks the caller plus the job state before it changes anything.
-- Plain error messages go back to the app as they are written here.
-- ---------------------------------------------------------------------------

-- Provider plug point for a verified escrow payment.
-- Normal users can never call this function.
-- The Safe Haven webhook will call it later with the service role.
-- Admin can call it from the SQL editor where auth.uid() is null.
-- The cash due is the quote minus any unlocked homeowner bonus.
-- A wrong amount raises an error so the whole call rolls back.
-- That rollback also restores any bonus this call tried to spend.
create or replace function public.record_escrow_payment(
  p_job_id uuid,
  p_provider_reference text,
  p_amount int
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  job_row public.jobs%rowtype;
  esc public.escrow_payments%rowtype;
  credit int := 0;
  expected int;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'Only Fix9ja can record an escrow payment.';
  end if;
  if p_provider_reference is null
     or char_length(trim(p_provider_reference)) = 0 then
    raise exception 'Payment reference is missing.';
  end if;
  if p_amount is null or p_amount < 0 then
    raise exception 'Payment amount is not valid.';
  end if;

  select * into job_row from public.jobs where id = p_job_id for update;
  if not found then
    raise exception 'Job not found.';
  end if;
  if job_row.status <> 'accepted_awaiting_payment' then
    raise exception 'This job is not waiting for escrow payment.';
  end if;

  select * into esc
  from public.escrow_payments
  where job_id = p_job_id
  for update;
  if not found then
    raise exception 'Escrow record is missing for this job.';
  end if;
  if esc.status <> 'awaiting_payment' then
    raise exception 'Escrow payment was already recorded for this job.';
  end if;

  credit := public.consume_homeowner_referral_credit(
    esc.homeowner_id, p_job_id, esc.amount
  );
  expected := esc.amount - credit;
  if p_amount <> expected then
    raise exception 'Payment amount does not match. Expected % naira.', expected;
  end if;

  update public.escrow_payments
  set status = 'paid_locked',
      amount_paid = p_amount,
      referral_credit_applied = credit,
      provider_reference = trim(p_provider_reference),
      paid_at = now()
  where job_id = p_job_id;

  insert into public.wallet_ledger (
    user_id, job_id, type, amount, status, reference, note
  ) values (
    esc.homeowner_id, p_job_id, 'escrow_hold', p_amount, 'locked',
    'hold-' || p_job_id::text,
    'Payment held in escrow until the work is confirmed.'
  )
  on conflict (reference) do nothing;

  perform public.notify_user(
    esc.artisan_id,
    'escrow_paid',
    'Payment locked in escrow',
    'The homeowner has paid into escrow for this job. You can now start the work.',
    p_job_id
  );
  perform public.notify_user(
    esc.homeowner_id,
    'escrow_paid',
    'Payment received',
    'Your payment is locked in escrow. It stays locked until you confirm the finished work.',
    p_job_id
  );
end;
$$;

-- Artisan starts work after escrow payment is locked.
create or replace function public.start_job(p_job_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  job_row public.jobs%rowtype;
  esc_status text;
begin
  if auth.uid() is null then
    raise exception 'Please sign in first.';
  end if;
  if public.is_suspended_user() then
    raise exception 'This account is suspended. Please contact Fix9ja support.';
  end if;

  select * into job_row from public.jobs where id = p_job_id for update;
  if not found then
    raise exception 'Job not found.';
  end if;
  if job_row.artisan_id <> auth.uid() then
    raise exception 'Only the artisan on this job can start it.';
  end if;
  if job_row.status <> 'accepted_awaiting_payment' then
    raise exception 'This job cannot be started now.';
  end if;

  select status into esc_status
  from public.escrow_payments
  where job_id = p_job_id;
  if esc_status is distinct from 'paid_locked' then
    raise exception 'Work can start only after payment is locked in escrow.';
  end if;

  perform set_config('fix9ja.internal', '1', true);
  update public.jobs
  set status = 'in_progress',
      started_at = coalesce(started_at, now())
  where id = p_job_id;

  perform public.notify_user(
    job_row.homeowner_id,
    'job_started',
    'Work has started',
    'The artisan has started your ' || job_row.skill || ' job.',
    p_job_id
  );
end;
$$;

-- Artisan asks the homeowner to check the finished work.
-- The homeowner then has 48 hours to confirm or open a dispute.
create or replace function public.mark_job_done(p_job_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  job_row public.jobs%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Please sign in first.';
  end if;
  if public.is_suspended_user() then
    raise exception 'This account is suspended. Please contact Fix9ja support.';
  end if;

  select * into job_row from public.jobs where id = p_job_id for update;
  if not found then
    raise exception 'Job not found.';
  end if;
  if job_row.artisan_id <> auth.uid() then
    raise exception 'Only the artisan on this job can mark it done.';
  end if;
  if job_row.status <> 'in_progress' then
    raise exception 'This job is not in progress.';
  end if;

  perform set_config('fix9ja.internal', '1', true);
  update public.jobs
  set status = 'done_requested',
      done_requested_at = now(),
      confirm_deadline = now() + interval '48 hours'
  where id = p_job_id;

  perform public.notify_user(
    job_row.homeowner_id,
    'job_done_requested',
    'Please check the finished work',
    'The artisan says your ' || job_row.skill || ' job is done. Please check it within 48 hours. Confirm it if the work is good. Open a dispute if there is a problem.',
    p_job_id
  );
end;
$$;

-- Homeowner confirms the work so escrow money is released in full.
-- The job completes first so the referral unlock trigger runs before
-- the artisan bonus is added to the payout.
create or replace function public.confirm_job_done(p_job_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  job_row public.jobs%rowtype;
  esc public.escrow_payments%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Please sign in first.';
  end if;
  if public.is_suspended_user() then
    raise exception 'This account is suspended. Please contact Fix9ja support.';
  end if;

  select * into job_row from public.jobs where id = p_job_id for update;
  if not found then
    raise exception 'Job not found.';
  end if;
  if job_row.homeowner_id <> auth.uid() then
    raise exception 'Only the homeowner on this job can confirm it.';
  end if;
  if job_row.status <> 'done_requested' then
    raise exception 'This job is not waiting for your confirmation.';
  end if;

  select * into esc
  from public.escrow_payments
  where job_id = p_job_id
  for update;
  if not found or esc.status <> 'paid_locked' then
    raise exception 'Escrow money is not locked for this job.';
  end if;

  perform set_config('fix9ja.internal', '1', true);
  update public.jobs
  set status = 'completed',
      completed_at = now()
  where id = p_job_id;

  perform public.release_escrow(p_job_id, esc.amount, 0);

  perform public.notify_user(
    job_row.artisan_id,
    'payout_ready',
    'Payout ready',
    'The homeowner confirmed your work. Your payout is ready. Please make sure your payout account details are saved in Fix9ja.',
    p_job_id
  );
end;
$$;

-- Homeowner opens a dispute inside the 48 hour check window.
-- Escrow money stays locked until admin settles the dispute.
create or replace function public.open_dispute(
  p_job_id uuid,
  p_reason text,
  p_description text,
  p_photo_paths text[]
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  job_row public.jobs%rowtype;
  esc public.escrow_payments%rowtype;
  paths text[] := coalesce(p_photo_paths, '{}');
  new_dispute_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Please sign in first.';
  end if;
  if public.is_suspended_user() then
    raise exception 'This account is suspended. Please contact Fix9ja support.';
  end if;
  if p_reason is null or p_reason not in (
    'work_not_done',
    'work_done_badly',
    'work_not_finished',
    'property_damaged',
    'different_work',
    'other'
  ) then
    raise exception 'Please pick a dispute reason.';
  end if;
  if p_description is null or char_length(trim(p_description)) < 10 then
    raise exception 'Please explain the problem in at least 10 characters.';
  end if;
  if coalesce(array_length(paths, 1), 0) > 5 then
    raise exception 'You can add up to 5 dispute photos.';
  end if;
  if exists (
    select 1 from unnest(paths) as path
    where path not like p_job_id::text || '/%'
  ) then
    raise exception 'Dispute photos must belong to this job.';
  end if;

  select * into job_row from public.jobs where id = p_job_id for update;
  if not found then
    raise exception 'Job not found.';
  end if;
  if job_row.homeowner_id <> auth.uid() then
    raise exception 'Only the homeowner on this job can open a dispute.';
  end if;
  if job_row.status <> 'done_requested' then
    raise exception 'A dispute can open only while finished work is waiting for your check.';
  end if;
  if job_row.confirm_deadline is null or now() > job_row.confirm_deadline then
    raise exception 'The 48 hour check window for this job has closed.';
  end if;

  select * into esc
  from public.escrow_payments
  where job_id = p_job_id
  for update;
  if not found or esc.status <> 'paid_locked' then
    raise exception 'Escrow money is not locked for this job.';
  end if;

  insert into public.disputes (
    job_id, opened_by, reason, description, photo_paths, response_deadline
  ) values (
    p_job_id, auth.uid(), p_reason, trim(p_description), paths,
    now() + interval '48 hours'
  )
  returning id into new_dispute_id;

  perform set_config('fix9ja.internal', '1', true);
  update public.jobs
  set status = 'disputed'
  where id = p_job_id;

  update public.escrow_payments
  set status = 'disputed'
  where job_id = p_job_id;

  perform public.notify_user(
    job_row.artisan_id,
    'dispute_opened',
    'Dispute opened on your job',
    'The homeowner opened a dispute on this job. Escrow money stays locked for now. Please respond within 48 hours.',
    p_job_id
  );

  insert into public.notifications (user_id, type, title, body, job_id)
  select
    p.id,
    'dispute_opened_admin',
    'New dispute needs review',
    'A homeowner opened a dispute. Escrow money stays locked until admin settles it.',
    p_job_id
  from public.profiles p
  where p.role = 'admin'
    and p.suspended = false;

  return new_dispute_id;
end;
$$;

-- Artisan answers a dispute inside the 48 hour response window.
-- The artisan can also offer to fix the work for free.
create or replace function public.respond_dispute(
  p_dispute_id uuid,
  p_response text,
  p_photo_paths text[],
  p_offer_fix boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  dispute_row public.disputes%rowtype;
  job_row public.jobs%rowtype;
  paths text[] := coalesce(p_photo_paths, '{}');
begin
  if auth.uid() is null then
    raise exception 'Please sign in first.';
  end if;
  if public.is_suspended_user() then
    raise exception 'This account is suspended. Please contact Fix9ja support.';
  end if;
  if p_response is null or char_length(trim(p_response)) = 0 then
    raise exception 'Please write your response first.';
  end if;
  if coalesce(array_length(paths, 1), 0) > 5 then
    raise exception 'You can add up to 5 response photos.';
  end if;

  select * into dispute_row
  from public.disputes
  where id = p_dispute_id
  for update;
  if not found then
    raise exception 'Dispute not found.';
  end if;

  if exists (
    select 1 from unnest(paths) as path
    where path not like dispute_row.job_id::text || '/%'
  ) then
    raise exception 'Response photos must belong to this job.';
  end if;

  select * into job_row
  from public.jobs
  where id = dispute_row.job_id
  for update;
  if job_row.artisan_id <> auth.uid() then
    raise exception 'Only the artisan on this job can respond to this dispute.';
  end if;
  if dispute_row.status <> 'open' then
    raise exception 'This dispute is no longer waiting for your response.';
  end if;
  if dispute_row.response_deadline is null
     or now() > dispute_row.response_deadline then
    raise exception 'The 48 hour response window for this dispute has closed.';
  end if;

  update public.disputes
  set artisan_response = trim(p_response),
      artisan_photo_paths = paths,
      responded_at = now(),
      status = case
        when coalesce(p_offer_fix, false) then 'fix_offered'
        else 'artisan_responded'
      end
  where id = p_dispute_id;

  perform public.notify_user(
    job_row.homeowner_id,
    'dispute_response',
    'Artisan responded to your dispute',
    case
      when coalesce(p_offer_fix, false)
        then 'The artisan offered to fix the work. Open the job to accept the fix or wait for admin review.'
      else 'The artisan responded to your dispute. Open the job to read the response.'
    end,
    job_row.id
  );
end;
$$;

-- Homeowner accepts a free fix offer.
-- The job goes back to in progress with escrow still locked.
-- The artisan marks it done again after the fix.
create or replace function public.accept_dispute_fix(p_dispute_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  dispute_row public.disputes%rowtype;
  job_row public.jobs%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Please sign in first.';
  end if;
  if public.is_suspended_user() then
    raise exception 'This account is suspended. Please contact Fix9ja support.';
  end if;

  select * into dispute_row
  from public.disputes
  where id = p_dispute_id
  for update;
  if not found then
    raise exception 'Dispute not found.';
  end if;

  select * into job_row
  from public.jobs
  where id = dispute_row.job_id
  for update;
  if job_row.homeowner_id <> auth.uid() then
    raise exception 'Only the homeowner on this job can accept the fix.';
  end if;
  if dispute_row.status <> 'fix_offered' then
    raise exception 'There is no fix offer waiting on this dispute.';
  end if;

  update public.disputes
  set status = 'fix_accepted',
      resolved_at = now()
  where id = p_dispute_id;

  perform set_config('fix9ja.internal', '1', true);
  update public.jobs
  set status = 'in_progress',
      done_requested_at = null,
      confirm_deadline = null
  where id = job_row.id;

  update public.escrow_payments
  set status = 'paid_locked'
  where job_id = job_row.id
    and status = 'disputed';

  perform public.notify_user(
    job_row.artisan_id,
    'dispute_fix_accepted',
    'Fix offer accepted',
    'The homeowner accepted your offer to fix the work. Please do the fix then mark the job done again.',
    job_row.id
  );
end;
$$;

-- Admin settles a dispute.
-- full_release pays the artisan the full escrow amount minus commission.
-- full_refund returns the full escrow amount with no commission.
-- part_split refunds the given part then releases the rest.
-- fix_first sends the job back to in progress with escrow still locked.
create or replace function public.resolve_dispute(
  p_dispute_id uuid,
  p_resolution text,
  p_refund_amount int,
  p_note text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  dispute_row public.disputes%rowtype;
  job_row public.jobs%rowtype;
  esc public.escrow_payments%rowtype;
  v_refund_amount int;
  v_release_amount int;
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Only Fix9ja admin can settle a dispute.';
  end if;
  if p_resolution is null or p_resolution not in (
    'full_release',
    'full_refund',
    'part_split',
    'fix_first'
  ) then
    raise exception 'Please pick a valid dispute decision.';
  end if;
  if p_note is null or char_length(trim(p_note)) = 0 then
    raise exception 'Please write a short note for this decision.';
  end if;

  select * into dispute_row
  from public.disputes
  where id = p_dispute_id
  for update;
  if not found then
    raise exception 'Dispute not found.';
  end if;
  if dispute_row.status = 'resolved' then
    raise exception 'This dispute was already settled.';
  end if;
  if dispute_row.status = 'fix_accepted' then
    raise exception 'The homeowner already accepted a fix for this dispute.';
  end if;

  select * into job_row
  from public.jobs
  where id = dispute_row.job_id
  for update;

  select * into esc
  from public.escrow_payments
  where job_id = dispute_row.job_id
  for update;
  if not found or esc.status <> 'disputed' then
    raise exception 'Escrow money is not locked in dispute for this job.';
  end if;

  if p_resolution = 'fix_first' then
    update public.disputes
    set status = 'resolved',
        resolution = 'fix_first',
        resolution_note = trim(p_note),
        refund_amount = 0,
        release_amount = 0,
        resolved_at = now(),
        resolved_by = auth.uid()
    where id = p_dispute_id;

    perform set_config('fix9ja.internal', '1', true);
    update public.jobs
    set status = 'in_progress',
        done_requested_at = null,
        confirm_deadline = null
    where id = job_row.id;

    update public.escrow_payments
    set status = 'paid_locked'
    where job_id = job_row.id;

    perform public.notify_user(
      job_row.homeowner_id,
      'dispute_resolved',
      'Dispute decision',
      'Fix9ja decided the artisan should fix the work first. Escrow money stays locked. Note from Fix9ja: ' || trim(p_note),
      job_row.id
    );
    perform public.notify_user(
      job_row.artisan_id,
      'dispute_resolved',
      'Dispute decision',
      'Fix9ja decided you should fix the work first. Escrow money stays locked. Please do the fix then mark the job done again. Note from Fix9ja: ' || trim(p_note),
      job_row.id
    );
    return;
  end if;

  if p_resolution = 'full_release' then
    v_refund_amount := 0;
    v_release_amount := esc.amount;
  elsif p_resolution = 'full_refund' then
    v_refund_amount := esc.amount;
    v_release_amount := 0;
  else
    if p_refund_amount is null
       or p_refund_amount <= 0
       or p_refund_amount >= esc.amount then
      raise exception 'Refund part must be more than zero but less than the escrow amount.';
    end if;
    v_refund_amount := p_refund_amount;
    v_release_amount := esc.amount - p_refund_amount;
  end if;

  update public.disputes
  set status = 'resolved',
      resolution = p_resolution,
      resolution_note = trim(p_note),
      refund_amount = v_refund_amount,
      release_amount = v_release_amount,
      resolved_at = now(),
      resolved_by = auth.uid()
  where id = p_dispute_id;

  perform set_config('fix9ja.internal', '1', true);
  if v_release_amount > 0 then
    update public.jobs
    set status = 'completed',
        completed_at = now()
    where id = job_row.id;
  else
    update public.jobs
    set status = 'resolved'
    where id = job_row.id;
  end if;

  perform public.release_escrow(job_row.id, v_release_amount, v_refund_amount);

  perform public.notify_user(
    job_row.homeowner_id,
    'dispute_resolved',
    'Dispute settled',
    'Fix9ja settled your dispute. Refund part is ' || v_refund_amount || ' naira. Note from Fix9ja: ' || trim(p_note),
    job_row.id
  );
  perform public.notify_user(
    job_row.artisan_id,
    'dispute_resolved',
    'Dispute settled',
    'Fix9ja settled the dispute on this job. Released part is ' || v_release_amount || ' naira before commission. Note from Fix9ja: ' || trim(p_note),
    job_row.id
  );
end;
$$;

-- Release jobs where the 48 hour check window closed with no dispute.
-- Admin plus trusted server calls can run this.
-- pg_cron can call it on a schedule later.
-- Until then admin runs it by hand or from the admin panel.
create or replace function public.auto_release_expired_jobs()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  expired record;
  released_count int := 0;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'Only Fix9ja admin can release expired jobs.';
  end if;

  perform set_config('fix9ja.internal', '1', true);

  for expired in
    select j.id as job_id, j.artisan_id, e.amount
    from public.jobs j
    join public.escrow_payments e on e.job_id = j.id
    where j.status = 'done_requested'
      and j.confirm_deadline is not null
      and j.confirm_deadline < now()
      and e.status = 'paid_locked'
      and not exists (
        select 1 from public.disputes d
        where d.job_id = j.id
          and d.status in ('open', 'artisan_responded', 'fix_offered')
      )
    order by j.confirm_deadline asc
    for update of j, e skip locked
  loop
    update public.jobs
    set status = 'completed',
        completed_at = now()
    where id = expired.job_id;

    perform public.release_escrow(expired.job_id, expired.amount, 0);

    perform public.notify_user(
      expired.artisan_id,
      'payout_ready',
      'Payout ready',
      'The 48 hour check window closed with no dispute. Your payout is ready. Please make sure your payout account details are saved in Fix9ja.',
      expired.job_id
    );

    released_count := released_count + 1;
  end loop;

  return released_count;
end;
$$;

-- ---------------------------------------------------------------------------
-- Function permissions
-- record_escrow_payment stays closed to every normal user.
-- resolve_dispute plus auto_release_expired_jobs are callable by signed
-- in users at the door but both check admin inside before doing anything.
-- ---------------------------------------------------------------------------

revoke execute on function public.record_escrow_payment(uuid, text, int)
  from public, anon, authenticated;
grant execute on function public.record_escrow_payment(uuid, text, int)
  to service_role;

revoke execute on function public.start_job(uuid) from public, anon;
revoke execute on function public.mark_job_done(uuid) from public, anon;
revoke execute on function public.confirm_job_done(uuid) from public, anon;
revoke execute on function public.open_dispute(uuid, text, text, text[])
  from public, anon;
revoke execute on function public.respond_dispute(uuid, text, text[], boolean)
  from public, anon;
revoke execute on function public.accept_dispute_fix(uuid) from public, anon;
revoke execute on function public.resolve_dispute(uuid, text, int, text)
  from public, anon;
revoke execute on function public.auto_release_expired_jobs()
  from public, anon;

grant execute on function public.start_job(uuid) to authenticated;
grant execute on function public.mark_job_done(uuid) to authenticated;
grant execute on function public.confirm_job_done(uuid) to authenticated;
grant execute on function public.open_dispute(uuid, text, text, text[])
  to authenticated;
grant execute on function public.respond_dispute(uuid, text, text[], boolean)
  to authenticated;
grant execute on function public.accept_dispute_fix(uuid) to authenticated;
grant execute on function public.resolve_dispute(uuid, text, int, text)
  to authenticated;
grant execute on function public.auto_release_expired_jobs() to authenticated;

-- ---------------------------------------------------------------------------
-- Dispute photo storage
-- The homeowner upload policy from the booking step stays as it is.
-- This extra policy lets either person on the job upload dispute photos
-- into the same private job folder.
-- Delete stays homeowner only.
-- ---------------------------------------------------------------------------

drop policy if exists "job photos upload by participant for dispute"
  on storage.objects;
create policy "job photos upload by participant for dispute"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'job-photos'
    and public.job_id_from_storage_path(name) is not null
    and public.can_access_job(public.job_id_from_storage_path(name))
    and not public.is_suspended_user()
  );

-- ---------------------------------------------------------------------------
-- Realtime for money plus dispute tables. Safe if already added.
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'escrow_payments'
  ) then
    alter publication supabase_realtime add table public.escrow_payments;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'disputes'
  ) then
    alter publication supabase_realtime add table public.disputes;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'wallet_ledger'
  ) then
    alter publication supabase_realtime add table public.wallet_ledger;
  end if;
end
$$;
