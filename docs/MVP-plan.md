# Drone Parikshan Portal: MVP build plan

Version 1.0 · 18 December 2026 · Based on the System Design v1.1 and Combined Design v2.0

## 1. What we are building

The Drone Parikshan Portal MVP is a booking engine that sells drone test sites and the airspace above them in one booking. Site owners draw their site on a map, list the items they offer (pads, runway, gensets, rooms, fuel bay) and set their rules. Operators register their drones, search for sites that fit, and request a booking for the site, its airspace and its items together. The owner approves, and the operator pays through a mock payment step.

The MVP must show clearly what the platform is used for: a public landing site, login and register, role dashboards, a map-based site editor, a booking wizard, and a simulated owner-hosted site on its own route.

## 2. Decisions made

| Topic | Decision |
|---|---|
| Public pages look | UXDT HTML Template 23: government strip, emblem header, blue mega-menu, banner carousel, What's new and Press Releases boxes, tabs, footer. Font size and dark mode work; the Hindi/English switch is shown, English only. |
| Login, register, dashboards | Template 23 shell with UXDT login form templates and the Bootstrap application template (sidebar, stat cards, tables). |
| Booking flow | Operator requests, owner approves or rejects, then a mock payment step. No real payments or GST invoices. |
| Airspace | Bookable airspace volumes with time and altitude. Seeded from the airport zones data in the UDAI project; no airspace drawing screen in the MVP. Yellow and red zones raise approvals. |
| Drones | Simple drone setups: category, weight, range, launch type. Sites are filtered by them, with a "why not shown" list. Basic details only, with no drone verification. |
| Verification | Kept minimal. Registration ends with a mock OTP step that accepts the code 111111. The organisation enters its PAN and GSTIN, and a document upload option is shown but nothing is required. There is no admin review, and an owner's site goes live as soon as they click Go Live. |
| Database | Supabase cloud project provided by the owner of the project. One schema file plus a seed rebuild it, so the database can be changed or re-created at any time. |
| Owner hosting | A separate route, /host/[slug], simulates an owner's own website. It reads the same data and keeps none of its own. It is live only after the owner publishes it. |
| Map marking | Ported from the UDAI project (DrawMap and SpatialInput), extended for pads, items and zones. |
| Data model | Flat and simple, 9 tables. Open hours and item rules are JSON columns; owner blackouts are blocking claims. |

## 3. Technology

- Next.js 16 (App Router) and TypeScript, matching the UDAI project.
- Tailwind CSS v4 with design tokens taken from Template 23: Open Sans, menu blue #0262AF, yellow label tabs, dark footer strip.
- Supabase: Auth, Postgres with PostGIS, row-level security, SQL functions for the hold transaction. All SQL is kept in one schema file plus a seed, so the database can be rebuilt at any time.
- MapLibre GL and Turf for maps and geometry checks.
- Template markup is recreated by hand from the UXDT previews. The official zips need a NIC Parichay login; if downloaded, they can be dropped into the project and used directly.

## 4. Data model (flat)

| Table | Purpose | Key fields |
|---|---|---|
| orgs | Operator and owner organisations | name, type, PAN, GSTIN |
| profiles | One row per user, linked to Supabase Auth | name, mobile, role (operator, owner, admin), org_id |
| drones | Operator drone setups | org_id, name, category, mtow_kg, range_km, launch_type |
| sites | A ground area owned by an org | org_id, slug, name, state, boundary, operating_area, hours (open hours, JSON), limits (max weight, categories, altitude cap), status (draft or live), website_live, branding |
| site_items | Everything placed on a site | site_id, kind (pad, runway, genset, room, fuel bay and similar), mode (provided or brought-in), geometry, stock, unit, price, rules (lead time, season, item hours, JSON) |
| airspaces | Seeded airspace volumes | name, zone (green, yellow, red), geometry, floor_m, ceiling_m |
| bookings | One booking per request, with its mock payment | operator org, site, drone, period, status, hold_expires_at, snapshot, total, payment_status, payment_ref, paid_at |
| claims | What a booking reserves, including its items | booking_id (empty for owner blocks), kind (pad, airspace, item, brought_in, block), resource_id, period, altitude range, quantity, placement (map position for items) |
| approvals | Decisions needed | booking_id, kind (owner, item, airspace yellow, airspace red), status, note |

Site and airspace overlaps are computed with PostGIS (ST_Intersects) rather than stored. There is no separate schedule table: open hours sit in a JSON column on sites, item rules in a JSON column on site_items, and owner blackout dates and offline bookings are claims of type block. The availability function checks the JSON; the exclusion constraint covers the blocks.

Items are claims too: provided items are claims of kind item and brought-in items are claims of kind brought_in with a placement, so there is no separate booking items table. The no-double-booking constraint applies to pads, airspace and blocks. For item stock, the hold function locks the item row, adds up the overlapping claims and compares the total with the item's stock. The mock payment is three columns on bookings, so there is no payments table.

The database is built from one schema file and one seed, so it can be changed or re-created at any time:

- db/schema.sql is the only schema file: the PostGIS extension, all 9 tables, constraints, row-level security policies and the hold function. It drops and re-creates the app's objects, so running it again gives a clean database.
- The seed loads the demo data: demo users (created through the Supabase admin API), organisations, sites with their items, and airspace converted from the UDAI airport zones.
- npm run db:reset applies schema.sql and then the seed. To change the data model, edit schema.sql and run it again. To move to another Supabase project, point the connection string at it and run the same command.

## 5. Rules the engine must keep

1. No double booking: an exclusion constraint on claims for the same resource and overlapping time. Owner blackouts and offline bookings are blocking claims, so one availability store covers them.
2. No overselling: when an item is claimed, the hold function locks the item row, adds up the overlapping claims and rejects the claim if the total would exceed the item's stock.
3. One transaction: pad, airspace and item stock are claimed together in a single SQL function, or nothing is.
4. Nothing is offered that the site does not define. If a site has no genset item, gensets do not appear for it.
5. Brought-in items must follow the owner's rule and sit inside the allowed zone on the map.
6. Reach and fit come from the drone setup and the site, with no platform-wide default.
7. Each booking keeps a snapshot of the site configuration and the drone used.
8. Owners and operators see only their own bookings. Other tenants see airspace as busy only.

## 6. Booking flow and states

1. Sign in, add a drone setup.
2. Search: the list of sites is filtered by drone and dates; hidden sites show a reason.
3. Choose a site, pads or runway, date and time, and altitude.
4. See airspace volumes the flight touches and the zone colour of each.
5. Add items: provided ones from stock, brought-in ones placed on the map.
6. Check availability, then place the hold in one transaction.
7. Owner approves or rejects. Yellow or red airspace adds an approval entry.
8. Mock payment, then Confirmed.

States: Draft, Held, Pending approval, Confirmed, Completed, and the ends Rejected, Expired and Cancelled. A background job releases holds that run past their expiry.

## 7. Screens and routes

| Area | Routes | What it does |
|---|---|---|
| Public site | /, /sites, /sites/[slug], /airspace, /about, /help | Landing page, site search with map, site detail with map and item availability, national airspace map |
| Auth | /login, /register | UXDT login form; three-step register: role and organisation details (PAN, GSTIN, upload option shown only), contact person, then a mock OTP step (111111) |
| Operator | /app, /app/book, /app/bookings, /app/drones | Dashboard cards, seven-step booking wizard, booking list and detail, drone setups |
| Owner | /owner, /owner/sites/[id]/map, /owner/sites/[id]/items, /owner/sites/[id]/schedule, /owner/requests | Dashboard, map editor, item catalogue, schedule, requests queue |
| Admin | /admin | Read-only overview with three lists: active organisations, live sites and live owner websites, each with its owner and the date it registered or went live. No review or approval steps. |
| Simulated hosting | /host/[slug] | Owner-branded mini-site with its own header, logo and colours, reading the same data |

## 8. Map marking

The map component is taken from the UDAI project. It already supports click-to-draw polygons that snap shut, draggable vertices, inserting and deleting vertices, a bounding polygon, a range circle, street and satellite basemaps, and KML and CSV import. The MVP extends it to:

- draw the site boundary and operating area;
- place pads and the runway as points or shapes;
- place item points (gensets, rooms) and item zones (fuel bay, brought-in zone);
- reject anything outside the site boundary, and show markers outside their allowed zone in red;
- draw seeded airspace volumes in green, yellow and red.

## 9. Build order

Each step is finished and checked in the browser before the next.

1. Foundation, look and database: project scaffold, Template 23 shell, tokens, accessibility controls and the landing page; then db/schema.sql (tables, constraints, row-level security, hold function) and the seed (demo users, sites, items, airspace from the UDAI airport zones), with an npm run db:reset command that rebuilds both. Needs the Supabase project and its connection string. Done when the landing page runs and db:reset gives a seeded database.
2. Accounts and the owner side: login, register with the mock OTP step, roles and route guards; the map component and the owner site editor (boundary, pads, items, schedule), with Go Live and Publish website. Done when an owner can register, draw a site with items and make it live.
3. The operator side and booking: public site browsing, site detail and the airspace overlay; drone setups; the booking wizard with the hold function, approvals and mock payment. Done when an operator can find a site, book it together with its airspace and items, and see it confirmed after the owner approves.
4. Dashboards, hosting and polish: operator and owner dashboards with the requests queue, the admin lists, the /host/[slug] route, then accessibility, dark mode and demo-data polish. Done when the whole demo can be walked end to end.

## 10. Out of scope for the MVP

Real payments and GST invoices, DigitalSky and weather integrations, live telemetry, QR check-in and the safety board, repeat bookings, a full drone eligibility check (airframe, radio bands, energy), drawing airspace in the app, full Hindi translation, real owner website deployment, organisation, site and drone verification, admin review, and real OTP sending.

## 11. Risks and notes

- Airspace seed data comes from the UDAI project: public/data/airportZones.json holds 277 airports with four zones each (a 2 km core protected area, a 5 km red zone, an 8 km inner yellow zone and a 12 km outer yellow zone, 1,108 zones in all) plus 7 other restricted areas. The core areas are skipped, as convert_zones.js does, so the seed loads 838 airspace volumes (284 red, 554 yellow), each converted to a polygon with a default height of 0 to 400 m. A copy of the file is kept in db/data so the database can be re-created without the UDAI folder.
- The 4D claim model (time and altitude) is the largest build item; it is kept to one claims table and one SQL function.

## 12. Needed before the build starts

- A Supabase project: URL, anon key, service-role key and the database connection string, placed in .env.local (not pasted in chat).
- The department line for the header. The product name is Drone Parikshan Portal.
- Go-ahead on step 1.
