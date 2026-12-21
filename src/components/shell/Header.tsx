import Image from "next/image";
import Link from "next/link";
import { site } from "@/config/site";
import Logo from "./Logo";

// Emblem and portal name on the left; tagline and Swachh Bharat logo on the right.
export default function Header() {
  return (
    <header className="relative z-20 bg-surface-raised py-4 shadow-sm">
      <div className="page-container flex items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-3 no-underline" aria-label={`${site.name}, home`}>
          <span className="flex h-20 min-w-16 items-center justify-center">
            <Logo height={80} />
          </span>
          <span className="ml-1 flex flex-col leading-tight text-ink">
            <span lang="hi" className="text-lg font-bold md:text-xl">
              {site.nameHi}
            </span>
            <span className="text-sm font-bold uppercase tracking-wide md:text-lg">{site.name}</span>
          </span>
        </Link>

        <div className="flex items-center gap-6">
          <div className="hidden flex-col items-end border-r border-line pr-5 text-right md:flex lg:pr-8">
            <span className="whitespace-nowrap text-sm font-bold uppercase leading-snug tracking-wider text-link md:text-base lg:text-lg lg:tracking-widest">
              {site.tagline.split(" ").slice(0, 3).join(" ")}
              <br />
              {site.tagline.split(" ").slice(3).join(" ")}
            </span>
          </div>
          <Image
            src="/images/swachh-bharat.png"
            alt="Swachh Bharat"
            width={1000}
            height={750}
            className="hidden h-20 w-auto sm:block"
          />
        </div>
      </div>
    </header>
  );
}
