import type { Metadata } from "next";
import Link from "next/link";
import { FaGlobe, FaInbox, FaMapMarkedAlt, FaToggleOn } from "react-icons/fa";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import SitesTable, { type SiteRow } from "@/components/dashboard/SitesTable";
import { PageHeader, Panel, StatCard, buttonClass } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "Owner Dashboard" };

export default async function OwnerDashboard() {
  const user = await requireUser("owner");
  const supabase = await createClient();

  const [sitesResult, pendingResult] = await Promise.all([
    supabase
      .from("sites")
      .select("id, name, slug, state, status, website_live, updated_at, site_items(count)")
      .eq("org_id", user.orgId ?? "")
      .order("updated_at", { ascending: false }),
    supabase
      .from("approvals")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending")
      .eq("party_org_id", user.orgId ?? ""),
  ]);

  const sites = (sitesResult.data ?? []) as SiteRow[];
  const live = sites.filter((s) => s.status === "live").length;
  const websites = sites.filter((s) => s.website_live).length;

  return (
    <>
      <PageHeader
        description={`Welcome, ${user.name.split(" ")[0]}`}
        actions={
          <Link href="/owner/sites/new" className={buttonClass}>
            Add a testing site
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="My testing sites" value={sites.length} icon={<FaMapMarkedAlt />} tone="blue" />
        <StatCard label="Live testing sites" value={live} icon={<FaToggleOn />} tone="green" />
        <StatCard label="Published websites" value={websites} icon={<FaGlobe />} tone="violet" />
        <StatCard label="Pending requests" value={pendingResult.count ?? 0} icon={<FaInbox />} tone="amber" />
      </div>

      <div className="mt-8">
        <Panel title="My testing sites" actions={<Link href="/owner/sites" className="text-xs font-semibold">View all</Link>}>
          <SitesTable sites={sites.slice(0, 6)} />
        </Panel>
      </div>
    </>
  );
}
