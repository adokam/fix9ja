-- Fix9ja notifications plus unread chat badges.
-- Bell holds job plus account events. Chat keeps its own red badge.
-- No notification is created for a chat message.

alter table public.messages add column if not exists read_at timestamptz;

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null,
  title text not null,
  body text not null,
  job_id uuid references public.jobs (id) on delete cascade,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_unread_idx
  on public.notifications (user_id, is_read, created_at desc);
create index if not exists messages_unread_sender_idx
  on public.messages (sender_id) where read_at is null;

-- Guards. Users can only mark things read. Nothing else can change.
create or replace function public.guard_notification_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.id := old.id; new.user_id := old.user_id; new.type := old.type;
    new.title := old.title; new.body := old.body; new.job_id := old.job_id;
    new.created_at := old.created_at;
    if old.is_read then new.is_read := true; end if;
  end if;
  return new;
end;
$$;
drop trigger if exists notifications_guard_update on public.notifications;
create trigger notifications_guard_update before update on public.notifications
  for each row execute function public.guard_notification_update();

create or replace function public.guard_message_read()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;
  if auth.uid() = old.sender_id then
    raise exception 'You cannot mark your own message read.';
  end if;
  if not public.can_access_job(old.job_id) then
    raise exception 'You are not part of this job.';
  end if;
  if old.read_at is not null or new.read_at is null then
    raise exception 'A message can only move from unread to read.';
  end if;
  new.id := old.id; new.job_id := old.job_id; new.sender_id := old.sender_id;
  new.body := old.body; new.created_at := old.created_at;
  return new;
end;
$$;
drop trigger if exists messages_guard_read on public.messages;
create trigger messages_guard_read before update on public.messages
  for each row execute function public.guard_message_read();

alter table public.notifications enable row level security;
revoke all on public.notifications from anon;
grant select, update on public.notifications to authenticated;
grant update on public.messages to authenticated;

drop policy if exists "notifications read own" on public.notifications;
create policy "notifications read own" on public.notifications
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "notifications mark own read" on public.notifications;
create policy "notifications mark own read" on public.notifications
  for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "messages mark read by recipient" on public.messages;
create policy "messages mark read by recipient" on public.messages
  for update to authenticated
  using (sender_id <> auth.uid() and public.can_access_job(job_id))
  with check (sender_id <> auth.uid() and public.can_access_job(job_id));

-- Job events create bell notifications.
create or replace function public.notify_job_event()
returns trigger language plpgsql security definer set search_path = public as $$
declare amount text := '₦' || trim(to_char(coalesce(new.quote_amount, 0), 'FM999,999,999'));
begin
  if tg_op = 'INSERT' then
    insert into public.notifications (user_id, type, title, body, job_id) values
      (new.artisan_id, 'new_job', 'New job request',
       'A homeowner booked you for a ' || new.skill || ' job. Open the job to see the details plus photos.', new.id);
    return new;
  end if;
  if old.status is distinct from new.status then
    if new.status = 'quoted' then
      insert into public.notifications (user_id, type, title, body, job_id) values
        (new.homeowner_id, 'quote_received', 'Quote received',
         'Your ' || new.skill || ' job quote is ' || amount || '. Open the job to accept or negotiate in chat.', new.id);
    elsif new.status = 'accepted_awaiting_payment' then
      insert into public.notifications (user_id, type, title, body, job_id) values
        (new.artisan_id, 'quote_accepted', 'Quote accepted',
         'Your ' || amount || ' quote was accepted. Payment into escrow comes before work starts.', new.id);
    elsif old.status = 'quoted' and new.status = 'pending_quote' then
      insert into public.notifications (user_id, type, title, body, job_id) values
        (new.artisan_id, 'quote_rejected', 'Quote rejected',
         'The homeowner rejected your quote for the ' || new.skill || ' job. Chat stays open so you can agree a new price.', new.id);
    elsif new.status = 'cancelled' then
      insert into public.notifications (user_id, type, title, body, job_id) values
        (new.artisan_id, 'job_cancelled', 'Job cancelled',
         'The homeowner cancelled the ' || new.skill || ' job.', new.id);
    elsif new.status = 'rejected_by_artisan' then
      insert into public.notifications (user_id, type, title, body, job_id) values
        (new.homeowner_id, 'job_rejected', 'Artisan cannot take this job',
         'The artisan cannot take your ' || new.skill || ' job. Please pick another artisan nearby.', new.id);
    end if;
  elsif new.status = 'quoted' and old.quote_amount is distinct from new.quote_amount then
    insert into public.notifications (user_id, type, title, body, job_id) values
      (new.homeowner_id, 'quote_updated', 'Quote updated',
       'Your ' || new.skill || ' job quote is now ' || amount || '. Open the job to accept or negotiate in chat.', new.id);
  end if;
  return new;
end;
$$;
drop trigger if exists jobs_notify_event on public.jobs;
create trigger jobs_notify_event after insert or update on public.jobs
  for each row execute function public.notify_job_event();

-- Artisan approval events.
create or replace function public.notify_provider_event()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.status is distinct from new.status and new.status = 'approved' then
    insert into public.notifications (user_id, type, title, body) values
      (new.id, 'artisan_approved', 'You are approved',
       'Your artisan profile is approved. Homeowners near you can now find you plus book you.');
  elsif old.status is distinct from new.status and new.status = 'rejected' then
    insert into public.notifications (user_id, type, title, body) values
      (new.id, 'artisan_rejected', 'Artisan profile not approved',
       'Your artisan profile was not approved. Please check your skill plus service area then try again.');
  end if;
  return new;
end;
$$;
drop trigger if exists providers_notify_event on public.providers;
create trigger providers_notify_event after update on public.providers
  for each row execute function public.notify_provider_event();

do $$
begin
  if not exists (select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public'
      and tablename = 'notifications') then
    alter publication supabase_realtime add table public.notifications;
  end if;
end
$$;
