import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { bookingStatusLabel, formatDateTime, formatMoney, formatRange } from "@/lib/format";
import { Badge, EmptyRow, Panel, buttonClass, tableClass, tdClass, thClass, LinkRow } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "My Bookings" };

export default async function OperatorBookings() {
  await requireUser("operator");
  const supabase = await createClient();
  const { data } = await supabase
    .from("bookings")
    .select("id, reference_no, period, status, total, payment_status, created_at, sites(name)")
    .order("created_at", { ascending: false });
  const rows = data ?? [];

  return (
    <>
      <Panel
        title={`All bookings (${rows.length})`}
        actions={
          <Link href="/app/sites" className={buttonClass}>
            Find a testing site
          </Link>
        }
      >
        <div className="overflow-x-auto">
          <table className={tableClass}>
            <thead>
              <tr>
                <th className={thClass}>Reference</th>
                <th className={thClass}>Testing site</th>
                <th className={thClass}>When</th>
                <th className={thClass}>Filed on</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>Payment</th>
                <th className={thClass}>Total</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <EmptyRow colSpan={7}>You have not made any booking requests yet.</EmptyRow>
              ) : (
                rows.map((b) => (
                  <LinkRow key={b.id} href={`/app/bookings/${b.id}`}>
                    <td className={`${tdClass} font-mono text-xs`}>
                      <Link href={`/app/bookings/${b.id}`}>{b.reference_no}</Link>
                    </td>
                    <td className={tdClass}>{(Array.isArray(b.sites) ? b.sites[0] : b.sites)?.name ?? "-"}</td>
                    <td className={tdClass}>{formatRange(b.period as string)}</td>
                    <td className={`${tdClass} text-xs`}>{formatDateTime(b.created_at)}</td>
                    <td className={tdClass}>
                      <Badge tone={b.status === "confirmed" ? "confirmed" : b.status === "rejected" ? "rejected" : "pending"}>
                        {bookingStatusLabel[b.status] ?? b.status}
                      </Badge>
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
    </>
  );
}
