import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { bookingStatusLabel, formatDateTime, formatMoney, formatRange } from "@/lib/format";
import { Badge, EmptyRow, Panel, tableClass, tdClass, thClass, LinkRow } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "Bookings" };

type One<T> = T | T[] | null;
type Row = {
  id: string;
  reference_no: string;
  site_id: string;
  period: string;
  status: string;
  total: number;
  payment_status: string;
  payment_ref: string | null;
  created_at: string;
  snapshot: { operator?: string; drone?: { name?: string; mtow_kg?: number } } | null;
  sites: One<{ name: string }>;
};

const first = <T,>(v: One<T>): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

export default async function AdminBookings() {
  await requireUser("admin");
  const supabase = await createClient();
  const { data } = await supabase
    .from("bookings")
    .select("id, reference_no, site_id, period, status, total, payment_status, payment_ref, created_at, snapshot, sites(name)")
    .neq("status", "draft")
    .order("created_at", { ascending: false });
  const rows = (data ?? []) as unknown as Row[];

  return (
    <Panel title={`All bookings (${rows.length})`}>
      <div className="overflow-x-auto">
        <table className={`${tableClass} lg:min-w-[60rem]`}>
          <thead>
            <tr>
              <th className={thClass}>Reference</th>
              <th className={thClass}>Testing site</th>
              <th className={thClass}>Operator and drone</th>
              <th className={thClass}>When</th>
              <th className={thClass}>Status</th>
              <th className={thClass}>Payment</th>
              <th className={thClass}>Total</th>
              <th className={thClass}>Requested</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <EmptyRow colSpan={8}>No bookings have been made yet.</EmptyRow>
            ) : (
              rows.map((b) => (
                <LinkRow key={b.id} href={`/admin/bookings/${b.id}`}>
                  <td className={`${tdClass} font-mono text-xs`}>{b.reference_no}</td>
                  <td className={tdClass}>
                    <Link href={`/admin/sites/${b.site_id}`} className="font-semibold">
                      {first(b.sites)?.name ?? "-"}
                    </Link>
                  </td>
                  <td className={tdClass}>
                    <p>{b.snapshot?.operator ?? "-"}</p>
                    <p className="text-xs text-muted">
                      {b.snapshot?.drone?.name ?? "-"}
                      {b.snapshot?.drone?.mtow_kg ? `, ${b.snapshot.drone.mtow_kg} kg` : ""}
                    </p>
                  </td>
                  <td className={tdClass}>{formatRange(b.period)}</td>
                  <td className={tdClass}>
                    <Badge tone={b.status === "confirmed" || b.status === "completed" ? "confirmed" : b.status === "approved" ? "info" : b.status === "pending_approval" ? "pending" : "rejected"}>
                      {bookingStatusLabel[b.status] ?? b.status}
                    </Badge>
                  </td>
                  <td className={tdClass}>
                    {b.payment_status === "paid" ? "Paid" : "Unpaid"}
                    {b.payment_ref && <p className="font-mono text-xs text-muted">{b.payment_ref}</p>}
                  </td>
                  <td className={tdClass}>{formatMoney(b.total)}</td>
                  <td className={`${tdClass} text-xs`}>{formatDateTime(b.created_at)}</td>
                </LinkRow>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
