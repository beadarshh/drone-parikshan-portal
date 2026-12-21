import type { ReactNode } from "react";
import {
  FaBuilding,
  FaClipboardList,
  FaInbox,
  FaMapMarkedAlt,
  FaPlane,
  FaPlusCircle,
  FaSearchLocation,
  FaTachometerAlt,
  FaUserCircle,
} from "react-icons/fa";
import { requireUser } from "@/lib/auth";
import { pendingCounts } from "@/lib/pending";
import { roleLabel, type Role } from "@/config/auth";
import Link from "next/link";
import { site } from "@/config/site";
import { logout } from "@/app/auth/actions";
import Logo from "@/components/shell/Logo";
import SidebarNav, { type SidebarItem } from "./SidebarNav";
import DashboardTopbar from "./DashboardTopbar";

const icon = (el: ReactNode) => el;

const navFor: Record<Role, SidebarItem[]> = {
  operator: [
    { label: "Dashboard", href: "/app/dashboard", icon: icon(<FaTachometerAlt />), exact: true },
    { label: "My Bookings", href: "/app/bookings", icon: icon(<FaClipboardList />) },
    { label: "My Drones", href: "/app/drones", icon: icon(<FaPlane />) },
    { label: "Find Testing Sites", href: "/app/sites", icon: icon(<FaSearchLocation />) },
    { label: "My Profile", href: "/app/profile", icon: icon(<FaUserCircle />) },
  ],
  owner: [
    { label: "Dashboard", href: "/owner/dashboard", icon: icon(<FaTachometerAlt />), exact: true },
    { label: "My Testing Sites", href: "/owner/sites", icon: icon(<FaMapMarkedAlt />), exact: true },
    { label: "Add a Testing Site", href: "/owner/sites/new", icon: icon(<FaPlusCircle />) },
    { label: "Bookings", href: "/owner/bookings", icon: icon(<FaInbox />) },
    { label: "My Profile", href: "/owner/profile", icon: icon(<FaUserCircle />) },
  ],
  admin: [
    { label: "Overview", href: "/admin/dashboard", icon: icon(<FaTachometerAlt />), exact: true },
    { label: "Organisations", href: "/admin/organisations", icon: icon(<FaBuilding />) },
    { label: "Testing Sites", href: "/admin/sites", icon: icon(<FaMapMarkedAlt />) },
    { label: "Bookings", href: "/admin/bookings", icon: icon(<FaClipboardList />) },
  ],
};

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

// The dashboard layout: a side menu that fills the window height and stays put, a top bar with the page name and
// breadcrumb, and the page on the right, which is the only part that scrolls.
// It checks the signed-in person against the database, so it is rendered inside <Suspense>.
export default async function DashboardFrame({ role, children }: { role: Role; children: ReactNode }) {
  const user = await requireUser(role);
  if (role === "owner" && user.orgStatus && user.orgStatus !== "approved") return <ApprovalPending user={user} />;
  const home = `/${role === "operator" ? "app" : role}/dashboard`;
  const pending = await pendingCounts(user);

  return (
    <div className="flex h-dvh overflow-hidden bg-surface-alt">
      <aside className="flex w-14 shrink-0 flex-col bg-gov-navy text-white lg:w-56">
        <Link
          href={home}
          aria-label={`${site.name}, dashboard`}
          className="flex h-16 shrink-0 items-center justify-center gap-3 border-b border-r border-line bg-surface-raised px-3 no-underline lg:justify-start lg:px-5"
        >
          <Logo height={34} />
          <span className="hidden leading-tight text-ink lg:block">
            <span lang="hi" className="block text-[11px]">
              {site.nameHi}
            </span>
            <span className="block text-xs font-bold uppercase tracking-wide">{site.name}</span>
          </span>
        </Link>
        <SidebarNav items={navFor[role]} pending={pending} />
        <div className="flex items-center justify-center gap-3 border-t border-white/10 p-3 lg:justify-start">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-xs font-bold"
            title={user.name}
          >
            {initials(user.name)}
          </span>
          <div className="hidden min-w-0 lg:block">
            <p className="truncate text-[13px] font-semibold">{user.name}</p>
            <p className="truncate text-[11px] text-blue-100/80">{roleLabel[role]}</p>
            {user.orgName && <p className="truncate text-[11px] text-blue-200/60">{user.orgName}</p>}
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <DashboardTopbar>
          <form action={logout}>
            <button
              type="submit"
              className="rounded bg-red-700 px-4 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white shadow-sm hover:bg-red-800"
            >
              Logout
            </button>
          </form>
        </DashboardTopbar>
        <main id="main-content" tabIndex={-1} className="min-h-0 flex-1 overflow-y-auto p-5 outline-none md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="flex h-dvh overflow-hidden bg-surface-alt">
      <aside className="w-14 shrink-0 bg-gov-navy lg:w-56" />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="h-16 shrink-0 border-b border-line bg-surface-raised" />
        <div className="p-8">
          <div className="h-8 w-56 animate-pulse rounded bg-line" />
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-24 animate-pulse rounded bg-line/70" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// A new site owner sees only this until the administrator approves the organisation.
function ApprovalPending({ user }: { user: { name: string; orgName: string | null; orgStatus: string | null; orgNote: string | null } }) {
  const rejected = user.orgStatus === "rejected";
  return (
    <div className="flex min-h-dvh flex-col bg-surface-alt">
      <header className="flex items-center justify-between gap-4 border-b border-line bg-surface-raised px-5 py-3">
        <span className="flex items-center gap-3">
          <Logo height={34} />
          <span className="leading-tight text-ink">
            <span lang="hi" className="block text-[11px]">
              {site.nameHi}
            </span>
            <span className="block text-xs font-bold uppercase tracking-wide">{site.name}</span>
          </span>
        </span>
        <form action={logout}>
          <button type="submit" className="rounded bg-red-700 px-4 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white shadow-sm hover:bg-red-800">
            Logout
          </button>
        </form>
      </header>
      <main id="main-content" className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-lg rounded border border-line bg-surface-raised p-8 text-center" role="status">
          <h1 className="text-xl font-bold text-ink">{rejected ? "Your organisation was not approved" : "Waiting for approval"}</h1>
          <p className="mt-3 text-sm text-ink">
            {rejected
              ? `The administrator did not approve ${user.orgName ?? "your organisation"}.${user.orgNote ? ` Reason: ${user.orgNote}` : ""}`
              : `Thank you, ${user.name.split(" ")[0]}. The administrator has to approve ${user.orgName ?? "your organisation"} before you can use the portal. You will be able to log in and add your sites once it is approved.`}
          </p>
          <a href="" className="mt-5 inline-block text-sm font-semibold">
            Check again
          </a>
        </div>
      </main>
    </div>
  );
}
