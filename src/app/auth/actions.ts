"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getPool } from "@/lib/db";
import {
  DEMO_OTP,
  MIN_PASSWORD_LENGTH,
  emailOk,
  gstinOk,
  isRole,
  mobileOk,
  panOk,
  roleHome,
} from "@/config/auth";

export type ActionResult = { ok: false; error: string; step?: 1 | 2 | 3 };

// Only paths inside the portal are accepted after sign-in.
function safeNext(next: unknown, role: keyof typeof roleHome): string {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//")) return roleHome[role];
  const area = next.startsWith("/app") ? "operator" : next.startsWith("/owner") ? "owner" : next.startsWith("/admin") ? "admin" : null;
  return area && area !== role ? roleHome[role] : next;
}

export async function login(input: { email: string; password: string; next?: string }): Promise<ActionResult> {
  const email = String(input.email ?? "").trim().toLowerCase();
  const password = String(input.password ?? "");
  if (!emailOk(email) || !password) return { ok: false, error: "Enter your email address and password." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { ok: false, error: "The email address or password is not correct." };

  const role = data.user.app_metadata?.role;
  if (!isRole(role)) {
    await supabase.auth.signOut();
    return { ok: false, error: "This account has no portal role. Please contact the portal team." };
  }
  redirect(safeNext(input.next, role));
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export type RegisterInput = {
  role: string;
  orgName: string;
  pan: string;
  gstin: string;
  address: string;
  name: string;
  email: string;
  mobile: string;
  password: string;
  otp: string;
};

export async function register(input: RegisterInput): Promise<ActionResult> {
  const role = input.role;
  const orgName = String(input.orgName ?? "").trim();
  const pan = String(input.pan ?? "").trim().toUpperCase();
  const gstin = String(input.gstin ?? "").trim().toUpperCase();
  const address = String(input.address ?? "").trim();
  const name = String(input.name ?? "").trim();
  const email = String(input.email ?? "").trim().toLowerCase();
  const mobile = String(input.mobile ?? "").trim();
  const password = String(input.password ?? "");
  const otp = String(input.otp ?? "").trim();

  if (role !== "operator" && role !== "owner") return { ok: false, step: 1, error: "Choose whether you are an operator or a site owner." };
  if (orgName.length < 2) return { ok: false, step: 1, error: "Enter the name of your organisation." };
  if (!panOk(pan)) return { ok: false, step: 1, error: "Enter a valid PAN, for example ABCDE1234F." };
  if (gstin && !gstinOk(gstin)) return { ok: false, step: 1, error: "The GSTIN is not valid. Leave it empty if you do not have one." };
  if (name.length < 2) return { ok: false, step: 2, error: "Enter your full name." };
  if (!emailOk(email)) return { ok: false, step: 2, error: "Enter a valid email address." };
  if (!mobileOk(mobile)) return { ok: false, step: 2, error: "Enter a 10-digit mobile number." };
  if (password.length < MIN_PASSWORD_LENGTH) return { ok: false, step: 2, error: `The password must have at least ${MIN_PASSWORD_LENGTH} characters.` };
  if (otp !== DEMO_OTP) return { ok: false, step: 3, error: "That code is not correct. Please check it and try again." };

  let result: { ok: boolean; error?: string };
  try {
    const { rows } = await getPool().query("select portal_register($1, $2::jsonb, $3, $4, $5, $6) as r", [
      role,
      JSON.stringify({ name: orgName, pan, gstin, address }),
      email,
      password,
      name,
      mobile,
    ]);
    result = rows[0].r;
  } catch {
    return { ok: false, error: "The account could not be created right now. Please try again in a moment." };
  }
  if (!result.ok) {
    if (result.error === "email_taken") return { ok: false, step: 2, error: "An account with this email address already exists. Log in instead." };
    return { ok: false, error: "The account could not be created." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect("/login");
  redirect(roleHome[role]);
}
