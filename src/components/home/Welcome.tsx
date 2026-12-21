import Link from "next/link";
import { site } from "@/config/site";

// The welcome block: what the portal is for, and how to start.
export default function Welcome() {
  return (
    <section aria-labelledby="welcome-heading" className="content-container grid gap-8 px-4 py-12 lg:grid-cols-[1fr_20rem]">
      <div>
        <h2 id="welcome-heading" className="border-b border-line pb-3 text-2xl font-semibold text-ink">
          Welcome to <span className="text-t23-blue dark:text-link">{site.name}</span>
        </h2>
        {/* The text fills the width beside the Get started box, in two columns on a wide screen. */}
        <div className="mt-4 space-y-3 text-base text-ink xl:columns-2 xl:gap-12 xl:space-y-0">
          <p className="break-inside-avoid">
            The portal helps drone operators find a testing site and book it. Register your organisation, add your drones, choose a site
            that suits them and send one booking request for the pads, runway and items you need, such as power, charging and lodging.
          </p>
          <p className="break-inside-avoid xl:mt-0">
            Each request is checked as a whole, so a pad or an item can never be booked by two operators at the same time. Once the
            site owner approves your request, the booking is confirmed.
          </p>
        </div>
        <Link href="/about" className="mt-5 inline-block rounded bg-t23-blue px-5 py-2.5 text-sm font-semibold text-white no-underline hover:bg-t23-blue-dark">
          Read more
        </Link>
      </div>

      <aside aria-label="Get started" className="rounded border border-line bg-surface-alt p-5">
        <h3 className="text-base font-semibold text-ink">Get started</h3>
        <div className="mt-4 grid gap-3 text-sm">
          <Link href="/register" className="rounded bg-t23-blue px-4 py-2.5 text-center font-semibold text-white no-underline hover:bg-t23-blue-dark">
            Register
          </Link>
          <Link href="/login" className="rounded border border-t23-blue px-4 py-2.5 text-center font-semibold text-t23-blue no-underline hover:bg-t23-blue/10 dark:text-link">
            Login
          </Link>
          <Link href="/sites" className="text-center font-semibold">
            Browse testing sites
          </Link>
        </div>
      </aside>
    </section>
  );
}
