import type { Metadata } from "next";
import InnerPage from "@/components/shell/InnerPage";

export const metadata: Metadata = { title: "How it works" };

const operatorSteps = [
  "Register your organisation and add your drone details.",
  "Search for sites. Only sites that fit your drone are shown, and hidden ones come with a reason.",
  "Choose a site, the pads or runway, the date, the time and the altitude.",
  "See the airspace your flight touches and the zone colour of each block.",
  "Add items: ones the site provides, and ones you bring, placed on the map.",
  "Check availability, then hold everything in one step.",
  "The owner approves the request.",
  "Your booking is confirmed straight away. Payment is a mock for now.",
];

const ownerSteps = [
  "Register your organisation.",
  "Create a site and draw its boundary and flying area on the map.",
  "Place pads and a runway, and add the items you offer with stock and prices.",
  "Set open hours, limits and the rules for items operators bring.",
  "Click Go Live and the site appears in search.",
  "Publish your own website for the site if you want one.",
  "Approve or reject booking requests from your requests queue.",
];

function Steps({ title, steps }: { title: string; steps: string[] }) {
  return (
    <section>
      <h2 className="text-lg font-bold text-ink">{title}</h2>
      <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-ink">
        {steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
    </section>
  );
}

export default function HowItWorksPage() {
  return (
    <InnerPage title="How it works" intro="A booking moves from search to confirmation in a few clear steps.">
      <div className="grid max-w-5xl gap-10 md:grid-cols-2">
        <Steps title="For operators" steps={operatorSteps} />
        <Steps title="For site owners" steps={ownerSteps} />
      </div>
    </InnerPage>
  );
}
