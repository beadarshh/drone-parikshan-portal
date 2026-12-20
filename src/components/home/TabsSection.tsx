"use client";

import { useId, useState } from "react";

const tabs = [
  {
    id: "operators",
    label: "For operators",
    items: [
      "Register your organisation and add your drone details",
      "Search for sites that fit your drone",
      "Choose pads, dates, time and altitude",
      "See the airspace your flight touches",
      "Add items such as power, charging and lodging",
      "Request a booking and track its approval",
    ],
  },
  {
    id: "owners",
    label: "For site owners",
    items: [
      "Register your organisation and your site",
      "Draw the boundary and the flying area on the map",
      "Place pads, a runway and the items you offer",
      "Set your open hours, limits and rules",
      "Go live when you are ready",
      "Approve or reject booking requests",
    ],
  },
  {
    id: "airspace",
    label: "Airspace",
    items: [
      "Green zone: no permission needed",
      "Yellow zone: permission from air traffic control",
      "Red zone: permission from the central government and the zone owner",
      "Zones around airports are drawn on the map",
      "The permission each zone needs is shown before you book",
      "Airspace is booked together with the site",
    ],
  },
  {
    id: "approvals",
    label: "Approvals",
    items: [
      "Site owner approval for each site you book",
      "Item approval where the owner requires it",
      "Yellow and red zone permissions are for you to arrange before you fly",
      "A refusal releases everything you held",
      "Confirmation as soon as the owner approves",
    ],
  },
];

// Blue panel with four tabs and an "Important information" box, as in Template 23.
export default function TabsSection() {
  const [active, setActive] = useState(0);
  const base = useId();

  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    setActive(next);
    document.getElementById(`${base}-tab-${next}`)?.focus();
  };

  return (
    <section aria-label="Guides" className="mx-auto max-w-7xl px-4 py-10">
      <div className="grid overflow-hidden rounded lg:grid-cols-[1fr_20rem]">
        <div className="bg-t23-blue text-white">
          <div role="tablist" aria-label="Guides" className="flex flex-wrap gap-1 bg-surface-raised px-2 pt-2">
            {tabs.map((t, i) => (
              <button
                key={t.id}
                id={`${base}-tab-${i}`}
                role="tab"
                type="button"
                aria-selected={active === i}
                aria-controls={`${base}-panel-${i}`}
                tabIndex={active === i ? 0 : -1}
                onClick={() => setActive(i)}
                onKeyDown={(e) => onKey(e, i)}
                className={`border border-b-0 px-4 py-2 text-xs font-bold uppercase tracking-wide ${
                  active === i
                    ? "border-line bg-surface-raised text-t23-blue dark:text-link"
                    : "border-t23-charcoal bg-t23-charcoal text-white hover:bg-black"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          {tabs.map((t, i) => (
            <div
              key={t.id}
              id={`${base}-panel-${i}`}
              role="tabpanel"
              aria-labelledby={`${base}-tab-${i}`}
              hidden={active !== i}
              className="p-5"
            >
              <ul className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
                {t.items.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span aria-hidden="true">&bull;</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <aside className="flex items-start gap-3 bg-[#e8f1fa] p-5 text-sm text-black dark:bg-surface-alt dark:text-ink">
          <svg width="34" height="34" viewBox="0 0 24 24" className="shrink-0 text-t23-blue dark:text-link" fill="currentColor" aria-hidden="true">
            <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-6h2zm0-8h-2V7h2z" />
          </svg>
          <div>
            <h3 className="font-bold">Important information</h3>
            <p className="mt-1">
              A booking is a request. It is confirmed as soon as the site owner approves it. Payment is a mock for now.
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
