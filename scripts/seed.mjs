// Demo data for the Drone Parikshan Portal.
// Used by `npm run db:reset` (after schema.sql) and `npm run db:seed` (data only; it clears the tables first).
//
// Loads: demo users and organisations, drones, four demo sites with their pads and items,
// and the airspace volumes converted from the UDAI airport zones file (db/data/airportZones.json).

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const ZONES_FILE = path.join(here, "..", "db", "data", "airportZones.json");

// All demo accounts share this password. Change it here if you need to.
const DEMO_PASSWORD = "Demo@12345";
const DEMO_DOMAIN = "parikshan.demo";

// ------------------------------------------------------------------ geometry helpers
const M_PER_DEG = 111320;

function offset([lat, lng], dxM, dyM) {
  return [lng + dxM / (M_PER_DEG * Math.cos((lat * Math.PI) / 180)), lat + dyM / M_PER_DEG];
}

/** Closed rectangle polygon (GeoJSON) centred on [lat, lng]. */
function rect(centre, widthM, heightM, dx = 0, dy = 0) {
  const c = offset(centre, dx, dy);
  const cc = [c[1], c[0]];
  const hw = widthM / 2;
  const hh = heightM / 2;
  const ring = [offset(cc, -hw, -hh), offset(cc, hw, -hh), offset(cc, hw, hh), offset(cc, -hw, hh)];
  ring.push(ring[0]);
  return { type: "Polygon", coordinates: [ring] };
}

function point(centre, dx, dy) {
  return { type: "Point", coordinates: offset(centre, dx, dy) };
}

/** Circle as a 36-sided polygon, the same way UDAI's convert_zones.js does it. */
function circle([lat, lng], radiusM) {
  const rEarth = 6371000;
  const ring = [];
  for (let i = 0; i <= 36; i++) {
    const theta = (i * 10 * Math.PI) / 180;
    const dy = radiusM * Math.cos(theta);
    const dx = radiusM * Math.sin(theta);
    ring.push([
      Number((lng + ((dx / rEarth) * (180 / Math.PI)) / Math.cos((lat * Math.PI) / 180)).toFixed(6)),
      Number((lat + (dy / rEarth) * (180 / Math.PI)).toFixed(6)),
    ]);
  }
  return { type: "Polygon", coordinates: [ring] };
}

// ------------------------------------------------------------------ airspace from the UDAI file
function loadAirspaces() {
  const data = JSON.parse(fs.readFileSync(ZONES_FILE, "utf8"));
  const zones = [...(data.airports ?? []), ...(data.other ?? [])];
  const rows = [];
  for (const z of zones) {
    const name = String(z.zone_name ?? "Unnamed zone");
    // The core protected area sits inside the red zone, so it is skipped (as in convert_zones.js).
    if (name.toLowerCase().includes("core protected area")) continue;
    const type = String(z.zone_type ?? "").toLowerCase();
    const zone = type.includes("yellow") ? "yellow" : "red";
    let geometry;
    if (Array.isArray(z.coordinates?.points) && z.coordinates.points.length >= 3) {
      const ring = z.coordinates.points.map(([lat, lng]) => [lng, lat]);
      const first = ring[0];
      const last = ring[ring.length - 1];
      if (first[0] !== last[0] || first[1] !== last[1]) ring.push(first);
      geometry = { type: "Polygon", coordinates: [ring] };
    } else if (Array.isArray(z.center) && z.radius) {
      geometry = circle(z.center, z.radius);
    } else {
      continue;
    }
    rows.push({ source_id: String(z.zone_id), name, zone, geometry });
  }
  return rows;
}

// ------------------------------------------------------------------ demo content
const owners = [
  { email: `owner1@${DEMO_DOMAIN}`, name: "Anita Rawat", org: "Aeroscope Test Ranges Pvt Ltd", pan: "AAACA1234A", gstin: "05AAACA1234A1Z5", address: "Dehradun, Uttarakhand", mobile: "9876543210" },
  { email: `owner2@${DEMO_DOMAIN}`, name: "Rohan Desai", org: "Marutha Flight Parks LLP", pan: "AAFFM5678K", gstin: "24AAFFM5678K1Z2", address: "Bhuj, Gujarat" },
];

const operators = [
  {
    email: `operator1@${DEMO_DOMAIN}`, name: "Kiran Menon", org: "Skyline Dynamics Pvt Ltd", pan: "AABCS2345B", gstin: "29AABCS2345B1Z9", address: "Bengaluru, Karnataka",
    drones: [
      { name: "Surveyor X4", category: "rotorcraft", sub_category: "rpas", drone_class: "small", mtow_kg: 4.5, range_km: 8 },
      { name: "Heavy Lifter H8", category: "rotorcraft", sub_category: "rpas", drone_class: "small", mtow_kg: 24, range_km: 12 },
    ],
  },
  {
    email: `operator2@${DEMO_DOMAIN}`, name: "Farah Siddiqui", org: "Vayu Robotics Pvt Ltd", pan: "AAECV3456C", gstin: "27AAECV3456C1Z4", address: "Pune, Maharashtra",
    drones: [
      { name: "Falcon FW-2", category: "aeroplane", sub_category: "autonomous", drone_class: "small", mtow_kg: 6.2, range_km: 40 },
      { name: "Nano Scout", category: "rotorcraft", sub_category: "rpas", drone_class: "micro", mtow_kg: 0.4, range_km: 2 },
    ],
  },
];

const admin = { email: `admin@${DEMO_DOMAIN}`, name: "Portal Admin" };

const limitsBase = { max_mtow_kg: 25, categories: ["nano", "micro", "small", "medium"], altitude_cap_m: 120, flight_modes: ["VLOS", "BVLOS"], night: false };
const hoursBase = { days: [0, 1, 2, 3, 4, 5, 6], open: "06:00", close: "18:00" };

// Each site: where it is, who owns it, and what it offers. Offsets are in metres from the centre.
const sites = [
  {
    owner: 0, slug: "himalayan-foothills-test-range", name: "Himalayan Foothills Test Range", state: "Uttarakhand",
    centre: [30.165, 78.033],
    description: "Open foothill ground with two launch pads and a short runway, close to Dehradun.",
    limits: { ...limitsBase, max_mtow_kg: 25 },
    items: [
      { kind: "pad", name: "Pad P1", geom: (c) => point(c, -300, 100), price: 1500, unit: "day" },
      { kind: "pad", name: "Pad P2", geom: (c) => point(c, 300, 100), price: 1500, unit: "day" },
      { kind: "runway", name: "Runway R1 (400 m)", geom: (c) => rect(c, 400, 20, 0, 320), price: 3000, unit: "day" },
      { kind: "room", name: "Lodging rooms", geom: (c) => rect(c, 60, 30, -500, -520), stock: 6, price: 2500, unit: "night" },
      { kind: "genset", name: "Genset 15 kVA", geom: (c) => point(c, 500, -520), stock: 2, price: 4500, unit: "day" },
      { kind: "meals", name: "Meals", geom: (c) => rect(c, 30, 20, 0, -520), stock: 30, price: 450, unit: "person", rules: { lead_time_h: 24 } },
      { kind: "genset", mode: "brought_in", name: "Own genset zone", geom: (c) => rect(c, 80, 60, 700, -420), stock: 0, rules: { max_kva: 20, max_quantity: 2 } },
    ],
  },
  {
    owner: 0, slug: "karnataka-testing-site", name: "Karnataka Testing Site", state: "Karnataka",
    centre: [13.265, 77.79],
    description: "Flat plateau ground with four pads and charging, north-east of Bengaluru. Part of the site lies under airport yellow zones.",
    limits: { ...limitsBase, max_mtow_kg: 25, flight_modes: ["VLOS"] },
    items: [
      { kind: "pad", name: "Pad P1", geom: (c) => point(c, -450, 200), price: 1200, unit: "day" },
      { kind: "pad", name: "Pad P2", geom: (c) => point(c, -150, 200), price: 1200, unit: "day" },
      { kind: "pad", name: "Pad P3", geom: (c) => point(c, 150, 200), price: 1200, unit: "day" },
      { kind: "pad", name: "Pad P4", geom: (c) => point(c, 450, 200), price: 1200, unit: "day" },
      { kind: "genset", name: "Genset 15 kVA", geom: (c) => point(c, -500, -520), stock: 2, price: 4000, unit: "day" },
      { kind: "charging", name: "Charging station", geom: (c) => point(c, 500, -520), stock: 4, price: 800, unit: "day" },
      { kind: "first_aid", name: "First aid", geom: (c) => point(c, 0, -540), stock: 1, price: 0 },
    ],
  },
  {
    owner: 1, slug: "coastal-corridor-test-site", name: "Coastal Corridor Test Site", state: "Gujarat",
    centre: [22.84, 69.72],
    description: "A long runway along the coast with a fuel bay, for fixed-wing and hybrid test flights.",
    limits: { ...limitsBase, max_mtow_kg: 25, flight_modes: ["VLOS", "BVLOS"] },
    items: [
      { kind: "runway", name: "Runway R1 (600 m)", geom: (c) => rect(c, 600, 22, 0, 150), price: 3500, unit: "day" },
      { kind: "fuel_bay", name: "Fuel bay", geom: (c) => rect(c, 40, 30, 350, -450), stock: 1, price: 0, rules: { approval: "required" } },
      { kind: "meals", name: "Meals", geom: (c) => rect(c, 30, 20, -300, -480), stock: 40, price: 400, unit: "person", rules: { lead_time_h: 24 } },
      { kind: "genset", mode: "brought_in", name: "Own genset zone", geom: (c) => rect(c, 90, 60, -650, -380), stock: 0, rules: { max_kva: 20, max_quantity: 1 } },
    ],
  },
  {
    owner: 1, slug: "thar-desert-test-range", name: "Thar Desert Test Range", state: "Rajasthan",
    centre: [26.95, 70.85],
    description: "Wide desert ground with three pads, power and a first aid post.",
    limits: { ...limitsBase, max_mtow_kg: 25, night: true },
    items: [
      { kind: "pad", name: "Pad P1", geom: (c) => point(c, -350, 150), price: 1000, unit: "day" },
      { kind: "pad", name: "Pad P2", geom: (c) => point(c, 0, 150), price: 1000, unit: "day" },
      { kind: "pad", name: "Pad P3", geom: (c) => point(c, 350, 150), price: 1000, unit: "day" },
      { kind: "genset", name: "Genset 10 kVA", geom: (c) => point(c, -450, -500), stock: 3, price: 3200, unit: "day" },
      { kind: "first_aid", name: "First aid", geom: (c) => point(c, 450, -500), stock: 1, price: 0 },
    ],
  },
];

// ------------------------------------------------------------------ seed
// Users are created with the portal_create_user function in schema.sql (an Auth user plus its profile).
async function createUser(client, email, name, role, orgId, mobile = null) {
  const { rows } = await client.query("select portal_create_user($1, $2, $3, $4, $6, $5) as id", [
    email,
    DEMO_PASSWORD,
    name,
    role,
    orgId,
    mobile,
  ]);
  return rows[0].id;
}

/**
 * @param {import("pg").Client} client  an open pg client (the database owner)
 */
export async function seed(client) {
  await client.query(
    "truncate approvals, claims, bookings, airspaces, site_items, sites, drones, profiles, orgs restart identity cascade"
  );

  console.log("Seeding: demo users");
  await client.query("delete from auth.users where email like $1", [`%@${DEMO_DOMAIN}`]);

  const orgIds = { owners: [], operators: [] };
  for (const o of owners) {
    const { rows } = await client.query(
      "insert into orgs (name, type, pan, gstin, address) values ($1, 'owner', $2, $3, $4) returning id",
      [o.org, o.pan, o.gstin, o.address]
    );
    orgIds.owners.push(rows[0].id);
    await createUser(client, o.email, o.name, "owner", rows[0].id, o.mobile ?? null);
  }

  for (const o of operators) {
    const { rows } = await client.query(
      "insert into orgs (name, type, pan, gstin, address) values ($1, 'operator', $2, $3, $4) returning id",
      [o.org, o.pan, o.gstin, o.address]
    );
    orgIds.operators.push(rows[0].id);
    await createUser(client, o.email, o.name, "operator", rows[0].id);
    for (const d of o.drones) {
      await client.query(
        "insert into drones (org_id, name, category, sub_category, drone_class, mtow_kg, range_km) values ($1, $2, $3, $4, $5, $6, $7)",
        [rows[0].id, d.name, d.category, d.sub_category, d.drone_class, d.mtow_kg, d.range_km]
      );
    }
  }

  await createUser(client, admin.email, admin.name, "admin", null);

  console.log("Seeding: sites and items");
  const geo = (g) => (g ? JSON.stringify(g) : null);
  for (const s of sites) {
    const boundary = rect(s.centre, 2200, 1600);
    const operatingArea = rect(s.centre, 1700, 900, 0, 150);
    const { rows } = await client.query(
      `insert into sites (org_id, slug, name, state, description, boundary, operating_area, hours, limits, status, website_live, branding)
       values ($1, $2, $3, $4, $5,
               st_setsrid(st_geomfromgeojson($6), 4326), st_setsrid(st_geomfromgeojson($7), 4326),
               $8, $9, 'live', $10, $11) returning id`,
      [
        orgIds.owners[s.owner], s.slug, s.name, s.state, s.description,
        geo(boundary), geo(operatingArea), hoursBase, s.limits,
        true,
        {
          colour: "#0262af",
          tagline: "Test flights, pads and power in one place",
          about: s.description,
          contact_email: `bookings@${s.slug}.example`,
          contact_phone: "9800000000",
          address: s.state,
        },
      ]
    );
    const siteId = rows[0].id;
    for (const it of s.items) {
      await client.query(
        `insert into site_items (site_id, kind, mode, name, geometry, stock, unit, price, rules)
         values ($1, $2, $3, $4, case when $5::text is null then null else st_setsrid(st_geomfromgeojson($5), 4326) end, $6, $7, $8, $9)`,
        [
          siteId, it.kind, it.mode ?? "provided", it.name, geo(it.geom(s.centre)),
          it.stock ?? 1, it.unit ?? null, it.price ?? 0, it.rules ?? {},
        ]
      );
    }
  }

  console.log("Seeding: airspace from the UDAI airport zones");
  const zones = loadAirspaces();
  const chunk = 100;
  for (let i = 0; i < zones.length; i += chunk) {
    const part = zones.slice(i, i + chunk);
    await client.query(
      `insert into airspaces (source_id, name, zone, geometry, floor_m, ceiling_m)
       select s, n, z, st_setsrid(st_geomfromgeojson(g), 4326), 0, 400
       from unnest($1::text[], $2::text[], $3::text[], $4::text[]) as t(s, n, z, g)`,
      [part.map((r) => r.source_id), part.map((r) => r.name), part.map((r) => r.zone), part.map((r) => JSON.stringify(r.geometry))]
    );
  }

  const counts = {};
  for (const t of ["orgs", "profiles", "drones", "sites", "site_items", "airspaces"]) {
    const { rows } = await client.query(`select count(*)::int as n from ${t}`);
    counts[t] = rows[0].n;
  }
  console.log("Seeded:", counts);
  return counts;
}
