"use client";

import { useState, useTransition } from "react";
import { updateProfile } from "@/app/profile-actions";
import { ErrorNote, Field, TextInput, primaryButton } from "@/components/auth/fields";
import { GSTIN_PATTERN, PAN_PATTERN } from "@/config/auth";

export type ProfileValues = { name: string; email: string; mobile: string; orgName: string; address: string; pan: string; gstin: string };

export default function ProfileForm({ initial, roleLabel, orgLabel }: { initial: ProfileValues; roleLabel: string; orgLabel: string }) {
  const [v, setV] = useState(initial);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const set = (k: keyof ProfileValues) => (e: React.ChangeEvent<HTMLInputElement>) => setV((cur) => ({ ...cur, [k]: e.target.value }));

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        setMessage(null);
        startTransition(async () => {
          const result = await updateProfile(v);
          setMessage(result.ok ? { ok: true, text: "Your details are saved." } : { ok: false, text: result.error });
        });
      }}
    >
      <div className="grid items-start gap-6 xl:grid-cols-2">
      <section className="space-y-4 rounded border border-line bg-surface-raised p-6">
        <h2 className="text-base font-bold text-ink">Your details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="name" required>
            <TextInput id="name" required minLength={2} value={v.name} onChange={set("name")} autoComplete="name" />
          </Field>
          <Field label="Mobile number" htmlFor="mobile" hint="10 digits.">
            <TextInput id="mobile" type="tel" inputMode="numeric" maxLength={10} value={v.mobile} onChange={set("mobile")} autoComplete="tel-national" />
          </Field>
          <Field label="Email" htmlFor="email" hint="Your login. It cannot be changed here.">
            <TextInput id="email" value={v.email} readOnly className="bg-surface-alt" />
          </Field>
          <Field label="Account type" htmlFor="role">
            <TextInput id="role" value={roleLabel} readOnly className="bg-surface-alt" />
          </Field>
        </div>
      </section>

      <section className="space-y-4 rounded border border-line bg-surface-raised p-6">
        <h2 className="text-base font-bold text-ink">{orgLabel}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Organisation name" htmlFor="orgName" required>
              <TextInput id="orgName" required minLength={2} value={v.orgName} onChange={set("orgName")} autoComplete="organization" />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Address" htmlFor="address">
              <TextInput id="address" value={v.address} onChange={set("address")} autoComplete="street-address" />
            </Field>
          </div>
          <Field label="PAN" htmlFor="pan" hint="For example ABCDE1234F.">
            <TextInput id="pan" pattern={PAN_PATTERN} maxLength={10} value={v.pan} onChange={(e) => setV((c) => ({ ...c, pan: e.target.value.toUpperCase() }))} />
          </Field>
          <Field label="GSTIN" htmlFor="gstin" hint="15 characters.">
            <TextInput id="gstin" pattern={GSTIN_PATTERN} maxLength={15} value={v.gstin} onChange={(e) => setV((c) => ({ ...c, gstin: e.target.value.toUpperCase() }))} />
          </Field>
        </div>
      </section>
      </div>

      {message && (message.ok ? <p role="status" className="rounded border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-800">{message.text}</p> : <ErrorNote>{message.text}</ErrorNote>)}
      <button type="submit" className={primaryButton} disabled={pending}>
        {pending ? "Saving..." : "Save changes"}
      </button>
    </form>
  );
}
