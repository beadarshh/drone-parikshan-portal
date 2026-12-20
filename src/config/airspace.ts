// What each airspace colour means for a flight, as shown on the maps and in the booking steps.

export type Zone = "green" | "yellow" | "red";

export const zoneInfo: Record<Zone, { label: string; colour: string; permission: string }> = {
  green: { label: "Green zone", colour: "#16a34a", permission: "No permission needed." },
  yellow: { label: "Yellow zone", colour: "#eab308", permission: "Permission from air traffic control." },
  red: { label: "Red zone", colour: "#dc2626", permission: "Permission from the central government and the zone owner." },
};

export const zoneLabel = (zone: string) => zoneInfo[zone as Zone]?.label ?? zone;
export const zonePermission = (zone: string) => zoneInfo[zone as Zone]?.permission ?? "";
