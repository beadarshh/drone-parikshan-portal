import type { SiteLimits } from "@/lib/fit";
import type { Hours } from "@/lib/site-model";

// One live site, as the Find Testing Sites screens need it.
export type SiteSummary = {
  id: string;
  slug: string;
  name: string;
  state: string | null;
  description: string | null;
  ownerName: string;
  kinds: string[];
  padCount: number;
  limits: SiteLimits | null;
  hours: Partial<Hours> | null;
  lng: number | null;
  lat: number | null;
  lowestPrice: number | null;
  extras: [string, number][]; // items the site provides: kind and how many
  brought: string[]; // items the operator may bring
};

export type SiteFilterState = { q: string; state: string; needs: string[]; droneId: string; onlyFit: boolean };

export const emptyFilters: SiteFilterState = { q: "", state: "", needs: [], droneId: "", onlyFit: false };

export const needOptions = [
  { value: "runway", label: "Runway" },
  { value: "genset", label: "Genset" },
  { value: "charging", label: "Charging" },
  { value: "room", label: "Lodging" },
  { value: "meals", label: "Meals" },
  { value: "fuel_bay", label: "Fuel bay" },
];

export function matchesFilters(s: SiteSummary, f: SiteFilterState): boolean {
  const q = f.q.trim().toLowerCase();
  return (
    (!q || `${s.name} ${s.state ?? ""} ${s.ownerName} ${s.description ?? ""}`.toLowerCase().includes(q)) &&
    (!f.state || s.state === f.state) &&
    f.needs.every((n) => s.kinds.includes(n))
  );
}

export const toPoints = (sites: SiteSummary[]) =>
  sites.filter((s) => s.lng != null && s.lat != null).map((s) => ({ id: s.slug, name: s.name, lng: s.lng as number, lat: s.lat as number }));
