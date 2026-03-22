-- RPC functions for PE Firms API

-- search_firms: paginated, filterable firm search
create or replace function public.search_firms(
  p_query text default null,
  p_industry text default null,
  p_country text default null,
  p_stage text default null,
  p_limit int default 20,
  p_offset int default 0
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  result jsonb;
  total_count bigint;
begin
  with filtered as (
    select f.*,
      count(*) over () as total
    from public.firms f
    where (p_query is null or p_query = '' or
           f.name ilike '%' || p_query || '%' or
           coalesce(f.description, '') ilike '%' || p_query || '%' or
           coalesce(f.industry_focus, '') ilike '%' || p_query || '%' or
           coalesce(f.hq_country, f.country, '') ilike '%' || p_query || '%')
      and (p_industry is null or p_industry = '' or f.industry_focus ilike '%' || p_industry || '%')
      and (p_country is null or p_country = '' or coalesce(f.hq_country, f.country, '') ilike '%' || p_country || '%')
      and (p_stage is null or p_stage = '' or f.stage ilike '%' || p_stage || '%')
  ),
  paged as (
    select jsonb_agg(row_to_json(f)::jsonb - 'total') as firms,
           max(total) as total
    from (
      select * from filtered
      order by name
      limit greatest(1, least(p_limit, 100))
      offset greatest(0, p_offset)
    ) f
  )
  select jsonb_build_object(
    'firms', coalesce((select firms from paged), '[]'::jsonb),
    'total', coalesce((select total from paged), 0)
  ) into result;
  return result;
end;
$$;

-- search_contacts: paginated contact search with firm filter
create or replace function public.search_contacts(
  p_query text default null,
  p_firm_id uuid default null,
  p_role_category text default null,
  p_limit int default 20,
  p_offset int default 0
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  result jsonb;
begin
  with filtered as (
    select c.*,
      count(*) over () as total
    from public.contacts c
    where (p_query is null or p_query = '' or
           c.name ilike '%' || p_query || '%' or
           coalesce(c.title, '') ilike '%' || p_query || '%' or
           coalesce(c.email, '') ilike '%' || p_query || '%' or
           coalesce(c.firm_name, '') ilike '%' || p_query || '%')
      and (p_firm_id is null or c.firm_id = p_firm_id)
      and (p_role_category is null or p_role_category = '' or c.role_category ilike '%' || p_role_category || '%')
  ),
  paged as (
    select jsonb_agg(row_to_json(c)::jsonb - 'total') as contacts,
           max(total) as total
    from (
      select * from filtered
      order by name
      limit greatest(1, least(p_limit, 100))
      offset greatest(0, p_offset)
    ) c
  )
  select jsonb_build_object(
    'contacts', coalesce((select contacts from paged), '[]'::jsonb),
    'total', coalesce((select total from paged), 0)
  ) into result;
  return result;
end;
$$;

-- get_firm_detail: single firm with contacts and recent activity
create or replace function public.get_firm_detail(p_firm_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  result jsonb;
  firm_row jsonb;
  contacts_arr jsonb;
  activity_arr jsonb;
begin
  select to_jsonb(f) into firm_row
  from public.firms f
  where f.id = p_firm_id;

  if firm_row is null then
    return jsonb_build_object('firm', null, 'contacts', '[]'::jsonb, 'activity', '[]'::jsonb);
  end if;

  select coalesce(jsonb_agg(to_jsonb(c) order by c.name), '[]'::jsonb) into contacts_arr
  from public.contacts c
  where c.firm_id = p_firm_id;

  select coalesce(jsonb_agg(to_jsonb(a) order by a.created_at desc nulls last), '[]'::jsonb) into activity_arr
  from (
    select * from public.activity_logs
    where entity_id = p_firm_id or (entity_type = 'firm' and entity_id = p_firm_id)
    order by created_at desc nulls last
    limit 10
  ) a;

  return jsonb_build_object(
    'firm', firm_row,
    'contacts', coalesce(contacts_arr, '[]'::jsonb),
    'activity', coalesce(activity_arr, '[]'::jsonb)
  );
end;
$$;

-- log_activity: insert activity with authenticated actor
create or replace function public.log_activity(
  p_action_type text,
  p_entity_type text,
  p_entity_id uuid default null,
  p_entity_name text default null,
  p_description text default null,
  p_metadata jsonb default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor_id uuid;
  v_actor_name text;
begin
  v_actor_id := auth.uid();
  v_actor_name := coalesce(
    nullif(current_setting('request.jwt.claims', true)::json->>'email', ''),
    'Authenticated User'
  );
  if v_actor_name = '' then
    v_actor_name := 'Authenticated User';
  end if;

  insert into public.activity_logs (actor_id, actor_name, action_type, entity_type, entity_id, entity_name, description, metadata)
  values (v_actor_id, v_actor_name, p_action_type, p_entity_type, p_entity_id, p_entity_name, p_description, p_metadata);
end;
$$;

-- add_to_saved_list: add entity to saved list
create or replace function public.add_to_saved_list(p_list_id uuid, p_entity_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.saved_list_items (list_id, entity_id)
  values (p_list_id, p_entity_id)
  on conflict (list_id, entity_id) do nothing;
end;
$$;

-- remove_from_saved_list: remove entity from saved list
create or replace function public.remove_from_saved_list(p_list_id uuid, p_entity_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.saved_list_items
  where list_id = p_list_id and entity_id = p_entity_id;
end;
$$;

-- Grant execute to authenticated and anon (anon will fail RLS on underlying tables if used)
grant execute on function public.search_firms(text, text, text, text, int, int) to authenticated;
grant execute on function public.search_firms(text, text, text, text, int, int) to anon;
grant execute on function public.search_contacts(text, uuid, text, int, int) to authenticated;
grant execute on function public.search_contacts(text, uuid, text, int, int) to anon;
grant execute on function public.get_firm_detail(uuid) to authenticated;
grant execute on function public.get_firm_detail(uuid) to anon;
grant execute on function public.log_activity(text, text, uuid, text, text, jsonb) to authenticated;
grant execute on function public.add_to_saved_list(uuid, uuid) to authenticated;
grant execute on function public.remove_from_saved_list(uuid, uuid) to authenticated;
