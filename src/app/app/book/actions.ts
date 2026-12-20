"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { Point, Polygon } from "geojson";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { bookingErrorMessage } from "@/lib/booking-errors";

export type Availability = {
  ok: true;
  pads: string[];
  airspace: string[];
  items: Record<string, number>;
};

// What is already taken at the site for a time window.
export async function checkAvailability(input: {
  siteId: string;
  start: string;
  end: string;
  altitude: number;
}): Promise<Availability | { ok: false; error: string }> {
  await requireUser("operator");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("site_availability", {
    p_site: input.siteId,
    p_start: input.start,
    p_end: input.end,
    p_altitude: Math.max(1, Math.round(Number(input.altitude) || 1)),
  });
  if (error || !data) return { ok: false, error: "The availability could not be checked right now." };
  return { ok: true, pads: data.pads ?? [], airspace: data.airspace ?? [], items: data.items ?? {} };
}

export type BookingInput = {
  siteId: string;
  droneId: string;
  start: string;
  end: string;
  altitude: number;
  pads: string[];
  flightArea?: Polygon | null;
  items: { id: string; kind: "item" | "brought_in"; quantity: number; placement?: Point | null }[];
};

// Sends the request. Everything is held together, or nothing is.
export async function requestBooking(input: BookingInput): Promise<{ ok: false; error: string }> {
  await requireUser("operator");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("request_booking", {
    p_site: input.siteId,
    p_drone: input.droneId,
    p_start: input.start,
    p_end: input.end,
    p_altitude: Math.round(Number(input.altitude) || 0),
    p_pads: input.pads,
    p_flight_area: input.flightArea ?? null,
    p_items: input.items
      .filter((i) => i.quantity > 0)
      .map((i) => ({ id: i.id, kind: i.kind, quantity: Math.round(i.quantity), placement: i.placement ?? null })),
  });
  if (error || !data) return { ok: false, error: "The request could not be sent. Please try again." };
  if (!data.ok) return { ok: false, error: bookingErrorMessage(data.error) };

  revalidatePath("/app/dashboard");
  revalidatePath("/app/bookings");
  redirect(`/app/bookings/${data.booking_id}`);
}
