import { kindInfo } from "@/lib/site-model";

// The colour and shape an item has on the map, so a list can match it: a round dot for a point, a square for an area.
export default function Marker({ kind, mode }: { kind: string; mode?: string }) {
  const k = kindInfo(kind);
  const area = mode === "brought_in" || k.shape === "polygon";
  return (
    <span
      aria-hidden="true"
      className={`inline-block h-3.5 w-3.5 shrink-0 border-2 border-white shadow ring-1 ring-black/10 ${area ? "rounded-sm" : "rounded-full"}`}
      style={{ backgroundColor: k.colour, opacity: mode === "brought_in" ? 0.7 : 1 }}
    />
  );
}
