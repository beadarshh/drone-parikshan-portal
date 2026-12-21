"use client";

import { useId, useState } from "react";

const tabs = [
  {
    id: "register",
    label: "Register",
    items: [
      "Register your organisation with its PAN and address",
      "Verify your mobile number and email with the one-time code",
      "Add each drone with its category, sub category and class",
      "Update your details later from My Profile",
    ],
  },
  {
    id: "sites",
    label: "Choose a testing site",
    items: [
      "Search by place name, state or what you need",
      "Check a testing site against one of your drones",
      "Open a testing site to see its map, hours, limits and prices",
      "Compare testing sites side by side in the dashboard list",
    ],
  },
  {
    id: "pads",
    label: "Pads and items",
    items: [
      "Tick the pads or runway you want to use",
      "Add items such as a genset, charging or lodging",
      "Bring your own equipment where the testing site allows it",
      "Mark your own flying area inside the testing site's flying area",
    ],
  },
  {
    id: "booking",
    label: "Your booking",
    items: [
      "Send one request for everything you chose",
      "The site owner approves or refuses it",
      "An approved booking is confirmed straight away",
      "Open any booking to see where and when it is",
    ],
  },
];

// Four short guides in tabs.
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
    <section aria-labelledby="guides-heading" className="content-container px-4 py-12">
      <h2 id="guides-heading" className="text-2xl font-semibold text-ink">
        Guides
      </h2>
      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="rounded border border-line bg-surface-raised">
          <div role="tablist" aria-label="Guides" className="flex flex-wrap border-b border-line">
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
                className={`-mb-px border-b-2 px-5 py-3 text-sm font-semibold ${
                  active === i ? "border-t23-blue text-t23-blue dark:text-link" : "border-transparent text-muted hover:text-ink"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          {tabs.map((t, i) => (
            <div key={t.id} id={`${base}-panel-${i}`} role="tabpanel" aria-labelledby={`${base}-tab-${i}`} hidden={active !== i} className="p-5">
              <ul className="grid gap-x-8 gap-y-3 text-sm text-ink sm:grid-cols-2">
                {t.items.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-t23-blue" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <aside className="rounded border border-line bg-surface-alt p-5 text-sm text-ink">
          <h3 className="text-base font-semibold">Good to know</h3>
          <p className="mt-2">A booking is a request. It is confirmed as soon as the site owner approves it.</p>
        </aside>
      </div>
    </section>
  );
}
