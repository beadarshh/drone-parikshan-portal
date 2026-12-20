// Rebuilds the database: applies db/schema.sql, then loads the demo data.
//
//   npm run db:reset    schema + seed (clean database)
//   npm run db:schema   schema only
//   npm run db:seed     seed only (clears the tables first)
//
// Needs DATABASE_URL in .env.local (see .env.example). It connects as the database owner, so the seed can
// create the demo users and the account functions in schema.sql can reach Supabase Auth.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { seed } from "./seed.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const args = new Set(process.argv.slice(2));
const doSchema = !args.has("--seed-only");
const doSeed = !args.has("--schema-only");

const { DATABASE_URL } = process.env;
if (!DATABASE_URL) {
  console.error("Missing DATABASE_URL in .env.local\nCopy .env.example to .env.local and fill it in.");
  process.exit(1);
}

const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(DATABASE_URL);
const client = new pg.Client({
  connectionString: DATABASE_URL,
  ssl: isLocal ? false : { rejectUnauthorized: false },
});

try {
  await client.connect();

  if (doSchema) {
    console.log("Applying db/schema.sql");
    const sql = fs.readFileSync(path.join(here, "..", "db", "schema.sql"), "utf8");
    await client.query(sql);
  }

  if (doSeed) {
    await seed(client);
  }

  console.log("Done.");
} catch (err) {
  console.error("Database reset failed:", err.message ?? err);
  process.exitCode = 1;
} finally {
  await client.end();
}
