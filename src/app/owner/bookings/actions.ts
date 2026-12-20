"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { bookingErrorMessage } from "@/lib/booking-errors";

export type DecisionResult = { ok: true } | { ok: false; error: string };

export async function decideRequest(approvalId: string, decision: "approved" | "rejected", note: string): Promise<DecisionResult> {
  await requireUser("owner");
  if (decision !== "approved" && decision !== "rejected") return { ok: false, error: "Choose approve or refuse." };
  const text = String(note ?? "").trim().slice(0, 300);
  if (decision === "rejected" && text.length < 3) return { ok: false, error: "Please give a short reason for refusing." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("decide_approval", {
    p_approval: approvalId,
    p_status: decision,
    p_note: text || null,
  });
  if (error || !data) return { ok: false, error: "That could not be saved right now. Please try again." };
  if (!data.ok) return { ok: false, error: bookingErrorMessage(data.error) };

  revalidatePath("/owner/bookings", "layout");
  revalidatePath("/owner/dashboard");
  return { ok: true };
}
