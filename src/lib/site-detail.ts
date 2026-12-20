import { createClient } from "@/lib/supabase/server";
import type { ZoneRow } from "@/lib/airspace";

// Everything the site page shows, for the public website and for the operator's dashboard.
export async function loadSiteDetail(slug: string) {
  const supabase = await createClient();

  const { data: site } = await supabase
    .from("live_sites")
    .select("id, slug, name, state, description, limits, hours, owner_name, website_live, branding")
    .eq("slug", slug)
    .maybeSingle();
  if (!site) return null;
  return buildDetail(supabase, site);
}

// The same detail for the administrator, who can open any site, drafts included.
export async function loadSiteDetailById(id: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("sites")
    .select("id, slug, name, state, description, limits, hours, website_live, branding, status, created_at, updated_at, orgs(id, name, type, status, pan, gstin, address)")
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  const org = Array.isArray(data.orgs) ? data.orgs[0] : data.orgs;
  const detail = await buildDetail(supabase, { ...data, owner_name: org?.name ?? "-" });
  return { ...detail, extra: { status: data.status as string, created_at: data.created_at as string, updated_at: data.updated_at as string, org } };
}

type Client = Awaited<ReturnType<typeof createClient>>;
type SiteHead = { id: string; slug: string; name: string; state: string | null; description: string | null; limits: unknown; hours: unknown; owner_name: string; website_live: boolean; branding: unknown };

async function buildDetail(supabase: Client, site: SiteHead) {
  const [geo, itemsResult, zonesResult] = await Promise.all([
    supabase.from("sites").select("boundary, operating_area").eq("id", site.id).single(),
    supabase
      .from("site_items")
      .select("id, kind, mode, name, geometry, stock, unit, price, rules")
      .eq("site_id", site.id)
      .order("created_at")
      .order("name"),
    supabase.rpc("site_airspaces", { p_site: site.id }),
  ]);

  return {
    site,
    geo: geo.data,
    items: itemsResult.data ?? [],
    zoneRows: (zonesResult.data ?? []) as ZoneRow[],
  };
}

export type SiteDetailData = NonNullable<Awaited<ReturnType<typeof loadSiteDetail>>>;
