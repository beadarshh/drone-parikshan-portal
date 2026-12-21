import Link from "next/link";

const steps = [
  { title: "Register", text: "Create an operator account for your organisation and add your drones." },
  { title: "Choose a testing site", text: "Search by place or by what you need, and open a testing site to see its map, rules and prices." },
  { title: "Select pads and items", text: "Pick the pads or runway, then add power, charging, lodging or meals from the same page." },
  { title: "Send the request", text: "The site owner approves it and your booking is confirmed. You can follow it on your dashboard." },
];

// A plain four-step guide to booking, between the welcome text and the site list.
export default function InfoBoxes() {
  return (
    <section aria-labelledby="steps-heading" className="border-y border-line bg-surface-alt py-12">
      <div className="container mx-auto px-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="steps-heading" className="text-2xl font-semibold text-ink">
            How to book a site
          </h2>
          <Link href="/how-it-works" className="text-sm font-semibold">
            Read the full guide
          </Link>
        </div>
        <ol className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title} className="rounded border border-line bg-surface-raised p-5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gov-navy text-sm font-semibold text-white">{i + 1}</span>
              <h3 className="mt-3 text-base font-semibold text-ink">{s.title}</h3>
              <p className="mt-1 text-sm text-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
