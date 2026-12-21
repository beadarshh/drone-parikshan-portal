import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { loadOrgs, statusBadge, statusText } from "@/lib/admin-data";
import { formatDate } from "@/lib/format";
import { Badge, EmptyRow, Panel, tableClass, tdClass, thClass, LinkRow } from "@/components/dashboard/ui";
import OrgReviewActions from "@/components/admin/OrgReviewActions";

export const metadata: Metadata = { title: "Organisations" };

export default async function AdminOrganisations() {
  await requireUser("admin");
  const supabase = await createClient();
  const [{ orgs, peopleOf }, sitesResult] = await Promise.all([loadOrgs(), supabase.from("sites").select("org_id")]);
  const siteCount = new Map<string, number>();
  for (const s of (sitesResult.data ?? []) as { org_id: string }[]) siteCount.set(s.org_id, (siteCount.get(s.org_id) ?? 0) + 1);

  return (
    <Panel title={`All organisations (${orgs.length})`}>
      <div className="overflow-x-auto">
        <table className={`${tableClass} lg:min-w-[64rem]`}>
          <thead>
            <tr>
              <th className={thClass}>Organisation</th>
              <th className={thClass}>Type</th>
              <th className={thClass}>Status</th>
              <th className={thClass}>PAN and GSTIN</th>
              <th className={thClass}>Address</th>
              <th className={thClass}>People</th>
              <th className={thClass}>Testing sites</th>
              <th className={thClass}>Registered</th>
              <th className={thClass}>Decision</th>
            </tr>
          </thead>
          <tbody>
            {orgs.length === 0 ? (
              <EmptyRow colSpan={9}>No organisations have registered yet.</EmptyRow>
            ) : (
              orgs.map((o) => (
                <LinkRow key={o.id} href={`/admin/organisations/${o.id}`}>
                  <td className={`${tdClass} align-top font-semibold`}>{o.name}</td>
                  <td className={`${tdClass} align-top capitalize`}>{o.type}</td>
                  <td className={`${tdClass} align-top`}>
                    <Badge tone={statusBadge(o.status)}>{statusText[o.status]}</Badge>
                    {o.review_note && <p className="mt-1 text-xs text-muted">{o.review_note}</p>}
                  </td>
                  <td className={`${tdClass} align-top font-mono text-xs`}>
                    <p>{o.pan ?? "-"}</p>
                    <p>{o.gstin ?? "-"}</p>
                  </td>
                  <td className={`${tdClass} align-top`}>{o.address ?? "-"}</td>
                  <td className={`${tdClass} align-top`}>
                    {peopleOf(o.id).map((p) => (
                      <div key={p.id} className="mb-1">
                        <p>{p.name}</p>
                        <p className="text-xs text-muted">
                          {p.email}
                          {p.mobile ? `, ${p.mobile}` : ""}
                        </p>
                      </div>
                    ))}
                  </td>
                  <td className={`${tdClass} align-top`}>{o.type === "owner" ? (siteCount.get(o.id) ?? 0) : "-"}</td>
                  <td className={`${tdClass} align-top`}>{formatDate(o.created_at)}</td>
                  <td className={`${tdClass} align-top`}>{o.type === "owner" ? <OrgReviewActions orgId={o.id} status={o.status} /> : <span className="text-muted">Not needed</span>}</td>
                </LinkRow>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
