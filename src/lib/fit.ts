// Whether a drone suits a site, from the drone's own details and the limits the owner set.
// A site that does not fit is hidden from the drone's owner, with the reasons kept so they can be shown.

export type DroneDetails = { category: string; sub_category?: string; drone_class: string; mtow_kg: number; range_km: number };
export type SiteLimits = {
  max_mtow_kg?: number;
  categories?: string[];
  altitude_cap_m?: number;
  flight_modes?: string[];
  night?: boolean;
};

export type FitResult = { fits: boolean; reasons: string[] };

export function droneFit(drone: DroneDetails, limits: SiteLimits | null | undefined, siteKinds: string[]): FitResult {
  const reasons: string[] = [];
  const l = limits ?? {};
  if (l.max_mtow_kg != null && Number(drone.mtow_kg) > Number(l.max_mtow_kg)) {
    reasons.push(`The drone weighs ${drone.mtow_kg} kg; the testing site accepts up to ${l.max_mtow_kg} kg.`);
  }
  if (l.categories && l.categories.length > 0 && !l.categories.includes(drone.drone_class)) {
    reasons.push(`The testing site does not accept ${drone.drone_class} class drones.`);
  }
  if (drone.category === "aeroplane" && !siteKinds.includes("runway")) {
    reasons.push("A fixed-wing aeroplane needs a runway, and the testing site has none.");
  }
  return { fits: reasons.length === 0, reasons };
}

export const limitsSummary = (l: SiteLimits | null | undefined) => {
  const parts: string[] = [];
  if (l?.max_mtow_kg != null) parts.push(`up to ${l.max_mtow_kg} kg`);
  if (l?.altitude_cap_m != null) parts.push(`up to ${l.altitude_cap_m} m high`);
  if (l?.flight_modes?.length) parts.push(l.flight_modes.join(" and "));
  if (l?.night) parts.push("night flying allowed");
  return parts.join(", ");
};
