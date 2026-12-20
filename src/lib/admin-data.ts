import { createClient } from "@/lib/supabase/server";

export type AdminOrg = {
  id: string;
  name: string;
  type: "operator" | "owner";
  status: "pending" | "approved" | "rejected";
  review_note: string | null;
  pan: string | null;
  gstin: string | null;
  address: string | null;
  created_at: string;
};

export type AdminUser = { id: string; email: string; name: string; mobile: string | null; role: string; org_id: string | null };

// Every organisation with the people in it, for the administrator.
export async function loadOrgs() {
  const supabase = await createClient();
  const [orgs, users] = await Promise.all([
    supabase.from("orgs").select("id, name, type, status, review_note, pan, gstin, address, created_at").order("created_at", { ascending: false }),
    supabase.rpc("admin_users"),
  ]);
  const people = (users.data ?? []) as AdminUser[];
  return {
    orgs: (orgs.data ?? []) as AdminOrg[],
    peopleOf: (orgId: string) => people.filter((p) => p.org_id === orgId),
  };
}

export const statusBadge = (status: string): "confirmed" | "pending" | "rejected" =>
  status === "approved" ? "confirmed" : status === "pending" ? "pending" : "rejected";

export const statusText: Record<string, string> = { approved: "Approved", pending: "Waiting for approval", rejected: "Rejected" };
