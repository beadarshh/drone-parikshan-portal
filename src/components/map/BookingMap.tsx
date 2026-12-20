"use client";

import { useState } from "react";
import type { FeatureCollection } from "geojson";
import SiteMapDynamic from "./SiteMapDynamic";
import MapFrame, { mapBoxClass } from "./MapFrame";
import { BasemapSwitch, ZoneKey } from "./MapControls";
import type { MapItem } from "./SiteMap";
import type { PolygonGeometry } from "@/lib/site-model";

// Where a booking is: the site, its flying area, what was reserved and the operator's own flying area.
export default function BookingMap({
  boundary,
  area,
  flightArea,
  items,
  zones,
}: {
  boundary: PolygonGeometry | null;
  area: PolygonGeometry | null;
  flightArea: PolygonGeometry | null;
  items: MapItem[];
  zones: FeatureCollection | null;
}) {
  const [basemap, setBasemap] = useState<"street" | "satellite">("satellite");
  return (
    <MapFrame title="Booking map">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <BasemapSwitch value={basemap} onChange={setBasemap} />
        <ZoneKey site flight={Boolean(flightArea)} />
      </div>
      <div className={`h-[28rem] xl:h-[36rem] ${mapBoxClass}`}>
        <SiteMapDynamic boundary={boundary} area={area} flightArea={flightArea} items={items} zones={zones} basemap={basemap} fitStamp={1} />
      </div>
    </MapFrame>
  );
}
