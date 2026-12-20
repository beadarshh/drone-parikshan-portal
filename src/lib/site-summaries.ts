import { createClient } from "@/lib/supabase/server";
import type { SiteLimits } from "@/lib/fit";
import type { Hours } from "@/lib/site-model";
import type { SiteSummary } from "@/components/sites/types";

type Row = {
  id: string;
  slug: string;
  name: string;
  state: string | null;
  description: string | null;
  limits: SiteLimits | null;
  hours: Partial<Hours> | null;
  owner_name: string;
  kinds: string[];
  pad_count: number;
  centre: { coordinates?: [number, number] } | null;
};

type ItemRow = { site_id: string; kind: string; mode: string; price: number; stock: number };

// Every live site with what the Find Testing Sites screens show: its centre on the map, lowest pad price and items.
export async function loadSiteSummaries(): Promise<SiteSummary[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("live_sites")
    .select("id, slug, name, state, description, limits, hours, owner_name, kinds, pad_count, centre")
    .order("name");
  const rows = (data ?? []) as Row[];
  if (rows.length === 0) return [];

  const { data: itemData } = await supabase
    .from("site_items")
    .select("site_id, kind, mode, price, stock")
    .in(
      "site_id",
      rows.map((r) => r.id)
    );
  const bySite = new Map<string, ItemRow[]>();
  for (const i of (itemData ?? []) as ItemRow[]) bySite.set(i.site_id, [...(bySite.get(i.site_id) ?? []), i]);

  return rows.map((r) => {
    const items = bySite.get(r.id) ?? [];
    const pads = items.filter((i) => i.kind === "pad" || i.kind === "runway");
    const extras = new Map<string, number>();
    for (const i of items.filter((x) => x.mode === "provided" && x.kind !== "pad" && x.kind !== "runway")) {
      extras.set(i.kind, (extras.get(i.kind) ?? 0) + i.stock);
    }
    return {
      id: r.id,
      slug: r.slug,
      name: r.name,
      state: r.state,
      description: r.description,
      ownerName: r.owner_name,
      kinds: r.kinds,
      padCount: r.pad_count,
      limits: r.limits,
      hours: r.hours,
      lng: r.centre?.coordinates?.[0] ?? null,
      lat: r.centre?.coordinates?.[1] ?? null,
      lowestPrice: pads.length ? Math.min(...pads.map((p) => Number(p.price))) : null,
      extras: [...extras],
      brought: [...new Set(items.filter((x) => x.mode === "brought_in").map((x) => x.kind))],
    };
  });
}
