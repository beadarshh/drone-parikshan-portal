import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { roleLabel, type Role } from "@/config/auth";
import ProfileForm from "./ProfileForm";

// The profile screen for operators and owners: the person's own details and their organisation's.
export default async function ProfilePage({ role }: { role: Role }) {
  const user = await requireUser(role);
  const supabase = await createClient();
  const [{ data: profile }, { data: org }] = await Promise.all([
    supabase.from("profiles").select("name, mobile").eq("id", user.id).single(),
    user.orgId ? supabase.from("orgs").select("name, address, pan, gstin").eq("id", user.orgId).single() : Promise.resolve({ data: null }),
  ]);

  return (
    <ProfileForm
      roleLabel={roleLabel[role]}
      orgLabel={role === "owner" ? "Your company (site owner)" : "Your company (drone operator)"}
      initial={{
        name: profile?.name ?? user.name,
        email: user.email,
        mobile: profile?.mobile ?? "",
        orgName: org?.name ?? "",
        address: org?.address ?? "",
        pan: org?.pan ?? "",
        gstin: org?.gstin ?? "",
      }}
    />
  );
}
