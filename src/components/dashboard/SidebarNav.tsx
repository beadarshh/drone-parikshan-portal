"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

export type SidebarItem = { label: string; href: string; icon: ReactNode; exact?: boolean };

const REFRESH_MS = 45_000;

// A number beside a menu item. On a narrow window, where the menu shows icons only, it sits on the corner of the icon.
function Count({ n }: { n: number }) {
  const text = n > 99 ? "99+" : String(n);
  return (
    <>
      <span className="ml-auto hidden min-w-5 items-center justify-center rounded-full bg-amber-400 px-1.5 text-[11px] font-bold leading-5 text-gov-navy lg:inline-flex" aria-hidden="true">
        {text}
      </span>
      <span className="absolute right-0.5 top-0 flex min-w-4 items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-bold leading-4 text-gov-navy lg:hidden" aria-hidden="true">
        {text}
      </span>
      <span className="sr-only">, {n} waiting</span>
    </>
  );
}

// The side menu of the dashboard. On a narrow window it shrinks to icons. "pending" is how many things are waiting
// for a decision beside each link (for example booking requests for an owner); it is read again every so often.
export default function SidebarNav({ items, pending }: { items: SidebarItem[]; pending: Record<string, number> }) {
  const pathname = usePathname();
  const [fetched, setCounts] = useState<Record<string, number> | null>(null);
  const [seen, setSeen] = useState(pending);
  // Numbers the server sends with a page win over older ones read here.
  if (seen !== pending) {
    setSeen(pending);
    setCounts(null);
  }
  const counts = fetched ?? pending;

  // The server sends the first numbers. After that they are read again when the page changes and every 45 seconds.
  useEffect(() => {
    let stop = false;
    const load = async () => {
      try {
        const res = await fetch("/api/pending", { cache: "no-store" });
        if (res.ok && !stop) setCounts((await res.json()) as Record<string, number>);
      } catch {
        // Keep the numbers on screen if the network drops.
      }
    };
    const timer = setInterval(load, REFRESH_MS);
    const onVisible = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onVisible);
    load();
    return () => {
      stop = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [pathname]);

  return (
    <nav aria-label="Dashboard" className="min-h-0 flex-1 overflow-y-auto px-2 py-3">
      <ul className="space-y-1">
        {items.map((item) => {
          const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const waiting = counts[item.href] ?? 0;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                title={waiting ? `${item.label} (${waiting} waiting)` : item.label}
                aria-current={active ? "page" : undefined}
                className={`relative flex items-center justify-center gap-2.5 rounded-md px-3 py-2 text-[13px] font-medium no-underline transition lg:justify-start ${
                  active
                    ? "bg-white/15 text-white"
                    : "text-blue-100/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="text-sm" aria-hidden="true">
                  {item.icon}
                </span>
                <span className="hidden lg:inline">{item.label}</span>
                <span className="sr-only lg:hidden">{item.label}</span>
                {waiting > 0 && <Count n={waiting} />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
