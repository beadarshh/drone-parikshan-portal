-- A site's full address: line 1, line 2, city and PIN code (the state stays in its own column).
-- Safe to run on a database that has data: it adds a column and replaces a view and a function. Nothing is deleted.
-- Run with: npm run db:migrate

alter table sites add column if not exists address jsonb not null default '{}'::jsonb;

-- The public view gains the address as its last column, so existing columns keep their places.
create or replace view live_sites with (security_invoker = false) as
  select
    s.id, s.slug, s.name, s.state, s.description, s.limits, s.hours, s.website_live, s.branding, s.updated_at,
    o.name as owner_name,
    st_asgeojson(st_centroid(coalesce(s.operating_area, s.boundary)))::jsonb as centre,
    coalesce((select array_agg(distinct i.kind) from site_items i where i.site_id = s.id and i.mode = 'provided'), '{}') as kinds,
    (select count(*)::int from site_items i where i.site_id = s.id and i.kind = 'pad') as pad_count,
    s.address
  from sites s
  join orgs o on o.id = s.org_id
  where s.status = 'live' and o.status = 'approved';

-- save_site now also saves the address. Its signature is unchanged, so create or replace is enough.
create or replace function save_site(p_site uuid, p_details jsonb, p_boundary jsonb, p_area jsonb, p_items jsonb)
returns jsonb
language plpgsql security invoker set search_path = public, extensions as
$$
declare
  e          jsonb;
  v_id       uuid;
  v_ids      uuid[] := '{}';
  v_geom     geometry;
  v_problems text[];
  v_status   text;
begin
  update sites set
    name           = coalesce(nullif(trim(p_details->>'name'), ''), name),
    state          = case when p_details ? 'state' then nullif(trim(p_details->>'state'), '') else state end,
    address        = case when p_details ? 'address' and jsonb_typeof(p_details->'address') = 'object' then p_details->'address' else address end,
    description    = case when p_details ? 'description' then nullif(trim(p_details->>'description'), '') else description end,
    hours          = coalesce(p_details->'hours', hours),
    limits         = coalesce(p_details->'limits', limits),
    boundary       = case when p_boundary is null or jsonb_typeof(p_boundary) = 'null' then null
                          else st_setsrid(st_geomfromgeojson(p_boundary), 4326) end,
    operating_area = case when p_area is null or jsonb_typeof(p_area) = 'null' then null
                          else st_setsrid(st_geomfromgeojson(p_area), 4326) end,
    updated_at     = now()
  where id = p_site;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  for e in select value from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) loop
    v_geom := case when e->'geometry' is null or jsonb_typeof(e->'geometry') = 'null' then null
                   else st_setsrid(st_geomfromgeojson(e->'geometry'), 4326) end;
    v_id := null;
    if nullif(e->>'id', '') is not null
       and exists (select 1 from site_items where id = (e->>'id')::uuid and site_id = p_site) then
      v_id := (e->>'id')::uuid;
      update site_items set
        kind = e->>'kind', mode = coalesce(e->>'mode', 'provided'), name = e->>'name', geometry = v_geom,
        stock = coalesce((e->>'stock')::int, 0), unit = nullif(e->>'unit', ''),
        price = coalesce((e->>'price')::numeric, 0), rules = coalesce(e->'rules', '{}'::jsonb)
      where id = v_id;
    else
      insert into site_items (site_id, kind, mode, name, geometry, stock, unit, price, rules)
      values (p_site, e->>'kind', coalesce(e->>'mode', 'provided'), e->>'name', v_geom,
              coalesce((e->>'stock')::int, 0), nullif(e->>'unit', ''),
              coalesce((e->>'price')::numeric, 0), coalesce(e->'rules', '{}'::jsonb))
      returning id into v_id;
    end if;
    v_ids := v_ids || v_id;
  end loop;
  delete from site_items where site_id = p_site and id <> all(v_ids);

  v_problems := site_problems(p_site);
  select status into v_status from sites where id = p_site;
  if v_status = 'live' and array_length(v_problems, 1) is not null then
    update sites set status = 'draft', website_live = false where id = p_site;
    v_status := 'draft';
  end if;

  -- ids are in the same order as p_items, so the editor can learn the id of each new item.
  return jsonb_build_object('ok', true, 'problems', to_jsonb(v_problems), 'status', v_status, 'ids', to_jsonb(v_ids));
end;
$$;
