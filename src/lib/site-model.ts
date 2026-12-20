import { bbox, booleanPointInPolygon, booleanWithin } from "@turf/turf";
import type { Feature, Point, Polygon } from "geojson";

// Shared description of a site as the owner edits it: its details, its map and its items.

export type PointGeometry = Point;
export type PolygonGeometry = Polygon;
export type ItemGeometry = Point | Polygon;

export type Shape = "point" | "polygon";

export type ItemKind =
  | "pad"
  | "runway"
  | "genset"
  | "charging"
  | "room"
  | "meals"
  | "fuel_bay"
  | "parking"
  | "hangar"
  | "first_aid"
  | "other";

export type KindInfo = { kind: ItemKind; label: string; shape: Shape; colour: string; flying: boolean; stock: boolean };

// What an owner can place on a site. Pads and the runway are where drones launch and land; the rest are services.
export const ITEM_KINDS: KindInfo[] = [
  { kind: "pad", label: "Pad", shape: "point", colour: "#0262af", flying: true, stock: false },
  { kind: "runway", label: "Runway", shape: "polygon", colour: "#1d4ed8", flying: true, stock: false },
  { kind: "genset", label: "Genset", shape: "point", colour: "#d97706", flying: false, stock: true },
  { kind: "charging", label: "Charging station", shape: "point", colour: "#16a34a", flying: false, stock: true },
  { kind: "room", label: "Lodging rooms", shape: "polygon", colour: "#7c3aed", flying: false, stock: true },
  { kind: "meals", label: "Meals", shape: "polygon", colour: "#db2777", flying: false, stock: true },
  { kind: "fuel_bay", label: "Fuel bay", shape: "polygon", colour: "#dc2626", flying: false, stock: true },
  { kind: "parking", label: "Parking", shape: "polygon", colour: "#475569", flying: false, stock: true },
  { kind: "hangar", label: "Hangar", shape: "polygon", colour: "#0891b2", flying: false, stock: true },
  { kind: "first_aid", label: "First aid", shape: "point", colour: "#e11d48", flying: false, stock: true },
  { kind: "other", label: "Other", shape: "point", colour: "#64748b", flying: false, stock: true },
];

export const kindInfo = (kind: string): KindInfo => ITEM_KINDS.find((k) => k.kind === kind) ?? ITEM_KINDS[ITEM_KINDS.length - 1];

// An item the operator brings is always a zone on the map where it may be placed.
export const shapeFor = (kind: string, mode: string): Shape => (mode === "brought_in" ? "polygon" : kindInfo(kind).shape);

export type ItemRules = {
  lead_time_h?: number;
  approval?: "required";
  max_quantity?: number;
  max_kva?: number;
};

export type EditorItem = {
  key: string; // stable id inside the editor
  id?: string; // database id, once saved
  kind: ItemKind;
  mode: "provided" | "brought_in";
  name: string;
  geometry: ItemGeometry | null;
  stock: number;
  unit: string;
  price: number;
  rules: ItemRules;
};

export type Hours = { days: number[]; open: string; close: string };
export type Limits = {
  max_mtow_kg: number;
  categories: string[];
  altitude_cap_m: number;
  flight_modes: string[];
  night: boolean;
};

export const DEFAULT_HOURS: Hours = { days: [0, 1, 2, 3, 4, 5, 6], open: "06:00", close: "18:00" };
export const DEFAULT_LIMITS: Limits = {
  max_mtow_kg: 25,
  categories: ["nano", "micro", "small", "medium"],
  altitude_cap_m: 120,
  flight_modes: ["VLOS"],
  night: false,
};

export const DRONE_CATEGORIES = ["nano", "micro", "small", "medium", "large"];
export const FLIGHT_MODES = ["VLOS", "BVLOS"];
export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export type SiteDetails = {
  name: string;
  state: string;
  description: string;
  hours: Hours;
  limits: Limits;
};

// What the map and the checks need, as GeoJSON features.
const asFeature = (g: ItemGeometry | PolygonGeometry): Feature<ItemGeometry> => ({ type: "Feature", properties: {}, geometry: g });

function covers(outer: PolygonGeometry, inner: ItemGeometry | PolygonGeometry): boolean {
  try {
    if (inner.type === "Point") return booleanPointInPolygon(inner, asFeature(outer) as Feature<Polygon>);
    return booleanWithin(asFeature(inner) as Feature<Polygon>, asFeature(outer) as Feature<Polygon>);
  } catch {
    return false;
  }
}

export type SiteCheck = { problems: string[]; badItems: Set<string> };

// The same checks the database runs before a site can go live, so the owner sees problems while drawing.
export function checkSite(boundary: PolygonGeometry | null, area: PolygonGeometry | null, items: EditorItem[]): SiteCheck {
  const problems: string[] = [];
  const badItems = new Set<string>();

  if (!boundary) problems.push("Draw the site boundary on the map.");
  if (!area) problems.push("Draw the flying area on the map.");
  if (boundary && area && !covers(boundary, area)) problems.push("The flying area must sit inside the site boundary.");
  if (!items.some((i) => i.kind === "pad" || i.kind === "runway")) problems.push("Add at least one pad or runway.");

  for (const item of items) {
    const label = item.name || kindInfo(item.kind).label;
    if (!item.geometry) {
      problems.push(`"${label}" has no place on the map.`);
      badItems.add(item.key);
    } else if (boundary && !covers(boundary, item.geometry)) {
      problems.push(`"${label}" is outside the site boundary.`);
      badItems.add(item.key);
    } else if ((item.kind === "pad" || item.kind === "runway") && area && !covers(area, item.geometry)) {
      problems.push(`"${label}" is outside the flying area.`);
      badItems.add(item.key);
    }
  }
  return { problems, badItems };
}

export function boundsOf(g: PolygonGeometry): [number, number, number, number] {
  const [w, s, e, n] = bbox(asFeature(g));
  return [w, s, e, n];
}

let counter = 0;
export const newKey = () => `item-${Date.now().toString(36)}-${(counter++).toString(36)}`;

export const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
  "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands", "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry",
];

// "Every day, 06:00 to 18:00" or "Mon, Tue, Wed, 09:00 to 17:00".
export function hoursSummary(hours: Partial<Hours> | null | undefined): string {
  const h = hours ?? {};
  const days = h.days && h.days.length < 7 ? h.days.map((d) => WEEKDAYS[d]).join(", ") : "Every day";
  return `${days}${h.open && h.close ? `, ${h.open} to ${h.close}` : ""}`;
}
