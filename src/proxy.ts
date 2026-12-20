import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";
import { isRole, roleHome, type Role } from "@/config/auth";

// Quick checks before a dashboard page renders: keep the session fresh, send signed-out visitors to the login
// page, and keep each person inside their own area. Pages and actions check again against the database.
export async function proxy(request: NextRequest) {
  const { response, signedIn, role } = await updateSession(request);
  const { pathname } = request.nextUrl;

  const redirect = (to: string, search?: string) => {
    const url = request.nextUrl.clone();
    url.pathname = to;
    url.search = search ?? "";
    const res = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => res.cookies.set(c));
    return res;
  };

  const area: Role | null = pathname.startsWith("/app")
    ? "operator"
    : pathname.startsWith("/owner")
      ? "owner"
      : pathname.startsWith("/admin")
        ? "admin"
        : null;

  if (area) {
    if (!signedIn) return redirect("/login", `?next=${encodeURIComponent(pathname + request.nextUrl.search)}`);
    if (isRole(role) && role !== area) return redirect(roleHome[role]);
  }

  return response;
}

export const config = {
  matcher: ["/app/:path*", "/owner/:path*", "/admin/:path*"],
};
