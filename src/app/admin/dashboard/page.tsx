import type { Metadata } from "next";
import Link from "next/link";
import { FaBuilding, FaCheckCircle, FaGlobe, FaHourglassHalf, FaMapMarkedAlt } from "react-icons/fa";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { loadOrgs } from "@/lib/admin-data";
import { formatDate } from "@/lib/format";
import { EmptyRow, Panel, StatCard, tableClass, tdClass, thClass, LinkRow } from "@/components/dashboard/ui";
import OrgReviewActions from "@/components/admin/OrgReviewActions";

export const metadata: Metadata = { title: "Admin Overview" };

const count = async (promise: PromiseLike<{ count: number | null }>) => (await promise).count ?? 0;

export default async function AdminOverview() {
  await requireUser("admin");
  const supabase = await createClient();
  const [{ orgs, peopleOf }, sites, liveSites, websites, bookings] = await Promise.all([
    loadOrgs(),
    count(supabase.from("sites").select("id", { count: "exact", head: true })),
    count(supabase.from("sites").select("id", { count: "exact", head: true }).eq("status", "live")),
    count(supabase.from("sites").select("id", { count: "exact", head: true }).eq("website_live", true)),
    count(supabase.from("bookings").select("id", { count: "exact", head: true }).neq("status", "draft")),
  ]);
  const pending = orgs.filter((o) => o.type === "owner" && o.status === "pending");

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Organisations" value={orgs.length} icon={<FaBuilding />} />
        <StatCard label="Waiting for approval" value={pending.length} icon={<FaHourglassHalf />} />
        <StatCard label="Testing sites (all)" value={sites} icon={<FaMapMarkedAlt />} />
        <StatCard label="Live testing sites" value={liveSites} icon={<FaCheckCircle />} />
        <StatCard label="Live websites" value={websites} icon={<FaGlobe />} />
      </div>
      <p className="mt-3 text-sm text-muted">
        {bookings} booking{bookings === 1 ? "" : "s"} so far. See <Link href="/admin/organisations">Organisations</Link>, <Link href="/admin/sites">Testing sites</Link> and{" "}
        <Link href="/admin/bookings">Bookings</Link> for everything in detail.
      </p>

      <div className="mt-6">
        <Panel title={`New site owners waiting for approval (${pending.length})`}>
          <div className="overflow-x-auto">
            <table className={`${tableClass} lg:min-w-[52rem]`}>
              <thead>
                <tr>
                  <th className={thClass}>Organisation</th>
                  <th className={thClass}>PAN and GSTIN</th>
                  <th className={thClass}>Address</th>
                  <th className={thClass}>Contact</th>
                  <th className={thClass}>Registered</th>
                  <th className={thClass}>Decision</th>
                </tr>
              </thead>
              <tbody>
                {pending.length === 0 ? (
                  <EmptyRow colSpan={6}>No new owners are waiting. Newly registered site owners will appear here.</EmptyRow>
                ) : (
                  pending.map((o) => (
                    <LinkRow key={o.id} href={`/admin/organisations/${o.id}`}>
                      <td className={`${tdClass} align-top font-semibold`}>{o.name}</td>
                      <td className={`${tdClass} align-top font-mono text-xs`}>
                        <p>{o.pan ?? "-"}</p>
                        <p>{o.gstin ?? "-"}</p>
                      </td>
                      <td className={`${tdClass} align-top`}>{o.address ?? "-"}</td>
                      <td className={`${tdClass} align-top`}>
                        {peopleOf(o.id).map((p) => (
                          <div key={p.id}>
                            <p>{p.name}</p>
                            <p className="text-xs text-muted">
                              {p.email}
                              {p.mobile ? `, ${p.mobile}` : ""}
                            </p>
                          </div>
                        ))}
                      </td>
                      <td className={`${tdClass} align-top`}>{formatDate(o.created_at)}</td>
                      <td className={`${tdClass} align-top`}>
                        <OrgReviewActions orgId={o.id} status={o.status} />
                      </td>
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
