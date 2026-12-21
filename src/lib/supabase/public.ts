import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

// A Supabase client with no session: it reads as an anonymous visitor, so it sees only what is public (live sites,
// their items and the airspace). Because it never reads cookies, what it fetches can be cached and shared.
export function createPublicClient() {
  return createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
