import { LinkRow } from "@/components/dashboard/ui";
import Link from "next/link";
import { formatDate } from "@/lib/format";
import { Badge, EmptyRow, tableClass, tdClass, thClass } from "./ui";

export type SiteRow = {
  id: string;
  name: string;
  slug: string;
  state: string | null;
  status: string;
  website_live: boolean;
  updated_at: string;
  site_items?: { count: number }[] | null;
};

// The owner's sites, with their status and a link to the editor.
export default function SitesTable({ sites }: { sites: SiteRow[] }) {
  return (
    <div className="overflow-x-auto">
      <table className={tableClass}>
        <thead>
          <tr>
            <th className={thClass}>Testing site</th>
            <th className={thClass}>State</th>
            <th className={thClass}>Items</th>
            <th className={thClass}>Status</th>
            <th className={thClass}>Website</th>
            <th className={thClass}>Updated</th>
            <th className={thClass}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {sites.length === 0 ? (
            <EmptyRow colSpan={7}>
              You have not added a site yet.{" "}
              <Link href="/owner/sites/new" className="font-semibold">
                Add your first testing site
              </Link>
            </EmptyRow>
          ) : (
            sites.map((s) => (
              <LinkRow key={s.id} href={`/owner/sites/${s.id}`}>
                <td className={`${tdClass} font-semibold`}>{s.name}</td>
                <td className={tdClass}>{s.state ?? "-"}</td>
                <td className={tdClass}>{s.site_items?.[0]?.count ?? 0}</td>
                <td className={tdClass}>
                  <Badge tone={s.status === "live" ? "live" : "draft"}>{s.status === "live" ? "Live" : "Draft"}</Badge>
                </td>
                <td className={tdClass}>{s.website_live ? <Badge tone="info">Published</Badge> : <span className="text-muted">Not published</span>}</td>
                <td className={tdClass}>{formatDate(s.updated_at)}</td>
                <td className={`${tdClass} text-right`}>
                  <Link href={`/owner/sites/${s.id}`} className="text-xs font-bold uppercase tracking-wide">
                    Edit
                  </Link>
                  <Link href={`/owner/sites/${s.id}/website`} className="ml-4 text-xs font-bold uppercase tracking-wide">
                    Website
                  </Link>
                </td>
              </LinkRow>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
