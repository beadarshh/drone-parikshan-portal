import type { Metadata } from "next";
import Link from "next/link";
import { FaCheckCircle, FaClipboardList, FaHourglassHalf, FaPlane } from "react-icons/fa";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { bookingStatusLabel, formatDateTime, formatMoney, formatRange } from "@/lib/format";
import { Badge, EmptyRow, Panel, PageHeader, StatCard, buttonClass, tableClass, tdClass, thClass, LinkRow } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "Operator Dashboard" };

const count = async (promise: PromiseLike<{ count: number | null }>) => (await promise).count ?? 0;

export default async function OperatorDashboard() {
  const user = await requireUser("operator");
  const supabase = await createClient();

  const [total, pending, confirmed, drones, recent] = await Promise.all([
    count(supabase.from("bookings").select("id", { count: "exact", head: true })),
    count(supabase.from("bookings").select("id", { count: "exact", head: true }).in("status", ["pending_approval", "approved"])),
    count(supabase.from("bookings").select("id", { count: "exact", head: true }).eq("status", "confirmed")),
    count(supabase.from("drones").select("id", { count: "exact", head: true })),
    supabase
      .from("bookings")
      .select("id, reference_no, period, status, total, created_at, sites(name)")
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const rows = recent.data ?? [];

  return (
    <>
      <PageHeader
        description={`Welcome, ${user.name.split(" ")[0]}`}
        actions={
          <>
            <Link href="/app/sites" className={buttonClass}>
              Find a testing site
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total bookings" value={total} icon={<FaClipboardList />} tone="blue" />
        <StatCard label="Pending approval" value={pending} icon={<FaHourglassHalf />} tone="amber" />
        <StatCard label="Confirmed" value={confirmed} icon={<FaCheckCircle />} tone="green" />
        <StatCard label="My drones" value={drones} icon={<FaPlane />} tone="violet" />
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Panel title="Recent bookings" actions={<Link href="/app/bookings" className="text-xs font-semibold">View all</Link>}>
          <div className="overflow-x-auto">
            <table className={tableClass}>
              <thead>
                <tr>
                  <th className={thClass}>Reference</th>
                  <th className={thClass}>Testing site</th>
                  <th className={thClass}>When</th>
                  <th className={thClass}>Filed on</th>
                  <th className={thClass}>Status</th>
                  <th className={thClass}>Total</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <EmptyRow colSpan={6}>No bookings yet. Find a testing site to make your first request.</EmptyRow>
                ) : (
                  rows.map((b) => (
                    <LinkRow key={b.id} href={`/app/bookings/${b.id}`}>
                      <td className={`${tdClass} font-mono text-xs`}>{b.reference_no}</td>
                      <td className={tdClass}>{(Array.isArray(b.sites) ? b.sites[0] : b.sites)?.name ?? "-"}</td>
                      <td className={tdClass}>{formatRange(b.period as string)}</td>
                      <td className={`${tdClass} text-xs`}>{formatDateTime(b.created_at)}</td>
                      <td className={tdClass}>
                        <Badge tone={b.status === "confirmed" ? "confirmed" : b.status === "rejected" ? "rejected" : "pending"}>
                          {bookingStatusLabel[b.status] ?? b.status}
                        </Badge>
                      </td>
                      <td className={tdClass}>{formatMoney(b.total)}</td>
                    </LinkRow>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel title="Getting started">
          <ol className="space-y-4 p-5 text-sm">
            <li className="flex gap-3">
              <span className="w-4 shrink-0 text-base font-semibold leading-snug text-ink" aria-hidden="true">1</span>
              <span>
                <Link href="/app/drones" className="font-semibold">
                  Add your drone details
                </Link>
                <span className="block text-xs text-muted">Category, weight, range and launch type decide which testing sites fit.</span>
              </span>
            </li>
            <li className="flex gap-3">
              <span className="w-4 shrink-0 text-base font-semibold leading-snug text-ink" aria-hidden="true">2</span>
              <span>
                <Link href="/app/sites" className="font-semibold">
                  Find a testing site
                </Link>
                <span className="block text-xs text-muted">Browse testing sites on the map and check their items and airspace.</span>
              </span>
            </li>
            <li className="flex gap-3">
              <span className="w-4 shrink-0 text-base font-semibold leading-snug text-ink" aria-hidden="true">3</span>
              <span>
                <Link href="/app/book" className="font-semibold">
                  Send a booking request
                </Link>
                <span className="block text-xs text-muted">Once the owner approves it, the booking is confirmed.</span>
              </span>
            </li>
          </ol>
        </Panel>
      </div>
    </>
  );
}
