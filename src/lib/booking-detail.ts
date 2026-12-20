import { createClient } from "@/lib/supabase/server";
import { cleanGeometry, cleanPolygon } from "@/lib/site-geo";
import { zonesToCollection, type ZoneRow } from "@/lib/airspace";
import type { MapItem } from "@/components/map/SiteMap";
import type { PolygonGeometry } from "@/lib/site-model";

export type BookingSnapshot = {
  site?: { name?: string };
  drone?: { name?: string; mtow_kg?: number; category?: string; sub_category?: string; drone_class?: string; range_km?: number };
  operator?: string;
};

// Everything the booking page shows, for the operator, the site owner and the administrator. Row security decides
// who can open which booking.
export async function loadBookingDetail(id: string) {
  const supabase = await createClient();
  const [bookingResult] = await Promise.all([
    supabase.from("bookings").select("*, sites(id, name, state, orgs(name))").eq("id", id).maybeSingle(),
    supabase.rpc("release_expired_holds"),
  ]);
  const booking = bookingResult.data;
  if (!booking) return null;
  const site = (Array.isArray(booking.sites) ? booking.sites[0] : booking.sites) as { id: string; name: string; state: string | null; orgs: { name: string } | { name: string }[] | null } | null;
  let owner = site ? (Array.isArray(site.orgs) ? site.orgs[0]?.name : site.orgs?.name) : null;
  // An operator cannot read the owner's organisation record, but the public site list carries its name.
  if (site && !owner) {
    const { data: pub } = await supabase.from("live_sites").select("owner_name").eq("id", site.id).maybeSingle();
    owner = pub?.owner_name ?? null;
  }

  const [claimsResult, approvalsResult, geoResult, zonesResult, operatorOrg] = await Promise.all([
    supabase.from("claims").select("id, kind, resource_id, period, altitude, quantity, status, placement").eq("booking_id", id),
    supabase.from("approvals").select("id, kind, status, note, decided_at, party_org_id").eq("booking_id", id).order("created_at"),
    site ? supabase.from("sites").select("boundary, operating_area").eq("id", site.id).single() : Promise.resolve({ data: null }),
    site ? supabase.rpc("site_airspaces", { p_site: site.id }) : Promise.resolve({ data: [] }),
    supabase.from("orgs").select("name, pan, gstin, address").eq("id", booking.operator_org_id).maybeSingle(),
  ]);
  const claims = claimsResult.data ?? [];

  const itemIds = claims.filter((c) => c.kind !== "airspace").map((c) => c.resource_id);
  const { data: siteItems } = itemIds.length
    ? await supabase.from("site_items").select("id, name, kind, mode, geometry").in("id", itemIds)
    : { data: [] };
  const itemById = new Map((siteItems ?? []).map((i) => [i.id, i]));

  const zoneRows = (zonesResult.data ?? []) as ZoneRow[];
  const zoneIds = new Set(claims.filter((c) => c.kind === "airspace").map((c) => c.resource_id));
  const reservedZones = zoneRows.filter((z) => zoneIds.has(z.id));

  // What the booking reserved, as map markers. An item the operator brings is drawn where they placed it.
  const mapItems: MapItem[] = claims
    .filter((c) => c.kind !== "airspace")
    .map((c) => {
      const item = itemById.get(c.resource_id);
      if (!item) return null;
      const geometry = c.kind === "brought_in" ? cleanGeometry(c.placement) : cleanGeometry(item.geometry);
      return { key: c.id, kind: item.kind, mode: "provided", name: item.name, geometry, bad: false, chosen: true } as MapItem;
    })
    .filter((m): m is MapItem => m !== null && m.geometry !== null);

  const altClaim = claims.find((c) => c.kind === "airspace");
  const altitude = altClaim ? Number(String(altClaim.altitude).replace(/^\[\d+,(\d+)\)$/, "$1")) : null;

  return {
    booking,
    snapshot: (booking.snapshot ?? {}) as BookingSnapshot,
    site,
    owner: owner ?? null,
    operatorOrg: operatorOrg.data,
    claims,
    itemById,
    approvals: approvalsResult.data ?? [],
    boundary: cleanPolygon(geoResult.data?.boundary),
    area: cleanPolygon(geoResult.data?.operating_area),
    flightArea: cleanPolygon(booking.flight_area) as PolygonGeometry | null,
    mapItems,
    zonesGeo: zonesToCollection(reservedZones.length ? reservedZones : zoneRows),
    zoneRows: reservedZones,
    altitude,
  };
}

export type BookingDetailData = NonNullable<Awaited<ReturnType<typeof loadBookingDetail>>>;
