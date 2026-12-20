import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { roleHome } from "@/config/auth";

// On login and register: someone who is already signed in goes straight to their dashboard. This checks the
// database (not just the cookie), so an old cookie for a removed account cannot cause a redirect loop.
// It reads the session, so it is rendered inside <Suspense>.
export default async function SignedInRedirect() {
  const user = await getCurrentUser();
  if (user) redirect(roleHome[user.role]);
  return null;
}
