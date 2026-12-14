-- Let the auto-release Edge Function call auto release with the service role.
-- The function itself still checks the cron secret before calling this.
-- Normal users keep the admin check inside auto_release_expired_jobs.

grant execute on function public.auto_release_expired_jobs() to service_role;
