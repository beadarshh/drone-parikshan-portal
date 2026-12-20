"use client";

import { Field, TextInput, inputClass } from "@/components/auth/fields";
import {
  DRONE_CATEGORIES,
  FLIGHT_MODES,
  INDIAN_STATES,
  WEEKDAYS,
  type Hours,
  type Limits,
  type SiteDetails,
} from "@/lib/site-model";

const toggle = (list: string[], value: string) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

// The site's name, opening hours and the limits on which drones and flights it accepts.
export default function DetailsForm({ details, onChange }: { details: SiteDetails; onChange: (d: SiteDetails) => void }) {
  const set = (patch: Partial<SiteDetails>) => onChange({ ...details, ...patch });
  const setHours = (patch: Partial<Hours>) => set({ hours: { ...details.hours, ...patch } });
  const setLimits = (patch: Partial<Limits>) => set({ limits: { ...details.limits, ...patch } });

  const checkbox = "h-4 w-4 rounded border-line text-t23-blue focus:ring-t23-blue";

  return (
    <div className="grid gap-8 p-5 lg:grid-cols-2">
      <div className="space-y-5">
        <h3 className="text-sm font-bold uppercase tracking-wide text-muted">About the testing site</h3>
        <Field label="Testing site name" htmlFor="site-name" required>
          <TextInput id="site-name" value={details.name} onChange={(e) => set({ name: e.target.value })} required minLength={3} />
        </Field>
        <Field label="State or union territory" htmlFor="site-state">
          <input id="site-state" list="site-states" value={details.state} onChange={(e) => set({ state: e.target.value })} className={inputClass} />
          <datalist id="site-states">
            {INDIAN_STATES.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </Field>
        <Field label="Description" htmlFor="site-description">
          <textarea id="site-description" rows={5} value={details.description} onChange={(e) => set({ description: e.target.value })} className={inputClass} />
        </Field>

        <h3 className="pt-2 text-sm font-bold uppercase tracking-wide text-muted">Open hours</h3>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-ink">Days open</legend>
          <div className="flex flex-wrap gap-3">
            {WEEKDAYS.map((d, i) => (
              <label key={d} className="flex items-center gap-1.5 text-sm text-ink">
                <input
                  type="checkbox"
                  className={checkbox}
                  checked={details.hours.days.includes(i)}
                  onChange={() => setHours({ days: details.hours.days.includes(i) ? details.hours.days.filter((x) => x !== i) : [...details.hours.days, i].sort() })}
                />
                {d}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Opens at" htmlFor="hours-open">
            <TextInput id="hours-open" type="time" value={details.hours.open} onChange={(e) => setHours({ open: e.target.value })} />
          </Field>
          <Field label="Closes at" htmlFor="hours-close">
            <TextInput id="hours-close" type="time" value={details.hours.close} onChange={(e) => setHours({ close: e.target.value })} />
          </Field>
        </div>
      </div>

      <div className="space-y-5">
        <h3 className="text-sm font-bold uppercase tracking-wide text-muted">Which drones and flights the testing site accepts</h3>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Heaviest drone (kg)" htmlFor="limit-weight">
            <TextInput id="limit-weight" type="number" min="0" step="0.5" value={details.limits.max_mtow_kg} onChange={(e) => setLimits({ max_mtow_kg: Number(e.target.value) })} />
          </Field>
          <Field label="Highest altitude (m)" htmlFor="limit-alt" hint="Above ground level.">
            <TextInput id="limit-alt" type="number" min="0" step="5" value={details.limits.altitude_cap_m} onChange={(e) => setLimits({ altitude_cap_m: Number(e.target.value) })} />
          </Field>
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-ink">Drone classes accepted</legend>
          <div className="flex flex-wrap gap-4">
            {DRONE_CATEGORIES.map((c) => (
              <label key={c} className="flex items-center gap-1.5 text-sm capitalize text-ink">
                <input type="checkbox" className={checkbox} checked={details.limits.categories.includes(c)} onChange={() => setLimits({ categories: toggle(details.limits.categories, c) })} />
                {c}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-ink">Flight modes</legend>
          <div className="flex flex-wrap gap-4">
            {FLIGHT_MODES.map((m) => (
              <label key={m} className="flex items-center gap-1.5 text-sm text-ink">
                <input type="checkbox" className={checkbox} checked={details.limits.flight_modes.includes(m)} onChange={() => setLimits({ flight_modes: toggle(details.limits.flight_modes, m) })} />
                {m}
              </label>
            ))}
            <label className="flex items-center gap-1.5 text-sm text-ink">
              <input type="checkbox" className={checkbox} checked={details.limits.night} onChange={(e) => setLimits({ night: e.target.checked })} />
              Night flying
            </label>
          </div>
        </fieldset>
        <p className="rounded bg-surface-alt p-3 text-xs text-muted">
          Operators whose drones do not fit these limits will not be shown this site.
        </p>
      </div>
    </div>
  );
}
