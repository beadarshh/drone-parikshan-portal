-- =====================================================================================
-- Drone Parikshan Portal: the whole database in one file.
--
-- Running this file again gives a clean database: it drops and re-creates every table,
-- view and function the portal owns, then the seed script loads the demo data.
--     npm run db:reset
--
-- 9 tables: orgs, profiles, drones, sites, site_items, airspaces, bookings, claims, approvals.
-- =====================================================================================

create schema if not exists extensions;
create extension if not exists postgis with schema extensions;
create extension if not exists btree_gist with schema extensions;
create extension if not exists pgcrypto with schema extensions;
set search_path = public, extensions;
-- The API roles need to see the PostGIS types and functions. Supabase grants this already; repeating it is harmless.
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    grant usage on schema extensions to anon, authenticated, service_role;
  end if;
end
$$;

-- ---------------------------------------------------------------- 1. Clean slate
drop view if exists busy_claims;
drop view if exists live_sites;
drop function if exists place_hold(uuid, jsonb, integer);
drop function if exists decide_approval(uuid, text, text);
drop function if exists pay_booking(uuid);
drop function if exists cancel_booking(uuid);
drop function if exists release_expired_holds();
drop function if exists portal_register(text, jsonb, text, text, text, text);
drop function if exists portal_create_user(text, text, text, text, text, uuid);
drop function if exists set_site_live(uuid, boolean, boolean);
drop function if exists admin_review_org(uuid, text, text);
drop function if exists admin_users();
drop function if exists save_site(uuid, jsonb, jsonb, jsonb, jsonb);
drop function if exists site_problems(uuid);
drop function if exists request_booking(uuid, uuid, timestamptz, timestamptz, integer, uuid[], jsonb, jsonb);
drop function if exists site_availability(uuid, timestamptz, timestamptz, integer);
drop function if exists site_airspaces(uuid);
drop table if exists approvals, claims, bookings, airspaces, site_items, sites, drones, profiles, orgs cascade;
drop function if exists app_role();
drop function if exists app_org();

-- ---------------------------------------------------------------- 2. Tables
create table orgs (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  type        text not null check (type in ('operator', 'owner')),
  pan         text,
  gstin       text,
  address     text,
  -- New site owners start as 'pending' until the administrator approves them. Everyone else is approved.
  status      text not null default 'approved' check (status in ('pending', 'approved', 'rejected')),
  review_note text,
  reviewed_at timestamptz,
  created_at  timestamptz not null default now()
);

-- One row per user, linked to Supabase Auth.
create table profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  org_id      uuid references orgs (id) on delete set null,
  name        text not null,
  mobile      text,
  role        text not null check (role in ('operator', 'owner', 'admin')),
  created_at  timestamptz not null default now()
);

create table drones (
  id           uuid primary key default gen_random_uuid(),
  org_id       uuid not null references orgs (id) on delete cascade,
  name         text not null,
  -- Category, sub category and class follow the UDAI drone model fields.
  category     text not null default 'rotorcraft' check (category in ('aeroplane', 'rotorcraft', 'hybrid')),
  sub_category text not null default 'rpas' check (sub_category in ('rpas', 'autonomous')),
  drone_class  text not null check (drone_class in ('nano', 'micro', 'small', 'medium', 'large')),
  mtow_kg      numeric not null check (mtow_kg > 0),
  range_km     numeric not null check (range_km > 0),
  launch_type  text check (launch_type in ('vtol', 'hand', 'catapult', 'runway')),  -- no longer asked for
  created_at   timestamptz not null default now()
);

-- A ground area owned by an org. Open hours and limits are JSON so the owner can set them freely.
--   hours  : {"days":[0..6], "open":"06:00", "close":"18:00"}
--   limits : {"max_mtow_kg":25, "categories":["small"], "altitude_cap_m":120, "flight_modes":["VLOS","BVLOS"], "night":false}
create table sites (
  id              uuid primary key default gen_random_uuid(),
  org_id          uuid not null references orgs (id) on delete cascade,
  slug            text not null unique,
  name            text not null,
  state           text,
  address         jsonb not null default '{}'::jsonb,  -- {line1, line2, city, pincode}; the state is its own column
  description     text,
  boundary        geometry(Polygon, 4326),
  operating_area  geometry(Polygon, 4326),
  hours           jsonb not null default '{}'::jsonb,
  limits          jsonb not null default '{}'::jsonb,
  status          text not null default 'draft' check (status in ('draft', 'live')),
  website_live    boolean not null default false,
  branding        jsonb not null default '{}'::jsonb,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index sites_org_idx on sites (org_id);
create index sites_boundary_idx on sites using gist (boundary);

-- Everything placed on a site: pads, the runway, and the items the site provides or allows.
--   mode 'provided'   : the site offers it, with stock and a price
--   mode 'brought_in' : the operator may bring it; geometry is the zone where it may be placed
--   rules : {"lead_time_h":24, "approval":"required", "max_quantity":2, "max_kva":20, "season":[...], "hours":{...}}
create table site_items (
  id          uuid primary key default gen_random_uuid(),
  site_id     uuid not null references sites (id) on delete cascade,
  kind        text not null check (kind in (
                'pad', 'runway', 'genset', 'charging', 'room', 'meals', 'fuel_bay',
                'parking', 'hangar', 'first_aid', 'other')),
  mode        text not null default 'provided' check (mode in ('provided', 'brought_in')),
  name        text not null,
  geometry    geometry(Geometry, 4326),
  stock       integer not null default 1 check (stock >= 0),
  unit        text,
  price       numeric not null default 0 check (price >= 0),
  rules       jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index site_items_site_idx on site_items (site_id);
create index site_items_geom_idx on site_items using gist (geometry);

-- Airspace volumes, loaded by the seed. Zone colour decides which permission a flight needs.
create table airspaces (
  id         uuid primary key default gen_random_uuid(),
  source_id  text unique,
  name       text not null,
  zone       text not null check (zone in ('green', 'yellow', 'red')),
  geometry   geometry(Polygon, 4326) not null,
  floor_m    integer not null default 0,
  ceiling_m  integer not null default 400,
  created_at timestamptz not null default now()
);
create index airspaces_geom_idx on airspaces using gist (geometry);

-- One booking per request, with its mock payment.
create table bookings (
  id               uuid primary key default gen_random_uuid(),
  reference_no     text not null unique default upper(substr(md5(random()::text || clock_timestamp()::text), 1, 10)),
  operator_org_id  uuid not null references orgs (id) on delete cascade,
  requested_by     uuid references profiles (id) on delete set null,
  site_id          uuid not null references sites (id) on delete cascade,
  drone_id         uuid references drones (id) on delete set null,
  period           tstzrange not null,
  flight_area      geometry(Polygon, 4326),  -- where the operator will fly, inside the site's flying area
  status           text not null default 'draft' check (status in (
                     'draft', 'pending_approval', 'approved', 'confirmed',
                     'completed', 'rejected', 'expired', 'cancelled')),
  hold_expires_at  timestamptz,
  snapshot         jsonb,
  total            numeric not null default 0,
  payment_status   text not null default 'unpaid' check (payment_status in ('unpaid', 'paid')),
  payment_ref      text,
  paid_at          timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index bookings_operator_idx on bookings (operator_org_id);
create index bookings_site_idx on bookings (site_id);

-- What a booking reserves, including its items. Owner blackouts and offline bookings are claims of kind 'block'.
--   kind 'pad'        : a pad or runway (resource_id = site_items.id), exclusive
--   kind 'airspace'   : an airspace volume (resource_id = airspaces.id), exclusive for the time and altitude band
--   kind 'item'       : a provided item (resource_id = site_items.id), counted against its stock
--   kind 'brought_in' : an item the operator brings, with its placement on the map
--   kind 'block'      : an owner block on a pad or runway; booking_id is empty
create table claims (
  id           uuid primary key default gen_random_uuid(),
  booking_id   uuid references bookings (id) on delete cascade,
  site_id      uuid references sites (id) on delete cascade,
  kind         text not null check (kind in ('pad', 'airspace', 'item', 'brought_in', 'block')),
  resource_id  uuid not null,
  period       tstzrange not null,
  altitude     int4range not null default int4range(0, 100000),
  quantity     integer not null default 1 check (quantity > 0),
  placement    geometry(Geometry, 4326),
  status       text not null default 'held' check (status in ('held', 'confirmed', 'released')),
  note         text,
  created_at   timestamptz not null default now(),
  -- No double booking: the same pad, airspace volume or block cannot overlap in time and altitude.
  constraint claims_no_overlap exclude using gist (
    resource_id with =,
    period with &&,
    altitude with &&
  ) where (kind in ('pad', 'airspace', 'block') and status <> 'released')
);
create index claims_booking_idx on claims (booking_id);
create index claims_resource_idx on claims (resource_id);

-- Decisions needed before a booking is approved.
create table approvals (
  id            uuid primary key default gen_random_uuid(),
  booking_id    uuid not null references bookings (id) on delete cascade,
  kind          text not null check (kind in ('owner', 'item', 'airspace_yellow', 'airspace_red')),
  party_org_id  uuid references orgs (id) on delete set null,
  status        text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  conditions    text,
  note          text,
  decided_by    uuid references profiles (id) on delete set null,
  decided_at    timestamptz,
  created_at    timestamptz not null default now()
);
create index approvals_booking_idx on approvals (booking_id);

-- ---------------------------------------------------------------- 3. Who is calling
create function app_role() returns text
language sql stable security definer set search_path = public, extensions as
$$ select role from profiles where id = auth.uid() $$;

create function app_org() returns uuid
language sql stable security definer set search_path = public, extensions as
$$ select org_id from profiles where id = auth.uid() $$;

-- ---------------------------------------------------------------- 4. Row-level security
alter table orgs       enable row level security;
alter table profiles   enable row level security;
alter table drones     enable row level security;
alter table sites      enable row level security;
alter table site_items enable row level security;
alter table airspaces  enable row level security;
alter table bookings   enable row level security;
alter table claims     enable row level security;
alter table approvals  enable row level security;

create policy orgs_read on orgs for select
  using (id = app_org() or app_role() = 'admin');
create policy orgs_update on orgs for update
  using (id = app_org()) with check (id = app_org());

create policy profiles_read on profiles for select
  using (id = auth.uid() or app_role() = 'admin');
create policy profiles_update on profiles for update
  using (id = auth.uid()) with check (id = auth.uid() and role = app_role());

create policy drones_all on drones for all
  using (org_id = app_org()) with check (org_id = app_org() and app_role() = 'operator');
create policy drones_admin_read on drones for select
  using (app_role() = 'admin');

-- Live sites are public. Owners see and edit their own sites, live or not.
create policy sites_read on sites for select
  using (status = 'live' or org_id = app_org() or app_role() = 'admin');
create policy sites_write on sites for all
  using (org_id = app_org() and app_role() = 'owner')
  with check (org_id = app_org() and app_role() = 'owner');

create policy site_items_read on site_items for select
  using (exists (select 1 from sites s where s.id = site_items.site_id));
create policy site_items_write on site_items for all
  using (exists (select 1 from sites s where s.id = site_items.site_id and s.org_id = app_org() and app_role() = 'owner'))
  with check (exists (select 1 from sites s where s.id = site_items.site_id and s.org_id = app_org() and app_role() = 'owner'));

create policy airspaces_read on airspaces for select using (true);

-- Operators see their own bookings; owners see bookings on their sites; admins see all.
create policy bookings_read on bookings for select
  using (
    operator_org_id = app_org()
    or exists (select 1 from sites s where s.id = bookings.site_id and s.org_id = app_org())
    or app_role() = 'admin'
  );
create policy bookings_insert on bookings for insert
  with check (operator_org_id = app_org() and app_role() = 'operator');

-- Claims follow the booking they belong to. Owner blocks belong to the site.
create policy claims_read on claims for select
  using (
    app_role() = 'admin'
    or (booking_id is not null and exists (select 1 from bookings b where b.id = claims.booking_id))
    or (booking_id is null and exists (select 1 from sites s where s.id = claims.site_id and s.org_id = app_org()))
  );
create policy claims_blocks_write on claims for all
  using (booking_id is null and exists (select 1 from sites s where s.id = claims.site_id and s.org_id = app_org() and app_role() = 'owner'))
  with check (booking_id is null and kind = 'block' and exists (select 1 from sites s where s.id = claims.site_id and s.org_id = app_org() and app_role() = 'owner'));

create policy approvals_read on approvals for select
  using (exists (select 1 from bookings b where b.id = approvals.booking_id));

-- Other organisations see claimed pads, airspace and stock as busy only, with no names.
create view busy_claims with (security_invoker = false) as
  select id, kind, resource_id, site_id, period, altitude, quantity
  from claims
  where status <> 'released';
grant select on busy_claims to anon, authenticated;

-- The public face of each live site, for the website: it adds the owner's name and a summary of what the site offers,
-- without exposing anything that is not already public.
create view live_sites with (security_invoker = false) as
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
grant select on live_sites to anon, authenticated;

-- ---------------------------------------------------------------- 5. The hold, in one transaction
-- place_hold reserves every pad, airspace volume and item for a booking, or nothing at all.
-- p_claims is a JSON array; each element is
--   {"kind":"pad|airspace|item|brought_in", "resource_id":"<uuid>",
--    "start":"<timestamptz>"?, "end":"<timestamptz>"?, "alt_min":0?, "alt_max":120?,
--    "quantity":1?, "placement":<GeoJSON>?}
-- Start and end default to the booking period.
-- Claims are taken in resource_id order so two bookings never wait on each other.
-- On success the booking moves to pending_approval and its approvals are created.
create function place_hold(p_booking uuid, p_claims jsonb, p_hold_hours integer default 72)
returns jsonb
language plpgsql security definer set search_path = public, extensions as
$$
declare
  b        bookings%rowtype;
  c        record;
  item     site_items%rowtype;
  used     integer;
  v_detail text;
  v_total  numeric;
begin
  select * into b from bookings where id = p_booking for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'booking_not_found');
  end if;
  if auth.uid() is not null and (app_role() <> 'operator' or b.operator_org_id is distinct from app_org()) then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;
  if b.status <> 'draft' then
    return jsonb_build_object('ok', false, 'error', 'bad_status');
  end if;

  -- Everything below is one block: if any claim fails, every claim and approval made here is undone.
  begin
    for c in
      select e->>'kind' as kind,
             (e->>'resource_id')::uuid as resource_id,
             tstzrange(coalesce((e->>'start')::timestamptz, lower(b.period)),
                       coalesce((e->>'end')::timestamptz, upper(b.period)), '[)') as period,
             int4range(coalesce((e->>'alt_min')::int, 0), coalesce((e->>'alt_max')::int, 100000), '[)') as altitude,
             greatest(coalesce((e->>'quantity')::int, 1), 1) as quantity,
             nullif(e->'placement', 'null'::jsonb) as placement
      from jsonb_array_elements(p_claims) e
      order by (e->>'resource_id')::uuid, e->>'kind'
    loop
      if c.kind in ('pad', 'item', 'brought_in') then
        -- Lock the item row so two bookings cannot both take the last unit.
        select * into item from site_items where id = c.resource_id and site_id = b.site_id for update;
        if not found then
          raise exception 'not_offered' using detail = c.resource_id::text;
        end if;
        if c.kind = 'pad' and item.kind not in ('pad', 'runway') then
          raise exception 'not_offered' using detail = c.resource_id::text;
        end if;
        if c.kind = 'item' then
          if item.mode <> 'provided' then
            raise exception 'not_offered' using detail = c.resource_id::text;
          end if;
          select coalesce(sum(quantity), 0) into used
          from claims
          where kind = 'item' and resource_id = c.resource_id and status <> 'released' and period && c.period;
          if used + c.quantity > item.stock then
            raise exception 'no_stock' using detail = c.resource_id::text;
          end if;
        end if;
        if c.kind = 'brought_in' then
          if item.mode <> 'brought_in' then
            raise exception 'not_allowed_here' using detail = c.resource_id::text;
          end if;
          if item.rules ? 'max_quantity' and c.quantity > (item.rules->>'max_quantity')::int then
            raise exception 'over_limit' using detail = c.resource_id::text;
          end if;
          if c.placement is not null and item.geometry is not null
             and not st_intersects(item.geometry, st_setsrid(st_geomfromgeojson(c.placement), 4326)) then
            raise exception 'outside_zone' using detail = c.resource_id::text;
          end if;
        end if;
      elsif c.kind = 'airspace' then
        perform 1 from airspaces where id = c.resource_id;
        if not found then
          raise exception 'not_offered' using detail = c.resource_id::text;
        end if;
      else
        raise exception 'bad_claim' using detail = coalesce(c.kind, 'null');
      end if;

      insert into claims (booking_id, site_id, kind, resource_id, period, altitude, quantity, placement)
      values (p_booking, b.site_id, c.kind, c.resource_id, c.period, c.altitude, c.quantity,
              case when c.placement is null then null
                   else st_setsrid(st_geomfromgeojson(c.placement), 4326) end);
    end loop;

    -- Approvals: the site owner always; item approval where an item rule asks for it.
    -- Airspace permission (air traffic control for a yellow zone, the central government for a red one) is
    -- switched off for now, so the owner's approval is the only one a booking needs. To bring it back, add
    -- one approval of kind 'airspace_yellow' or 'airspace_red' for each such volume the flight touches.
    insert into approvals (booking_id, kind, party_org_id)
    select p_booking, 'owner', s.org_id from sites s where s.id = b.site_id;

    insert into approvals (booking_id, kind, party_org_id)
    select distinct p_booking, 'item', s.org_id
    from claims cl
    join site_items si on si.id = cl.resource_id
    join sites s on s.id = si.site_id
    where cl.booking_id = p_booking and cl.kind in ('item', 'brought_in') and si.rules->>'approval' = 'required';

    -- Item and pad prices are flat per line in the MVP.
    select coalesce(sum(si.price * cl.quantity), 0) into v_total
    from claims cl join site_items si on si.id = cl.resource_id
    where cl.booking_id = p_booking and cl.kind in ('pad', 'item');

    update bookings set
      status = 'pending_approval',
      hold_expires_at = now() + make_interval(hours => p_hold_hours),
      total = v_total,
      -- Snapshot of what was agreed, so later edits to the site or drone never change this booking.
      snapshot = jsonb_build_object(
        'site', (select jsonb_build_object('name', s.name, 'hours', s.hours, 'limits', s.limits) from sites s where s.id = b.site_id),
        'drone', (select to_jsonb(d) from drones d where d.id = b.drone_id),
        'operator', (select o.name from orgs o where o.id = b.operator_org_id)),
      updated_at = now()
    where id = p_booking;

  exception
    when exclusion_violation then
      get stacked diagnostics v_detail = pg_exception_detail;
      return jsonb_build_object('ok', false, 'error', 'conflict', 'detail', v_detail);
    when others then
      if sqlerrm in ('no_stock', 'not_offered', 'not_allowed_here', 'over_limit', 'outside_zone', 'bad_claim') then
        get stacked diagnostics v_detail = pg_exception_detail;
        return jsonb_build_object('ok', false, 'error', sqlerrm, 'detail', v_detail);
      end if;
      raise;
  end;

  return jsonb_build_object('ok', true, 'booking_id', p_booking, 'total', v_total);
end;
$$;

-- ---------------------------------------------------------------- 6. Approvals, payment, cancel, expiry
-- The site owner decides owner and item approvals. For yellow and red airspace the operator records the
-- permission reference received from the authority (an admin may also record it).
create function decide_approval(p_approval uuid, p_status text, p_note text default null)
returns jsonb
language plpgsql security definer set search_path = public, extensions as
$$
declare
  a approvals%rowtype;
  b bookings%rowtype;
begin
  if p_status not in ('approved', 'rejected') then
    return jsonb_build_object('ok', false, 'error', 'bad_status');
  end if;
  select * into a from approvals where id = p_approval for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  select * into b from bookings where id = a.booking_id for update;
  if b.status <> 'pending_approval' or a.status <> 'pending' then
    return jsonb_build_object('ok', false, 'error', 'bad_status');
  end if;

  if auth.uid() is not null then
    if a.kind in ('owner', 'item') then
      if app_role() <> 'owner' or a.party_org_id is distinct from app_org() then
        return jsonb_build_object('ok', false, 'error', 'not_allowed');
      end if;
    elsif b.operator_org_id is distinct from app_org() and app_role() <> 'admin' then
      return jsonb_build_object('ok', false, 'error', 'not_allowed');
    end if;
  end if;

  update approvals
  set status = p_status, note = p_note, decided_by = auth.uid(), decided_at = now()
  where id = p_approval;

  if p_status = 'rejected' then
    -- Any refusal releases everything.
    update claims set status = 'released' where booking_id = b.id;
    update bookings set status = 'rejected', updated_at = now() where id = b.id;
  elsif not exists (select 1 from approvals where booking_id = b.id and status <> 'approved') then
    -- Payment is a mock for now, so the booking is confirmed (and marked paid) as soon as everything is approved.
    update bookings set
      status = 'confirmed',
      payment_status = 'paid',
      payment_ref = 'PAY-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 10)),
      paid_at = now(),
      hold_expires_at = null,
      updated_at = now()
    where id = b.id;
    update claims set status = 'confirmed' where booking_id = b.id;
  end if;

  return jsonb_build_object('ok', true, 'booking_id', b.id);
end;
$$;

-- Mock payment: marks the booking paid and confirmed once every approval is in.
create function pay_booking(p_booking uuid)
returns jsonb
language plpgsql security definer set search_path = public, extensions as
$$
declare
  b bookings%rowtype;
begin
  select * into b from bookings where id = p_booking for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'booking_not_found');
  end if;
  if auth.uid() is not null and (app_role() <> 'operator' or b.operator_org_id is distinct from app_org()) then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;
  if b.status <> 'approved' then
    return jsonb_build_object('ok', false, 'error', 'bad_status');
  end if;

  update bookings set
    status = 'confirmed',
    payment_status = 'paid',
    payment_ref = 'PAY-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 10)),
    paid_at = now(),
    hold_expires_at = null,
    updated_at = now()
  where id = p_booking;
  update claims set status = 'confirmed' where booking_id = p_booking;

  return jsonb_build_object('ok', true, 'booking_id', p_booking);
end;
$$;

create function cancel_booking(p_booking uuid)
returns jsonb
language plpgsql security definer set search_path = public, extensions as
$$
declare
  b bookings%rowtype;
begin
  select * into b from bookings where id = p_booking for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'booking_not_found');
  end if;
  if auth.uid() is not null and (app_role() <> 'operator' or b.operator_org_id is distinct from app_org()) then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;
  if b.status not in ('draft', 'pending_approval', 'approved', 'confirmed') then
    return jsonb_build_object('ok', false, 'error', 'bad_status');
  end if;

  update claims set status = 'released' where booking_id = p_booking;
  update bookings set status = 'cancelled', hold_expires_at = null, updated_at = now() where id = p_booking;
  return jsonb_build_object('ok', true, 'booking_id', p_booking);
end;
$$;

-- Releases bookings whose approval window has passed. The app calls it; it is safe to run at any time.
create function release_expired_holds()
returns integer
language plpgsql security definer set search_path = public, extensions as
$$
declare
  n integer;
begin
  with expired as (
    update bookings set status = 'expired', updated_at = now()
    where status in ('pending_approval', 'approved') and hold_expires_at < now()
    returning id
  ),
  released as (
    update claims set status = 'released' where booking_id in (select id from expired)
    returning id
  )
  select count(*) into n from expired;
  return n;
end;
$$;

revoke all on function place_hold(uuid, jsonb, integer) from public, anon;
revoke all on function decide_approval(uuid, text, text) from public, anon;
revoke all on function pay_booking(uuid) from public, anon;
revoke all on function cancel_booking(uuid) from public, anon;
grant execute on function place_hold(uuid, jsonb, integer) to authenticated;
grant execute on function decide_approval(uuid, text, text) to authenticated;
grant execute on function pay_booking(uuid) to authenticated;
grant execute on function cancel_booking(uuid) to authenticated;
grant execute on function release_expired_holds() to authenticated;

-- ---------------------------------------------------------------- 7. Accounts
-- Accounts are created on the server, never from the browser. portal_create_user writes the Supabase Auth
-- user (email and password, already confirmed because the portal checks the one-time code itself) and the
-- matching profile. portal_register also creates the organisation. Neither can be called with the public keys.
create function portal_create_user(
  p_email text, p_password text, p_name text, p_role text, p_mobile text default null, p_org uuid default null
) returns uuid
language plpgsql security definer set search_path = public, extensions, auth as
$$
declare
  v_id    uuid := gen_random_uuid();
  v_email text := lower(trim(p_email));
begin
  if p_role not in ('operator', 'owner', 'admin') then
    raise exception 'bad_role';
  end if;
  if exists (select 1 from auth.users where lower(email) = v_email) then
    raise exception 'email_taken';
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change,
    email_change_token_current, phone_change, phone_change_token, reauthentication_token
  ) values (
    '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
    crypt(p_password, gen_salt('bf')), now(),
    jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email'), 'role', p_role),
    jsonb_build_object('name', p_name), now(), now(),
    '', '', '', '', '', '', '', ''
  );

  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    gen_random_uuid(), v_id, v_id::text,
    jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true),
    'email', now(), now(), now()
  );

  insert into profiles (id, org_id, name, mobile, role) values (v_id, p_org, p_name, p_mobile, p_role);
  return v_id;
end;
$$;

create function portal_register(
  p_role text, p_org jsonb, p_email text, p_password text, p_name text, p_mobile text
) returns jsonb
language plpgsql security definer set search_path = public, extensions, auth as
$$
declare
  v_org  uuid;
  v_user uuid;
begin
  if p_role not in ('operator', 'owner') then
    return jsonb_build_object('ok', false, 'error', 'bad_role');
  end if;
  if exists (select 1 from auth.users where lower(email) = lower(trim(p_email))) then
    return jsonb_build_object('ok', false, 'error', 'email_taken');
  end if;

  insert into orgs (name, type, pan, gstin, address, status)
  values (
    trim(p_org->>'name'), p_role, upper(trim(p_org->>'pan')),
    nullif(upper(trim(coalesce(p_org->>'gstin', ''))), ''), nullif(trim(coalesce(p_org->>'address', '')), ''),
    case when p_role = 'owner' then 'pending' else 'approved' end
  ) returning id into v_org;

  v_user := portal_create_user(p_email, p_password, p_name, p_role, p_mobile, v_org);
  return jsonb_build_object('ok', true, 'user_id', v_user, 'org_id', v_org);
end;
$$;

revoke all on function portal_create_user(text, text, text, text, text, uuid) from public, anon, authenticated;
revoke all on function portal_register(text, jsonb, text, text, text, text) from public, anon, authenticated;

-- ---------------------------------------------------------------- 8. Sites: checks, saving, going live
-- Everything an owner must fix before a site can go live. Runs as the caller, so row-level security applies.
create function site_problems(p_site uuid)
returns text[]
language plpgsql stable security invoker set search_path = public, extensions as
$$
declare
  s        sites%rowtype;
  problems text[] := '{}';
  r        record;
begin
  select * into s from sites where id = p_site;
  if not found then
    return array['Site not found.'];
  end if;

  if s.boundary is null then
    problems := problems || 'Draw the site boundary on the map.'::text;
  end if;
  if s.operating_area is null then
    problems := problems || 'Draw the flying area on the map.'::text;
  end if;
  if s.boundary is not null and s.operating_area is not null and not st_covers(s.boundary, s.operating_area) then
    problems := problems || 'The flying area must sit inside the site boundary.'::text;
  end if;
  if not exists (select 1 from site_items where site_id = p_site and kind in ('pad', 'runway')) then
    problems := problems || 'Add at least one pad or runway.'::text;
  end if;

  for r in select name, kind, geometry from site_items where site_id = p_site order by created_at, name loop
    if r.geometry is null then
      problems := problems || format('"%s" has no place on the map.', r.name);
    elsif s.boundary is not null and not st_covers(s.boundary, r.geometry) then
      problems := problems || format('"%s" is outside the site boundary.', r.name);
    elsif r.kind in ('pad', 'runway') and s.operating_area is not null and not st_covers(s.operating_area, r.geometry) then
      problems := problems || format('"%s" is outside the flying area.', r.name);
    end if;
  end loop;

  return problems;
end;
$$;

-- Saves a site's details, map geometry and items in one transaction. Items are matched by id; items missing
-- from p_items are removed. A live site that no longer passes the checks goes back to draft.
create function save_site(p_site uuid, p_details jsonb, p_boundary jsonb, p_area jsonb, p_items jsonb)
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

-- Go live (and optionally publish the website), or take the site offline.
create function set_site_live(p_site uuid, p_live boolean, p_website boolean default null)
returns jsonb
language plpgsql security invoker set search_path = public, extensions as
$$
declare
  v_problems text[];
begin
  if p_live then
    if coalesce((select status from orgs where id = app_org()), 'pending') <> 'approved' then
      return jsonb_build_object('ok', false, 'error', 'org_not_approved');
    end if;
    v_problems := site_problems(p_site);
    if array_length(v_problems, 1) is not null then
      return jsonb_build_object('ok', false, 'error', 'invalid', 'problems', to_jsonb(v_problems));
    end if;
    update sites set status = 'live', website_live = coalesce(p_website, website_live), updated_at = now()
    where id = p_site;
  else
    update sites set status = 'draft', website_live = false, updated_at = now() where id = p_site;
  end if;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function site_problems(uuid) from public, anon;
revoke all on function save_site(uuid, jsonb, jsonb, jsonb, jsonb) from public, anon;
revoke all on function set_site_live(uuid, boolean, boolean) from public, anon;
grant execute on function site_problems(uuid) to authenticated;
grant execute on function save_site(uuid, jsonb, jsonb, jsonb, jsonb) to authenticated;
grant execute on function set_site_live(uuid, boolean, boolean) to authenticated;


-- ---------------------------------------------------------------- 8b. Administrator
-- The administrator approves or rejects a new site owner. Rejecting takes the owner's sites offline.
create function admin_review_org(p_org uuid, p_status text, p_note text default null)
returns jsonb
language plpgsql security definer set search_path = public, extensions as
$$
begin
  if app_role() <> 'admin' then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;
  if p_status not in ('approved', 'rejected') then
    return jsonb_build_object('ok', false, 'error', 'bad_status');
  end if;
  update orgs set status = p_status, review_note = nullif(trim(coalesce(p_note, '')), ''), reviewed_at = now()
  where id = p_org and type = 'owner';
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  if p_status = 'rejected' then
    update sites set status = 'draft', website_live = false, updated_at = now() where org_id = p_org;
  end if;
  return jsonb_build_object('ok', true);
end;
$$;

-- Every person with their login email, for the administrator's organisation list.
create function admin_users()
returns table (id uuid, email text, name text, mobile text, role text, org_id uuid, created_at timestamptz)
language sql stable security definer set search_path = public, auth as
$$
  select p.id, u.email::text, p.name, p.mobile, p.role, p.org_id, p.created_at
  from profiles p join auth.users u on u.id = p.id
  where app_role() = 'admin';
$$;

revoke all on function admin_review_org(uuid, text, text) from public, anon;
revoke all on function admin_users() from public, anon;
grant execute on function admin_review_org(uuid, text, text) to authenticated;
grant execute on function admin_users() to authenticated;

-- ---------------------------------------------------------------- 9. Finding and requesting a booking
-- The airspace volumes over a site's flying area (or its boundary, until the flying area is drawn).
create function site_airspaces(p_site uuid)
returns table (id uuid, name text, zone text, floor_m integer, ceiling_m integer, geometry jsonb)
language sql stable security invoker set search_path = public, extensions as
$$
  select a.id, a.name, a.zone, a.floor_m, a.ceiling_m, st_asgeojson(a.geometry)::jsonb
  from sites s
  join airspaces a on st_intersects(a.geometry, coalesce(s.operating_area, s.boundary))
  where s.id = p_site
  order by case a.zone when 'red' then 0 else 1 end, a.name
$$;

-- What is already taken at a live site for a time window: pads, airspace volumes, and units left of each item.
-- It shows no names or bookings, only what is busy.
create function site_availability(p_site uuid, p_start timestamptz, p_end timestamptz, p_altitude integer default 400)
returns jsonb
language sql stable security definer set search_path = public, extensions as
$$
  with win as (select tstzrange(p_start, p_end, '[)') as w, int4range(0, greatest(p_altitude, 1), '[)') as alt)
  select jsonb_build_object(
    'pads', coalesce((
      select jsonb_agg(si.id) from site_items si, win
      where si.site_id = p_site and si.kind in ('pad', 'runway')
        and exists (select 1 from claims c where c.resource_id = si.id and c.kind in ('pad', 'block')
                    and c.status <> 'released' and c.period && win.w)), '[]'::jsonb),
    'airspace', coalesce((
      select jsonb_agg(a.id) from site_airspaces(p_site) a, win
      where exists (select 1 from claims c where c.resource_id = a.id and c.kind = 'airspace'
                    and c.status <> 'released' and c.period && win.w and c.altitude && win.alt)), '[]'::jsonb),
    'items', coalesce((
      select jsonb_object_agg(si.id, greatest(si.stock - coalesce((
        select sum(c.quantity) from claims c, win
        where c.resource_id = si.id and c.kind = 'item' and c.status <> 'released' and c.period && win.w), 0), 0))
      from site_items si
      where si.site_id = p_site and si.mode = 'provided' and si.kind not in ('pad', 'runway')), '{}'::jsonb)
  )
  where exists (select 1 from sites s where s.id = p_site and (s.status = 'live' or s.org_id = app_org()))
$$;

-- An operator's booking request, in one transaction: checks the drone and the time against the site's limits and
-- hours, then holds the pads, the airspace over the flying area and the items together (see place_hold).
--   p_items: [{"id":"<site item>", "kind":"item"|"brought_in", "quantity":1, "placement":<GeoJSON point>?}]
create function request_booking(
  p_site uuid, p_drone uuid, p_start timestamptz, p_end timestamptz,
  p_altitude integer, p_pads uuid[], p_items jsonb, p_flight_area jsonb default null
) returns jsonb
language plpgsql security definer set search_path = public, extensions as
$$
declare
  s        sites%rowtype;
  d        drones%rowtype;
  v_id     uuid;
  v_claims jsonb;
  v_result jsonb;
  v_dow    integer;
  v_open   time;
  v_close  time;
  v_area   geometry;
begin
  if auth.uid() is null or app_role() <> 'operator' then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;

  select * into s from sites where id = p_site and status = 'live';
  if not found then
    return jsonb_build_object('ok', false, 'error', 'site_not_found');
  end if;
  select * into d from drones where id = p_drone and org_id = app_org();
  if not found then
    return jsonb_build_object('ok', false, 'error', 'drone_not_found');
  end if;
  if p_start is null or p_end is null or p_end <= p_start or p_start < now() then
    return jsonb_build_object('ok', false, 'error', 'bad_time');
  end if;
  if coalesce(cardinality(p_pads), 0) = 0 then
    return jsonb_build_object('ok', false, 'error', 'no_pad');
  end if;

  -- The site's limits.
  if s.limits ? 'max_mtow_kg' and d.mtow_kg > (s.limits->>'max_mtow_kg')::numeric then
    return jsonb_build_object('ok', false, 'error', 'drone_too_heavy');
  end if;
  if s.limits ? 'categories' and not (s.limits->'categories') ? d.drone_class then
    return jsonb_build_object('ok', false, 'error', 'category_not_allowed');
  end if;
  if s.limits ? 'altitude_cap_m' and p_altitude > (s.limits->>'altitude_cap_m')::integer then
    return jsonb_build_object('ok', false, 'error', 'altitude_too_high');
  end if;
  if p_altitude < 1 then
    return jsonb_build_object('ok', false, 'error', 'bad_altitude');
  end if;

  -- The site's open hours (India time, one day per booking).
  if s.hours ? 'open' and s.hours ? 'close' then
    if (p_start at time zone 'Asia/Kolkata')::date <> (p_end at time zone 'Asia/Kolkata')::date then
      return jsonb_build_object('ok', false, 'error', 'one_day_only');
    end if;
    v_dow := extract(dow from (p_start at time zone 'Asia/Kolkata'))::integer;
    v_open := (s.hours->>'open')::time;
    v_close := (s.hours->>'close')::time;
    if (s.hours ? 'days' and not (s.hours->'days') @> to_jsonb(v_dow))
       or (p_start at time zone 'Asia/Kolkata')::time < v_open
       or (p_end at time zone 'Asia/Kolkata')::time > v_close then
      return jsonb_build_object('ok', false, 'error', 'outside_hours');
    end if;
  end if;

  -- The area the operator will fly in must lie inside the site's flying area (or its boundary).
  if p_flight_area is not null then
    begin
      v_area := st_setsrid(st_geomfromgeojson(p_flight_area::text), 4326);
    exception when others then
      return jsonb_build_object('ok', false, 'error', 'bad_flight_area');
    end;
    if geometrytype(v_area) <> 'POLYGON' or not st_isvalid(v_area) then
      return jsonb_build_object('ok', false, 'error', 'bad_flight_area');
    end if;
    if not st_covers(st_buffer(coalesce(s.operating_area, s.boundary)::geography, 2)::geometry, v_area) then
      return jsonb_build_object('ok', false, 'error', 'flight_area_outside');
    end if;
  end if;

  insert into bookings (operator_org_id, requested_by, site_id, drone_id, period, flight_area)
  values (app_org(), auth.uid(), p_site, p_drone, tstzrange(p_start, p_end, '[)'), v_area)
  returning id into v_id;

  v_claims :=
    (select coalesce(jsonb_agg(jsonb_build_object('kind', 'pad', 'resource_id', pid)), '[]'::jsonb) from unnest(p_pads) as pid)
    || (select coalesce(jsonb_agg(jsonb_build_object('kind', 'airspace', 'resource_id', a.id, 'alt_min', 0, 'alt_max', p_altitude)), '[]'::jsonb)
        from site_airspaces(p_site) a)
    || (select coalesce(jsonb_agg(jsonb_build_object(
          'kind', e->>'kind', 'resource_id', e->>'id',
          'quantity', coalesce((e->>'quantity')::integer, 1), 'placement', e->'placement')), '[]'::jsonb)
        from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) e);

  v_result := place_hold(v_id, v_claims);
  if not (v_result->>'ok')::boolean then
    delete from bookings where id = v_id;
    return v_result;
  end if;

  -- An item that needs more notice than there is goes to the owner as a request.
  if exists (
       select 1 from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) e
       join site_items si on si.id = (e->>'id')::uuid
       where si.rules ? 'lead_time_h' and now() + make_interval(hours => (si.rules->>'lead_time_h')::integer) > p_start)
     and not exists (select 1 from approvals where booking_id = v_id and kind = 'item') then
    insert into approvals (booking_id, kind, party_org_id) values (v_id, 'item', s.org_id);
  end if;

  return v_result;
end;
$$;

revoke all on function request_booking(uuid, uuid, timestamptz, timestamptz, integer, uuid[], jsonb, jsonb) from public, anon;
revoke all on function site_availability(uuid, timestamptz, timestamptz, integer) from public;
grant execute on function request_booking(uuid, uuid, timestamptz, timestamptz, integer, uuid[], jsonb, jsonb) to authenticated;
grant execute on function site_availability(uuid, timestamptz, timestamptz, integer) to anon, authenticated;
grant execute on function site_airspaces(uuid) to anon, authenticated;

-- Let the API pick up the new tables and functions straight away.
notify pgrst, 'reload schema';
