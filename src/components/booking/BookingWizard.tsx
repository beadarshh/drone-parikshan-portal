"use client";

import { FaCheck } from "react-icons/fa";
import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { booleanPointInPolygon } from "@turf/turf";
import type { FeatureCollection, Point } from "geojson";
import { checkAvailability, requestBooking, type Availability } from "@/app/app/book/actions";
import SiteMapDynamic from "@/components/map/SiteMapDynamic";
import MapFrame, { mapBoxClass } from "@/components/map/MapFrame";
import { BasemapSwitch, ZoneKey } from "@/components/map/MapControls";
import type { DrawTool, MapItem } from "@/components/map/SiteMap";
import { ErrorNote, Field, TextInput, inputClass, primaryButton, secondaryButton } from "@/components/auth/fields";
import { Badge } from "@/components/dashboard/ui";
import { droneFit, type DroneDetails, type SiteLimits } from "@/lib/fit";
import { formatMoney } from "@/lib/format";
import { kindInfo, type Hours, type ItemRules, type PolygonGeometry } from "@/lib/site-model";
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

const stepNames = ["Flight", "Pads", "Airspace", "Items", "Review"] as const;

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
  const [tool, setTool] = useState<DrawTool | null>(null);
  const [basemap, setBasemap] = useState<"street" | "satellite">("satellite");
  const [placeError, setPlaceError] = useState("");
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
      if (zones.some((z) => busyZones.has(z.id))) return "The airspace over this site is already booked at that time. Choose another time.";
      return "";
    }
    if (n === 2) return chosenPads.length === 0 ? "Choose at least one pad or runway." : "";
    if (n === 4) {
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
    setStep(n);
  };
  const problem = stepOk(step);

  // --- placing an item you bring ------------------------------------------------------------------
  const startPlacing = (id: string, name: string) => {
    setPlaceError("");
    setTool({ id: `t${++toolCounter}`, target: "item", itemKey: id, shape: "point", label: `Place: ${name}` });
  };
  const onFinish = (t: DrawTool, geometry: PolygonGeometry | Point) => {
    const zone = broughtIn.find((b) => b.id === t.itemKey);
    setTool(null);
    if (!zone?.geometry || geometry.type !== "Point") return;
    if (!booleanPointInPolygon(geometry, { type: "Feature", properties: {}, geometry: zone.geometry })) {
      setPlaceError(`"${zone.name}" must be placed inside the marked zone.`);
      return;
    }
    setPlaceError("");
    setBrought((b) => ({ ...b, [zone.id]: { ...(b[zone.id] ?? { quantity: 1 }), placement: geometry } }));
  };

  const mapItems: MapItem[] = [
    ...data.mapItems,
    ...chosenBrought
      .filter((b) => brought[b.id]?.placement)
      .map((b) => ({ key: `placed-${b.id}`, kind: b.kind, mode: "provided", name: `Your ${kindInfo(b.kind).label.toLowerCase()}`, geometry: brought[b.id].placement, bad: false })),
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
        items: [
          ...chosenItems.map((i) => ({ id: i.id, kind: "item" as const, quantity: qty[i.id] })),
          ...chosenBrought.map((b) => ({ id: b.id, kind: "brought_in" as const, quantity: brought[b.id].quantity, placement: brought[b.id].placement })),
        ],
      });
      if (result && !result.ok) setError(result.error);
    });

  const broughtBlock = (
    <div>
      <h2 className="text-lg font-bold text-ink">Items you bring</h2>
      {broughtIn.length === 0 ? (
        <p className="mt-2 text-sm text-muted">The owner does not allow you to bring extra items.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {broughtIn.map((b) => {
            const v = brought[b.id];
            return (
              <li key={b.id} className="rounded border border-line p-4">
                <label className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-line text-t23-blue"
                    checked={Boolean(v)}
                    onChange={(e) =>
                      setBrought((cur) => {
                        const next = { ...cur };
                        if (e.target.checked) next[b.id] = { quantity: 1, placement: null };
                        else delete next[b.id];
                        return next;
                      })
                    }
                  />
                  I will bring: {kindInfo(b.kind).label}
                </label>
                <p className="mt-1 text-xs text-muted">
                  Place it in the marked zone
                  {b.rules.max_quantity ? `, up to ${b.rules.max_quantity}` : ""}
                  {b.rules.max_kva ? `, up to ${b.rules.max_kva} kVA` : ""}
                  {b.rules.approval === "required" ? ", owner approval" : ""}
                </p>
                {v && (
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <label className="flex items-center gap-2 text-xs text-muted">
                      How many
                      <input
                        type="number"
                        min={1}
                        value={v.quantity}
                        onChange={(e) => setBrought((cur) => ({ ...cur, [b.id]: { ...cur[b.id], quantity: Number(e.target.value) } }))}
                        className={`${inputClass} w-20`}
                      />
                    </label>
                    <button type="button" className={secondaryButton} onClick={() => startPlacing(b.id, b.name)}>
                      {v.placement ? "Move on the map" : "Place on the map"}
                    </button>
                    {v.placement ? <Badge tone="live">Placed</Badge> : <Badge tone="pending">Not placed</Badge>}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {placeError && (
        <div className="mt-3">
          <ErrorNote>{placeError}</ErrorNote>
        </div>
      )}
    </div>
  );

  // --- screens ------------------------------------------------------------------------------------
  return (
    <div className="rounded bg-surface-raised shadow-sm">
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

      <div className="p-5">
        {/* Step 1: drone and time */}
        {step === 1 && (
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="space-y-5">
              <h2 className="text-lg font-bold text-ink">Your drone and the time</h2>
              {drones.length === 0 ? (
                <p className="rounded border border-line bg-surface-alt p-4 text-sm text-ink">
                  You have not added a drone yet. <Link href="/app/drones">Add your drone details</Link>, then come back.
                </p>
              ) : (
                <Field label="Drone" htmlFor="drone" required>
                  <select id="drone" value={droneId} onChange={(e) => setDroneId(e.target.value)} className={inputClass}>
                    {drones.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.mtow_kg} kg, {d.category})
                      </option>
                    ))}
                  </select>
                </Field>
              )}
              {fit && !fit.fits && (
                <ErrorNote>
                  This drone does not fit the site: {fit.reasons.join(" ")} <Link href="/app/sites">Find another site</Link>
                </ErrorNote>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Date" htmlFor="date" required>
                  <TextInput id="date" type="date" min={data.minDate} value={date} onChange={(e) => setDate(e.target.value)} />
                </Field>
                <div className="hidden sm:block" aria-hidden="true" />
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
            </div>
            <aside className="space-y-3 rounded border border-line bg-surface-alt p-5 text-sm">
              <h3 className="font-bold text-ink">{site.name}</h3>
              <p className="text-muted">
                {site.state ?? "India"}, {site.ownerName}
              </p>
              <p className="text-ink">
                Open {site.hours.open && site.hours.close ? `${site.hours.open} to ${site.hours.close}` : "all day"}. A booking must start and end on the same day.
              </p>
              <p role="status" className="font-semibold text-ink">
                {scheduleProblem
                  ? scheduleProblem
                  : loadingAvail
                    ? "Checking what is free..."
                    : okAvail && !zones.some((z) => busyZones.has(z.id))
                      ? "The airspace is free at that time."
                      : ""}
              </p>
              <p className="text-xs text-muted">Times are India time.</p>
            </aside>
          </div>
        )}

        {/* Step 2: pads */}
        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-ink">Pads and runway</h2>
            <p className="text-sm text-muted">Choose where you will launch and land. Pads already booked at your time are greyed out.</p>
            <ul className="grid gap-3 sm:grid-cols-2">
              {pads.map((p) => {
                const busy = busyPads.has(p.id);
                const on = padIds.includes(p.id);
                return (
                  <li key={p.id}>
                    <label className={`flex cursor-pointer items-start gap-3 rounded border p-4 ${busy ? "cursor-not-allowed border-line bg-surface-alt opacity-60" : on ? "border-t23-blue bg-t23-blue/5 ring-2 ring-t23-blue/30" : "border-line hover:border-t23-blue"}`}>
                      <input
                        type="checkbox"
                        className="mt-1 h-4 w-4 rounded border-line text-t23-blue"
                        disabled={busy}
                        checked={on && !busy}
                        onChange={(e) => setPadIds((l) => (e.target.checked ? [...l, p.id] : l.filter((x) => x !== p.id)))}
                      />
                      <span>
                        <span className="block text-sm font-semibold text-ink">{p.name}</span>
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
          </div>
        )}

        {/* Step 3: airspace */}
        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-ink">Airspace over the site</h2>
            <p className="text-sm text-muted">
              Your booking includes every airspace volume the flying area touches, up to {altitude} m. Yellow and red zones need a permission from the authority named below. The portal does not ask for it, so get it yourself before you fly.</p>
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
        )}

        {/* Step 4: items */}
        {step === 4 && (
          <MapFrame title="Place the items you bring" panel={broughtBlock}>
          <div className="grid gap-8 group-data-[expanded=true]:flex group-data-[expanded=true]:min-h-0 group-data-[expanded=true]:flex-1 group-data-[expanded=true]:flex-col group-data-[expanded=true]:gap-0 xl:grid-cols-[1fr_1fr]">
            <div className="space-y-6 group-data-[expanded=true]:hidden">
              <div>
                <h2 className="text-lg font-bold text-ink">Items from the site</h2>
                {items.length === 0 ? (
                  <p className="mt-2 text-sm text-muted">This site does not provide any extra items.</p>
                ) : (
                  <ul className="mt-3 space-y-3">
                    {items.map((i) => {
                      const left = itemLeft(i.id, i.stock);
                      return (
                        <li key={i.id} className="flex items-center justify-between gap-4 rounded border border-line p-4">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-ink">{i.name}</p>
                            <p className="text-xs text-muted">
                              {i.price > 0 ? `${formatMoney(i.price)}${i.unit ? ` per ${i.unit}` : ""}` : "Free"}, {left} available
                              {i.rules.lead_time_h ? `, ${i.rules.lead_time_h} h notice` : ""}
                              {i.rules.approval === "required" ? ", owner approval" : ""}
                            </p>
                          </div>
                          <label className="flex items-center gap-2 text-xs text-muted">
                            Quantity
                            <input
                              type="number"
                              min={0}
                              max={left}
                              disabled={left === 0}
                              value={qty[i.id] ?? 0}
                              onChange={(e) => setQty((q) => ({ ...q, [i.id]: Math.max(0, Math.min(left, Number(e.target.value) || 0)) }))}
                              className={`${inputClass} w-20`}
                              aria-label={`Quantity of ${i.name}`}
                            />
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div>{broughtBlock}</div>
            </div>

            <div className="group-data-[expanded=true]:flex group-data-[expanded=true]:min-h-0 group-data-[expanded=true]:flex-1 group-data-[expanded=true]:flex-col">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <BasemapSwitch value={basemap} onChange={setBasemap} />
                <ZoneKey site />
              </div>
              <div className={`h-[28rem] ${mapBoxClass}`}>
                <SiteMapDynamic
                  boundary={data.boundary}
                  area={data.area}
                  items={mapItems}
                  zones={data.zonesGeo}
                  basemap={basemap}
                  tool={tool}
                  onFinish={onFinish}
                  onCancel={() => setTool(null)}
                  fitStamp={1}
                />
              </div>
            </div>
          </div>
          </MapFrame>
        )}

        {/* Step 5: review */}
        {step === 5 && (
          <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
            <div className="space-y-5">
              <h2 className="text-lg font-bold text-ink">Review your request</h2>
              <dl className="grid gap-3 rounded border border-line p-5 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs uppercase tracking-wide text-muted">Site</dt>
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
                          ...chosenItems.map((i) => `${i.name} × ${qty[i.id]}`),
                          ...chosenBrought.map((b) => `${kindInfo(b.kind).label} you bring × ${brought[b.id].quantity}`),
                        ].join(", ")}
                  </dd>
                </div>
              </dl>
              {error && <ErrorNote>{error}</ErrorNote>}
            </div>

            <aside className="space-y-4 rounded border border-line bg-surface-alt p-5 text-sm">
              <div>
                <p className="text-xs uppercase tracking-wide text-muted">Estimated total</p>
                <p className="text-2xl font-bold text-ink">{formatMoney(total)}</p>
              </div>
              <div>
                <p className="font-semibold text-ink">What happens next</p>
                <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-muted">
                  <li>{site.ownerName} approves the request.</li>
                  {needsItemApproval && <li>The owner approves the items that need it.</li>}
                  <li>The booking is confirmed straight away. Payment is a mock for now.</li>
                </ol>
              </div>
            </aside>
          </div>
        )}

        {problem && step !== 5 && step !== 3 && (
          <p className="mt-5 text-sm text-amber-800 dark:text-amber-300" role="status">
            {problem}
          </p>
        )}

        <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-5">
          {step > 1 ? (
            <button key="back" type="button" className={secondaryButton} onClick={() => go(step - 1)} disabled={pending}>
              Back
            </button>
          ) : (
            <Link href="/app/sites" className={secondaryButton}>
              Choose another site
            </Link>
          )}
          {step < 5 ? (
            <button key="next" type="button" className={primaryButton} onClick={() => go(step + 1)} disabled={Boolean(problem)}>
              Next
            </button>
          ) : (
            <button key="send" type="button" className={primaryButton} onClick={submit} disabled={pending}>
              {pending ? "Sending..." : "Send booking request"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
