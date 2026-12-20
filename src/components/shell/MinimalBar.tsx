import Link from "next/link";
import { site } from "@/config/site";
import DarkModeToggle from "./DarkModeToggle";
import Logo from "./Logo";

// A slim bar for login, register and the dashboards. The website's top bar, header and menu are not used here.
export default function MinimalBar() {
  return (
    <header className="border-b border-line bg-surface-raised">
      <div className="mx-auto flex max-w-[96rem] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-2">
        <Link href="/" className="flex items-center gap-3 no-underline" aria-label={`${site.name}, website home`}>
          <Logo height={40} />
          <span className="leading-tight text-ink">
            <span lang="hi" className="block text-xs">
              {site.nameHi}
            </span>
            <span className="block text-sm font-bold uppercase tracking-wide">{site.name}</span>
          </span>
        </Link>

        <div className="flex items-center gap-4 text-xs">
          <DarkModeToggle />
          <Link href="/" className="font-semibold text-link">
            Back to website
          </Link>
        </div>
      </div>
    </header>
  );
}
