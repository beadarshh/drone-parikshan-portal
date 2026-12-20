"use client";

import { useRef, useState, useTransition } from "react";
import { addDrone, deleteDrone } from "@/app/app/actions";
import { ErrorNote, Field, TextInput, primaryButton } from "@/components/auth/fields";
import { inputClass } from "@/components/auth/fields";
import { DRONE_CATEGORIES, DRONE_CLASSES, DRONE_SUB_CATEGORIES, classForWeight } from "@/config/drone";

export function DroneForm() {
  const [error, setError] = useState("");
  const [droneClass, setDroneClass] = useState("small");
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
        sub_category: String(f.get("sub_category") ?? ""),
        drone_class: droneClass,
        mtow_kg: Number(f.get("mtow_kg")),
        range_km: Number(f.get("range_km")),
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
      <Field label="Category" htmlFor="category" required>
        <select id="category" name="category" required defaultValue="rotorcraft" className={inputClass}>
          {DRONE_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label} ({c.hint})
            </option>
          ))}
        </select>
      </Field>
      <Field label="Sub category" htmlFor="sub_category" required>
        <select id="sub_category" name="sub_category" required defaultValue="rpas" className={inputClass}>
          {DRONE_SUB_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label} ({c.hint})
            </option>
          ))}
        </select>
      </Field>
      <Field label="Class" htmlFor="drone_class" required hint="Chosen from the weight below. Change it if your drone is registered differently.">
        <select id="drone_class" required value={droneClass} onChange={(e) => setDroneClass(e.target.value)} className={inputClass}>
          {DRONE_CLASSES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label} ({c.hint})
            </option>
          ))}
        </select>
      </Field>
      <Field label="Take-off weight (kg)" htmlFor="mtow_kg" required>
        <TextInput
          id="mtow_kg"
          name="mtow_kg"
          type="number"
          step="0.01"
          min="0.01"
          required
          onChange={(e) => {
            const kg = Number(e.target.value);
            if (kg > 0) setDroneClass(classForWeight(kg));
          }}
        />
      </Field>
      <Field label="Range (km)" htmlFor="range_km" required>
        <TextInput id="range_km" name="range_km" type="number" step="0.1" min="0.1" required />
      </Field>
      <button type="submit" className={`${primaryButton} w-full`} disabled={pending}>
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
