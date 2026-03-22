-- API Keys table for programmatic access
create extension if not exists pgcrypto;

create table if not exists public.api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  key_prefix text not null,
  key_hash text not null,
  created_at timestamptz default now(),
  last_used_at timestamptz
);

alter table public.api_keys enable row level security;

drop policy if exists "api_keys_own" on public.api_keys;
create policy "api_keys_own" on public.api_keys
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- generate_api_key: creates a new API key, returns raw key once (never stored)
create or replace function public.generate_api_key(p_name text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user_id uuid;
  v_key text;
  v_prefix text;
  v_hash text;
  v_id uuid;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  v_key := 'pe_' || encode(gen_random_bytes(24), 'hex');
  v_prefix := left(v_key, 11);
  v_hash := encode(digest(v_key, 'sha256'), 'hex');

  insert into public.api_keys (user_id, name, key_prefix, key_hash)
  values (v_user_id, p_name, v_prefix, v_hash)
  returning id into v_id;

  return jsonb_build_object(
    'key', v_key,
    'key_prefix', v_prefix,
    'id', v_id
  );
end;
$$;

-- revoke_api_key: delete key by id (user must own it)
create or replace function public.revoke_api_key(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.api_keys
  where id = p_id and user_id = auth.uid();
end;
$$;

-- list_api_keys: return user's keys (no key_hash)
create or replace function public.list_api_keys()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  result jsonb;
begin
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', id,
      'name', name,
      'key_prefix', key_prefix,
      'created_at', created_at,
      'last_used_at', last_used_at
    ) order by created_at desc
  ), '[]'::jsonb) into result
  from public.api_keys
  where user_id = auth.uid();
  return result;
end;
$$;

grant execute on function public.generate_api_key(text) to authenticated;
grant execute on function public.revoke_api_key(uuid) to authenticated;
grant execute on function public.list_api_keys() to authenticated;
