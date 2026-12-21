import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { bookingStatusLabel, formatDateTime, formatMoney, formatRange } from "@/lib/format";
import { Badge, EmptyRow, LinkRow, Panel, tableClass, tdClass, thClass } from "@/components/dashboard/ui";
import RequestActions from "@/components/owner/RequestActions";

export const metadata: Metadata = { title: "Bookings" };

const kindLabel: Record<string, string> = {
  owner: "Booking approval",
  item: "Item approval",
};

type One<T> = T | T[] | null;
type RequestRow = {
  id: string;
  kind: string;
  created_at: string;
  bookings: {
    id: string;
    reference_no: string;
    period: string;
    total: number;
    snapshot: { operator?: string; drone?: { name?: string; mtow_kg?: number } } | null;
    sites: One<{ name: string }>;
  } | null;
};

const first = <T,>(v: One<T>): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

export default async function OwnerRequests() {
  const user = await requireUser("owner");
  const supabase = await createClient();
  await supabase.rpc("release_expired_holds");

  const [pendingResult, allResult] = await Promise.all([
    supabase
      .from("approvals")
      .select("id, kind, created_at, bookings(id, reference_no, period, total, snapshot, sites(name))")
      .eq("status", "pending")
      .eq("party_org_id", user.orgId ?? "")
      .order("created_at"),
    supabase
      .from("bookings")
      .select("id, reference_no, period, status, total, payment_status, created_at, snapshot, sites(name)")
      .neq("status", "draft")
      .order("created_at", { ascending: false }),
  ]);
  const allRows = (allResult.data ?? []) as unknown as {
    id: string;
    reference_no: string;
    period: string;
    status: string;
    total: number;
    payment_status: string;
    created_at: string;
    snapshot: { operator?: string; drone?: { name?: string } } | null;
    sites: One<{ name: string }>;
  }[];
  // A booking that is still waiting for the owner is shown above, not in this list.
  const all = allRows.filter((b) => b.status !== "pending_approval");

  // What each booking is still waiting for, from its pending approvals.
  const { data: approvalData } = all.length
    ? await supabase.from("approvals").select("booking_id, kind, status").in("booking_id", all.map((b) => b.id))
    : { data: [] };
  const waitingOn = new Map<string, string[]>();
  for (const a of (approvalData ?? []) as { booking_id: string; kind: string; status: string }[]) {
    if (a.status !== "pending") continue;
    const text =
      a.kind === "owner" || a.kind === "item"
        ? "your decision"
        : a.kind === "airspace_yellow"
          ? "the operator's air traffic control permission"
          : "the operator's central government permission";
    waitingOn.set(a.booking_id, [...new Set([...(waitingOn.get(a.booking_id) ?? []), text])]);
  }
  const statusFor = (b: { id: string; status: string }): { label: string; detail?: string; tone: "confirmed" | "info" | "pending" | "rejected" } => {
    if (b.status === "pending_approval") {
      const list = waitingOn.get(b.id) ?? [];
      return { label: "Pending approval", detail: list.length ? `Waiting for ${list.join(" and ")}` : undefined, tone: "pending" };
    }
    const tone = b.status === "confirmed" || b.status === "completed" ? "confirmed" : "rejected";
    return { label: bookingStatusLabel[b.status] ?? b.status, tone };
  };
  const rows = (pendingResult.data ?? []) as unknown as RequestRow[];

  return (
    <>
      <Panel title={`Waiting for your decision (${rows.length})`}>
        {rows.length === 0 ? (
          <p className="p-5 text-sm text-muted">No requests are waiting. Booking requests for your live testing sites will appear here.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className={`${tableClass} lg:min-w-[56rem]`}>
              <thead>
                <tr>
                  <th className={thClass}>Reference</th>
                  <th className={thClass}>Testing site</th>
                  <th className={thClass}>Operator and drone</th>
                  <th className={thClass}>When</th>
                  <th className={thClass}>Total</th>
                  <th className={thClass}>Filed on</th>
                  <th className={thClass}>Decision</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const b = r.bookings;
                  return (
                    <LinkRow key={r.id} href={`/owner/bookings/${b?.id}`}>
                      <td className={`${tdClass} align-top font-mono text-xs`}>{b?.reference_no}</td>
                      <td className={`${tdClass} align-top`}>
                        <p className="font-semibold">{first(b?.sites ?? null)?.name ?? "-"}</p>
                        <p className="text-xs text-muted">{kindLabel[r.kind] ?? r.kind}</p>
                      </td>
                      <td className={`${tdClass} align-top`}>
                        <p>{b?.snapshot?.operator ?? "An operator"}</p>
                        <p className="text-xs text-muted">
                          {b?.snapshot?.drone?.name ?? "-"}
                          {b?.snapshot?.drone?.mtow_kg ? `, ${b.snapshot.drone.mtow_kg} kg` : ""}
                        </p>
                      </td>
                      <td className={`${tdClass} align-top`}>{formatRange(b?.period)}</td>
                      <td className={`${tdClass} align-top`}>{formatMoney(b?.total)}</td>
                      <td className={`${tdClass} align-top`}>{formatDateTime(r.created_at)}</td>
                      <td className={`${tdClass} align-top`}>
                        <RequestActions approvalId={r.id} />
                      </td>
                    </LinkRow>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <div className="mt-6">
        <Panel title={`All bookings (${all.length})`}>
          <div className="overflow-x-auto">
            <table className={`${tableClass} lg:min-w-[56rem]`}>
              <thead>
                <tr>
                  <th className={thClass}>Reference</th>
                  <th className={thClass}>Testing site</th>
                  <th className={thClass}>Operator and drone</th>
                  <th className={thClass}>When</th>
                  <th className={thClass}>Filed on</th>
                  <th className={thClass}>Status</th>
                  <th className={thClass}>Payment</th>
                  <th className={thClass}>Total</th>
                </tr>
              </thead>
              <tbody>
                {all.length === 0 ? (
                  <EmptyRow colSpan={8}>No bookings yet. Requests for your live testing sites will appear here.</EmptyRow>
                ) : (
                  all.map((b) => (
                    <LinkRow key={b.id} href={`/owner/bookings/${b.id}`}>
                      <td className={`${tdClass} font-mono text-xs`}>{b.reference_no}</td>
                      <td className={`${tdClass} font-semibold`}>{first(b.sites)?.name ?? "-"}</td>
                      <td className={tdClass}>
                        <p>{b.snapshot?.operator ?? "-"}</p>
                        <p className="text-xs text-muted">{b.snapshot?.drone?.name ?? "-"}</p>
                      </td>
                      <td className={tdClass}>{formatRange(b.period)}</td>
                      <td className={`${tdClass} text-xs`}>{formatDateTime(b.created_at)}</td>
                      <td className={tdClass}>
                        <Badge tone={statusFor(b).tone}>{statusFor(b).label}</Badge>
                        {statusFor(b).detail && <p className="mt-1 text-xs text-muted">{statusFor(b).detail}</p>}
                      </td>
                      <td className={tdClass}>{b.payment_status === "paid" ? "Paid" : "Unpaid"}</td>
                      <td className={tdClass}>{formatMoney(b.total)}</td>
                    </LinkRow>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </>
  );
}
