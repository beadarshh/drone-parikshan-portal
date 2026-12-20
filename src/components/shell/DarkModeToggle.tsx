"use client";

import { useSyncExternalStore } from "react";
import { getA11yServerSnapshot, getA11ySnapshot, subscribeA11y, updateA11y } from "@/lib/a11y";

// A single dark mode switch for the dashboard's top bar.
export default function DarkModeToggle() {
  const a11y = useSyncExternalStore(subscribeA11y, getA11ySnapshot, getA11yServerSnapshot);
  return (
    <button
      type="button"
      aria-pressed={a11y.dark}
      aria-label="Dark mode"
      title="Dark mode"
      onClick={() => updateA11y({ dark: !a11y.dark })}
      className="inline-flex h-8 w-8 items-center justify-center rounded border border-line bg-surface-alt text-ink hover:border-gov-blue hover:text-link"
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
    </button>
  );
}
