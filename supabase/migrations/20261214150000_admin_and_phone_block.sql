-- Fix9ja admin fix plus stronger phone number blocker.
-- Only the real admin email becomes admin on signup.
-- Every other admin profile is demoted to its normal role.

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

  if lower(coalesce(new.email, '')) = 'dannyblizoj2003@gmail.com' then
    new_role := 'admin';
  elsif wanted_mode = 'artisan' then
    new_role := 'provider_pending';
  else
    new_role := 'user';
  end if;

  insert into public.profiles (
    id, full_name, phone, email, state, role,
    active_mode, preferred_mode, kyc_status, suspended,
    referral_code, referred_by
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

update public.profiles
set role = 'admin'
where lower(coalesce(email, '')) = 'dannyblizoj2003@gmail.com';

update public.profiles p
set role = case
  when exists (
    select 1 from public.providers pr
    where pr.id = p.id and pr.status = 'approved'
  ) then 'provider'
  when exists (
    select 1 from public.providers pr
    where pr.id = p.id and pr.status = 'pending'
  ) then 'provider_pending'
  else 'user'
end
where p.role = 'admin'
  and lower(coalesce(p.email, '')) <> 'dannyblizoj2003@gmail.com';

-- Stronger phone blocker. Single message rules plus split digit rule.
create or replace function public.block_phone_in_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  cleaned text;
  digit_total int;
  recent record;
  streak_messages int := 0;
  streak_digits int := 0;
  recent_cleaned text;
begin
  cleaned := regexp_replace(new.body, '[\s\-\.\(\)]', '', 'g');
  digit_total := length(regexp_replace(new.body, '\D', '', 'g'));

  if cleaned ~ '[0-9]{7,}'
     or (digit_total >= 5 and new.body ~* '\m(call|whatsapp|phone|number|dial|contact)\M|\breach\s+me\M|\btext\s+me\M|\bmessage\s+me\M')
     or new.body ~* '(^|\W)((zero|oh|one|two|three|four|five|six|seven|eight|nine)[\s,\-]+){4}(zero|oh|one|two|three|four|five|six|seven|eight|nine)(\W|$)' then
    raise exception 'Phone numbers are not allowed in chat. Keep all talk inside Fix9ja so your job stays protected.';
  end if;

  if cleaned ~ '^[0-9]+$' then
    for recent in
      select body from public.messages
      where job_id = new.job_id
        and sender_id = new.sender_id
        and created_at > now() - interval '10 minutes'
      order by created_at desc
      limit 20
    loop
      recent_cleaned := regexp_replace(recent.body, '[\s\-\.\(\)]', '', 'g');
      exit when recent_cleaned !~ '^[0-9]+$';
      streak_messages := streak_messages + 1;
      streak_digits := streak_digits + length(recent_cleaned);
    end loop;

    if streak_messages >= 2
       or streak_digits + length(cleaned) >= 7 then
      raise exception 'Phone numbers are not allowed in chat. Keep all talk inside Fix9ja so your job stays protected.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists messages_block_phone on public.messages;
create trigger messages_block_phone
  before insert on public.messages
  for each row execute function public.block_phone_in_message();
