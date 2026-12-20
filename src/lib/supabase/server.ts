import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { io } from "next/cache";

// A Supabase client for Server Components, Server Actions and Route Handlers. It acts as the signed-in user,
// so the database's row-level security decides what it can read and write.
export async function createClient() {
  // Reading the session checks token expiry against the clock, so this always runs at request time.
  await io();
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Called from a Server Component, which cannot set cookies. The proxy refreshes the session instead.
          }
        },
      },
    }
  );
}
