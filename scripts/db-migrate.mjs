// Applies the files in db/migrations to the existing database, in order, without resetting it or touching its data.
//
//   npm run db:migrate
//
// Each file is safe to run again (it uses "if not exists" and "create or replace"). Needs DATABASE_URL in .env.local.
// If your network cannot reach the direct database host (it can be IPv6 only), put the "Session pooler" connection
// string from the Supabase dashboard (Connect) in MIGRATE_DATABASE_URL instead; it takes priority when set.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(here, "..", "db", "migrations");
const url = process.env.MIGRATE_DATABASE_URL || process.env.DATABASE_URL;
if (!url) {
  console.error("Missing DATABASE_URL in .env.local");
  process.exit(1);
}

const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
const client = new pg.Client({ connectionString: url, ssl: isLocal ? false : { rejectUnauthorized: false } });
await client.connect();
try {
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    process.stdout.write(`Applying ${file} ... `);
    await client.query("begin");
    try {
      await client.query(fs.readFileSync(path.join(dir, file), "utf8"));
      await client.query("commit");
      console.log("done");
    } catch (e) {
      await client.query("rollback");
      throw e;
    }
  }
} finally {
  await client.end();
}
