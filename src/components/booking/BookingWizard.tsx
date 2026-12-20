"use client";

import { FaCheck } from "react-icons/fa";
import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { booleanPointInPolygon, booleanWithin } from "@turf/turf";
import type { FeatureCollection, Point } from "geojson";
import { checkAvailability, requestBooking, type Availability } from "@/app/app/book/actions";
import SiteMapDynamic from "@/components/map/SiteMapDynamic";
import MapFrame, { mapBoxClass } from "@/components/map/MapFrame";
import { BasemapSwitch, ZoneKey } from "@/components/map/MapControls";
import type { DrawTool, MapItem } from "@/components/map/SiteMap";
import { ErrorNote, Field, TextInput, inputClass, primaryButton, secondaryButton } from "@/components/auth/fields";
import { Badge } from "@/components/dashboard/ui";
import Marker from "./Marker";
import { droneFit, type DroneDetails, type SiteLimits } from "@/lib/fit";
import { formatMoney } from "@/lib/format";
import { kindInfo, type Hours, type ItemRules, type PolygonGeometry } from "@/lib/site-model";
import { categoryLabel, classLabel, subCategoryLabel } from "@/config/drone";
import { zoneInfo, zoneLabel, zonePermission } from "@/config/airspace";

export type WizardData = {
  site: { id: string; slug: string; name: string; state: string | null; ownerName: string; hours: Partial<Hours>; limits: SiteLimits };
  drones: (DroneDetails & { id: string; name: string })[];
  pads: { id: string; name: string; kind: string; price: number; unit: string | null }[];
  items: { id: string; name: string; kind: string; stock: number; price: number; unit: string | null; rules: ItemRules }[];
  broughtIn: { id: string; name: string; kind: string; rules: ItemRules; geometry: PolygonGeometry | null }[];
  zones: { id: string; name: string; zone: string }[];
  zonesGeo: FeatureCollection;
  boundary: PolygonGeometry | null;
  area: PolygonGeometry | null;
  mapItems: MapItem[];
  kinds: string[];
  minDate: string;
  nowIso: string;
};

const stepNames = ["Flight", "Pads and items", "Airspace", "Review"] as const;

const toIso = (date: string, time: string) => new Date(`${date}T${time}:00+05:30`).toISOString();

let toolCounter = 0;

export default function BookingWizard({ data }: { data: WizardData }) {
  const { site, drones, pads, items, broughtIn, zones } = data;

  const [step, setStep] = useState(1);
  const [droneId, setDroneId] = useState(drones[0]?.id ?? "");
  const [date, setDate] = useState(data.minDate);
  const [start, setStart] = useState(site.hours.open ?? "09:00");
  const [end, setEnd] = useState(() => {
    const open = site.hours.open ?? "09:00";
    const close = site.hours.close ?? "17:00";
    const [h, m] = open.split(":").map(Number);
    const plus = `${String(Math.min(h + 3, 23)).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    return plus < close ? plus : close;
  });
  const [altitude, setAltitude] = useState(Math.min(100, site.limits.altitude_cap_m ?? 100));
  const [padIds, setPadIds] = useState<string[]>([]);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [brought, setBrought] = useState<Record<string, { quantity: number; placement: Point | null }>>({});
  const [flightArea, setFlightArea] = useState<PolygonGeometry | null>(null);
  const [flightShape, setFlightShape] = useState<"polygon" | "rectangle">("rectangle");
  const [tool, setTool] = useState<DrawTool | null>(null);
  const [basemap, setBasemap] = useState<"street" | "satellite">("satellite");
  const [mapNote, setMapNote] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [avail, setAvail] = useState<{ key: string; res: Availability | { ok: false; error: string } } | null>(null);

  const drone = drones.find((d) => d.id === droneId) ?? null;
  const fit = drone ? droneFit(drone, site.limits, data.kinds) : null;

  // --- the schedule -------------------------------------------------------------------------------
  const scheduleProblem = useMemo(() => {
    if (!date || !start || !end) return "Choose a date and times.";
    if (end <= start) return "The end time must be after the start time.";
    if (new Date(toIso(date, start)).getTime() < new Date(data.nowIso).getTime()) return "Choose a start time in the future.";
    const dow = new Date(`${date}T12:00:00+05:30`).getUTCDay();
    if (site.hours.days && !site.hours.days.includes(dow)) return "The site is closed on that day.";
    if (site.hours.open && start < site.hours.open) return `The site opens at ${site.hours.open}.`;
    if (site.hours.close && end > site.hours.close) return `The site closes at ${site.hours.close}.`;
    if (!(altitude >= 1)) return "Enter the altitude in metres.";
    if (site.limits.altitude_cap_m != null && altitude > site.limits.altitude_cap_m) return `The site allows up to ${site.limits.altitude_cap_m} m.`;
    return "";
  }, [date, start, end, altitude, data.nowIso, site.hours, site.limits.altitude_cap_m]);

  const key = scheduleProblem ? null : `${toIso(date, start)}|${toIso(date, end)}|${altitude}`;
  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    const [s, e, a] = key.split("|");
    checkAvailability({ siteId: site.id, start: s, end: e, altitude: Number(a) }).then((res) => {
      if (!cancelled) setAvail({ key, res });
    });
    return () => {
      cancelled = true;
    };
  }, [key, site.id]);

  const availability = avail && avail.key === key ? avail.res : null;
  const loadingAvail = key !== null && availability === null;
  const okAvail = availability && availability.ok ? availability : null;
  const busyPads = new Set(okAvail?.pads ?? []);
  const busyZones = new Set(okAvail?.airspace ?? []);
  const itemLeft = (id: string, stock: number) => (okAvail ? (okAvail.items[id] ?? stock) : stock);

  // --- derived choices ----------------------------------------------------------------------------
  const chosenPads = padIds.filter((id) => !busyPads.has(id));
  const chosenItems = items.filter((i) => (qty[i.id] ?? 0) > 0);
  const chosenBrought = broughtIn.filter((b) => brought[b.id]);
  const total =
    pads.filter((p) => chosenPads.includes(p.id)).reduce((s, p) => s + p.price, 0) +
    chosenItems.reduce((s, i) => s + i.price * (qty[i.id] ?? 0), 0);

  const needsItemApproval =
    chosenItems.some((i) => i.rules.approval === "required") ||
    chosenBrought.some((b) => b.rules.approval === "required") ||
    chosenItems.some((i) => i.rules.lead_time_h != null && new Date(data.nowIso).getTime() + i.rules.lead_time_h * 3600_000 > new Date(toIso(date, start)).getTime());

  const stepOk = (n: number): string => {
    if (n === 1) {
      if (!drone) return "Add a drone first.";
      if (fit && !fit.fits) return fit.reasons[0];
      if (scheduleProblem) return scheduleProblem;
      if (loadingAvail) return "Checking what is free...";
      if (availability && !availability.ok) return availability.error;
      if (pads.length > 0 && pads.every((p) => busyPads.has(p.id))) return "This time is already booked: every pad at this testing site is taken. Choose another date or time.";
      if (zones.some((z) => busyZones.has(z.id))) return "The airspace over this testing site is already booked at that time. Choose another time.";
      return "";
    }
    if (n === 2) {
      if (chosenPads.length === 0) return "Choose at least one pad or runway.";
      for (const b of chosenBrought) {
        const v = brought[b.id];
        if (!v.placement) return `Place "${b.name}" on the map, inside its zone.`;
        if (!(v.quantity >= 1)) return `Enter how many of "${b.name}" you will bring.`;
        if (b.rules.max_quantity && v.quantity > b.rules.max_quantity) return `The owner allows up to ${b.rules.max_quantity} of "${b.name}".`;
      }
      return "";
    }
    return "";
  };

  const go = (n: number) => {
    setError("");
    setMapNote("");
    setTool(null);
    setStep(n);
  };
  const problem = stepOk(step);

  // --- choosing from the list or from the map ------------------------------------------------------
  const togglePad = (id: string) => {
    if (busyPads.has(id)) return;
    setPadIds((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  };
  const toggleItem = (id: string, stock: number) => {
    const left = itemLeft(id, stock);
    setQty((q) => ((q[id] ?? 0) > 0 ? { ...q, [id]: 0 } : left > 0 ? { ...q, [id]: 1 } : q));
  };
  const toggleBrought = (id: string) =>
    setBrought((cur) => {
      const next = { ...cur };
      if (next[id]) delete next[id];
      else next[id] = { quantity: 1, placement: null };
      return next;
    });

  // A click on a marker on the map picks or drops that pad or item, the same as ticking it in the list.
  const onMapSelect = (mapKey: string | null) => {
    if (!mapKey || step !== 2) return;
    if (pads.some((p) => p.id === mapKey)) togglePad(mapKey);
    else {
      const item = items.find((i) => i.id === mapKey);
      if (item) toggleItem(item.id, item.stock);
      else if (broughtIn.some((b) => b.id === mapKey)) toggleBrought(mapKey);
    }
  };

  // --- drawing on the map ---------------------------------------------------------------------------
  const startPlacing = (id: string, name: string) => {
    setMapNote("");
    setTool({ id: `t${++toolCounter}`, target: "item", itemKey: id, shape: "point", label: `Place: ${name}` });
  };
  const startFlightArea = () => {
    setMapNote("");
    setTool({ id: `t${++toolCounter}`, target: "flight", shape: flightShape, label: "Mark where you will fly" });
  };
  const onFinish = (t: DrawTool, geometry: PolygonGeometry | Point) => {
    setTool(null);
    if (t.target === "flight") {
      if (geometry.type !== "Polygon") return;
      if (data.area && !booleanWithin({ type: "Feature", properties: {}, geometry }, { type: "Feature", properties: {}, geometry: data.area })) {
        setMapNote("Your flying area must stay inside the green flying area of the site. Draw it again.");
        return;
      }
      setMapNote("");
      setFlightArea(geometry);
      return;
    }
    const zone = broughtIn.find((b) => b.id === t.itemKey);
    if (!zone?.geometry || geometry.type !== "Point") return;
    if (!booleanPointInPolygon(geometry, { type: "Feature", properties: {}, geometry: zone.geometry })) {
      setMapNote(`"${zone.name}" must be placed inside the marked zone.`);
      return;
    }
    setMapNote("");
    setBrought((b) => ({ ...b, [zone.id]: { ...(b[zone.id] ?? { quantity: 1 }), placement: geometry } }));
  };

  const chosenKeys = new Set<string>([...chosenPads, ...chosenItems.map((i) => i.id), ...chosenBrought.map((b) => b.id)]);
  const mapItems: MapItem[] = [
    ...data.mapItems.map((m) => ({ ...m, chosen: chosenKeys.has(m.key) })),
    ...chosenBrought
      .filter((b) => brought[b.id]?.placement)
      .map((b) => ({ key: `placed-${b.id}`, kind: b.kind, mode: "provided", name: `Your ${kindInfo(b.kind).label.toLowerCase()}`, geometry: brought[b.id].placement, bad: false, chosen: true })),
  ];

  const submit = () =>
    startTransition(async () => {
      setError("");
      const result = await requestBooking({
        siteId: site.id,
        droneId,
        start: toIso(date, start),
        end: toIso(date, end),
        altitude,
        pads: chosenPads,
        flightArea,
        items: [
          ...chosenItems.map((i) => ({ id: i.id, kind: "item" as const, quantity: qty[i.id] })),
          ...chosenBrought.map((b) => ({ id: b.id, kind: "brought_in" as const, quantity: brought[b.id].quantity, placement: brought[b.id].placement })),
        ],
      });
      if (result && !result.ok) setError(result.error);
    });

  const rowClass = (on: boolean, off = false) =>
    `flex items-start gap-3 rounded border p-3 text-sm ${off ? "cursor-not-allowed border-line bg-surface-alt opacity-60" : on ? "border-t23-blue bg-t23-blue/5" : "border-line hover:border-t23-blue"}`;

  // --- the left side: what to fill in on this step ------------------------------------------------------
  const flightStep = (
    <div className="space-y-5">
      <h2 className="text-lg font-bold text-ink">Your drone and the time</h2>
      {drones.length === 0 ? (
        <p className="rounded border border-line bg-surface-alt p-4 text-sm text-ink">
          You have not added a drone yet. <Link href="/app/drones">Add your drone details</Link>, then come back.
        </p>
      ) : (
        <Field label="Drone" htmlFor="drone" required hint={drone ? `${categoryLabel(drone.category)}, ${subCategoryLabel(drone.sub_category)}, ${classLabel(drone.drone_class)} class` : undefined}>
          <select id="drone" value={droneId} onChange={(e) => setDroneId(e.target.value)} className={inputClass}>
            {drones.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.mtow_kg} kg)
              </option>
            ))}
          </select>
        </Field>
      )}
      {fit && !fit.fits && (
        <ErrorNote>
          This drone does not fit the testing site: {fit.reasons.join(" ")} <Link href="/app/sites">Find another testing site</Link>
        </ErrorNote>
      )}
      <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-1 2xl:grid-cols-3">
        <Field label="Date" htmlFor="date" required>
          <TextInput id="date" type="date" min={data.minDate} value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="From" htmlFor="start" required>
          <TextInput id="start" type="time" value={start} onChange={(e) => setStart(e.target.value)} />
        </Field>
        <Field label="Until" htmlFor="end" required>
          <TextInput id="end" type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
        </Field>
      </div>
      <Field
        label="Highest altitude (m)"
        htmlFor="altitude"
        required
        hint={site.limits.altitude_cap_m != null ? `This site allows up to ${site.limits.altitude_cap_m} m.` : undefined}
      >
        <TextInput id="altitude" type="number" min="1" value={altitude} onChange={(e) => setAltitude(Number(e.target.value))} />
      </Field>

      <div className="rounded border border-line bg-surface-alt p-4 text-sm">
        <p className="font-semibold text-ink">Your flying area</p>
        <p className="mt-1 text-muted">
          Mark the part of the site&apos;s green flying area where you will fly. It must stay inside the green area. If you do not mark one, the whole flying area is used.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <select
            aria-label="Shape of the flying area"
            value={flightShape}
            onChange={(e) => setFlightShape(e.target.value as "polygon" | "rectangle")}
            className={`${inputClass} w-auto py-1.5`}
          >
            <option value="rectangle">Rectangle</option>
            <option value="polygon">Free shape</option>
          </select>
          <button type="button" className={secondaryButton} onClick={startFlightArea}>
            {flightArea ? "Draw again" : "Draw on the map"}
          </button>
          {flightArea && (
            <button type="button" className="text-sm font-semibold text-link" onClick={() => setFlightArea(null)}>
              Use the whole flying area
            </button>
          )}
        </div>
        <p className="mt-2 text-xs text-muted" role="status">
          {flightArea ? "Your flying area is marked in purple." : "Not marked: the whole flying area will be used."}
        </p>
      </div>

      <p role="status" className={`text-sm font-semibold ${problem ? "text-amber-800 dark:text-amber-300" : "text-ink"}`}>
        {scheduleProblem ? scheduleProblem : loadingAvail ? "Checking what is free..." : okAvail ? stepOk(1) || "This time is free." : ""}
      </p>
      <p className="text-xs text-muted">
        Open {site.hours.open && site.hours.close ? `${site.hours.open} to ${site.hours.close}` : "all day"}. A booking must start and end on the same day. Times are India time.
      </p>
    </div>
  );

  const padsAndItemsStep = (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-ink">Pads and items</h2>
        <p className="mt-1 text-sm text-muted">Tick what you need here, or click its marker on the map. The colour beside each name is its colour on the map.</p>
      </div>

      <section aria-labelledby="pads-h">
        <h3 id="pads-h" className="mb-2 text-sm font-bold uppercase tracking-wide text-muted">
          Pads and runway
        </h3>
        <ul className="space-y-2">
          {pads.map((p) => {
            const busy = busyPads.has(p.id);
            const on = padIds.includes(p.id) && !busy;
            return (
              <li key={p.id}>
                <label className={`${rowClass(on, busy)} ${busy ? "" : "cursor-pointer"}`}>
                  <input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-line text-t23-blue" disabled={busy} checked={on} onChange={() => togglePad(p.id)} />
                  <Marker kind={p.kind} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink">{p.name}</span>
                    <span className="block text-xs text-muted">
                      {kindInfo(p.kind).label}, {p.price > 0 ? `${formatMoney(p.price)}${p.unit ? ` per ${p.unit}` : ""}` : "Free"}
                      {busy ? ", booked at that time" : ""}
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </section>

      {items.length > 0 && (
        <section aria-labelledby="items-h">
          <h3 id="items-h" className="mb-2 text-sm font-bold uppercase tracking-wide text-muted">
            Items from the testing site
          </h3>
          <ul className="space-y-2">
            {items.map((i) => {
              const left = itemLeft(i.id, i.stock);
              const on = (qty[i.id] ?? 0) > 0;
              return (
                <li key={i.id} className={rowClass(on, left === 0 && !on)}>
                  <input
                    type="checkbox"
                    aria-label={`Add ${i.name}`}
                    className="mt-0.5 h-4 w-4 rounded border-line text-t23-blue"
                    checked={on}
                    disabled={left === 0 && !on}
                    onChange={() => toggleItem(i.id, i.stock)}
                  />
                  <Marker kind={i.kind} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink">{i.name}</span>
                    <span className="block text-xs text-muted">
                      {i.price > 0 ? `${formatMoney(i.price)}${i.unit ? ` per ${i.unit}` : ""}` : "Free"}, {left} available
                      {i.rules.lead_time_h ? `, ${i.rules.lead_time_h} h notice` : ""}
                      {i.rules.approval === "required" ? ", owner approval" : ""}
                    </span>
                  </span>
                  {on && (
                    <input
                      type="number"
                      min={1}
                      max={left}
                      value={qty[i.id] ?? 1}
                      onChange={(e) => setQty((q) => ({ ...q, [i.id]: Math.max(1, Math.min(left, Number(e.target.value) || 1)) }))}
                      className={`${inputClass} w-20! shrink-0 py-1`}
                      aria-label={`Quantity of ${i.name}`}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {broughtIn.length > 0 && (
        <section aria-labelledby="brought-h">
          <h3 id="brought-h" className="mb-2 text-sm font-bold uppercase tracking-wide text-muted">
            Items you bring
          </h3>
          <ul className="space-y-2">
            {broughtIn.map((b) => {
              const v = brought[b.id];
              return (
                <li key={b.id} className={rowClass(Boolean(v))}>
                  <input type="checkbox" aria-label={`I will bring ${kindInfo(b.kind).label}`} className="mt-0.5 h-4 w-4 rounded border-line text-t23-blue" checked={Boolean(v)} onChange={() => toggleBrought(b.id)} />
                  <Marker kind={b.kind} mode="brought_in" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink">I will bring: {kindInfo(b.kind).label}</span>
                    <span className="block text-xs text-muted">
                      Place it in the marked zone
                      {b.rules.max_quantity ? `, up to ${b.rules.max_quantity}` : ""}
                      {b.rules.max_kva ? `, up to ${b.rules.max_kva} kVA` : ""}
                      {b.rules.approval === "required" ? ", owner approval" : ""}
                    </span>
                    {v && (
                      <span className="mt-2 flex flex-wrap items-center gap-3">
                        <label className="flex items-center gap-2 text-xs text-muted">
                          How many
                          <input
                            type="number"
                            min={1}
                            value={v.quantity}
                            onChange={(e) => setBrought((cur) => ({ ...cur, [b.id]: { ...cur[b.id], quantity: Number(e.target.value) } }))}
                            className={`${inputClass} w-20! shrink-0 py-1`}
                          />
                        </label>
                        <button type="button" className={secondaryButton} onClick={() => startPlacing(b.id, b.name)}>
                          {v.placement ? "Move on the map" : "Place on the map"}
                        </button>
                        {v.placement ? <Badge tone="live">Placed</Badge> : <Badge tone="pending">Not placed</Badge>}
                      </span>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );

  const airspaceStep = (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-ink">Airspace over the testing site</h2>
      <p className="text-sm text-muted">
        Your booking includes every airspace volume the flying area touches, up to {altitude} m. Yellow and red zones need a permission from the authority named below. The portal does not ask for it, so get it yourself before you fly.
      </p>
      {zones.length === 0 ? (
        <p className="rounded border border-line bg-surface-alt p-4 text-sm text-ink">
          {zoneInfo.green.label}: {zoneInfo.green.permission}
        </p>
      ) : (
        <ul className="space-y-3">
          {zones.map((z) => (
            <li key={z.id} className="rounded border border-line border-l-4 bg-surface-raised p-4" style={{ borderLeftColor: zoneInfo[z.zone as "red" | "yellow"]?.colour }}>
              <p className="text-sm font-semibold text-ink">{z.name}</p>
              <p className="text-xs text-muted">
                {zoneLabel(z.zone)}: {zonePermission(z.zone)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  const reviewStep = (
    <div className="space-y-5">
      <h2 className="text-lg font-bold text-ink">Review your request</h2>
      <dl className="grid gap-3 rounded border border-line p-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted">Testing site</dt>
          <dd className="font-semibold text-ink">{site.name}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted">Drone</dt>
          <dd className="font-semibold text-ink">{drone?.name}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted">When</dt>
          <dd className="text-ink">
            {date}, {start} to {end}
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted">Altitude</dt>
          <dd className="text-ink">Up to {altitude} m</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-xs uppercase tracking-wide text-muted">Your flying area</dt>
          <dd className="text-ink">{flightArea ? "Marked on the map" : "The whole flying area of the testing site"}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-xs uppercase tracking-wide text-muted">Pads</dt>
          <dd className="text-ink">{pads.filter((p) => chosenPads.includes(p.id)).map((p) => p.name).join(", ")}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-xs uppercase tracking-wide text-muted">Airspace</dt>
          <dd className="text-ink">{zones.length === 0 ? "Green zone, no permission needed" : zones.map((z) => `${z.name} (${z.zone})`).join("; ")}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-xs uppercase tracking-wide text-muted">Items</dt>
          <dd className="text-ink">
            {chosenItems.length + chosenBrought.length === 0
              ? "None"
              : [
                  ...chosenItems.map((i) => `${i.name} x ${qty[i.id]}`),
                  ...chosenBrought.map((b) => `${kindInfo(b.kind).label} you bring x ${brought[b.id].quantity}`),
                ].join(", ")}
          </dd>
        </div>
      </dl>
      <div className="rounded border border-line bg-surface-alt p-4 text-sm">
        <p className="text-xs uppercase tracking-wide text-muted">Estimated total</p>
        <p className="text-2xl font-bold text-ink">{formatMoney(total)}</p>
        <p className="mt-2 text-muted">
          {site.ownerName} approves the request{needsItemApproval ? ", including the items that need approval" : ""}, and the booking is confirmed straight away.
        </p>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
    </div>
  );

  const left = step === 1 ? flightStep : step === 2 ? padsAndItemsStep : step === 3 ? airspaceStep : reviewStep;

  // --- screens ------------------------------------------------------------------------------------
  return (
    <MapFrame title={`Book ${site.name}`}>
      <div className="rounded bg-surface-raised shadow-sm group-data-[expanded=true]:flex group-data-[expanded=true]:min-h-0 group-data-[expanded=true]:flex-1 group-data-[expanded=true]:flex-col">
        <ol className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-5 py-4 text-sm" aria-label="Booking steps">
          {stepNames.map((name, i) => {
            const n = i + 1;
            const done = n < step;
            return (
              <li key={name} className="flex items-center gap-2" aria-current={n === step ? "step" : undefined}>
                <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${n === step ? "bg-t23-blue text-white" : done ? "bg-green-600 text-white" : "bg-surface-alt text-muted"}`}>
                  {done ? <FaCheck aria-hidden="true" /> : n}
                </span>
                <span className={n === step ? "font-semibold text-ink" : "text-muted"}>{name}</span>
                {n < stepNames.length && <span className="hidden h-px w-5 bg-line sm:block" aria-hidden="true" />}
              </li>
            );
          })}
        </ol>

        <div className="grid gap-6 p-5 xl:grid-cols-[minmax(0,27rem)_minmax(0,1fr)] group-data-[expanded=true]:flex group-data-[expanded=true]:min-h-0 group-data-[expanded=true]:flex-1 group-data-[expanded=true]:p-3">
          <div className="min-w-0 group-data-[expanded=true]:w-[27rem] group-data-[expanded=true]:shrink-0 group-data-[expanded=true]:overflow-y-auto group-data-[expanded=true]:pr-2">
            {left}
            {problem && step !== 4 && step !== 1 && (
              <p className="mt-5 text-sm text-amber-800 dark:text-amber-300" role="status">
                {problem}
              </p>
            )}
          </div>

          <div className="min-w-0 group-data-[expanded=true]:flex group-data-[expanded=true]:min-h-0 group-data-[expanded=true]:flex-1 group-data-[expanded=true]:flex-col">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <BasemapSwitch value={basemap} onChange={setBasemap} />
              <ZoneKey site flight />
            </div>
            <div className={`h-[26rem] xl:h-[34rem] ${mapBoxClass}`}>
              <SiteMapDynamic
                boundary={data.boundary}
                area={data.area}
                flightArea={flightArea}
                items={mapItems}
                zones={data.zonesGeo}
                basemap={basemap}
                tool={tool}
                onFinish={onFinish}
                onCancel={() => setTool(null)}
                onSelect={onMapSelect}
                fitStamp={1}
              />
            </div>
            {mapNote && (
              <div className="mt-3">
                <ErrorNote>{mapNote}</ErrorNote>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-4">
          {step > 1 ? (
            <button type="button" className={secondaryButton} onClick={() => go(step - 1)} disabled={pending}>
              Back
            </button>
          ) : (
            <Link href="/app/sites" className={secondaryButton}>
              Choose another testing site
            </Link>
          )}
          {step < 4 ? (
            <button type="button" className={primaryButton} onClick={() => go(step + 1)} disabled={Boolean(problem)}>
              Next
            </button>
          ) : (
            <button type="button" className={primaryButton} onClick={submit} disabled={pending}>
              {pending ? "Sending..." : "Send booking request"}
            </button>
          )}
        </div>
      </div>
    </MapFrame>
  );
}
