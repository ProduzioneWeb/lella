-- Lella hosted storage: encrypted per-user records, encrypted file blobs and rate limits.
-- Payloads are AES-256-GCM ciphertext produced by the server (lib/agent/secure-store.ts);
-- the database never sees plaintext conversations, files or credentials.
create extension if not exists pgcrypto with schema extensions;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- Small records: threads, projects, routines/jobs, notes, profile, memories, approvals...
create table if not exists public.lella_records (
  owner_key text not null check (char_length(owner_key) between 1 and 128),
  name text not null check (char_length(name) between 1 and 512),
  user_id uuid references auth.users(id) on delete cascade,
  payload text not null,
  updated_at timestamptz not null default now(),
  primary key (owner_key, name)
);
create index if not exists lella_records_user_idx on public.lella_records(user_id);
create index if not exists lella_records_name_idx on public.lella_records(name);

-- Large encrypted file contents (attachments, generated files), fetched lazily.
create table if not exists public.lella_blobs (
  owner_key text not null check (char_length(owner_key) between 1 and 128),
  name text not null check (char_length(name) between 1 and 512),
  user_id uuid references auth.users(id) on delete cascade,
  payload text not null,
  updated_at timestamptz not null default now(),
  primary key (owner_key, name)
);
create index if not exists lella_blobs_user_idx on public.lella_blobs(user_id);

create table if not exists public.lella_rate_limits (
  bucket text primary key,
  window_start timestamptz not null,
  hits integer not null
);

-- Row level security: a signed-in user may only ever touch their own rows.
-- Anonymous access is denied. The server uses the secret-gated functions below.
alter table public.lella_records enable row level security;
alter table public.lella_blobs enable row level security;
alter table public.lella_rate_limits enable row level security;
revoke all on public.lella_records, public.lella_blobs, public.lella_rate_limits from anon;
drop policy if exists lella_records_own on public.lella_records;
create policy lella_records_own on public.lella_records for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists lella_blobs_own on public.lella_blobs;
create policy lella_blobs_own on public.lella_blobs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
-- lella_rate_limits: no policies, so no direct access for anon/authenticated.

-- Server credential: only a SHA-256 hash of LELLA_SERVICE_SECRET is stored.
create table if not exists private.service_secret (id boolean primary key default true check (id), hash bytea not null);

create or replace function private.check_secret(p_secret text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_secret is null or char_length(p_secret) < 32 or not exists (
    select 1 from private.service_secret s where s.hash = extensions.digest(p_secret, 'sha256')
  ) then
    raise exception 'unauthorized' using errcode = '42501';
  end if;
end $$;

create or replace function public.lella_records_load(p_secret text, p_owner_keys text[])
returns table(owner_key text, name text, payload text)
language plpgsql security definer set search_path = '' as $$
begin
  perform private.check_secret(p_secret);
  if coalesce(array_length(p_owner_keys, 1), 0) > 8 then raise exception 'too many owners'; end if;
  return query select r.owner_key, r.name, r.payload from public.lella_records r where r.owner_key = any(p_owner_keys);
end $$;

create or replace function public.lella_records_by_name(p_secret text, p_name text)
returns table(owner_key text, user_id uuid, payload text)
language plpgsql security definer set search_path = '' as $$
begin
  perform private.check_secret(p_secret);
  return query select r.owner_key, r.user_id, r.payload from public.lella_records r where r.name = p_name limit 5000;
end $$;

create or replace function public.lella_record_put(p_secret text, p_kind text, p_user uuid, p_owner_key text, p_name text, p_payload text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.check_secret(p_secret);
  if char_length(p_payload) > 12000000 then raise exception 'payload too large'; end if;
  if p_kind = 'blob' then
    insert into public.lella_blobs as b(owner_key, name, user_id, payload, updated_at)
    values (p_owner_key, p_name, p_user, p_payload, now())
    on conflict (owner_key, name) do update set payload = excluded.payload, updated_at = now()
    where b.user_id is not distinct from excluded.user_id;
  else
    insert into public.lella_records as r(owner_key, name, user_id, payload, updated_at)
    values (p_owner_key, p_name, p_user, p_payload, now())
    on conflict (owner_key, name) do update set payload = excluded.payload, updated_at = now()
    where r.user_id is not distinct from excluded.user_id;
  end if;
  if not found then raise exception 'owner mismatch' using errcode = '42501'; end if;
end $$;

create or replace function public.lella_record_delete(p_secret text, p_kind text, p_owner_key text, p_name text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.check_secret(p_secret);
  if p_kind = 'blob' then delete from public.lella_blobs where owner_key = p_owner_key and name = p_name;
  else delete from public.lella_records where owner_key = p_owner_key and name = p_name; end if;
end $$;

create or replace function public.lella_blob_get(p_secret text, p_owner_key text, p_name text)
returns text language plpgsql security definer set search_path = '' as $$
declare v text;
begin
  perform private.check_secret(p_secret);
  select b.payload into v from public.lella_blobs b where b.owner_key = p_owner_key and b.name = p_name;
  return v;
end $$;

-- Fixed-window counter. Returns true when the call is allowed.
create or replace function public.lella_rate_hit(p_secret text, p_bucket text, p_limit integer, p_window_seconds integer)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_hits integer;
begin
  perform private.check_secret(p_secret);
  insert into public.lella_rate_limits as l(bucket, window_start, hits) values (p_bucket, now(), 1)
  on conflict (bucket) do update set
    hits = case when l.window_start < now() - make_interval(secs => p_window_seconds) then 1 else l.hits + 1 end,
    window_start = case when l.window_start < now() - make_interval(secs => p_window_seconds) then now() else l.window_start end
  returning hits into v_hits;
  delete from public.lella_rate_limits where window_start < now() - interval '2 days' and random() < 0.01;
  return v_hits <= p_limit;
end $$;

revoke all on function private.check_secret(text) from public, anon, authenticated;
revoke all on function public.lella_records_load(text, text[]), public.lella_records_by_name(text, text),
  public.lella_record_put(text, text, uuid, text, text, text), public.lella_record_delete(text, text, text, text),
  public.lella_blob_get(text, text, text), public.lella_rate_hit(text, text, integer, integer) from public, authenticated;
grant execute on function public.lella_records_load(text, text[]), public.lella_records_by_name(text, text),
  public.lella_record_put(text, text, uuid, text, text, text), public.lella_record_delete(text, text, text, text),
  public.lella_blob_get(text, text, text), public.lella_rate_hit(text, text, integer, integer) to anon;

-- After applying, register the server secret hash once (never the secret itself):
--   insert into private.service_secret(hash) values (decode('<sha256 hex of LELLA_SERVICE_SECRET>', 'hex'))
--   on conflict (id) do update set hash = excluded.hash;
