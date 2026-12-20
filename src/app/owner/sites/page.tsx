import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import SitesTable, { type SiteRow } from "@/components/dashboard/SitesTable";
import { Panel, buttonClass } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "My Testing Sites" };

export default async function OwnerSites() {
  const user = await requireUser("owner");
  const supabase = await createClient();
  const { data } = await supabase
    .from("sites")
    .select("id, name, slug, state, status, website_live, updated_at, site_items(count)")
    .eq("org_id", user.orgId ?? "")
    .order("updated_at", { ascending: false });
  const sites = (data ?? []) as SiteRow[];

  return (
    <>
      <Panel
        title={`Testing sites (${sites.length})`}
        actions={
          <Link href="/owner/sites/new" className={buttonClass}>
            Add a testing site
          </Link>
        }
      >
        <SitesTable sites={sites} />
      </Panel>
    </>
  );
}
