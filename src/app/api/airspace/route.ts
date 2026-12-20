import { createClient } from "@supabase/supabase-js";
import { zonesToCollection, type ZoneRow } from "@/lib/airspace";

// Every airspace volume as GeoJSON, for the airspace map. It is public data and changes rarely, so it is cached.
export async function GET() {
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
  const { data, error } = await supabase.from("airspaces").select("id, name, zone, floor_m, ceiling_m, geometry").limit(5000);
  if (error) return Response.json({ error: "The airspace data is not available right now." }, { status: 502 });

  return Response.json(zonesToCollection((data ?? []) as ZoneRow[]), {
    headers: { "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400" },
  });
}
