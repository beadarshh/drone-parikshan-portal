import "server-only";
import pg from "pg";

// A small connection pool for the few things that must run as the database owner, such as creating an account.
// Everything else goes through the Supabase client so row-level security applies.
const globalForPool = globalThis as unknown as { __portalPool?: pg.Pool };

export function getPool(): pg.Pool {
  if (!globalForPool.__portalPool) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
    globalForPool.__portalPool = new pg.Pool({
      connectionString: url,
      ssl: isLocal ? false : { rejectUnauthorized: false },
      max: 3,
    });
  }
  return globalForPool.__portalPool;
}
