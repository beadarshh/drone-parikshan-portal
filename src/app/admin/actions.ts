"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type ReviewResult = { ok: true } | { ok: false; error: string };

// The administrator approves or rejects a new site owner's organisation.
export async function reviewOrg(orgId: string, decision: "approved" | "rejected", note: string): Promise<ReviewResult> {
  await requireUser("admin");
  if (decision !== "approved" && decision !== "rejected") return { ok: false, error: "Choose approve or reject." };
  const text = String(note ?? "").trim().slice(0, 300);
  if (decision === "rejected" && text.length < 3) return { ok: false, error: "Please give a short reason for rejecting." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_review_org", { p_org: orgId, p_status: decision, p_note: text || null });
  if (error || !data) return { ok: false, error: "That could not be saved right now. Please try again." };
  if (!data.ok) return { ok: false, error: "This organisation could not be found." };

  // An approved organisation's live sites appear on the public pages, which are cached; clear them.
  updateTag("sites");
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/organisations");
  revalidatePath("/admin/sites");
  return { ok: true };
}
