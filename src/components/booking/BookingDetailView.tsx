import type { ReactNode } from "react";
import BookingMap from "@/components/map/BookingMap";
import Marker from "./Marker";
import { Badge, Panel } from "@/components/dashboard/ui";
import { bookingStatusLabel, formatDateTime, formatMoney, formatRange } from "@/lib/format";
import type { BookingDetailData } from "@/lib/booking-detail";
import { kindInfo } from "@/lib/site-model";
import { categoryLabel, classLabel, subCategoryLabel } from "@/config/drone";
import { zoneInfo, zoneLabel } from "@/config/airspace";

const approvalLabel: Record<string, string> = {
  owner: "Site owner approval",
  item: "Item approval (site owner)",
  airspace_yellow: "Air traffic control permission",
  airspace_red: "Central government and zone owner permission",
};

const statusTone = (s: string) =>
  s === "confirmed" || s === "completed" ? "confirmed" : s === "approved" ? "info" : s === "pending_approval" ? "pending" : "rejected";

// One booking: its details on the left and where it is on the right. The same screen is used by the operator, the
// site owner and the administrator; each passes in the actions that person may take.
export default function BookingDetailView({ data, children }: { data: BookingDetailData; children?: ReactNode }) {
  const { booking, snapshot, site, owner, operatorOrg, claims, itemById, approvals, altitude, zoneRows } = data;
  const drone = snapshot.drone;
  // Bookings made before drones had a category, sub category and class kept the size under "category".
  const sizes = ["nano", "micro", "small", "medium", "large"];
  const oldStyle = drone?.category ? sizes.includes(drone.category) : false;
  const droneLine = [
    !oldStyle && drone?.category ? categoryLabel(drone.category) : null,
    drone?.sub_category ? subCategoryLabel(drone.sub_category) : null,
    (drone?.drone_class ?? (oldStyle ? drone?.category : null)) ? `${classLabel(drone?.drone_class ?? drone?.category)} class` : null,
    drone?.mtow_kg ? `${drone.mtow_kg} kg` : null,
    drone?.range_km ? `range ${drone.range_km} km` : null,
  ]
    .filter(Boolean)
    .join(", ");

  const fact = (label: string, value: ReactNode) => (
    <div>
      <dt className="text-xs uppercase tracking-wide text-muted">{label}</dt>
      <dd className="text-ink">{value || "-"}</dd>
    </div>
  );

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,32rem)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-6">
        <Panel title={`Booking ${booking.reference_no}`} actions={<Badge tone={statusTone(booking.status)}>{bookingStatusLabel[booking.status] ?? booking.status}</Badge>}>
          <dl className="grid gap-4 p-5 text-sm sm:grid-cols-2">
            {fact("Testing site", <span className="font-semibold">{site?.name}</span>)}
            {fact("State", site?.state)}
            {fact("Site owner", owner)}
            {fact("Operator", operatorOrg?.name ?? snapshot.operator)}
            {fact("Filed on", formatDateTime(booking.created_at))}
            <div className="sm:col-span-2">{fact("When", formatRange(booking.period as string))}</div>
            {fact("Highest altitude", altitude ? `${altitude} m` : null)}
            {fact("Flying area", data.flightArea ? "Marked by the operator (purple on the map)" : "The whole flying area of the testing site")}
            <div className="sm:col-span-2">
              {fact(
                "Drone",
                drone?.name ? (
                  <>
                    <span className="font-semibold">{drone.name}</span>
                    <span className="block text-xs text-muted">{droneLine}</span>
                  </>
                ) : null
              )}
            </div>
            {fact("Total", <span className="text-lg font-bold">{formatMoney(booking.total)}</span>)}
            {fact("Payment", booking.payment_status === "paid" ? `Paid on ${formatDateTime(booking.paid_at)}, ref ${booking.payment_ref}` : "Not paid")}
          </dl>
        </Panel>

        <Panel title="What is reserved">
          <ul className="divide-y divide-line">
            {claims.map((c) => {
              const item = itemById.get(c.resource_id);
              const zone = zoneRows.find((z) => z.id === c.resource_id);
              return (
                <li key={c.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                  {c.kind === "airspace" ? (
                    <span aria-hidden="true" className="inline-block h-3.5 w-3.5 shrink-0 rounded-sm border-2 border-white shadow ring-1 ring-black/10" style={{ backgroundColor: zoneInfo[zone?.zone as "red" | "yellow"]?.colour ?? "#16a34a" }} />
                  ) : (
                    <Marker kind={item?.kind ?? "other"} mode={c.kind === "brought_in" ? "brought_in" : undefined} />
                  )}
                  <span className="min-w-0 flex-1 text-ink">
                    <span className="font-semibold">{c.kind === "airspace" ? (zone?.name ?? "Airspace") : (item?.name ?? "Item")}</span>
                    <span className="block text-xs text-muted">
                      {c.kind === "airspace"
                        ? `${zone ? zoneLabel(zone.zone) : "Airspace"}, up to ${altitude ?? "-"} m`
                        : `${kindInfo(item?.kind ?? "other").label}, ${c.kind === "brought_in" ? "you bring it" : "from the testing site"}${c.quantity > 1 ? `, x ${c.quantity}` : ""}`}
                    </span>
                  </span>
                  <span className="text-xs text-muted">{c.status === "released" ? "Released" : c.status === "confirmed" ? "Confirmed" : "Held"}</span>
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel title="Approvals">
          <ul className="divide-y divide-line">
            {approvals.length === 0 && <li className="px-5 py-4 text-sm text-muted">No approvals.</li>}
            {approvals.map((a) => (
              <li key={a.id} className="px-5 py-3 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-semibold text-ink">{approvalLabel[a.kind] ?? a.kind}</p>
                  <Badge tone={a.status === "approved" ? "confirmed" : a.status === "rejected" ? "rejected" : "pending"}>
                    {a.status === "approved" ? "Approved" : a.status === "rejected" ? "Refused" : "Waiting"}
                  </Badge>
                </div>
                {a.note && <p className="mt-1 text-xs text-muted">{a.note}</p>}
              </li>
            ))}
          </ul>
        </Panel>

        {children}
      </div>

      <div className="min-w-0 rounded border border-line bg-surface-raised p-4">
        <BookingMap boundary={data.boundary} area={data.area} flightArea={data.flightArea} items={data.mapItems} zones={data.zonesGeo} />
      </div>
    </div>
  );
}
