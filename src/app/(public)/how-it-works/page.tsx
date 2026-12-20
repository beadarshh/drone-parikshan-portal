import type { Metadata } from "next";
import InnerPage from "@/components/shell/InnerPage";

export const metadata: Metadata = { title: "How it works" };

const steps = [
  { title: "Register your organisation", text: "Create an operator account with your organisation's PAN and address, and confirm your mobile number and email with the one-time code." },
  { title: "Add your drones", text: "Enter each drone's category, sub category and class, its take-off weight and its range. The portal uses them to show which testing sites suit your drone." },
  { title: "Find a testing site", text: "Search by place name, state or what you need. Open a testing site to see its map, its hours, its limits and its prices." },
  { title: "Choose a date, time and altitude", text: "Pick the day and the hours you want. You can also mark the part of the testing site's flying area where you will fly." },
  { title: "Select pads and items", text: "Choose the pads or runway, then add items such as a genset, charging or lodging. You can tick them in the list or click them on the map." },
  { title: "Review and send", text: "Check the summary and the estimated total, then send the request. Everything is reserved together, or nothing is." },
  { title: "Approval and confirmation", text: "The site owner approves or refuses the request. An approved booking is confirmed straight away." },
  { title: "Follow your booking", text: "Open any booking from My Bookings to see its details on the left and its place on the map on the right." },
];

export default function HowItWorksPage() {
  return (
    <InnerPage title="How it works" intro="Booking a testing site takes a few clear steps, from registering to a confirmed booking.">
      <ol className="grid max-w-5xl gap-4 md:grid-cols-2">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-4 rounded border border-line bg-surface-raised p-5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gov-navy text-sm font-semibold text-white">{i + 1}</span>
            <div>
              <h2 className="text-base font-semibold text-ink">{s.title}</h2>
              <p className="mt-1 text-sm text-muted">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </InnerPage>
  );
}
