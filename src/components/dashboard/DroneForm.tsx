"use client";

import { useRef, useState, useTransition } from "react";
import { addDrone, deleteDrone } from "@/app/app/actions";
import { ErrorNote, Field, TextInput, primaryButton } from "@/components/auth/fields";
import { inputClass } from "@/components/auth/fields";

export function DroneForm() {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setError("");
    startTransition(async () => {
      const result = await addDrone({
        name: String(f.get("name") ?? ""),
        category: String(f.get("category") ?? ""),
        mtow_kg: Number(f.get("mtow_kg")),
        range_km: Number(f.get("range_km")),
        launch_type: String(f.get("launch_type") ?? ""),
      });
      if (result.ok) formRef.current?.reset();
      else setError(result.error);
    });
  };

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-4 p-5">
      {error && <ErrorNote>{error}</ErrorNote>}
      <Field label="Drone name" htmlFor="name" required>
        <TextInput id="name" name="name" required minLength={2} placeholder="Surveyor X4" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Category" htmlFor="category" required>
          <select id="category" name="category" required defaultValue="small" className={inputClass}>
            <option value="nano">Nano</option>
            <option value="micro">Micro</option>
            <option value="small">Small</option>
            <option value="medium">Medium</option>
            <option value="large">Large</option>
          </select>
        </Field>
        <Field label="Launch type" htmlFor="launch_type" required>
          <select id="launch_type" name="launch_type" required defaultValue="vtol" className={inputClass}>
            <option value="vtol">Vertical take-off (VTOL)</option>
            <option value="hand">Hand launch</option>
            <option value="catapult">Catapult</option>
            <option value="runway">Runway</option>
          </select>
        </Field>
        <Field label="Take-off weight (kg)" htmlFor="mtow_kg" required>
          <TextInput id="mtow_kg" name="mtow_kg" type="number" step="0.1" min="0.1" required />
        </Field>
        <Field label="Range (km)" htmlFor="range_km" required>
          <TextInput id="range_km" name="range_km" type="number" step="0.1" min="0.1" required />
        </Field>
      </div>
      <button type="submit" className={primaryButton} disabled={pending}>
        {pending ? "Saving..." : "Add drone"}
      </button>
    </form>
  );
}

export function DeleteDroneButton({ id, name }: { id: string; name: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      aria-label={`Remove ${name}`}
      className="text-xs font-semibold text-red-700 hover:underline disabled:opacity-50 dark:text-red-400"
      onClick={() => {
        if (window.confirm(`Remove ${name}?`)) startTransition(async () => void (await deleteDrone(id)));
      }}
    >
      {pending ? "Removing..." : "Remove"}
    </button>
  );
}
