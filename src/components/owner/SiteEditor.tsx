"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import type { Point } from "geojson";
import { createSite, saveSite, setSiteLive } from "@/app/owner/actions";
import { ErrorNote, inputClass } from "@/components/auth/fields";
import { Badge, buttonClass, ghostButtonClass } from "@/components/dashboard/ui";
import MapFrame, { mapBoxClass } from "@/components/map/MapFrame";
import DetailsForm from "./DetailsForm";
import ItemsPanel from "./ItemsPanel";
import type { DrawTool, MapTarget } from "@/components/map/SiteMap";
import {
  checkSite,
  shapeFor,
  type EditorItem,
  type ItemGeometry,
  type PolygonGeometry,
  type SiteDetails,
} from "@/lib/site-model";

const SiteMap = dynamic(() => import("@/components/map/SiteMap"), {
  ssr: false,
  loading: () => <div className="flex h-full min-h-[24rem] items-center justify-center rounded bg-surface-alt text-sm text-muted">Loading the map...</div>,
});

// id is null for a testing site that has not been created yet: the same editor is used to add one.
export type EditorSite = {
  id: string | null;
  slug: string;
  status: "draft" | "live";
  websiteLive: boolean;
  details: SiteDetails;
  boundary: PolygonGeometry | null;
  area: PolygonGeometry | null;
  items: EditorItem[];
};

type Tab = "details" | "map" | "live";
type Message = { kind: "ok" | "error"; text: string } | null;

// A text version of everything that gets saved, used to tell whether anything has changed.
const snapshotOf = (details: SiteDetails, boundary: unknown, area: unknown, items: EditorItem[]) =>
  JSON.stringify({
    details,
    boundary,
    area,
    items: items.map((i) => [i.id, i.kind, i.mode, i.name, i.geometry, i.stock, i.unit, i.price, i.rules]),
  });

let toolCounter = 0;

export default function SiteEditor({ site }: { site: EditorSite }) {
  const isNew = site.id === null;
  const siteId = site.id ?? "";
  const [tab, setTab] = useState<Tab>(isNew ? "details" : "map");
  const [details, setDetails] = useState(site.details);
  const [boundary, setBoundary] = useState<PolygonGeometry | null>(site.boundary);
  const [area, setArea] = useState<PolygonGeometry | null>(site.area);
  const [items, setItems] = useState<EditorItem[]>(site.items);
  const [status, setStatus] = useState(site.status);
  const [websiteLive, setWebsiteLive] = useState(site.websiteLive);
  const [saved, setSaved] = useState(() => snapshotOf(site.details, site.boundary, site.area, site.items));
  const [serverProblems, setServerProblems] = useState<string[]>([]);
  const [message, setMessage] = useState<Message>(null);
  const [pending, startTransition] = useTransition();

  const [tool, setTool] = useState<DrawTool | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [basemap, setBasemap] = useState<"street" | "satellite">("satellite");
  const [polyShape, setPolyShape] = useState<"polygon" | "rectangle">("polygon");
  const [target, setTarget] = useState<MapTarget | null>(null);
  const [fitStamp, setFitStamp] = useState(1);
  const [search, setSearch] = useState("");
  const [searching, setSearching] = useState(false);

  const check = useMemo(() => checkSite(boundary, area, items), [boundary, area, items]);
  const dirty = snapshotOf(details, boundary, area, items) !== saved;

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const mapItems = useMemo(
    () => items.map((i) => ({ key: i.key, kind: i.kind, mode: i.mode, name: i.name, geometry: i.geometry, bad: check.badItems.has(i.key) })),
    [items, check]
  );

  // --- drawing -------------------------------------------------------------------------------------------
  const startTool = useCallback(
    (t: Omit<DrawTool, "id">) => {
      setTab("map");
      setTool({ ...t, id: `t${++toolCounter}` });
    },
    []
  );

  const drawBoundary = () => startTool({ target: "boundary", shape: polyShape, label: "Draw the site boundary" });
  const drawArea = () => startTool({ target: "area", shape: polyShape, label: "Draw the flying area (inside the boundary)" });

  const placeItem = useCallback(
    (item: EditorItem) => {
      const shape = shapeFor(item.kind, item.mode);
      startTool({ target: "item", itemKey: item.key, shape: shape === "point" ? "point" : polyShape, label: `Place: ${item.name}` });
    },
    [polyShape, startTool]
  );

  const onFinish = useCallback((t: DrawTool, geometry: PolygonGeometry | Point) => {
    if (t.target === "boundary") setBoundary(geometry as PolygonGeometry);
    else if (t.target === "area") setArea(geometry as PolygonGeometry);
    else if (t.itemKey) {
      setItems((list) => list.map((i) => (i.key === t.itemKey ? { ...i, geometry: geometry as ItemGeometry } : i)));
      setSelectedKey(t.itemKey);
    }
    setTool(null);
  }, []);

  // --- place search --------------------------------------------------------------------------------------
  const goTo = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = search.trim();
    if (!text) return;
    const coords = text.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
    if (coords) {
      setTarget({ lat: Number(coords[1]), lng: Number(coords[2]), zoom: 16, stamp: Date.now() });
      return;
    }
    setSearching(true);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=in&q=${encodeURIComponent(text)}`);
      const rows = (await res.json()) as { lat: string; lon: string }[];
      if (rows[0]) setTarget({ lat: Number(rows[0].lat), lng: Number(rows[0].lon), zoom: 14, stamp: Date.now() });
      else setMessage({ kind: "error", text: "That place was not found. Try a nearby town or enter latitude and longitude." });
    } catch {
      setMessage({ kind: "error", text: "The place search is not available right now." });
    } finally {
      setSearching(false);
    }
  };

  // --- saving --------------------------------------------------------------------------------------------
  const persist = async (): Promise<boolean> => {
    const result = await saveSite(siteId, { details, boundary, area, items });
    if (!result.ok) {
      setMessage({ kind: "error", text: result.error });
      return false;
    }
    // Learn the database ids of new items, so the next save updates them instead of adding copies.
    const withIds = items.map((i, index) => ({ ...i, id: result.ids[index] ?? i.id }));
    setItems(withIds);
    setSaved(snapshotOf(details, boundary, area, withIds));
    setServerProblems(result.problems);
    if (result.status !== status) {
      setStatus(result.status);
      if (result.status === "draft") setWebsiteLive(false);
    }
    return true;
  };

  const save = () =>
    startTransition(async () => {
      setMessage(null);
      if (isNew) {
        // On success this opens the new site in the editor, so only a failure comes back.
        const result = await createSite({ details, boundary, area, items });
        if (result && !result.ok) setMessage({ kind: "error", text: result.error });
        return;
      }
      if (await persist()) setMessage({ kind: "ok", text: "Changes saved." });
    });

  const goLive = () =>
    startTransition(async () => {
      setMessage(null);
      if (dirty && !(await persist())) return;
      const result = await setSiteLive(siteId, true, websiteLive);
      if (result.ok) {
        setStatus("live");
        setServerProblems([]);
        setMessage({ kind: "ok", text: "The testing site is live. Operators can now find and book it." });
      } else {
        setServerProblems(result.problems ?? []);
        setMessage({ kind: "error", text: result.error });
      }
    });

  const takeOffline = () =>
    startTransition(async () => {
      setMessage(null);
      const result = await setSiteLive(siteId, false);
      if (result.ok) {
        setStatus("draft");
        setWebsiteLive(false);
        setMessage({ kind: "ok", text: "The testing site is offline. It is a draft again." });
      } else setMessage({ kind: "error", text: result.error });
    });

  const toggleWebsite = (value: boolean) => {
    if (status !== "live") {
      setWebsiteLive(value); // applied when the site goes live
      return;
    }
    startTransition(async () => {
      setMessage(null);
      const result = await setSiteLive(siteId, true, value);
      if (result.ok) {
        setWebsiteLive(value);
        setMessage({ kind: "ok", text: value ? "The website is published." : "The website is unpublished." });
      } else setMessage({ kind: "error", text: result.error });
    });
  };

  const tabButton = (id: Tab, label: string, badge?: string) => (
    <button
      key={id}
      type="button"
      role="tab"
      aria-selected={tab === id}
      onClick={() => setTab(id)}
      className={`border-b-4 px-4 py-3 text-sm font-semibold transition ${
        tab === id ? "border-t23-blue text-ink" : "border-transparent text-muted hover:text-ink"
      }`}
    >
      {label}
      {badge && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">{badge}</span>}
    </button>
  );

  const problemCount = check.problems.length;
  const saveLabel = isNew ? "Create testing site" : "Save changes";
  const statusText = isNew ? "Not saved yet." : dirty ? "You have unsaved changes." : "All changes saved.";

  // Shown in the side panel when the map is expanded, so saving does not need the page behind it.
  const itemsPanel = (
    <div className="space-y-4">
      <div className="rounded border border-line bg-surface-alt p-3">
        <p className="text-sm text-muted" role="status">
          {message ? message.text : statusText}
        </p>
        <button type="button" onClick={save} disabled={pending || (!isNew && !dirty)} className={`${buttonClass} mt-2 w-full`}>
          {pending ? "Saving..." : saveLabel}
        </button>
      </div>
      <ItemsPanel items={items} selectedKey={selectedKey} badKeys={check.badItems} onSelect={setSelectedKey} onChange={setItems} onPlace={placeItem} />
    </div>
  );

  return (
    <div className="rounded bg-surface-raised shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <h2 className="text-lg font-bold text-ink">{isNew ? "Add a testing site" : site.details.name}</h2>
        {!isNew && (
          <Link href={`/owner/sites/${siteId}/website`} className="text-sm font-semibold">
            Website settings
          </Link>
        )}
      </div>
      {/* Header: status, save */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
        <div className="flex items-center gap-3">
          <Badge tone={status === "live" ? "live" : "draft"}>{status === "live" ? "Live" : "Draft"}</Badge>
          {websiteLive && <Badge tone="info">Website published</Badge>}
          <span className="text-sm text-muted" role="status">
            {statusText}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {message && (
            <span role="status" className={`text-sm ${message.kind === "ok" ? "text-green-700 dark:text-green-400" : "text-red-700 dark:text-red-400"}`}>
              {message.text}
            </span>
          )}
          <button type="button" onClick={save} disabled={pending || (!isNew && !dirty)} className={buttonClass}>
            {pending ? "Saving..." : saveLabel}
          </button>
        </div>
      </div>

      <div role="tablist" aria-label="Site editor" className="flex flex-wrap border-b border-line px-3">
        {tabButton("details", "Details")}
        {tabButton("map", "Map and items")}
        {tabButton("live", "Go live", problemCount ? `${problemCount}` : undefined)}
      </div>

      {tab === "details" && <DetailsForm details={details} onChange={setDetails} requireAddress={isNew} />}

      {tab === "map" && (
        <MapFrame title="Mark the site" panel={itemsPanel}>
        <div className="grid gap-5 p-5 group-data-[expanded=true]:flex group-data-[expanded=true]:min-h-0 group-data-[expanded=true]:flex-1 group-data-[expanded=true]:flex-col group-data-[expanded=true]:p-0 xl:grid-cols-[1fr_26rem]">
          <div className="min-w-0 group-data-[expanded=true]:flex group-data-[expanded=true]:min-h-0 group-data-[expanded=true]:flex-1 group-data-[expanded=true]:flex-col">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <button type="button" onClick={drawBoundary} className={ghostButtonClass}>
                {boundary ? "Redraw boundary" : "Draw boundary"}
              </button>
              <button type="button" onClick={drawArea} className={ghostButtonClass}>
                {area ? "Redraw flying area" : "Draw flying area"}
              </button>
              <label className="flex items-center gap-2 text-sm text-ink">
                Shape
                <select value={polyShape} onChange={(e) => setPolyShape(e.target.value as "polygon" | "rectangle")} className={`${inputClass} w-auto py-1.5`} aria-label="Shape for zones">
                  <option value="polygon">Free shape</option>
                  <option value="rectangle">Rectangle</option>
                </select>
              </label>
              <span className="mx-1 hidden h-6 w-px bg-line sm:block" aria-hidden="true" />
              <div className="inline-flex overflow-hidden rounded border border-line text-sm" role="group" aria-label="Map type">
                {(["satellite", "street"] as const).map((b) => (
                  <button
                    key={b}
                    type="button"
                    aria-pressed={basemap === b}
                    onClick={() => setBasemap(b)}
                    className={`px-3 py-1.5 font-semibold capitalize ${basemap === b ? "bg-t23-blue text-white" : "bg-surface-raised text-ink hover:bg-surface-alt"}`}
                  >
                    {b}
                  </button>
                ))}
              </div>
              {boundary && (
                <button type="button" onClick={() => setFitStamp((n) => n + 1)} className={ghostButtonClass}>
                  Show whole site
                </button>
              )}
            </div>

            <form onSubmit={goTo} className="mb-3 flex gap-2" role="search">
              <label htmlFor="map-search" className="sr-only">
                Search for a place
              </label>
              <input
                id="map-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search a place, or enter latitude, longitude"
                className={inputClass}
              />
              <button type="submit" disabled={searching} className={ghostButtonClass}>
                {searching ? "Searching..." : "Go"}
              </button>
            </form>

            <div className={`h-[30rem] lg:h-[36rem] ${mapBoxClass}`}>
              <SiteMap
                boundary={boundary}
                area={area}
                items={mapItems}
                tool={tool}
                onFinish={onFinish}
                onCancel={() => setTool(null)}
                selectedKey={selectedKey}
                onSelect={setSelectedKey}
                basemap={basemap}
                target={target}
                fitStamp={fitStamp}
              />
            </div>

            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-3 w-5 border-2 border-t23-blue bg-t23-blue/10" /> Site boundary
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-3 w-5 border-2 border-dashed border-green-700 bg-green-600/20" /> Flying area
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded-full border-2 border-white bg-red-600 shadow" /> Needs attention
              </span>
              <span>Click a pad or item on the map to select it.</span>
            </div>
            {problemCount > 0 && (
              <p className="mt-2 text-xs text-amber-800 dark:text-amber-300">
                {problemCount} point{problemCount === 1 ? "" : "s"} to fix before going live. See the Go live tab.
              </p>
            )}
          </div>

          <div className="group-data-[expanded=true]:hidden">
            <ItemsPanel
              items={items}
              selectedKey={selectedKey}
              badKeys={check.badItems}
              onSelect={setSelectedKey}
              onChange={setItems}
              onPlace={placeItem}
            />
          </div>
        </div>
        </MapFrame>
      )}

      {tab === "live" && (
        <div className="grid gap-6 p-5 lg:grid-cols-2">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wide text-muted">Before you go live</h3>
            {problemCount === 0 ? (
              <p className="mt-3 rounded border border-green-300 bg-green-50 p-4 text-sm text-green-900 dark:border-green-800 dark:bg-green-950/40 dark:text-green-200">
                Everything is in place: the boundary and flying area are drawn, and every pad and item is on the map.
              </p>
            ) : (
              <ul className="mt-3 space-y-2" aria-label="Things to fix">
                {check.problems.map((p) => (
                  <li key={p} className="flex gap-2 rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                    <span aria-hidden="true">!</span>
                    {p}
                  </li>
                ))}
              </ul>
            )}
            {serverProblems.length > 0 && problemCount === 0 && (
              <div className="mt-3">
                <ErrorNote>The saved site still has problems: {serverProblems.join(" ")}</ErrorNote>
              </div>
            )}
          </div>

          {isNew ? (
            <div className="rounded border border-line p-5">
              <h3 className="text-base font-bold text-ink">Create the testing site first</h3>
              <p className="mt-1 text-sm text-muted">
                Fill in the details, and mark the boundary, flying area, pads and items on the map if you can. Then choose Create testing site. It starts as a draft that only you can see, and you can go live from here once everything is in place.
              </p>
            </div>
          ) : (
          <div className="space-y-5">
            <div className="rounded border border-line p-5">
              <h3 className="text-base font-bold text-ink">Site status</h3>
              <p className="mt-1 text-sm text-muted">
                {status === "live"
                  ? "Your site is live. Operators can find it and send booking requests."
                  : "Your site is a draft. Only you can see it."}
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                {status === "live" ? (
                  <button type="button" onClick={takeOffline} disabled={pending} className={ghostButtonClass}>
                    Take offline
                  </button>
                ) : (
                  <button type="button" onClick={goLive} disabled={pending || problemCount > 0} className={buttonClass}>
                    {pending ? "Working..." : "Go live"}
                  </button>
                )}
              </div>
              {status !== "live" && problemCount > 0 && <p className="mt-3 text-xs text-muted">Fix the points on the left to enable Go live.</p>}
            </div>

            <div className="rounded border border-line p-5">
              <h3 className="text-base font-bold text-ink">Website</h3>
              <p className="mt-1 text-sm text-muted">
                Publish a page for this site under your own name. It shows your site and lets operators book it.
              </p>
              <label className="mt-4 flex items-center gap-3 text-sm font-semibold text-ink">
                <input
                  type="checkbox"
                  className="h-5 w-5 rounded border-line text-t23-blue"
                  checked={websiteLive}
                  disabled={pending}
                  onChange={(e) => toggleWebsite(e.target.checked)}
                />
                Publish the website
              </label>
              <p className="mt-2 text-xs text-muted">
                Address: <span className="font-mono">/sites/{site.slug}</span>
                {status !== "live" && " (published when the site goes live)"}
              </p>
            </div>
          </div>
          )}
        </div>
      )}
    </div>
  );
}
