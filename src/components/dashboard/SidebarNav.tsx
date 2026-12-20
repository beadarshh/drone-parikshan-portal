"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export type SidebarItem = { label: string; href: string; icon: ReactNode; exact?: boolean };

// The side menu of the dashboard. On a narrow window it shrinks to icons.
export default function SidebarNav({ items }: { items: SidebarItem[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Dashboard" className="min-h-0 flex-1 overflow-y-auto px-2 py-3">
      <ul className="space-y-1">
        {items.map((item) => {
          const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                title={item.label}
                aria-current={active ? "page" : undefined}
                className={`flex items-center justify-center gap-2.5 rounded-md px-3 py-2 text-[13px] font-medium no-underline transition lg:justify-start ${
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
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
