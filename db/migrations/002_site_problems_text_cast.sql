-- site_problems failed with "malformed array literal" whenever it had to add a plain message, for example for a site
-- that has no boundary drawn yet. A bare text literal appended to a text[] was read as an array. Casting it to text
-- fixes that, so a site can be saved before its map is drawn. Nothing is deleted.

create or replace function site_problems(p_site uuid)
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
