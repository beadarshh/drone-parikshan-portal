"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { FaBars, FaTimes } from "react-icons/fa";

const MenuContext = createContext<{ open: boolean; toggle: () => void }>({ open: false, toggle: () => {} });

// The dashboard's frame. On a phone the side menu is hidden and opens over the page from a button in the top bar.
// On a tablet it is a narrow strip of icons, and from a laptop up it shows the full menu beside the page.
export default function DashboardShell({ sidebar, topbar, children }: { sidebar: ReactNode; topbar: ReactNode; children: ReactNode }) {
  const pathname = usePathname();
  // The menu is open for the page it was opened on, so going to another page closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenOn(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // On a phone a table shows each row as a card with the column name above each value (see .stack-table in
  // globals.css). The names are written as CSS rules in a style element of our own, so no attribute or element
  // inside the page is touched, which would make React report a mismatch while it is still attaching to the page.
  const mainRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const main = mainRef.current;
    if (!main) return;
    const style = document.createElement("style");
    style.setAttribute("data-table-labels", "");
    document.head.appendChild(style);

    // A selector for one element, from the page's main area down, by position.
    const pathTo = (el: Element) => {
      const parts: string[] = [];
      for (let node: Element | null = el; node && node !== main; node = node.parentElement) {
        const index = node.parentElement ? [...node.parentElement.children].indexOf(node) + 1 : 1;
        parts.unshift(`${node.tagName.toLowerCase()}:nth-child(${index})`);
      }
      return `#main-content > ${parts.join(" > ")}`;
    };

    const label = () => {
      const rules: string[] = [];
      main.querySelectorAll("table.stack-table").forEach((table) => {
        const base = pathTo(table);
        [...table.querySelectorAll("thead th")].forEach((th, i) => {
          const hidden = th.querySelector(".sr-only") && th.textContent === th.querySelector(".sr-only")?.textContent;
          const name = hidden ? "" : (th.textContent ?? "").trim();
          if (name) rules.push(`${base} > tbody > tr > td:nth-child(${i + 1}):not([colspan])::before{content:${JSON.stringify(name)}}`);
        });
      });
      // Only where the table is stacked (below the lg width); wider screens keep the normal table.
      style.textContent = rules.length ? `@media (max-width: 63.99rem){${rules.join("\n")}}` : "";
      main.setAttribute("data-stack", "");
    };

    label();
    const watcher = new MutationObserver(label);
    watcher.observe(main, { childList: true, subtree: true });
    return () => {
      watcher.disconnect();
      style.remove();
    };
  }, []);

  return (
    <MenuContext.Provider value={{ open, toggle: () => setOpenOn(open ? null : pathname) }}>
      <div className="flex h-dvh overflow-hidden bg-surface-alt">
        <div className={`fixed inset-0 z-30 bg-black/50 md:hidden ${open ? "" : "hidden"}`} onClick={() => setOpenOn(null)} aria-hidden="true" />
        <aside
          id="dashboard-menu"
          className={`fixed inset-y-0 left-0 z-40 flex w-64 max-w-[85vw] flex-col bg-gov-navy text-white shadow-xl transition-transform duration-200 md:static md:z-auto md:w-14 md:max-w-none md:shrink-0 md:translate-x-0 md:shadow-none lg:w-56 ${
            open ? "translate-x-0" : "-translate-x-full max-md:invisible"
          }`}
        >
          <button
            type="button"
            onClick={() => setOpenOn(null)}
            aria-label="Close the menu"
            className="absolute right-2 top-4 z-10 flex h-8 w-8 items-center justify-center rounded text-white/80 hover:bg-white/10 md:hidden"
          >
            <FaTimes aria-hidden="true" />
          </button>
          {sidebar}
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {topbar}
          <main ref={mainRef} id="main-content" tabIndex={-1} className="min-h-0 flex-1 overflow-y-auto p-4 outline-none sm:p-5 md:p-8">
            {children}
          </main>
        </div>
      </div>
    </MenuContext.Provider>
  );
}

// The button in the top bar that opens the menu. It is only shown on a phone.
export function MenuButton() {
  const { open, toggle } = useContext(MenuContext);
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Open the menu"
      aria-expanded={open}
      aria-controls="dashboard-menu"
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-line text-ink hover:bg-surface-alt md:hidden"
    >
      <FaBars aria-hidden="true" />
    </button>
  );
}
