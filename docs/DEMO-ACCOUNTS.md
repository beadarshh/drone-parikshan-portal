# Demo accounts

These accounts are created by `npm run db:reset` (see `scripts/seed.mjs`). All of them share one password.

**Password for every account below: `Demo@12345`**

Login page: `/login`. Each person lands on their own dashboard.

| Role | Email | Name | Organisation | Lands on |
|---|---|---|---|---|
| Site owner | owner1@parikshan.demo | Anita Rawat | Aeroscope Test Ranges Pvt Ltd | /owner |
| Site owner | owner2@parikshan.demo | Rohan Desai | Marutha Flight Parks LLP | /owner |
| Operator | operator1@parikshan.demo | Kiran Menon | Skyline Dynamics Pvt Ltd | /app |
| Operator | operator2@parikshan.demo | Farah Siddiqui | Vayu Robotics Pvt Ltd | /app |
| Administrator | admin@parikshan.demo | Portal Admin | none | /admin |

- Owner 1 has the Himalayan Foothills Test Range and the Karnataka Testing Site.
- Owner 2 has the Coastal Corridor Test Site and the Thar Desert Test Range.
- Each operator has two drones.
- New accounts made on `/register` use the one-time code `111111`.
- Running `npm run db:reset` removes every account and starts again from this list.

To change the shared password, edit `DEMO_PASSWORD` at the top of `scripts/seed.mjs` and run `npm run db:reset`.
