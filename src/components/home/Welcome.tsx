import Link from "next/link";
import { site } from "@/config/site";

// "Welcome to ..." block with a sign-up card, as the minister block in Template 23.
export default function Welcome() {
  return (
    <section aria-labelledby="welcome-heading" className="mx-auto grid max-w-7xl gap-8 px-4 py-10 lg:grid-cols-[1fr_20rem]">
      <div>
        <h2 id="welcome-heading" className="border-b border-line pb-2 text-lg">
          <span className="text-sm text-muted">Welcome to </span>
          <span className="text-2xl font-bold text-t23-blue dark:text-link">{site.name}</span>
        </h2>
        <p className="mt-4 text-sm text-ink">
          The portal is one place to book a drone test site and the airspace above it. Site owners draw their site on a
          map, list what they offer and set their rules. Operators register their drones, find sites that fit and ask
          for a booking that covers the site, the airspace and the items they need.
        </p>
        <p className="mt-3 text-sm text-ink">
          Every booking is checked in a single step, so a pad, a block of airspace or an item such as a genset can never
          be sold twice. Where a zone needs permission, the portal shows which one before you pay.
        </p>
        <Link
          href="/about"
          className="mt-5 inline-flex items-stretch text-xs font-bold uppercase tracking-wide no-underline"
        >
          <span className="bg-t23-blue px-4 py-2.5 text-white hover:bg-t23-blue-dark">Read more</span>
          <span className="flex items-center bg-t23-yellow px-3 text-black" aria-hidden="true">
           
          </span>
        </Link>
      </div>

      <aside aria-label="Get started" className="rounded border border-line bg-surface-alt p-5">
        <h3 className="text-center text-sm font-bold text-ink">Get started</h3>
        <div className="mt-4 grid gap-3 text-sm">
          <Link
            href="/register"
            className="rounded bg-t23-blue px-4 py-2.5 text-center font-semibold text-white no-underline hover:bg-t23-blue-dark"
          >
            Register as an operator
          </Link>
          <Link
            href="/register"
            className="rounded border border-t23-blue px-4 py-2.5 text-center font-semibold text-t23-blue no-underline hover:bg-t23-blue/10 dark:text-link"
          >
            Register as a site owner
          </Link>
          <p className="text-center text-xs text-muted">
            Already registered?{" "}
            <Link href="/login" className="font-semibold">
              Login
            </Link>
          </p>
        </div>
      </aside>
    </section>
  );
}
