"use client";

import { useState, useTransition } from "react";
import { createSite } from "@/app/owner/actions";
import { ErrorNote, Field, TextInput, inputClass, primaryButton } from "@/components/auth/fields";
import { INDIAN_STATES } from "@/lib/site-model";

export default function NewSiteForm() {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setError("");
    startTransition(async () => {
      const result = await createSite({
        name: String(f.get("name") ?? ""),
        state: String(f.get("state") ?? ""),
        description: String(f.get("description") ?? ""),
      });
      if (result && !result.ok) setError(result.error);
    });
  };

  return (
    <form onSubmit={onSubmit} className="max-w-3xl space-y-5 p-5">
      {error && <ErrorNote>{error}</ErrorNote>}
      <Field label="Testing site name" htmlFor="name" required>
        <TextInput id="name" name="name" required minLength={3} placeholder="Himalayan Foothills Test Range" />
      </Field>
      <Field label="State or union territory" htmlFor="state">
        <input id="state" name="state" list="states" className={inputClass} placeholder="Start typing" />
        <datalist id="states">
          {INDIAN_STATES.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      </Field>
      <Field label="Description" htmlFor="description" hint="A few lines about the ground, what is nearby and what the testing site is good for.">
        <textarea id="description" name="description" rows={4} className={inputClass} />
      </Field>
      <p className="text-sm text-muted">Next you will draw the testing site on the map and add its pads and items.</p>
      <button type="submit" className={primaryButton} disabled={pending}>
        {pending ? "Creating..." : "Create testing site and open the map"}
      </button>
    </form>
  );
}
