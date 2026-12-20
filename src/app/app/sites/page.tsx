import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { loadSiteSummaries } from "@/lib/site-summaries";
import OperatorSitesExplorer from "@/components/sites/OperatorSitesExplorer";

export const metadata: Metadata = { title: "Find Testing Sites" };

// The operator's detailed list of live sites: what each one offers, its rules, and whether a chosen drone fits.
export default async function OperatorSites() {
  await requireUser("operator");
  const supabase = await createClient();
  const [sites, { data }] = await Promise.all([
    loadSiteSummaries(),
    supabase.from("drones").select("id, name, category, sub_category, drone_class, mtow_kg, range_km").order("name"),
  ]);
  const drones = (data ?? []).map((d) => ({ ...d, mtow_kg: Number(d.mtow_kg), range_km: Number(d.range_km) }));

  return <OperatorSitesExplorer sites={sites} drones={drones} />;
}
