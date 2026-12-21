"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import SitesMapView from "@/components/map/SitesMapView";
import SiteFilters, { type DroneOption } from "./SiteFilters";
import { Badge, EmptyRow, Panel, buttonClass, ghostButtonClass, tableClass, tdClass, thClass, LinkRow } from "@/components/dashboard/ui";
import { droneFit, limitsSummary, type DroneDetails, type FitResult } from "@/lib/fit";
import { formatMoney } from "@/lib/format";
import { hoursSummary, kindInfo } from "@/lib/site-model";
import { emptyFilters, matchesFilters, toPoints, type SiteSummary } from "./types";

type Drone = DroneOption & DroneDetails;

// The operator's Find Testing Sites: a map of the matching sites and a detailed table. The same filters, plus the check
// against one of the operator's drones, are inside the map when it is expanded.
export default function OperatorSitesExplorer({ sites, drones }: { sites: SiteSummary[]; drones: Drone[] }) {
  const [filters, setFilters] = useState(emptyFilters);
  const states = useMemo(() => [...new Set(sites.map((s) => s.state).filter(Boolean))].sort() as string[], [sites]);
  const drone = drones.find((d) => d.id === filters.droneId) ?? null;

  const { rows, fits } = useMemo(() => {
    const matching = sites.filter((s) => matchesFilters(s, filters));
    const fits = new Map<string, FitResult>();
    if (drone) for (const s of matching) fits.set(s.id, droneFit(drone, s.limits, s.kinds));
    return { rows: drone && filters.onlyFit ? matching.filter((s) => fits.get(s.id)?.fits) : matching, fits };
  }, [sites, filters, drone]);

  const filterForm = <SiteFilters value={filters} onChange={setFilters} states={states} drones={drones} />;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[19rem_1fr]">
        <div className="rounded border border-line bg-surface-raised p-5">{filterForm}</div>
        <div className="min-w-0 rounded border border-line bg-surface-raised p-4">
          <SitesMapView points={toPoints(rows)} panel={filterForm} hrefBase="/app/sites" newTab />
        </div>
      </div>

      <Panel title={`Live testing sites (${rows.length})`}>
        {drones.length === 0 && (
          <p className="border-b border-line bg-surface-alt px-5 py-3 text-sm text-muted">
            <Link href="/app/drones">Add a drone</Link> to see which testing sites fit it.
          </p>
        )}
        <div className="overflow-x-auto">
          <table className={`${tableClass} lg:min-w-[60rem]`}>
            <thead>
              <tr>
                <th className={thClass}>Testing site</th>
                <th className={thClass}>Pads and price</th>
                <th className={thClass}>Items offered</th>
                <th className={thClass}>Rules</th>
                <th className={thClass}>Open</th>
                {drone && <th className={thClass}>Your drone</th>}
                <th className={thClass}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <EmptyRow colSpan={drone ? 7 : 6}>No testing sites match. Try fewer filters.</EmptyRow>
              ) : (
                rows.map((s) => {
                  const fit = fits.get(s.id);
                  return (
                    <LinkRow key={s.id} href={`/app/sites/${s.slug}`} newTab>
                      <td className={tdClass}>
                        <Link href={`/app/sites/${s.slug}`} target="_blank" rel="noopener noreferrer" className="font-semibold">
                          {s.name}
                        </Link>
                        <p className="text-xs text-muted">
                          {s.state ?? "India"}, {s.ownerName}
                        </p>
                      </td>
                      <td className={tdClass}>
                        <p>
                          {s.padCount} pad{s.padCount === 1 ? "" : "s"}
                          {s.kinds.includes("runway") ? " + runway" : ""}
                        </p>
                        <p className="text-xs text-muted">{s.lowestPrice != null ? (s.lowestPrice > 0 ? `from ${formatMoney(s.lowestPrice)} per day` : "Free") : "-"}</p>
                      </td>
                      <td className={tdClass}>
                        {s.extras.length === 0 ? (
                          <span className="text-muted">None</span>
                        ) : (
                          <ul className="space-y-0.5 text-xs">
                            {s.extras.map(([kind, n]) => (
                              <li key={kind}>
                                {kindInfo(kind).label} <span className="text-muted">x {n}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                        {s.brought.length > 0 && <p className="mt-1 text-xs text-muted">You may bring: {s.brought.map((k) => kindInfo(k).label).join(", ")}</p>}
                      </td>
                      <td className={`${tdClass} text-xs`}>
                        <p>{limitsSummary(s.limits)}</p>
                        {s.limits?.categories && <p className="capitalize text-muted">{s.limits.categories.join(", ")}</p>}
                      </td>
                      <td className={`${tdClass} text-xs`}>{hoursSummary(s.hours)}</td>
                      {drone && (
                        <td className={tdClass}>
                          {fit?.fits ? (
                            <Badge tone="live">Fits</Badge>
                          ) : (
                            <div>
                              <Badge tone="rejected">Does not fit</Badge>
                              <ul className="mt-1 list-disc pl-4 text-xs text-muted">
                                {(fit?.reasons ?? []).map((r) => (
                                  <li key={r}>{r}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </td>
                      )}
                      <td className={`${tdClass} whitespace-nowrap`}>
                        <div className="flex gap-2">
                          <Link href={`/app/sites/${s.slug}`} target="_blank" rel="noopener noreferrer" className={ghostButtonClass}>
                            Details
                          </Link>
                          <Link href={`/app/book?site=${s.slug}`} className={buttonClass}>
                            Book
                          </Link>
                        </div>
                      </td>
                    </LinkRow>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
