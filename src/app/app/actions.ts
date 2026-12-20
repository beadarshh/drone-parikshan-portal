"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import { DRONE_CATEGORIES, DRONE_CLASSES, DRONE_SUB_CATEGORIES } from "@/config/drone";

const oneOf = (list: readonly { value: string }[], v: string) => list.some((x) => x.value === v);

export type SimpleResult = { ok: true } | { ok: false; error: string };

export async function addDrone(input: {
  name: string;
  category: string;
  sub_category: string;
  drone_class: string;
  mtow_kg: number;
  range_km: number;
}): Promise<SimpleResult> {
  const user = await requireUser("operator");
  const name = String(input.name ?? "").trim();
  const mtow = Number(input.mtow_kg);
  const range = Number(input.range_km);
  if (name.length < 2) return { ok: false, error: "Enter a name for the drone." };
  if (!oneOf(DRONE_CATEGORIES, input.category)) return { ok: false, error: "Choose a category." };
  if (!oneOf(DRONE_SUB_CATEGORIES, input.sub_category)) return { ok: false, error: "Choose a sub category." };
  if (!oneOf(DRONE_CLASSES, input.drone_class)) return { ok: false, error: "Choose a class." };
  if (!(mtow > 0)) return { ok: false, error: "Enter the take-off weight in kilograms." };
  if (!(range > 0)) return { ok: false, error: "Enter the range in kilometres." };
  if (!user.orgId) return { ok: false, error: "Your account has no organisation." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("drones")
    .insert({ org_id: user.orgId, name, category: input.category, sub_category: input.sub_category, drone_class: input.drone_class, mtow_kg: mtow, range_km: range });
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
