import type { Metadata } from "next";
import InnerPage from "@/components/shell/InnerPage";

export const metadata: Metadata = { title: "About Us" };

const sections = [
  {
    heading: "What the portal does",
    body: [
      "The Drone Parikshan Portal lets drone operators find a testing site and book it online. Each testing site shows its map, its pads or runway, what it offers and what it costs, so you know what you are booking before you ask.",
      "One booking request covers the pads, the runway and the items you choose, such as power, charging, lodging and meals. If any part is already taken, nothing is reserved and you are told what to change.",
    ],
  },
  {
    heading: "Who it is for",
    body: [
      "Operators and organisations that need a place to test or fly a drone. You register your organisation, add your drones and book the testing sites that suit them.",
    ],
  },
  {
    heading: "How a booking is confirmed",
    body: [
      "You send a request for a date and time. The site owner reviews it and approves or refuses it. An approved booking is confirmed straight away, and you can open it at any time to see where and when it is.",
    ],
  },
];

export default function AboutPage() {
  return (
    <InnerPage
      title="About Us"
      intro="The Drone Parikshan Portal is where drone operators find and book testing sites."
    >
      <div className="space-y-8">
        {sections.map((s) => (
          <section key={s.heading} className="border-b border-line pb-6 last:border-0">
            <h2 className="text-lg font-bold text-ink">{s.heading}</h2>
            {s.body.map((p) => (
              <p key={p} className="mt-3 max-w-4xl text-sm text-ink">
                {p}
              </p>
            ))}
          </section>
        ))}
      </div>
    </InnerPage>
  );
}
