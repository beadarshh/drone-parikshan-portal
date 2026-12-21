import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import SiteEditor, { type EditorSite } from "@/components/owner/SiteEditor";
import {
  DEFAULT_HOURS,
  DEFAULT_LIMITS,
  cleanAddress,
  newKey,
  type EditorItem,
  type ItemGeometry,
  type ItemKind,
  type PolygonGeometry,
} from "@/lib/site-model";

export const metadata: Metadata = { title: "Edit Testing Site" };

// The database returns geometry as GeoJSON with an extra "crs" entry; keep only the shape.
function cleanPolygon(g: unknown): PolygonGeometry | null {
  const geo = g as { type?: string; coordinates?: unknown } | null;
  return geo?.type === "Polygon" && geo.coordinates ? ({ type: "Polygon", coordinates: geo.coordinates } as PolygonGeometry) : null;
}
function cleanGeometry(g: unknown): ItemGeometry | null {
  const geo = g as { type?: string; coordinates?: unknown } | null;
  if (!geo?.coordinates) return null;
  if (geo.type === "Point") return { type: "Point", coordinates: geo.coordinates } as ItemGeometry;
  if (geo.type === "Polygon") return { type: "Polygon", coordinates: geo.coordinates } as ItemGeometry;
  return null;
}

export default async function EditSitePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser("owner");
  const supabase = await createClient();

  const { data: site } = await supabase
    .from("sites")
    .select("id, slug, name, state, address, description, status, website_live, hours, limits, boundary, operating_area")
    .eq("id", id)
    .eq("org_id", user.orgId ?? "")
    .maybeSingle();
  if (!site) notFound();

  const { data: rows } = await supabase
    .from("site_items")
    .select("id, kind, mode, name, geometry, stock, unit, price, rules")
    .eq("site_id", id)
    .order("created_at")
    .order("name");

  const items: EditorItem[] = (rows ?? []).map((r) => ({
    key: newKey(),
    id: r.id,
    kind: r.kind as ItemKind,
    mode: r.mode,
    name: r.name,
    geometry: cleanGeometry(r.geometry),
    stock: r.stock ?? 0,
    unit: r.unit ?? "",
    price: Number(r.price ?? 0),
    rules: r.rules ?? {},
  }));

  const editorSite: EditorSite = {
    id: site.id,
    slug: site.slug,
    status: site.status,
    websiteLive: site.website_live,
    details: {
      name: site.name,
      state: site.state ?? "",
      address: cleanAddress(site.address),
      description: site.description ?? "",
      hours: { ...DEFAULT_HOURS, ...(site.hours ?? {}) },
      limits: { ...DEFAULT_LIMITS, ...(site.limits ?? {}) },
    },
    boundary: cleanPolygon(site.boundary),
    area: cleanPolygon(site.operating_area),
    items,
  };

  return (
    <>
      <SiteEditor site={editorSite} />
    </>
  );
}
