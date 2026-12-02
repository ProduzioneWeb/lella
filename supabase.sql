-- Run in a dedicated Supabase project before enabling registrations.
-- Compatible with the original Lella waitlist table.
begin;
create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (char_length(email) <= 254),
  audience text not null check (audience in ('personal','business')),
  requested_task text check (char_length(requested_task) <= 500),
  consent_at timestamptz not null,
  created_at timestamptz not null default now()
);
alter table public.waitlist add column if not exists privacy_version text;
alter table public.waitlist enable row level security;
revoke all on public.waitlist from anon, authenticated;

create table if not exists public.waitlist_attempts (
  fingerprint text primary key,
  window_started_at timestamptz not null default now(),
  attempts integer not null default 1
);
alter table public.waitlist_attempts enable row level security;
revoke all on public.waitlist_attempts from anon, authenticated;

-- Atomic fixed-window limiter; raw IP addresses never reach the database.
-- The server rotates its HMAC input daily. Remove expired buckets on each signup.
create or replace function public.join_waitlist(
  p_email text, p_audience text, p_task text,
  p_fingerprint text, p_privacy_version text
) returns text
language plpgsql security definer set search_path = '' as $$
declare attempt_count integer;
begin
  if p_email is null or char_length(p_email) > 254 or p_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    or p_audience is null or p_audience not in ('personal','business')
    or char_length(p_task) > 500
    or p_fingerprint is null or p_fingerprint !~ '^[a-f0-9]{64}$'
    or p_privacy_version is null or char_length(p_privacy_version) not between 1 and 100 then
    raise exception 'Invalid waitlist input' using errcode = '22023';
  end if;

  delete from public.waitlist_attempts where window_started_at < now() - interval '24 hours';
  insert into public.waitlist_attempts (fingerprint) values (p_fingerprint)
  on conflict (fingerprint) do update set
    attempts = case when waitlist_attempts.window_started_at < now() - interval '1 hour' then 1 else waitlist_attempts.attempts + 1 end,
    window_started_at = case when waitlist_attempts.window_started_at < now() - interval '1 hour' then now() else waitlist_attempts.window_started_at end
  returning attempts into attempt_count;
  if attempt_count > 5 then return 'limited'; end if;

  insert into public.waitlist (email, audience, requested_task, consent_at, privacy_version)
  values (lower(trim(p_email)), p_audience, nullif(trim(p_task), ''), now(), p_privacy_version)
  on conflict (email) do nothing;
  -- Same response for duplicates; no disclosure of existing memberships.
  return 'ok';
end;
$$;
revoke all on function public.join_waitlist(text,text,text,text,text) from public, anon, authenticated;
grant execute on function public.join_waitlist(text,text,text,text,text) to service_role;
commit;
-- Before launch, schedule daily cleanup as well (e.g. Supabase Cron):
-- delete from public.waitlist_attempts where window_started_at < now() - interval '24 hours';
-- No SELECT/INSERT policies are exposed to public clients.
