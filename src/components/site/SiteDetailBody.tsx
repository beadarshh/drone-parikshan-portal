import type { ReactNode } from "react";
import SiteMapView from "@/components/map/SiteMapView";
import { cleanGeometry, cleanPolygon } from "@/lib/site-geo";
import { zonesToCollection } from "@/lib/airspace";
import { limitsSummary, type SiteLimits } from "@/lib/fit";
import { formatMoney } from "@/lib/format";
import type { SiteDetailData } from "@/lib/site-detail";
import { cleanAddress, formatAddress, hoursSummary, kindInfo, type Hours } from "@/lib/site-model";
import ItemMarker from "./ItemMarker";
import { zoneInfo, zoneLabel, zonePermission } from "@/config/airspace";

// A site's map, items, rules and airspace. The caller supplies the booking button.
type ItemRow = SiteDetailData["items"][number];
const availability = (i: ItemRow) =>
  `${i.kind === "pad" || i.kind === "runway" ? "Bookable by time" : `${i.stock} in stock`}${i.rules?.lead_time_h ? `, ${i.rules.lead_time_h} h notice` : ""}${i.rules?.approval === "required" ? ", owner approval" : ""}`;

export default function SiteDetailBody({ data, action }: { data: SiteDetailData; action: ReactNode }) {
  const { site, geo, items, zoneRows } = data;
  const limits = site.limits as SiteLimits | null;
  const hours = (site.hours ?? {}) as Partial<Hours>;
  const addr = cleanAddress(site.address);
  const address = addr.line1 || addr.line2 || addr.city || addr.pincode ? formatAddress(addr, site.state) : "";

  const mapItems = items.map((i) => ({
    key: i.id,
    kind: i.kind,
    mode: i.mode,
    name: i.name,
    geometry: cleanGeometry(i.geometry),
    bad: false,
  }));
  const provided = items.filter((i) => i.mode === "provided");
  const broughtIn = items.filter((i) => i.mode === "brought_in");

  return (
    <div className="grid gap-8 xl:grid-cols-[1fr_22rem]">
      <div className="min-w-0 space-y-8">
        <SiteMapView
          boundary={cleanPolygon(geo?.boundary)}
          area={cleanPolygon(geo?.operating_area)}
          items={mapItems}
          zones={zonesToCollection(zoneRows)}
        />

        <section aria-labelledby="items-heading">
          <h2 id="items-heading" className="text-lg font-bold text-ink">
            Pads, items and services
          </h2>
          <div className="mt-3 overflow-x-auto rounded border border-line">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-surface-alt text-xs uppercase tracking-wide text-muted">
                  <th className="px-3 py-2 sm:px-4">Name</th>
                  <th className="hidden px-4 py-2 sm:table-cell">Type</th>
                  <th className="hidden px-4 py-2 sm:table-cell">Available</th>
                  <th className="px-3 py-2 sm:px-4">Price</th>
                </tr>
              </thead>
              <tbody>
                {provided.map((i) => (
                  <tr key={i.id} className="border-t border-line">
                    <td className="px-3 py-2 font-semibold text-ink sm:px-4">
                      <span className="inline-flex items-center gap-2">
                        <ItemMarker kind={i.kind} mode={i.mode} />
                        {i.name}
                      </span>
                      {/* On a phone the type and availability sit under the name, so the price keeps its room. */}
                      <span className="ml-[1.375rem] block text-xs font-normal text-muted sm:hidden">
                        {kindInfo(i.kind).label}, {availability(i)}
                      </span>
                    </td>
                    <td className="hidden px-4 py-2 text-ink sm:table-cell">{kindInfo(i.kind).label}</td>
                    <td className="hidden px-4 py-2 text-ink sm:table-cell">{availability(i)}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-ink sm:px-4">{i.price > 0 ? `${formatMoney(i.price)}${i.unit ? ` per ${i.unit}` : ""}` : "Free"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {broughtIn.length > 0 && (
            <>
              <h3 className="mt-5 text-sm font-bold text-ink">You may bring</h3>
              <ul className="mt-2 space-y-1 text-sm text-ink">
                {broughtIn.map((i) => (
                  <li key={i.id} className="flex items-center gap-2">
                    <ItemMarker kind={i.kind} mode={i.mode} />
                    <span>
                    {kindInfo(i.kind).label}, in the marked zone
                    {i.rules?.max_quantity ? `, up to ${i.rules.max_quantity}` : ""}
                    {i.rules?.max_kva ? `, up to ${i.rules.max_kva} kVA` : ""}
                    {i.rules?.approval === "required" ? " (owner approval needed)" : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      <aside className="space-y-6">
        {action}

        <section className="rounded border border-line bg-surface-raised p-5 text-sm">
          <h2 className="text-base font-bold text-ink">About the testing site</h2>
          <dl className="mt-3 space-y-2 text-ink">
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Owner</dt>
              <dd>{site.owner_name}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">{address ? "Address" : "State"}</dt>
              <dd>{address || (site.state ?? "-")}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Open</dt>
              <dd>{hoursSummary(hours)}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Accepts</dt>
              <dd>{limitsSummary(limits) || "-"}</dd>
            </div>
            {limits?.categories && (
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted">Drone categories</dt>
                <dd className="capitalize">{limits.categories.join(", ")}</dd>
              </div>
            )}
          </dl>
        </section>

        <section className="rounded border border-line bg-surface-raised p-5 text-sm">
          <h2 className="text-base font-bold text-ink">Airspace over the testing site</h2>
          {zoneRows.length === 0 ? (
            <p className="mt-2 text-muted">
              {zoneInfo.green.label}: {zoneInfo.green.permission}
            </p>
          ) : (
            <ul className="mt-3 space-y-3">
              {zoneRows.map((z) => (
                <li key={z.id} className="border-l-4 pl-3" style={{ borderColor: zoneInfo[z.zone as "red" | "yellow"]?.colour }}>
                  <p className="font-semibold text-ink">{z.name}</p>
                  <p className="text-xs text-muted">
                    {zoneLabel(z.zone)}: {zonePermission(z.zone)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </aside>
    </div>
  );
}
