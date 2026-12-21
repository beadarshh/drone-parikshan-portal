import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { limitsSummary, type SiteLimits } from "@/lib/fit";
import { formatDate, formatMoney } from "@/lib/format";
import { hoursSummary, kindInfo, type Hours } from "@/lib/site-model";
import { Badge, EmptyRow, Panel, tableClass, tdClass, thClass, LinkRow } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "Testing Sites" };

type One<T> = T | T[] | null;
type SiteRow = {
  id: string;
  slug: string;
  name: string;
  state: string | null;
  status: string;
  website_live: boolean;
  limits: SiteLimits | null;
  hours: Partial<Hours> | null;
  created_at: string;
  updated_at: string;
  orgs: One<{ name: string; status: string }>;
  bookings: { count: number }[];
};
type ItemRow = { site_id: string; kind: string; mode: string; price: number; stock: number };

const first = <T,>(v: One<T>): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

// Every site, drafts included, with what it offers and how it is doing.
export default async function AdminSites() {
  await requireUser("admin");
  const supabase = await createClient();
  const [sitesResult, itemsResult] = await Promise.all([
    supabase
      .from("sites")
      .select("id, slug, name, state, status, website_live, limits, hours, created_at, updated_at, orgs(name, status), bookings(count)")
      .order("updated_at", { ascending: false }),
    supabase.from("site_items").select("site_id, kind, mode, price, stock"),
  ]);
  const sites = (sitesResult.data ?? []) as unknown as SiteRow[];
  const itemsBySite = new Map<string, ItemRow[]>();
  for (const i of (itemsResult.data ?? []) as ItemRow[]) itemsBySite.set(i.site_id, [...(itemsBySite.get(i.site_id) ?? []), i]);

  return (
    <Panel title={`All testing sites (${sites.length})`}>
      <div className="overflow-x-auto">
        <table className={`${tableClass} lg:min-w-[70rem]`}>
          <thead>
            <tr>
              <th className={thClass}>Testing site</th>
              <th className={thClass}>Owner</th>
              <th className={thClass}>Status</th>
              <th className={thClass}>Website</th>
              <th className={thClass}>Pads and price</th>
              <th className={thClass}>Items</th>
              <th className={thClass}>Rules and hours</th>
              <th className={thClass}>Bookings</th>
              <th className={thClass}>Updated</th>
              <th className={thClass}>
                <span className="sr-only">Details</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {sites.length === 0 ? (
              <EmptyRow colSpan={10}>No testing sites have been added yet.</EmptyRow>
            ) : (
              sites.map((s) => {
                const items = itemsBySite.get(s.id) ?? [];
                const pads = items.filter((i) => i.kind === "pad" || i.kind === "runway");
                const lowest = pads.length ? Math.min(...pads.map((p) => Number(p.price))) : null;
                const extras = new Map<string, number>();
                for (const i of items.filter((x) => x.mode === "provided" && x.kind !== "pad" && x.kind !== "runway")) extras.set(i.kind, (extras.get(i.kind) ?? 0) + i.stock);
                const org = first(s.orgs);
                return (
                  <LinkRow key={s.id} href={`/admin/sites/${s.id}`}>
                    <td className={`${tdClass} align-top`}>
                      <Link href={`/admin/sites/${s.id}`} className="font-semibold">
                        {s.name}
                      </Link>
                      <p className="text-xs text-muted">
                        {s.state ?? "India"}, /sites/{s.slug}
                      </p>
                    </td>
                    <td className={`${tdClass} align-top`}>
                      <p>{org?.name ?? "-"}</p>
                      {org && org.status !== "approved" && <p className="text-xs text-muted">Owner {org.status === "pending" ? "waiting for approval" : "rejected"}</p>}
                    </td>
                    <td className={`${tdClass} align-top`}>
                      <Badge tone={s.status === "live" ? "live" : "draft"}>{s.status === "live" ? "Live" : "Draft"}</Badge>
                    </td>
                    <td className={`${tdClass} align-top`}>
                      {s.website_live ? (
                        <Link href={`/sites/${s.slug}`} target="_blank" rel="noopener noreferrer">
                          Published
                        </Link>
                      ) : (
                        <span className="text-muted">Not published</span>
                      )}
                    </td>
                    <td className={`${tdClass} align-top`}>
                      <p>
                        {pads.length} pad{pads.length === 1 ? "" : "s"} or runway
                      </p>
                      <p className="text-xs text-muted">{lowest != null ? (lowest > 0 ? `from ${formatMoney(lowest)} per day` : "Free") : "-"}</p>
                    </td>
                    <td className={`${tdClass} align-top text-xs`}>
                      {extras.size === 0 ? (
                        <span className="text-muted">None</span>
                      ) : (
                        [...extras].map(([k, n]) => (
                          <p key={k}>
                            {kindInfo(k).label} <span className="text-muted">x {n}</span>
                          </p>
                        ))
                      )}
                    </td>
                    <td className={`${tdClass} align-top text-xs`}>
                      <p>{limitsSummary(s.limits) || "-"}</p>
                      <p className="text-muted">{hoursSummary(s.hours)}</p>
                    </td>
                    <td className={`${tdClass} align-top`}>{s.bookings?.[0]?.count ?? 0}</td>
                    <td className={`${tdClass} align-top`}>{formatDate(s.updated_at)}</td>
                    <td className={`${tdClass} whitespace-nowrap align-top`}>
                      <Link href={`/admin/sites/${s.id}`} className="text-xs font-bold uppercase tracking-wide">
                        Details
                      </Link>
                    </td>
                  </LinkRow>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
