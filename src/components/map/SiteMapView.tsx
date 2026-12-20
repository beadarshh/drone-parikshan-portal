"use client";

import { useState } from "react";
import type { FeatureCollection } from "geojson";
import SiteMapDynamic from "./SiteMapDynamic";
import MapFrame, { mapBoxClass } from "./MapFrame";
import { BasemapSwitch, ZoneKey } from "./MapControls";
import type { MapItem } from "./SiteMap";
import type { PolygonGeometry } from "@/lib/site-model";

// One site on a map, read-only: its boundary, flying area, pads and items, with the airspace above it.
export default function SiteMapView({
  boundary,
  area,
  items,
  zones,
}: {
  boundary: PolygonGeometry | null;
  area: PolygonGeometry | null;
  items: MapItem[];
  zones: FeatureCollection | null;
}) {
  const [basemap, setBasemap] = useState<"street" | "satellite">("satellite");
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <MapFrame title="Site map">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <BasemapSwitch value={basemap} onChange={setBasemap} />
        <ZoneKey site />
      </div>
      <div className={`h-[26rem] lg:h-[32rem] ${mapBoxClass}`}>
        <SiteMapDynamic
          boundary={boundary}
          area={area}
          items={items}
          zones={zones}
          basemap={basemap}
          selectedKey={selected}
          onSelect={setSelected}
          fitStamp={1}
        />
      </div>
    </MapFrame>
  );
}
