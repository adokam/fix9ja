-- Fix9ja step 1: Supabase auth profiles plus artisan provider profiles.
-- Run this once in the Supabase SQL editor for the Fix9ja project.
-- Jobs, chat, wallet, bills, KYC checks and referral payouts come later.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  phone text,
  email text,
  state text,
  role text not null default 'user'
    check (role in ('user', 'provider_pending', 'provider', 'artisan', 'admin')),
  active_mode text not null default 'homeowner'
    check (active_mode in ('homeowner', 'artisan')),
  preferred_mode text not null default 'homeowner'
    check (preferred_mode in ('homeowner', 'artisan')),
  kyc_status text not null default 'none'
    check (kyc_status in ('none', 'pending', 'verified', 'rejected')),
  suspended boolean not null default false,
  referral_code text not null unique,
  referred_by uuid references public.profiles (id) on delete set null,
  photo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.providers (
  id uuid primary key references public.profiles (id) on delete cascade,
  skill text not null,
  skills text[] not null default '{}',
  bio text,
  state text,
  service_area text,
  years_experience integer check (years_experience is null or years_experience >= 0),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  rating numeric(3, 2) not null default 0
    check (rating >= 0 and rating <= 5),
  review_count integer not null default 0 check (review_count >= 0),
  jobs_completed integer not null default 0 check (jobs_completed >= 0),
  total_earned numeric(14, 2) not null default 0 check (total_earned >= 0),
  photo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists providers_status_skill_idx
  on public.providers (status, skill);
create index if not exists providers_status_state_idx
  on public.providers (status, state);
create index if not exists profiles_referred_by_idx
  on public.profiles (referred_by);

-- ---------------------------------------------------------------------------
-- Helper functions
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists providers_set_updated_at on public.providers;
create trigger providers_set_updated_at
  before update on public.providers
  for each row execute function public.set_updated_at();

-- True only for a signed in admin who is not suspended.
-- Later steps can reuse this in their own policies.
create or replace function public.is_admin()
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
      and suspended = false
  );
$$;

create or replace function public.make_referral_code()
returns text
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  candidate text;
begin
  loop
    candidate := 'FIX-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    exit when not exists (
      select 1 from public.profiles where referral_code = candidate
    );
  end loop;
  return candidate;
end;
$$;

-- ---------------------------------------------------------------------------
-- Signup trigger: one profile row for every new auth user.
-- Profile details come from signup metadata. The role is decided here.
-- The client can never pick its own role.
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  wanted_mode text := case
    when meta ->> 'preferred_mode' = 'artisan' then 'artisan'
    else 'homeowner'
  end;
  used_code text := nullif(upper(trim(coalesce(meta ->> 'referred_by_code', ''))), '');
  referrer_id uuid;
  new_role text;
begin
  if used_code is not null then
    select id into referrer_id
    from public.profiles
    where referral_code = used_code
    limit 1;
  end if;

  if lower(coalesce(new.email, '')) = 'danielameh1027@gmail.com' then
    new_role := 'admin';
  elsif wanted_mode = 'artisan' then
    new_role := 'provider_pending';
  else
    new_role := 'user';
  end if;

  insert into public.profiles (
    id,
    full_name,
    phone,
    email,
    state,
    role,
    active_mode,
    preferred_mode,
    kyc_status,
    suspended,
    referral_code,
    referred_by
  ) values (
    new.id,
    coalesce(nullif(trim(meta ->> 'full_name'), ''), ''),
    nullif(trim(coalesce(meta ->> 'phone', '')), ''),
    new.email,
    nullif(trim(coalesce(meta ->> 'state', '')), ''),
    new_role,
    'homeowner',
    wanted_mode,
    'none',
    false,
    public.make_referral_code(),
    referrer_id
  )
  on conflict (id) do update
    set role = case
      when excluded.role = 'admin' then 'admin'
      else public.profiles.role
    end;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Safety net for any auth user created before this file ran.
insert into public.profiles (
  id, full_name, phone, email, state, role,
  active_mode, preferred_mode, kyc_status, suspended, referral_code
)
select
  u.id,
  coalesce(nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''), ''),
  nullif(trim(coalesce(u.raw_user_meta_data ->> 'phone', '')), ''),
  u.email,
  nullif(trim(coalesce(u.raw_user_meta_data ->> 'state', '')), ''),
  case
    when lower(coalesce(u.email, '')) = 'danielameh1027@gmail.com' then 'admin'
    when u.raw_user_meta_data ->> 'preferred_mode' = 'artisan' then 'provider_pending'
    else 'user'
  end,
  'homeowner',
  case
    when u.raw_user_meta_data ->> 'preferred_mode' = 'artisan' then 'artisan'
    else 'homeowner'
  end,
  'none',
  false,
  public.make_referral_code()
from auth.users u
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Field guards. Row Level Security decides which rows a user can touch.
-- These triggers decide which fields a normal user can change.
-- A null auth.uid() means a trusted server call, so it passes through.
-- ---------------------------------------------------------------------------

create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.id := old.id;
    new.email := old.email;
    new.role := old.role;
    new.kyc_status := old.kyc_status;
    new.suspended := old.suspended;
    new.referral_code := old.referral_code;
    new.referred_by := old.referred_by;
    new.created_at := old.created_at;
  end if;

  -- Artisan mode needs a provider profile first. This holds for admins too.
  -- A trusted server call with no auth user can still fix data by hand.
  if auth.uid() is not null
     and new.active_mode = 'artisan'
     and not exists (select 1 from public.providers where id = new.id) then
    raise exception 'Set up your artisan profile first.';
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_protect_fields on public.profiles;
create trigger profiles_protect_fields
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

create or replace function public.protect_provider_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.status := 'pending';
      new.rating := 0;
      new.review_count := 0;
      new.jobs_completed := 0;
      new.total_earned := 0;
    else
      new.id := old.id;
      new.created_at := old.created_at;
      new.rating := old.rating;
      new.review_count := old.review_count;
      new.jobs_completed := old.jobs_completed;
      new.total_earned := old.total_earned;
      -- Editing a rejected profile sends it back for a fresh review.
      -- Any other edit keeps the status an admin already set.
      if old.status = 'rejected' then
        new.status := 'pending';
      else
        new.status := old.status;
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists providers_protect_fields on public.providers;
create trigger providers_protect_fields
  before insert or update on public.providers
  for each row execute function public.protect_provider_fields();

-- ---------------------------------------------------------------------------
-- Public provider list. Guests and signed in users read approved providers
-- through this view only. Phone, email and earnings stay private.
-- ---------------------------------------------------------------------------

create or replace view public.public_providers
with (security_barrier = true) as
select
  pr.id,
  p.full_name,
  pr.skill,
  pr.skills,
  pr.bio,
  pr.state,
  pr.service_area,
  pr.years_experience,
  pr.rating,
  pr.review_count,
  pr.jobs_completed,
  coalesce(pr.photo_url, p.photo_url) as photo_url,
  (p.kyc_status = 'verified') as is_kyc_verified,
  pr.created_at
from public.providers pr
join public.profiles p on p.id = pr.id
where pr.status = 'approved'
  and p.suspended = false;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.providers enable row level security;

revoke all on public.profiles from anon;
revoke all on public.providers from anon;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.providers to authenticated;
grant select on public.public_providers to anon, authenticated;
revoke execute on function public.make_referral_code() from public, anon, authenticated;

drop policy if exists "profiles read own or admin" on public.profiles;
create policy "profiles read own or admin"
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.is_admin());

-- The signup trigger normally creates the profile. This insert policy is a
-- safe fallback only. It cannot create an admin or a verified account.
drop policy if exists "profiles insert own safe row" on public.profiles;
create policy "profiles insert own safe row"
  on public.profiles for insert
  to authenticated
  with check (
    id = auth.uid()
    and role in ('user', 'provider_pending')
    and kyc_status = 'none'
    and suspended = false
    and referred_by is null
    and active_mode = 'homeowner'
    and referral_code ~ '^FIX-[A-Z0-9]{6}$'
  );

drop policy if exists "profiles update own or admin" on public.profiles;
create policy "profiles update own or admin"
  on public.profiles for update
  to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- Direct provider reads stay private. The public list uses the view above.
drop policy if exists "providers read own or admin" on public.providers;
create policy "providers read own or admin"
  on public.providers for select
  to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "providers insert own row" on public.providers;
create policy "providers insert own row"
  on public.providers for insert
  to authenticated
  with check (id = auth.uid());

-- Admins use this same policy to approve or reject a provider.
drop policy if exists "providers update own or admin" on public.providers;
create policy "providers update own or admin"
  on public.providers for update
  to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

drop policy if exists "providers delete own or admin" on public.providers;
create policy "providers delete own or admin"
  on public.providers for delete
  to authenticated
  using (id = auth.uid() or public.is_admin());
