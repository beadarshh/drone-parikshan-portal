"use client";

import { Field, TextInput, inputClass } from "@/components/auth/fields";
import { INDIAN_STATES, type SiteAddress } from "@/lib/site-model";

// The address of a testing site: two address lines, city, state or union territory and PIN code.
export default function AddressFields({
  idPrefix,
  address,
  state,
  onChange,
  required = false,
}: {
  idPrefix: string;
  address: SiteAddress;
  state: string;
  onChange: (next: { address: SiteAddress; state: string }) => void;
  required?: boolean;
}) {
  const setAddress = (patch: Partial<SiteAddress>) => onChange({ address: { ...address, ...patch }, state });

  return (
    <div className="space-y-5">
      <Field label="Address line 1" htmlFor={`${idPrefix}-line1`} required={required} hint="Plot, building or road name.">
        <TextInput id={`${idPrefix}-line1`} value={address.line1} onChange={(e) => setAddress({ line1: e.target.value })} required={required} maxLength={120} autoComplete="address-line1" />
      </Field>
      <Field label="Address line 2" htmlFor={`${idPrefix}-line2`} hint="Area, village or landmark (optional).">
        <TextInput id={`${idPrefix}-line2`} value={address.line2} onChange={(e) => setAddress({ line2: e.target.value })} maxLength={120} autoComplete="address-line2" />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="City or town" htmlFor={`${idPrefix}-city`} required={required}>
          <TextInput id={`${idPrefix}-city`} value={address.city} onChange={(e) => setAddress({ city: e.target.value })} required={required} maxLength={60} autoComplete="address-level2" />
        </Field>
        <Field label="State or union territory" htmlFor={`${idPrefix}-state`} required={required}>
          <select id={`${idPrefix}-state`} value={state} onChange={(e) => onChange({ address, state: e.target.value })} required={required} className={inputClass} autoComplete="address-level1">
            <option value="">Select</option>
            {/* A state typed freely before this form had a list is kept, so editing an older site does not lose it. */}
            {state && !INDIAN_STATES.includes(state) && <option value={state}>{state}</option>}
            {INDIAN_STATES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="sm:w-1/2 sm:pr-2.5">
        <Field label="PIN code" htmlFor={`${idPrefix}-pincode`} required={required} hint="Six digits.">
          <TextInput
            id={`${idPrefix}-pincode`}
            value={address.pincode}
            onChange={(e) => setAddress({ pincode: e.target.value.replace(/\D/g, "").slice(0, 6) })}
            required={required}
            inputMode="numeric"
            pattern="[1-9][0-9]{5}"
            title="A six-digit PIN code"
            maxLength={6}
            autoComplete="postal-code"
          />
        </Field>
      </div>
    </div>
  );
}
