"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { bookingErrorMessage } from "@/lib/booking-errors";

export type StepResult = { ok: true } | { ok: false; error: string };

type RpcResult = { ok: boolean; error?: string };

async function finish(bookingId: string, data: RpcResult | null, error: unknown): Promise<StepResult> {
  if (error || !data) return { ok: false, error: "That could not be done right now. Please try again." };
  if (!data.ok) return { ok: false, error: bookingErrorMessage(data.error) };
  revalidatePath(`/app/bookings/${bookingId}`);
  revalidatePath("/app/bookings");
  revalidatePath("/app/dashboard");
  return { ok: true };
}

// The operator records the permission received from the air traffic authority (or the central government).
export async function recordPermission(bookingId: string, approvalId: string, reference: string): Promise<StepResult> {
  await requireUser("operator");
  const ref = String(reference ?? "").trim();
  if (ref.length < 3) return { ok: false, error: "Enter the permission reference you received." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("decide_approval", { p_approval: approvalId, p_status: "approved", p_note: ref });
  return finish(bookingId, data, error);
}

// The mock payment step.
export async function payBooking(bookingId: string): Promise<StepResult> {
  await requireUser("operator");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("pay_booking", { p_booking: bookingId });
  return finish(bookingId, data, error);
}

export async function cancelBooking(bookingId: string): Promise<StepResult> {
  await requireUser("operator");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("cancel_booking", { p_booking: bookingId });
  return finish(bookingId, data, error);
}
