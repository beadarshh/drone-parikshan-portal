import { kindInfo, shapeFor } from "@/lib/site-model";

// The same marking an item has on the map: a dot for a point, a square for an area, in the item's colour.
export default function ItemMarker({ kind, mode }: { kind: string; mode: string }) {
  const round = shapeFor(kind, mode) === "point";
  return (
    <span
      aria-hidden="true"
      className={`inline-block h-3.5 w-3.5 shrink-0 border-2 border-white shadow ring-1 ring-black/10 ${round ? "rounded-full" : "rounded-sm"}`}
      style={{ backgroundColor: kindInfo(kind).colour }}
    />
  );
}
