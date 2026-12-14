-- Fix9ja referral tracking with locked bonuses.
-- Bonus is 500 naira for inviter plus invited person.
-- It unlocks after the invited person completes a first job.
-- Money movement comes later with wallet plus escrow.

create table if not exists public.referral_bonuses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  referred_user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('inviter', 'invited')),
  amount int not null default 500 check (amount > 0),
  status text not null default 'locked'
    check (status in ('locked', 'unlocked', 'used', 'cancelled')),
  unlock_job_id uuid references public.jobs (id) on delete set null,
  created_at timestamptz not null default now(),
  unlocked_at timestamptz,
  unique (referred_user_id, kind)
);

create index if not exists referral_bonuses_user_idx
  on public.referral_bonuses (user_id, status);

alter table public.referral_bonuses enable row level security;

drop policy if exists referral_bonuses_read_own on public.referral_bonuses;
create policy referral_bonuses_read_own
  on public.referral_bonuses for select
  using (user_id = auth.uid() or public.is_admin());

-- One bonus per phone number. Formats 0803 and +234803 count as one.
create or replace function public.normalize_phone(p text)
returns text
language sql
immutable
as $$
  select case
    when d is null or d = '' then null
    when length(d) = 13 and left(d, 3) = '234' then right(d, 10)
    when length(d) = 11 and left(d, 1) = '0' then right(d, 10)
    else d
  end
  from (select regexp_replace(coalesce(p, ''), '\D', '', 'g') as d) s;
$$;

create or replace function public.create_referral_bonuses()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.referred_by is null or new.referred_by = new.id then
    return new;
  end if;

  if public.normalize_phone(new.phone) is not null
     and exists (
       select 1 from public.profiles other
       where other.id <> new.id
         and public.normalize_phone(other.phone) = public.normalize_phone(new.phone)
     ) then
    return new;
  end if;

  insert into public.referral_bonuses (user_id, referred_user_id, kind)
  values (new.id, new.id, 'invited')
  on conflict (referred_user_id, kind) do nothing;

  insert into public.referral_bonuses (user_id, referred_user_id, kind)
  values (new.referred_by, new.id, 'inviter')
  on conflict (referred_user_id, kind) do nothing;

  return new;
end;
$$;

drop trigger if exists profiles_create_referral_bonuses on public.profiles;
create trigger profiles_create_referral_bonuses
  after insert on public.profiles
  for each row execute function public.create_referral_bonuses();

-- Backfill people who joined with a code before this step.
insert into public.referral_bonuses (user_id, referred_user_id, kind)
select p.id, p.id, 'invited'
from public.profiles p
where p.referred_by is not null
  and p.referred_by <> p.id
  and not exists (
    select 1 from public.profiles other
    where other.id <> p.id
      and other.created_at < p.created_at
      and public.normalize_phone(p.phone) is not null
      and public.normalize_phone(other.phone) = public.normalize_phone(p.phone)
  )
on conflict (referred_user_id, kind) do nothing;

insert into public.referral_bonuses (user_id, referred_user_id, kind)
select p.referred_by, p.id, 'inviter'
from public.profiles p
where p.referred_by is not null
  and p.referred_by <> p.id
  and not exists (
    select 1 from public.profiles other
    where other.id <> p.id
      and other.created_at < p.created_at
      and public.normalize_phone(p.phone) is not null
      and public.normalize_phone(other.phone) = public.normalize_phone(p.phone)
  )
on conflict (referred_user_id, kind) do nothing;

-- Unlock on first completed job. Both bonus rows for that invited
-- person open. Bell note goes to each bonus owner.
create or replace function public.unlock_referral_bonuses()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  participant uuid;
  done_count int;
begin
  if new.status <> 'completed' or old.status = 'completed' then
    return new;
  end if;

  foreach participant in array array[new.homeowner_id, new.artisan_id]
  loop
    select count(*) into done_count
    from public.jobs j
    where j.status = 'completed'
      and participant in (j.homeowner_id, j.artisan_id);

    if done_count = 1 then
      with unlocked as (
        update public.referral_bonuses
        set status = 'unlocked',
            unlock_job_id = new.id,
            unlocked_at = now()
        where referred_user_id = participant
          and status = 'locked'
        returning user_id, amount
      )
      insert into public.notifications (user_id, type, title, body, job_id)
      select user_id,
             'referral_unlocked',
             'Referral bonus unlocked',
             'Your ' || amount || ' naira referral bonus is now unlocked. It will be ready to use when the wallet launches.',
             new.id
      from unlocked;
    end if;
  end loop;

  return new;
end;
$$;

drop trigger if exists jobs_unlock_referral_bonuses on public.jobs;
create trigger jobs_unlock_referral_bonuses
  after update on public.jobs
  for each row execute function public.unlock_referral_bonuses();

-- Own stats only. No phone or email leaves through here.
create or replace function public.my_referral_stats()
returns table (invited_count bigint, locked_total bigint, unlocked_total bigint)
language sql
stable
security definer
set search_path = public
as $$
  select
    (select count(*) from public.profiles where referred_by = auth.uid()),
    coalesce((select sum(amount) from public.referral_bonuses
              where user_id = auth.uid() and status = 'locked'), 0),
    coalesce((select sum(amount) from public.referral_bonuses
              where user_id = auth.uid() and status = 'unlocked'), 0);
$$;

create or replace function public.my_referrals()
returns table (first_name text, joined_at timestamptz, bonus_status text, first_job_done boolean)
language sql
stable
security definer
set search_path = public
as $$
  select
    split_part(coalesce(nullif(trim(p.full_name), ''), 'Fix9ja user'), ' ', 1),
    p.created_at,
    coalesce(b.status, 'none'),
    exists (
      select 1 from public.jobs j
      where j.status = 'completed'
        and p.id in (j.homeowner_id, j.artisan_id)
    )
  from public.profiles p
  left join public.referral_bonuses b
    on b.referred_user_id = p.id and b.kind = 'inviter'
  where p.referred_by = auth.uid()
  order by p.created_at desc;
$$;

revoke all on function public.my_referral_stats() from public, anon;
revoke all on function public.my_referrals() from public, anon;
grant execute on function public.my_referral_stats() to authenticated;
grant execute on function public.my_referrals() to authenticated;
