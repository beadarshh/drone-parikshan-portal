import type { FeatureCollection } from "geojson";

export type ZoneRow = {
  id: string;
  name: string;
  zone: string;
  floor_m: number;
  ceiling_m: number;
  geometry: unknown;
};

// Airspace volumes as a GeoJSON collection the map can draw.
export function zonesToCollection(rows: ZoneRow[]): FeatureCollection {
  return {
    type: "FeatureCollection",
    features: rows
      .filter((r) => r.geometry)
      .map((r) => ({
        type: "Feature" as const,
        properties: { id: r.id, name: r.name, zone: r.zone, floor_m: r.floor_m, ceiling_m: r.ceiling_m },
        geometry: r.geometry as GeoJSON.Geometry,
      })),
  };
}
