import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { CurrentUser } from "@/lib/auth";

// What is waiting for a decision, as a number per menu link. Only links with something waiting are included.
//   owner: booking requests waiting for the owner's approval (shown beside Bookings)
//   admin: new site owners waiting for approval (shown beside Organisations)
export async function pendingCounts(user: CurrentUser): Promise<Record<string, number>> {
  const supabase = await createClient();
  const counts: Record<string, number> = {};

  if (user.role === "owner" && user.orgId) {
    const { count } = await supabase
      .from("approvals")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending")
      .eq("party_org_id", user.orgId);
    if (count) counts["/owner/bookings"] = count;
  }

  if (user.role === "admin") {
    const { count } = await supabase.from("orgs").select("id", { count: "exact", head: true }).eq("type", "owner").eq("status", "pending");
    if (count) counts["/admin/organisations"] = count;
  }

  return counts;
}
