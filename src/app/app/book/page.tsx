import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { cleanGeometry, cleanPolygon } from "@/lib/site-geo";
import { zonesToCollection, type ZoneRow } from "@/lib/airspace";
import { droneFit, limitsSummary, type SiteLimits } from "@/lib/fit";
import { PageHeader, Panel } from "@/components/dashboard/ui";
import BookingWizard, { type WizardData } from "@/components/booking/BookingWizard";
import type { ItemRules } from "@/lib/site-model";

export const metadata: Metadata = { title: "Book a Testing Site" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function BookPage({ searchParams }: { searchParams: SearchParams }) {
  await requireUser("operator");
  const sp = await searchParams;
  const slug = String(Array.isArray(sp.site) ? sp.site[0] : (sp.site ?? ""));
  const supabase = await createClient();

  if (!slug) return <SiteChooser />;

  const { data: site } = await supabase
    .from("live_sites")
    .select("id, slug, name, state, limits, hours, owner_name, kinds")
    .eq("slug", slug)
    .maybeSingle();
  if (!site) {
    return (
      <>
        <Panel title="Testing site not found">
          <p className="p-5 text-sm text-ink">
            That testing site is not available for booking. <Link href="/app/sites">Find another testing site</Link>.
          </p>
        </Panel>
      </>
    );
  }

  const [geo, itemsResult, zonesResult, dronesResult] = await Promise.all([
    supabase.from("sites").select("boundary, operating_area").eq("id", site.id).single(),
    supabase.from("site_items").select("id, kind, mode, name, geometry, stock, unit, price, rules").eq("site_id", site.id).order("created_at").order("name"),
    supabase.rpc("site_airspaces", { p_site: site.id }),
    supabase.from("drones").select("id, name, category, sub_category, drone_class, mtow_kg, range_km").order("name"),
  ]);

  const rows = itemsResult.data ?? [];
  const zoneRows = (zonesResult.data ?? []) as ZoneRow[];
  await io();
  const now = new Date();
  // Tomorrow in India time, as YYYY-MM-DD.
  const tomorrow = new Date(now.getTime() + 24 * 3600 * 1000 + 5.5 * 3600 * 1000).toISOString().slice(0, 10);

  const data: WizardData = {
    site: {
      id: site.id,
      slug: site.slug,
      name: site.name,
      state: site.state,
      ownerName: site.owner_name,
      hours: site.hours ?? {},
      limits: (site.limits ?? {}) as SiteLimits,
    },
    drones: (dronesResult.data ?? []).map((d) => ({ ...d, mtow_kg: Number(d.mtow_kg), range_km: Number(d.range_km) })),
    pads: rows
      .filter((r) => r.kind === "pad" || r.kind === "runway")
      .map((r) => ({ id: r.id, name: r.name, kind: r.kind, price: Number(r.price), unit: r.unit })),
    items: rows
      .filter((r) => r.mode === "provided" && r.kind !== "pad" && r.kind !== "runway")
      .map((r) => ({ id: r.id, name: r.name, kind: r.kind, stock: r.stock, price: Number(r.price), unit: r.unit, rules: (r.rules ?? {}) as ItemRules })),
    broughtIn: rows
      .filter((r) => r.mode === "brought_in")
      .map((r) => ({ id: r.id, name: r.name, kind: r.kind, rules: (r.rules ?? {}) as ItemRules, geometry: cleanPolygon(r.geometry) })),
    zones: zoneRows.map((z) => ({ id: z.id, name: z.name, zone: z.zone })),
    zonesGeo: zonesToCollection(zoneRows),
    boundary: cleanPolygon(geo.data?.boundary),
    area: cleanPolygon(geo.data?.operating_area),
    mapItems: rows.map((r) => ({ key: r.id, kind: r.kind, mode: r.mode, name: r.name, geometry: cleanGeometry(r.geometry), bad: false })),
    kinds: (site.kinds ?? []) as string[],
    minDate: tomorrow,
    nowIso: now.toISOString(),
  };

  return (
    <>
      <PageHeader
        description={site.name}
        actions={
          <Link href={`/app/sites/${site.slug}`} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold">
            View the testing site page
          </Link>
        }
      />
      <BookingWizard data={data} />
    </>
  );
}

async function SiteChooser() {
  const supabase = await createClient();
  const [{ data: sites }, { data: drones }] = await Promise.all([
    supabase.from("live_sites").select("slug, name, state, limits, owner_name, kinds").order("name"),
    supabase.from("drones").select("id, category, sub_category, drone_class, mtow_kg, range_km"),
  ]);

  return (
    <>
      <p className="mb-6 max-w-3xl text-sm text-muted">Choose the testing site you want to book. You can also search by place or by what a testing site offers on the Find Testing Sites page.</p>
      <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {(sites ?? []).map((s) => {
          const fitting = (drones ?? []).filter((d) => droneFit({ ...d, mtow_kg: Number(d.mtow_kg), range_km: Number(d.range_km) }, s.limits, s.kinds).fits).length;
          return (
            <li key={s.slug} className="flex flex-col rounded border border-line bg-surface-raised p-5">
              <h2 className="text-base font-bold text-ink">{s.name}</h2>
              <p className="text-xs text-muted">
                {s.state ?? "India"}, {s.owner_name}
              </p>
              <p className="mt-2 text-xs text-muted">{limitsSummary(s.limits)}</p>
              <p className="mt-2 text-xs font-semibold text-ink">
                {(drones ?? []).length === 0 ? "Add a drone to check the fit." : `Fits ${fitting} of your ${(drones ?? []).length} drone${(drones ?? []).length === 1 ? "" : "s"}.`}
              </p>
              <Link
                href={`/app/book?site=${s.slug}`}
                className="mt-4 inline-block self-start rounded bg-t23-blue px-4 py-2 text-sm font-semibold text-white no-underline hover:bg-t23-blue-dark"
              >
                Book this testing site
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
