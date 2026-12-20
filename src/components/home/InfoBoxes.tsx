import Link from "next/link";

const arrow = (
  <svg width="10" height="10" viewBox="0 0 12 12" className="mt-1.5 shrink-0 text-t23-blue dark:text-link" fill="currentColor" aria-hidden="true">
    <path d="M1 5h7L5.5 2.5 6.5 1.5 11 6l-4.5 4.5-1-1L8 7H1z" />
  </svg>
);

function Box({ title, items, more }: { title: string; items: string[]; more?: { label: string; href: string } }) {
  return (
    <div className="flex flex-col rounded bg-surface-raised p-4 text-ink shadow">
      <h3 className="flex items-center gap-2 border-b border-line pb-2 text-sm font-bold text-t23-blue dark:text-link">
        {title}
      </h3>
      <ul className="mt-3 flex-1 space-y-2 text-sm">
        {items.map((t) => (
          <li key={t} className="flex gap-2">
            {arrow}
            <span>{t}</span>
          </li>
        ))}
      </ul>
      {more && (
        <Link href={more.href} className="mt-3 self-end text-xs font-bold uppercase">
          {more.label}
        </Link>
      )}
    </div>
  );
}

// "What's new" and "How it works" boxes plus two tiles, over a dark grid band as in Template 23.
export default function InfoBoxes() {
  return (
    <section aria-label="Highlights" className="bg-grid bg-t23-navy py-10">
      <div className="mx-auto grid max-w-7xl gap-4 px-4 md:grid-cols-2 lg:grid-cols-[1fr_1fr_16rem]">
        <Box
          title="What's new"
          items={[
            "Airport zones across India are shown on the airspace map.",
            "A booking now covers the site, the airspace and items in one request.",
            "Site owners can publish their own website from the portal.",
          ]}
          more={{ label: "More", href: "/about" }}
        />
        <Box
          title="How it works"
          items={[
            "Register your organisation and add your drone details.",
            "Pick a site, the pads, the dates and the items you need.",
            "The owner approves the request and the booking is confirmed.",
          ]}
          more={{ label: "More", href: "/how-it-works" }}
        />
        <div className="grid gap-4 md:col-span-2 md:grid-cols-2 lg:col-span-1 lg:grid-cols-1">
          <Link href="/sites" className="block rounded bg-t23-charcoal p-5 text-white no-underline shadow hover:brightness-110">
            <span className="block text-2xl font-extrabold uppercase tracking-wide text-t23-yellow">Sites</span>
            <span className="mt-1 block text-lg">Find a test site</span>
          </Link>
          <Link href="/airspace" className="block rounded bg-t23-bronze p-5 text-white no-underline shadow hover:brightness-110">
            <span className="block text-2xl font-extrabold uppercase tracking-wide">Airspace</span>
            <span className="mt-1 block text-lg">Zones and permissions</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
