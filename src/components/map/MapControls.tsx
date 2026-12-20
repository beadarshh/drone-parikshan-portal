"use client";

import { zoneInfo } from "@/config/airspace";

// Satellite / street switch and the colour key, shared by the read-only maps.
export function BasemapSwitch({ value, onChange }: { value: "street" | "satellite"; onChange: (v: "street" | "satellite") => void }) {
  return (
    <div className="inline-flex overflow-hidden rounded border border-line text-sm" role="group" aria-label="Map type">
      {(["satellite", "street"] as const).map((b) => (
        <button
          key={b}
          type="button"
          aria-pressed={value === b}
          onClick={() => onChange(b)}
          className={`px-3 py-1.5 font-semibold capitalize ${value === b ? "bg-t23-blue text-white" : "bg-surface-raised text-ink hover:bg-surface-alt"}`}
        >
          {b}
        </button>
      ))}
    </div>
  );
}

export function ZoneKey({ site = false, flight = false }: { site?: boolean; flight?: boolean }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted" aria-label="Map key">
      <li className="flex items-center gap-1.5">
        <span className="inline-block h-3 w-5 border" style={{ borderColor: zoneInfo.yellow.colour, backgroundColor: `${zoneInfo.yellow.colour}33` }} /> Yellow zone
      </li>
      <li className="flex items-center gap-1.5">
        <span className="inline-block h-3 w-5 border" style={{ borderColor: zoneInfo.red.colour, backgroundColor: `${zoneInfo.red.colour}33` }} /> Red zone
      </li>
      {site && (
        <>
          <li className="flex items-center gap-1.5">
            <span className="inline-block h-3 w-5 border-2 border-t23-blue bg-t23-blue/10" /> Site boundary
          </li>
          <li className="flex items-center gap-1.5">
            <span className="inline-block h-3 w-5 border-2 border-dashed border-green-700 bg-green-600/20" /> Flying area
          </li>
        </>
      )}
      {flight && (
        <li className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-5 border-2 border-purple-700 bg-purple-600/25" /> Your flying area
        </li>
      )}
    </ul>
  );
}
