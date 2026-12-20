import type { Metadata } from "next";
import InnerPage from "@/components/shell/InnerPage";

export const metadata: Metadata = { title: "Help" };

const faqs = [
  {
    q: "Is a booking confirmed straight away?",
    a: "A booking is a request until the site owner approves it. Once approved, it is confirmed straight away.",
  },
  {
    q: "What does a booking cover?",
    a: "The pads or runway you choose and the items you add, all reserved together. If one of them is not free, none is reserved.",
  },
  {
    q: "Why can't I see a testing site?",
    a: "Use the drone check on the Find Testing Sites page in your dashboard. It shows which testing sites suit each of your drones and why a testing site does not, for example because of weight, class or range.",
  },
  {
    q: "What do I need to register?",
    a: "Your organisation's name, PAN and address, and a mobile number and email address to receive the one-time code.",
  },
  {
    q: "Can I bring my own equipment?",
    a: "Only where the site owner allows it. The owner sets a limit for each item and a zone on the map where it may be placed.",
  },
  {
    q: "What happens if my request is refused?",
    a: "Everything you held is released and the owner's reason is shown on the booking.",
  },
  {
    q: "Can I change my details?",
    a: "Yes. Open My Profile in your dashboard to update your name, mobile number and organisation details.",
  },
];

export default function HelpPage() {
  return (
    <InnerPage title="Help" intro="Answers to common questions about booking a site.">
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
