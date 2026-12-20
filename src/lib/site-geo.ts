import type { ItemGeometry, PolygonGeometry } from "@/lib/site-model";

// The database returns geometry as GeoJSON with an extra "crs" entry; keep only the shape.
export function cleanPolygon(g: unknown): PolygonGeometry | null {
  const geo = g as { type?: string; coordinates?: unknown } | null;
  return geo?.type === "Polygon" && geo.coordinates ? ({ type: "Polygon", coordinates: geo.coordinates } as PolygonGeometry) : null;
}

export function cleanGeometry(g: unknown): ItemGeometry | null {
  const geo = g as { type?: string; coordinates?: unknown } | null;
  if (!geo?.coordinates) return null;
  if (geo.type === "Point") return { type: "Point", coordinates: geo.coordinates } as ItemGeometry;
  if (geo.type === "Polygon") return { type: "Polygon", coordinates: geo.coordinates } as ItemGeometry;
  return null;
}
