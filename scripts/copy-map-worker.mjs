// Copies MapLibre's web worker into /public so the map can load it as a plain file. The bundler cannot
// resolve the worker on its own. Runs before `npm run dev` and `npm run build`.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const from = path.join(root, "node_modules", "maplibre-gl", "dist", "maplibre-gl-worker.mjs");
const to = path.join(root, "public", "maplibre-gl-worker.mjs");

if (!fs.existsSync(from)) {
  console.warn("maplibre-gl is not installed yet; skipping the worker copy.");
} else {
  fs.copyFileSync(from, to);
  console.log("Copied the MapLibre worker to public/maplibre-gl-worker.mjs");
}
