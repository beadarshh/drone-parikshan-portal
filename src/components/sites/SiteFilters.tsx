"use client";

import { useId } from "react";
import { inputClass, primaryButton } from "@/components/auth/fields";
import { emptyFilters, needOptions, type SiteFilterState } from "./types";

export type DroneOption = { id: string; name: string; mtow_kg: number; drone_class: string };

// The search boxes for the Find Testing Sites screens. They filter as you type, so the same set can sit beside the list and
// inside the expanded map. The drone choice appears only for operators.
export default function SiteFilters({
  value,
  onChange,
  states,
  drones,
}: {
  value: SiteFilterState;
  onChange: (next: SiteFilterState) => void;
  states: string[];
  drones?: DroneOption[];
}) {
  const uid = useId();
  const set = (patch: Partial<SiteFilterState>) => onChange({ ...value, ...patch });

  return (
    <form className="space-y-5 text-sm" aria-label="Filter testing sites" onSubmit={(e) => e.preventDefault()}>
      <div>
        <label htmlFor={`${uid}-q`} className="mb-1 block font-semibold text-ink">
          Search
        </label>
        <input id={`${uid}-q`} value={value.q} onChange={(e) => set({ q: e.target.value })} placeholder="Name, state or owner" className={inputClass} />
      </div>
      <div>
        <label htmlFor={`${uid}-state`} className="mb-1 block font-semibold text-ink">
          State
        </label>
        <select id={`${uid}-state`} value={value.state} onChange={(e) => set({ state: e.target.value })} className={inputClass}>
          <option value="">All states</option>
          {states.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
      <fieldset>
        <legend className="mb-1 font-semibold text-ink">Must offer</legend>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1">
          {needOptions.map((o) => (
            <label key={o.value} className="flex items-center gap-1.5 text-ink">
              <input
                type="checkbox"
                checked={value.needs.includes(o.value)}
                onChange={(e) => set({ needs: e.target.checked ? [...value.needs, o.value] : value.needs.filter((n) => n !== o.value) })}
                className="h-4 w-4 rounded border-line text-t23-blue"
              />
              {o.label}
            </label>
          ))}
        </div>
      </fieldset>
      {drones && (
        <div>
          <label htmlFor={`${uid}-drone`} className="mb-1 block font-semibold text-ink">
            Check against my drone
          </label>
          <select id={`${uid}-drone`} value={value.droneId} onChange={(e) => set({ droneId: e.target.value })} className={inputClass}>
            <option value="">No drone selected</option>
            {drones.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.mtow_kg} kg, {d.drone_class})
              </option>
            ))}
          </select>
          <label className="mt-2 flex items-center gap-2 text-ink">
            <input type="checkbox" checked={value.onlyFit} onChange={(e) => set({ onlyFit: e.target.checked })} className="h-4 w-4 rounded border-line text-t23-blue" />
            Only show testing sites that fit it
          </label>
        </div>
      )}
      <button type="button" className={primaryButton} onClick={() => onChange({ ...emptyFilters })}>
        Clear filters
      </button>
    </form>
  );
}
