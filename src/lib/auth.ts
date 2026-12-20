import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isRole, roleHome, type Role } from "@/config/auth";

export type CurrentUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  orgId: string | null;
  orgName: string | null;
  // For site owners: pending until the administrator approves the organisation. Always approved for others.
  orgStatus: "pending" | "approved" | "rejected" | null;
  orgNote: string | null;
};

// Who is signed in. The signed token is verified and the profile is read from the database, so this is the
// check to trust (the proxy only does a quick one). Reading it uses cookies, so call it inside <Suspense>.
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  // The token's signature is checked here against the project's public keys, with no call to Supabase's auth server.
  const { data: tokenData } = await supabase.auth.getClaims();
  const claims = tokenData?.claims;
  if (!claims?.sub) return null;
  const user = { id: claims.sub, email: (claims.email as string | undefined) ?? "" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("name, role, org_id, orgs(name, status, review_note)")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile || !isRole(profile.role)) return null;

  const org = Array.isArray(profile.orgs) ? profile.orgs[0] : profile.orgs;
  return {
    id: user.id,
    email: user.email,
    name: profile.name,
    role: profile.role,
    orgId: profile.org_id ?? null,
    orgName: (org as { name?: string } | null)?.name ?? null,
    orgStatus: ((org as { status?: string } | null)?.status as CurrentUser["orgStatus"]) ?? null,
    orgNote: (org as { review_note?: string | null } | null)?.review_note ?? null,
  };
});

// For pages and actions that need a signed-in person, optionally of one role.
export async function requireUser(role?: Role): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (role && user.role !== role) redirect(roleHome[user.role]);
  return user;
}
