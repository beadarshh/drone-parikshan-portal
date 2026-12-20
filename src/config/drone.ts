// Drone category, sub category and class, as in the UDAI drone model fields.

export const DRONE_CATEGORIES = [
  { value: "aeroplane", label: "Aeroplane", hint: "Fixed wing" },
  { value: "rotorcraft", label: "Rotorcraft", hint: "Helicopter or multi-rotor" },
  { value: "hybrid", label: "Hybrid", hint: "Fixed wing with rotors" },
] as const;

export const DRONE_SUB_CATEGORIES = [
  { value: "rpas", label: "RPAS", hint: "Standard, flown by a remote pilot" },
  { value: "autonomous", label: "Autonomous", hint: "Beyond visual line of sight" },
] as const;

// Class is decided by take-off weight.
export const DRONE_CLASSES = [
  { value: "nano", label: "Nano", hint: "up to 250 g", maxKg: 0.25 },
  { value: "micro", label: "Micro", hint: "250 g to 2 kg", maxKg: 2 },
  { value: "small", label: "Small", hint: "2 kg to 25 kg", maxKg: 25 },
  { value: "medium", label: "Medium", hint: "25 kg to 150 kg", maxKg: 150 },
  { value: "large", label: "Large", hint: "over 150 kg", maxKg: Infinity },
] as const;

export const classForWeight = (kg: number): string => DRONE_CLASSES.find((c) => kg <= c.maxKg)?.value ?? "large";

const labelOf = (list: readonly { value: string; label: string }[], v: string | null | undefined) =>
  list.find((x) => x.value === v)?.label ?? (v ? v.charAt(0).toUpperCase() + v.slice(1) : "-");

export const categoryLabel = (v?: string | null) => labelOf(DRONE_CATEGORIES, v);
export const subCategoryLabel = (v?: string | null) => labelOf(DRONE_SUB_CATEGORIES, v);
export const classLabel = (v?: string | null) => labelOf(DRONE_CLASSES, v);
