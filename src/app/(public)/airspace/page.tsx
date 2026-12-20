import { Suspense } from "react";
import type { Metadata } from "next";
import InnerPage from "@/components/shell/InnerPage";
import AirspaceMapView from "@/components/map/AirspaceMapView";
import { createClient } from "@/lib/supabase/server";
import { zoneInfo } from "@/config/airspace";

export const metadata: Metadata = { title: "Airspace Map" };

export default function AirspacePage() {
  return (
    <InnerPage
      title="Airspace Map"
      intro="Red and yellow zones around airports, and the permission each one needs. A booking includes every zone your flying area touches."
    >
      <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <Suspense fallback={<div className="h-[34rem] rounded bg-surface-alt" />}>
          <SitesOnMap />
        </Suspense>
        <aside className="space-y-4 text-sm">
          {(["red", "yellow", "green"] as const).map((z) => (
            <div key={z} className="rounded border border-line bg-surface-raised p-4" style={{ borderLeft: `6px solid ${zoneInfo[z].colour}` }}>
              <h2 className="text-base font-bold text-ink">{zoneInfo[z].label}</h2>
              <p className="mt-1 text-muted">{zoneInfo[z].permission}</p>
            </div>
          ))}
          <p className="text-xs text-muted">
            Zones around airports are drawn as circles around the airport. A booking over a yellow or red zone adds a
            permission step before it can be confirmed.
          </p>
        </aside>
      </div>
    </InnerPage>
  );
}

async function SitesOnMap() {
  const supabase = await createClient();
  const { data } = await supabase.from("live_sites").select("slug, name, centre");
  const points = (data ?? [])
    .filter((s) => (s.centre as { coordinates?: number[] } | null)?.coordinates)
    .map((s) => {
      const c = (s.centre as { coordinates: [number, number] }).coordinates;
      return { id: s.slug as string, name: s.name as string, lng: c[0], lat: c[1] };
    });
  return <AirspaceMapView points={points} />;
}
