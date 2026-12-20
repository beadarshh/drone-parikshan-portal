import type { Metadata } from "next";
import InnerPage from "@/components/shell/InnerPage";

export const metadata: Metadata = { title: "Help" };

const faqs = [
  {
    q: "Is a booking confirmed straight away?",
    a: "No. A booking is a request. It is confirmed as soon as the site owner approves it. Payment is a mock for now, so it is marked as paid automatically.",
  },
  {
    q: "What does a booking cover?",
    a: "The pad or runway, the airspace blocks your flight touches and the items you add, all reserved together. If one of them is not free, none is reserved.",
  },
  {
    q: "Why can't I see a site?",
    a: "Sites that do not fit your drone, for example because of weight, category or range, are hidden. The search results list why each hidden site was not shown.",
  },
  {
    q: "What do the zone colours mean?",
    a: "Green needs no permission. Yellow needs permission from air traffic control. Red needs permission from the central government and the zone owner.",
  },
  {
    q: "Can I bring my own equipment?",
    a: "Only where the site owner allows it. The owner sets a rule for each item, a limit and a zone on the map where it may be placed.",
  },
  {
    q: "What happens if an approval is refused?",
    a: "Everything you held is released and the reason is shown to you.",
  },
];

export default function HelpPage() {
  return (
    <InnerPage title="Help" intro="Answers to common questions about booking a site and its airspace.">
      <section id="faqs" aria-labelledby="faq-heading" className="max-w-4xl scroll-mt-4">
        <h2 id="faq-heading" className="text-lg font-bold text-ink">
          Frequently asked questions
        </h2>
        <div className="mt-3 divide-y divide-line rounded border border-line">
          {faqs.map((f) => (
            <details key={f.q} className="group p-4">
              <summary className="cursor-pointer text-sm font-semibold text-ink">{f.q}</summary>
              <p className="mt-2 text-sm text-ink">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </InnerPage>
  );
}
