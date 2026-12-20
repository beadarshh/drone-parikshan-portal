"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

type FrameState = { expanded: boolean; toggle: () => void };
const FrameContext = createContext<FrameState | null>(null);

// The map reads this to show its Expand / Close button. It is null when a map is used without a frame.
export const useMapFrame = () => useContext(FrameContext);

// Height for the box that holds a map: a fixed height on the page, and the rest of the window when expanded.
export const mapBoxClass = "group-data-[expanded=true]:h-auto group-data-[expanded=true]:min-h-0 group-data-[expanded=true]:flex-1";

// Wraps a map and the controls around it. The Expand button (drawn inside the map) opens everything in this frame
// over the whole window: the map, its controls and, if given, a side panel with the filters or tools.
export default function MapFrame({ title, panel, children }: { title: string; panel?: ReactNode; children: ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  const toggle = useCallback(() => setExpanded((e) => !e), []);
  const state = useMemo(() => ({ expanded, toggle }), [expanded, toggle]);

  useEffect(() => {
    if (!expanded) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [expanded]);

  return (
    <FrameContext.Provider value={state}>
      <div
        data-expanded={expanded}
        role={expanded ? "dialog" : undefined}
        aria-modal={expanded || undefined}
        aria-label={expanded ? title : undefined}
        className={expanded ? "group fixed inset-0 z-[1000] flex flex-col gap-3 bg-surface p-3" : "group"}
      >
        {expanded && (
          <div className="flex shrink-0 items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-ink">{title}</h2>
            <button type="button" onClick={toggle} className="rounded border border-line bg-surface-raised px-4 py-1.5 text-sm font-semibold text-ink hover:bg-surface-alt">
              Close
            </button>
          </div>
        )}
        <div className={expanded ? "flex min-h-0 flex-1 gap-3" : undefined}>
          {expanded && panel && <aside className="w-96 max-w-[40vw] shrink-0 overflow-y-auto rounded border border-line bg-surface-raised p-4">{panel}</aside>}
          <div className={expanded ? "flex min-h-0 min-w-0 flex-1 flex-col" : undefined}>{children}</div>
        </div>
      </div>
    </FrameContext.Provider>
  );
}
