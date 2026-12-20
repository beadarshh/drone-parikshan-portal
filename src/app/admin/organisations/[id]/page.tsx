import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { loadOrgs, statusBadge, statusText } from "@/lib/admin-data";
import { bookingStatusLabel, formatDate, formatMoney, formatRange } from "@/lib/format";
import { Badge, EmptyRow, LinkRow, Panel, tableClass, tdClass, thClass } from "@/components/dashboard/ui";
import OrgReviewActions from "@/components/admin/OrgReviewActions";

export const metadata: Metadata = { title: "Organisation" };

type One<T> = T | T[] | null;
const first = <T,>(v: One<T>): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

export default async function AdminOrganisation({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUser("admin");
  const supabase = await createClient();
  const [{ orgs, peopleOf }, sitesResult, bookingsResult] = await Promise.all([
    loadOrgs(),
    supabase.from("sites").select("id, name, state, status, website_live, updated_at").eq("org_id", id).order("name"),
    supabase
      .from("bookings")
      .select("id, reference_no, period, status, total, sites(name)")
      .eq("operator_org_id", id)
      .neq("status", "draft")
      .order("created_at", { ascending: false }),
  ]);
  const org = orgs.find((o) => o.id === id);
  if (!org) notFound();
  const sites = sitesResult.data ?? [];
  const bookings = (bookingsResult.data ?? []) as unknown as { id: string; reference_no: string; period: string; status: string; total: number; sites: One<{ name: string }> }[];

  const fact = (label: string, value: React.ReactNode) => (
    <div>
      <dt className="text-xs uppercase tracking-wide text-muted">{label}</dt>
      <dd className="text-ink">{value || "-"}</dd>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title={org.name} actions={<Badge tone={statusBadge(org.status)}>{statusText[org.status]}</Badge>}>
          <dl className="grid gap-4 p-5 text-sm sm:grid-cols-2">
            {fact("Type", <span className="capitalize">{org.type}</span>)}
            {fact("Registered", formatDate(org.created_at))}
            {fact("PAN", org.pan)}
            {fact("GSTIN", org.gstin)}
            <div className="sm:col-span-2">{fact("Address", org.address)}</div>
            {org.review_note && <div className="sm:col-span-2">{fact("Reviewer's note", org.review_note)}</div>}
          </dl>
          {org.type === "owner" && (
            <div className="border-t border-line p-5">
              <OrgReviewActions orgId={org.id} status={org.status} />
            </div>
          )}
        </Panel>

        <Panel title="People">
          <ul className="divide-y divide-line">
            {peopleOf(org.id).length === 0 && <li className="px-5 py-4 text-sm text-muted">No one is linked to this organisation.</li>}
            {peopleOf(org.id).map((p) => (
              <li key={p.id} className="px-5 py-3 text-sm">
                <p className="font-semibold text-ink">{p.name}</p>
                <p className="text-xs text-muted">
                  {p.email}
                  {p.mobile ? `, ${p.mobile}` : ""}
                </p>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      {org.type === "owner" ? (
        <Panel title={`Testing sites (${sites.length})`}>
          <div className="overflow-x-auto">
            <table className={tableClass}>
              <thead>
                <tr>
                  <th className={thClass}>Testing site</th>
                  <th className={thClass}>State</th>
                  <th className={thClass}>Status</th>
                  <th className={thClass}>Website</th>
                  <th className={thClass}>Updated</th>
                </tr>
              </thead>
              <tbody>
                {sites.length === 0 ? (
                  <EmptyRow colSpan={5}>This owner has not added a testing site yet.</EmptyRow>
                ) : (
                  sites.map((s) => (
                    <LinkRow key={s.id} href={`/admin/sites/${s.id}`}>
                      <td className={`${tdClass} font-semibold`}>{s.name}</td>
                      <td className={tdClass}>{s.state ?? "-"}</td>
                      <td className={tdClass}>
                        <Badge tone={s.status === "live" ? "live" : "draft"}>{s.status === "live" ? "Live" : "Draft"}</Badge>
                      </td>
                      <td className={tdClass}>{s.website_live ? "Published" : "Not published"}</td>
                      <td className={tdClass}>{formatDate(s.updated_at)}</td>
                    </LinkRow>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : (
        <Panel title={`Bookings (${bookings.length})`}>
          <div className="overflow-x-auto">
            <table className={tableClass}>
              <thead>
                <tr>
                  <th className={thClass}>Reference</th>
                  <th className={thClass}>Testing site</th>
                  <th className={thClass}>When</th>
                  <th className={thClass}>Status</th>
                  <th className={thClass}>Total</th>
                </tr>
              </thead>
              <tbody>
                {bookings.length === 0 ? (
                  <EmptyRow colSpan={5}>No bookings yet.</EmptyRow>
                ) : (
                  bookings.map((b) => (
                    <LinkRow key={b.id} href={`/admin/bookings/${b.id}`}>
                      <td className={`${tdClass} font-mono text-xs`}>{b.reference_no}</td>
                      <td className={`${tdClass} font-semibold`}>{first(b.sites)?.name ?? "-"}</td>
                      <td className={tdClass}>{formatRange(b.period)}</td>
                      <td className={tdClass}>{bookingStatusLabel[b.status] ?? b.status}</td>
                      <td className={tdClass}>{formatMoney(b.total)}</td>
                    </LinkRow>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </div>
  );
}
