"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FaChevronDown } from "react-icons/fa";
import { authNav, mainNav } from "@/config/site";

const item = "flex items-center gap-1 px-3 py-4 text-sm font-medium text-white no-underline transition hover:bg-white hover:text-gov-blue";

// The sticky blue menu bar. Sub-menus open on hover or keyboard focus; on small screens it becomes a menu button.
export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => (pathname === href ? ("page" as const) : undefined);
  const underline = (href: string) => (pathname === href ? "border-b-4 border-accent-soft" : "border-b-4 border-transparent");

  return (
    <nav aria-label="Main" className="sticky top-0 z-50 bg-gov-blue text-white shadow-md">
      <div className="container mx-auto flex items-center justify-between px-4">
        <button
          type="button"
          className="my-2 inline-flex items-center gap-2 rounded border border-white/60 px-3 py-1.5 text-sm font-semibold text-white md:hidden"
          aria-expanded={open}
          aria-controls="main-menu"
          onClick={() => setOpen((v) => !v)}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
          Menu
        </button>

        <ul
          id="main-menu"
          className={`${open ? "flex" : "hidden"} absolute left-0 right-0 top-full z-30 flex-col bg-gov-blue shadow-lg md:static md:flex md:flex-row md:items-center md:space-x-1 md:shadow-none lg:space-x-4`}
        >
          <li>
            <Link href="/" aria-current={active("/")} className={`${item} ${underline("/")}`} onClick={() => setOpen(false)}>
              Home
            </Link>
          </li>
          {mainNav.map((nav) => (
            <li key={nav.label} className="group relative">
              <Link
                href={nav.href}
                aria-current={active(nav.href)}
                className={`${item} ${underline(nav.href)}`}
                onClick={() => setOpen(false)}
              >
                {nav.label}
                {nav.children && <FaChevronDown className="h-3 w-3 hidden md:block" aria-hidden="true" />}
              </Link>
              {nav.children && (
                <ul className="bg-gov-deep/30 md:invisible md:absolute md:left-0 md:top-full md:w-52 md:border-t-2 md:border-accent-soft md:bg-surface-raised md:py-2 md:text-ink md:opacity-0 md:shadow-xl md:transition-all md:duration-300 md:group-focus-within:visible md:group-focus-within:opacity-100 md:group-hover:visible md:group-hover:opacity-100">
                  {nav.children.map((child) => (
                    <li key={child.href}>
                      <Link
                        href={child.href}
                        className="block py-2 pl-8 pr-4 text-sm text-white no-underline hover:bg-white/10 md:pl-4 md:text-ink md:hover:bg-surface-alt md:hover:text-link"
                        onClick={() => setOpen(false)}
                      >
                        {child.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
          <li className="border-t border-white/20 md:hidden" aria-hidden="true" />
          {authNav.map((nav) => (
            <li key={nav.href} className="md:hidden">
              <Link href={nav.href} aria-current={active(nav.href)} className={item} onClick={() => setOpen(false)}>
                {nav.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
