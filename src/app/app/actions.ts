"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const categories = ["nano", "micro", "small", "medium", "large"];
const launchTypes = ["vtol", "hand", "catapult", "runway"];

export type SimpleResult = { ok: true } | { ok: false; error: string };

export async function addDrone(input: {
  name: string;
  category: string;
  mtow_kg: number;
  range_km: number;
  launch_type: string;
}): Promise<SimpleResult> {
  const user = await requireUser("operator");
  const name = String(input.name ?? "").trim();
  const mtow = Number(input.mtow_kg);
  const range = Number(input.range_km);
  if (name.length < 2) return { ok: false, error: "Enter a name for the drone." };
  if (!categories.includes(input.category)) return { ok: false, error: "Choose a category." };
  if (!(mtow > 0)) return { ok: false, error: "Enter the take-off weight in kilograms." };
  if (!(range > 0)) return { ok: false, error: "Enter the range in kilometres." };
  if (!launchTypes.includes(input.launch_type)) return { ok: false, error: "Choose a launch type." };
  if (!user.orgId) return { ok: false, error: "Your account has no organisation." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("drones")
    .insert({ org_id: user.orgId, name, category: input.category, mtow_kg: mtow, range_km: range, launch_type: input.launch_type });
  if (error) return { ok: false, error: "The drone could not be saved. Please try again." };

  revalidatePath("/app/drones");
  revalidatePath("/app/dashboard");
  return { ok: true };
}

export async function deleteDrone(id: string): Promise<SimpleResult> {
  await requireUser("operator");
  const supabase = await createClient();
  const { error } = await supabase.from("drones").delete().eq("id", id);
  if (error) return { ok: false, error: "The drone could not be removed." };
  revalidatePath("/app/drones");
  revalidatePath("/app/dashboard");
  return { ok: true };
}
