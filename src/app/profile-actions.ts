"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { gstinOk, mobileOk, panOk } from "@/config/auth";

export type ProfileResult = { ok: true } | { ok: false; error: string };

type Input = { name: string; mobile: string; orgName: string; address: string; pan: string; gstin: string };

// Saves the signed-in person's own details and their organisation's. Both are protected by row security, so
// nobody can change another person's or another organisation's record.
export async function updateProfile(input: Input): Promise<ProfileResult> {
  const user = await requireUser();
  if (user.role === "admin") return { ok: false, error: "Administrator details cannot be changed here." };

  const name = String(input.name ?? "").trim();
  const mobile = String(input.mobile ?? "").trim();
  const orgName = String(input.orgName ?? "").trim();
  const address = String(input.address ?? "").trim();
  const pan = String(input.pan ?? "").trim().toUpperCase();
  const gstin = String(input.gstin ?? "").trim().toUpperCase();

  if (name.length < 2) return { ok: false, error: "Enter your name." };
  if (mobile && !mobileOk(mobile)) return { ok: false, error: "Enter a 10-digit mobile number starting with 6, 7, 8 or 9." };
  if (orgName.length < 2) return { ok: false, error: "Enter the organisation's name." };
  if (pan && !panOk(pan)) return { ok: false, error: "The PAN should look like ABCDE1234F." };
  if (gstin && !gstinOk(gstin)) return { ok: false, error: "The GSTIN should have 15 characters, for example 29ABCDE1234F1Z5." };

  const supabase = await createClient();
  const { error: pErr } = await supabase.from("profiles").update({ name, mobile: mobile || null }).eq("id", user.id);
  if (pErr) return { ok: false, error: "Your details could not be saved. Please try again." };

  if (user.orgId) {
    const { error: oErr } = await supabase
      .from("orgs")
      .update({ name: orgName, address: address || null, pan: pan || null, gstin: gstin || null })
      .eq("id", user.orgId);
    if (oErr) return { ok: false, error: "The organisation's details could not be saved. Please try again." };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}
