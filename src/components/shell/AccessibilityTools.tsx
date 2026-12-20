"use client";

import { useState, useSyncExternalStore } from "react";
import {
  FONT_SIZES,
  getA11yServerSnapshot,
  getA11ySnapshot,
  subscribeA11y,
  updateA11y,
} from "@/lib/a11y";

const btn =
  "inline-flex h-6 min-w-6 items-center justify-center rounded border border-line bg-surface-alt px-1.5 text-[11px] font-bold text-ink hover:border-gov-blue hover:text-link disabled:opacity-40";

// Text size, dark mode and the language switch shown in the top bar.
export default function AccessibilityTools({ showLanguage = false }: { showLanguage?: boolean }) {
  const a11y = useSyncExternalStore(subscribeA11y, getA11ySnapshot, getA11yServerSnapshot);
  const [notice, setNotice] = useState("");

  const index = FONT_SIZES.indexOf(a11y.fs as (typeof FONT_SIZES)[number]);
  const step = (delta: number) => {
    const next = FONT_SIZES[Math.min(FONT_SIZES.length - 1, Math.max(0, (index === -1 ? 1 : index) + delta))];
    updateA11y({ fs: next });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-1" role="group" aria-label="Text size">
        <button type="button" className={btn} onClick={() => step(-1)} disabled={index === 0} aria-label="Decrease text size">
          A-
        </button>
        <button type="button" className={btn} onClick={() => updateA11y({ fs: 100 })} aria-label="Reset text size">
          A
        </button>
        <button type="button" className={btn} onClick={() => step(1)} disabled={index === FONT_SIZES.length - 1} aria-label="Increase text size">
          A+
        </button>
      </div>
      <button
        type="button"
        className={btn}
        aria-pressed={a11y.dark}
        onClick={() => updateA11y({ dark: !a11y.dark })}
        aria-label="Dark mode"
        title="Dark mode"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        </svg>
      </button>
      {showLanguage && (
        <>
          <label className="sr-only" htmlFor="lang">
            Language
          </label>
          <select
            id="lang"
            className="h-6 border border-line bg-surface-raised px-1 text-[11px] text-ink outline-none hover:border-gov-blue"
            value="en"
            onChange={(e) => {
              if (e.target.value !== "en") setNotice("Hindi translation is coming soon.");
            }}
          >
            <option value="en">English</option>
            <option value="hi">हिंदी</option>
          </select>
        </>
      )}
      <span className="sr-only" role="status" aria-live="polite">
        {notice}
      </span>
      {notice && (
        <span className="text-[11px] text-muted" aria-hidden="true">
          {notice}
        </span>
      )}
    </div>
  );
}
