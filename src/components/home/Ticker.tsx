"use client";

import { useState } from "react";

const updates = [
  { tag: "New", text: "Choose pads and items on the map when you book a site." },
  { tag: "Update", text: "A booking is confirmed as soon as the site owner approves it." },
  { tag: "Help", text: "Read the FAQs on how to register, book and track a booking." },
];

// "Latest updates" strip over the bottom of the hero image. It scrolls, and can be paused.
export default function Ticker() {
  const [paused, setPaused] = useState(false);

  return (
    <div className="absolute bottom-0 left-0 z-20 w-full border-t border-white/5 bg-gov-navy/95 text-white backdrop-blur-lg">
    <div className="container mx-auto flex">
      <div className="flex shrink-0 items-center bg-accent px-4 py-3 text-xs font-semibold tracking-wide md:px-8 md:py-4 md:text-sm">
        Latest updates
      </div>
      <div className="flex flex-grow items-center overflow-hidden">
        <div
          className="animate-marquee whitespace-nowrap py-3 text-xs font-normal text-white md:py-4 md:text-sm"
          style={{ animationPlayState: paused ? "paused" : "running" }}
        >
          {updates.map((u) => (
            <span key={u.tag} className="mr-32 inline-flex items-center gap-3">
              <span className="font-semibold text-accent-soft">{u.tag}:</span> {u.text}
            </span>
          ))}
        </div>
      </div>
      <button
        type="button"
        onClick={() => setPaused((p) => !p)}
        aria-label={paused ? "Resume updates" : "Pause updates"}
        aria-pressed={paused}
        className="flex shrink-0 items-center px-4 hover:bg-white/10"
      >
        {paused ? (
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
            <path d="M2 1l9 5-9 5z" />
          </svg>
        ) : (
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
            <rect x="1" y="1" width="3.5" height="10" />
            <rect x="7.5" y="1" width="3.5" height="10" />
          </svg>
        )}
      </button>
    </div>
    </div>
  );
}
