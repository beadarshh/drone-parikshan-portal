import type { Metadata } from "next";
import InnerPage from "@/components/shell/InnerPage";

export const metadata: Metadata = { title: "About Us" };

const sections = [
  {
    heading: "One booking for the site and the airspace",
    body: [
      "Testing a drone needs ground and sky at the same time: a pad or runway to launch from, and the airspace above it. The Drone Parikshan Portal sells both in a single booking, so an operator never holds a site that has no clear airspace, or the other way round.",
      "Pads, airspace blocks and items such as gensets or rooms are reserved together in one step. If any of them is taken, nothing is reserved and the portal offers the nearest free alternatives.",
    ],
  },
  {
    heading: "For site owners",
    body: [
      "Owners draw their site on a map, place pads and a runway, and list what they provide, such as power, charging, lodging, meals and fuel. They set their own limits and rules, and decide what operators may bring in. The portal never offers an item or a flight type that the owner's setup does not allow.",
    ],
  },
  {
    heading: "For operators",
    body: [
      "Operators register their organisation and drone details, search for sites that fit, and send one request that covers the site, the airspace and the items. The portal shows which airspace zones the flight touches and which permissions they need.",
    ],
  },
];

export default function AboutPage() {
  return (
    <InnerPage
      title="About Us"
      intro="The Drone Parikshan Portal is a booking engine for drone test sites and the airspace above them."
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
