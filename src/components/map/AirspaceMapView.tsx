"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { FeatureCollection } from "geojson";
import SiteMapDynamic from "./SiteMapDynamic";
import MapFrame, { mapBoxClass } from "./MapFrame";
import { BasemapSwitch, ZoneKey } from "./MapControls";
import type { MapPoint } from "./SiteMap";

// All airspace volumes on a map of India, with the live sites as dots.
export default function AirspaceMapView({ points }: { points: MapPoint[] }) {
  const router = useRouter();
  const [basemap, setBasemap] = useState<"street" | "satellite">("street");
  const [zones, setZones] = useState<FeatureCollection | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/airspace")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("failed"))))
      .then((data: FeatureCollection) => {
        if (!cancelled) setZones(data);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <MapFrame title="Airspace map">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <BasemapSwitch value={basemap} onChange={setBasemap} />
        <ZoneKey />
      </div>
      <div className={`h-[34rem] ${mapBoxClass}`}>
        <SiteMapDynamic
          boundary={null}
          area={null}
          items={[]}
          zones={zones}
          basemap={basemap}
          points={points}
          onPointClick={(slug) => router.push(`/sites/${slug}`)}
          fitStamp={1}
        />
      </div>
      <p className="mt-2 text-xs text-muted" role="status">
        {error
          ? "The airspace zones could not be loaded. Please refresh the page."
          : zones
            ? `${zones.features.length} airspace zones loaded. Zoom in to an airport to see its red and yellow zones. The blue dots are live testing sites.`
            : "Loading the airspace zones..."}
      </p>
    </MapFrame>
  );
}
