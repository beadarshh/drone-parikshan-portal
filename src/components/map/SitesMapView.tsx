"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import SiteMapDynamic from "./SiteMapDynamic";
import MapFrame, { mapBoxClass } from "./MapFrame";
import { BasemapSwitch } from "./MapControls";
import type { MapPoint } from "./SiteMap";

// Every matching site as a dot on the map of India. Clicking a dot opens the site. When the map is expanded,
// the filters (the panel) sit beside it.
export default function SitesMapView({ points, panel, hrefBase = "/sites", hrefFor, newTab = false }: { points: MapPoint[]; panel?: ReactNode; hrefBase?: string; hrefFor?: (id: string) => string; newTab?: boolean }) {
  const router = useRouter();
  const [basemap, setBasemap] = useState<"street" | "satellite">("street");

  return (
    <MapFrame title="Find sites on the map" panel={panel}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <BasemapSwitch value={basemap} onChange={setBasemap} />
        <p className="text-xs text-muted">Click a dot to open the testing site.</p>
      </div>
      <div className={`h-[26rem] ${mapBoxClass}`}>
        <SiteMapDynamic
          boundary={null}
          area={null}
          items={[]}
          basemap={basemap}
          points={points}
          onPointClick={(slug) => {
            const href = hrefFor ? hrefFor(slug) : `${hrefBase}/${slug}`;
            if (newTab) window.open(href, "_blank", "noopener,noreferrer");
            else router.push(href);
          }}
          fitStamp={1}
        />
      </div>
    </MapFrame>
  );
}
