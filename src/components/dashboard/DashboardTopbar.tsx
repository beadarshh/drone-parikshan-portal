"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { MenuButton } from "./DashboardShell";

// What each dashboard address is called in the top bar. An address that is not listed here (a booking, a
// site) takes the "details" name of the list above it.
const labels: Record<string, string> = {
  "/app/dashboard": "Dashboard",
  "/app/bookings": "My Bookings",
  "/app/drones": "My Drones",
  "/app/sites": "Find Testing Sites",
  "/app/book": "Book a Testing Site",
  "/owner/dashboard": "Dashboard",
  "/owner/sites": "My Testing Sites",
  "/owner/sites/new": "Add a Testing Site",
  "/owner/bookings": "Bookings",
  "/app/profile": "My Profile",
  "/owner/profile": "My Profile",
  "/admin/dashboard": "Overview",
  "/admin/organisations": "Organisations",
  "/admin/sites": "Testing Sites",
  "/admin/bookings": "Bookings",
};

const details: Record<string, string> = {
  "/app/bookings": "Booking details",
  "/app/sites": "Testing site details",
  "/owner/bookings": "Booking details",
  "/admin/bookings": "Booking details",
  "/admin/organisations": "Organisation details",
  "/owner/sites": "Edit testing site",
  "/admin/sites": "Testing site details",
};

const homes: Record<string, { href: string; label: string }> = {
  app: { href: "/app/dashboard", label: "Dashboard" },
  owner: { href: "/owner/dashboard", label: "Dashboard" },
  admin: { href: "/admin/dashboard", label: "Overview" },
};

type Crumb = { label: string; href: string };

function crumbsFor(pathname: string): Crumb[] {
  const parts = pathname.split("/").filter(Boolean);
  const home = homes[parts[0]];
  if (!home) return [];
  // "Home" is the dashboard's own start page, not the public website.
  const crumbs: Crumb[] = [{ label: "Home", href: home.href }];
  if (parts.length === 1) crumbs.push({ label: home.label, href: home.href });
  for (let i = 1; i < parts.length; i++) {
    const href = `/${parts.slice(0, i + 1).join("/")}`;
    if (href === home.href) {
      crumbs.push({ label: home.label, href });
      continue;
    }
    const parent = `/${parts.slice(0, i).join("/")}`;
    const last = parts[i];
    crumbs.push({ label: labels[href] ?? (last === "website" ? "Website" : details[parent]) ?? "Details", href });
  }
  return crumbs;
}

// The dashboard's top bar: the name of the page you are on, a breadcrumb under it, and the person's menu.
export default function DashboardTopbar({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const crumbs = crumbsFor(pathname);
  const title = crumbs[crumbs.length - 1]?.label ?? "Dashboard";

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-line bg-surface-raised px-4 sm:px-5 md:gap-4 md:px-8">
      <MenuButton />
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-lg font-bold leading-tight text-ink">{title}</h1>
        <nav aria-label="Breadcrumb" className="hidden text-xs text-muted sm:block">
          <ol className="flex flex-wrap items-center gap-1.5">
            {crumbs.map((c, i) => (
              <li key={`${i}-${c.href}`} className="flex items-center gap-1.5">
                {i > 0 && <span aria-hidden="true">/</span>}
                {i === crumbs.length - 1 ? (
                  <span aria-current="page">{c.label}</span>
                ) : (
                  <Link href={c.href}>{c.label}</Link>
                )}
              </li>
            ))}
          </ol>
        </nav>
      </div>
      <div className="flex shrink-0 items-center gap-3">{children}</div>
    </header>
  );
}
