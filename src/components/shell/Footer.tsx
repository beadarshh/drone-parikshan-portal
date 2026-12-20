import Link from "next/link";
import { footerLinks, site } from "@/config/site";

export default function Footer() {
  return (
    <footer className="mt-12 bg-t23-charcoal text-white">
      <nav aria-label="Footer" className="border-b border-white/15">
        <ul className="mx-auto flex max-w-7xl flex-wrap justify-center gap-x-1 gap-y-1 px-4 py-3 text-xs">
          {footerLinks.map((item, i) => (
            <li key={item.href} className="flex items-center">
              {i > 0 && (
                <span className="mr-1 text-white/40" aria-hidden="true">
                  |
                </span>
              )}
              <Link href={item.href} className="px-2 py-1 text-white no-underline hover:underline">
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="mx-auto max-w-7xl px-4 py-4 text-center text-[0.6875rem] text-white/80">
        <p>© 2026 {site.name}. All rights reserved.</p>
      </div>
    </footer>
  );
}
