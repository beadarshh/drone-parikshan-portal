import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { bookingStatusLabel, formatDateTime, formatMoney, formatRange } from "@/lib/format";
import { kindInfo } from "@/lib/site-model";
import { Badge, PageHeader, Panel } from "@/components/dashboard/ui";
import { CancelButton, PermissionForm } from "@/components/booking/BookingActions";

export const metadata: Metadata = { title: "Booking" };

export const approvalLabel: Record<string, string> = {
  owner: "Site owner approval",
  item: "Item approval (site owner)",
  airspace_yellow: "Air traffic control permission",
  airspace_red: "Central government and zone owner permission",
};

type Snapshot = { site?: { name?: string }; drone?: { name?: string; mtow_kg?: number }; operator?: string };

const statusTone = (s: string) =>
  s === "confirmed" || s === "completed" ? "confirmed" : s === "approved" ? "info" : s === "pending_approval" ? "pending" : "rejected";

export default async function BookingDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUser("operator");
  const supabase = await createClient();
  await supabase.rpc("release_expired_holds");

  const { data: booking } = await supabase.from("bookings").select("*").eq("id", id).maybeSingle();
  if (!booking) notFound();

  const [claimsResult, approvalsResult] = await Promise.all([
    supabase.from("claims").select("id, kind, resource_id, period, altitude, quantity, status").eq("booking_id", id),
    supabase.from("approvals").select("id, kind, status, note, decided_at").eq("booking_id", id).order("created_at"),
  ]);
  const claims = claimsResult.data ?? [];
  const approvals = approvalsResult.data ?? [];

  const itemIds = claims.filter((c) => c.kind !== "airspace").map((c) => c.resource_id);
  const zoneIds = claims.filter((c) => c.kind === "airspace").map((c) => c.resource_id);
  const [itemNames, zoneNames] = await Promise.all([
    itemIds.length ? supabase.from("site_items").select("id, name, kind").in("id", itemIds) : Promise.resolve({ data: [] }),
    zoneIds.length ? supabase.from("airspaces").select("id, name, zone").in("id", zoneIds) : Promise.resolve({ data: [] }),
  ]);
  const itemName = new Map((itemNames.data ?? []).map((i) => [i.id, i]));
  const zoneName = new Map((zoneNames.data ?? []).map((z) => [z.id, z]));

  const snapshot = (booking.snapshot ?? {}) as Snapshot;
  const live = ["pending_approval", "approved", "confirmed"].includes(booking.status);

  return (
    <>
      <PageHeader
        description={`Reference ${booking.reference_no}`}
        actions={
          <Link href="/app/bookings" className="text-sm font-semibold">
            All bookings
          </Link>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          <Panel title="Summary" actions={<Badge tone={statusTone(booking.status)}>{bookingStatusLabel[booking.status] ?? booking.status}</Badge>}>
            <dl className="grid gap-4 p-5 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted">Site</dt>
                <dd className="font-semibold text-ink">{snapshot.site?.name ?? "-"}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted">Drone</dt>
                <dd className="text-ink">
                  {snapshot.drone?.name ?? "-"}
                  {snapshot.drone?.mtow_kg ? ` (${snapshot.drone.mtow_kg} kg)` : ""}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs uppercase tracking-wide text-muted">When</dt>
                <dd className="text-ink">{formatRange(booking.period as string)}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted">Total</dt>
                <dd className="text-lg font-bold text-ink">{formatMoney(booking.total)}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted">Payment</dt>
                <dd className="text-ink">
                  {booking.payment_status === "paid" ? `Paid on ${formatDateTime(booking.paid_at)} (${booking.payment_ref})` : "Not paid"}
                </dd>
              </div>
            </dl>
          </Panel>

          <Panel title="What is reserved">
            <ul className="divide-y divide-line">
              {claims.map((c) => {
                const zone = zoneName.get(c.resource_id);
                const item = itemName.get(c.resource_id);
                return (
                  <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
                    <span className="text-ink">
                      {c.kind === "airspace" ? (
                        <>
                          <span className="font-semibold">{zone?.name ?? "Airspace"}</span> <span className="text-muted">({zone?.zone} zone, up to {String(c.altitude).replace(/^\[0,(\d+)\)$/, "$1")} m)</span>
                        </>
                      ) : (
                        <>
                          <span className="font-semibold">{item?.name ?? "Item"}</span>{" "}
                          <span className="text-muted">
                            ({c.kind === "pad" ? kindInfo(item?.kind ?? "pad").label : c.kind === "brought_in" ? "you bring" : "from the site"}
                            {c.quantity > 1 ? `, × ${c.quantity}` : ""})
                          </span>
                        </>
                      )}
                    </span>
                    <span className="text-xs text-muted">{c.status === "released" ? "Released" : c.status === "confirmed" ? "Confirmed" : "Held"}</span>
                  </li>
                );
              })}
            </ul>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Approvals">
            <ul className="divide-y divide-line">
              {approvals.map((a) => (
                <li key={a.id} className="px-5 py-4 text-sm">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-semibold text-ink">{approvalLabel[a.kind] ?? a.kind}</p>
                    <Badge tone={a.status === "approved" ? "confirmed" : a.status === "rejected" ? "rejected" : "pending"}>
                      {a.status === "approved" ? "Approved" : a.status === "rejected" ? "Refused" : "Waiting"}
                    </Badge>
                  </div>
                  {a.note && <p className="mt-1 text-xs text-muted">{a.kind.startsWith("airspace_") ? "Reference" : "Note"}: {a.note}</p>}
                  {a.status === "pending" && a.kind.startsWith("airspace_") && booking.status === "pending_approval" && (
                    <PermissionForm bookingId={booking.id} approvalId={a.id} label={approvalLabel[a.kind]} />
                  )}
                  {a.status === "pending" && !a.kind.startsWith("airspace_") && <p className="mt-1 text-xs text-muted">Waiting for the site owner.</p>}
                </li>
              ))}
              {approvals.length === 0 && <li className="px-5 py-4 text-sm text-muted">No approvals.</li>}
            </ul>
          </Panel>

          <Panel title="Next step">
            <div className="space-y-4 p-5 text-sm">
              {booking.status === "pending_approval" && (
                <p className="text-ink">
                  Waiting for the site owner to decide. The hold ends on {formatDateTime(booking.hold_expires_at)}.
                </p>
              )}
              {booking.status === "confirmed" && <p className="text-ink">Your booking is confirmed. The pads, airspace and items are reserved for you.</p>}
              {booking.status === "rejected" && <p className="text-ink">The request was refused and everything you held has been released.</p>}
              {booking.status === "expired" && <p className="text-ink">The approval time ran out and everything you held has been released.</p>}
              {booking.status === "cancelled" && <p className="text-ink">This booking was cancelled.</p>}
              {live && <CancelButton bookingId={booking.id} />}
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
