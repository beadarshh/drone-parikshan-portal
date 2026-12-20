"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import SitesMapView from "@/components/map/SitesMapView";
import SiteFilters from "./SiteFilters";
import { limitsSummary } from "@/lib/fit";
import { kindInfo } from "@/lib/site-model";
import { emptyFilters, matchesFilters, toPoints, type SiteSummary } from "./types";

// The public Find Testing Sites page: the basic search (name, state, what a site offers), a map and the site cards.
// A site opens its own page, which is its published website when it has one.
const hrefOf = (s?: SiteSummary) => (s ? `/sites/${s.slug}` : "/sites");

export default function PublicSitesExplorer({ sites }: { sites: SiteSummary[] }) {
  const [filters, setFilters] = useState(emptyFilters);
  const states = useMemo(() => [...new Set(sites.map((s) => s.state).filter(Boolean))].sort() as string[], [sites]);
  const shown = useMemo(() => sites.filter((s) => matchesFilters(s, filters)), [sites, filters]);
  const filterForm = <SiteFilters value={filters} onChange={setFilters} states={states} />;

  return (
    <div className="grid gap-8 lg:grid-cols-[18rem_1fr]">
      <div className="rounded border border-line bg-surface-alt p-5">{filterForm}</div>

      <div className="min-w-0 space-y-6">
        <SitesMapView points={toPoints(shown)} panel={filterForm} hrefFor={(slug) => hrefOf(shown.find((x) => x.slug === slug))} newTab />

        <p className="text-sm text-muted" role="status">
          {shown.length} site{shown.length === 1 ? "" : "s"} shown.
        </p>

        <ul className="grid gap-5 md:grid-cols-2">
          {shown.map((s) => (
            <li key={s.id} className="flex flex-col rounded border border-line bg-surface-raised p-5">
              <h3 className="text-base font-bold text-ink">
                <Link href={hrefOf(s)} target="_blank" rel="noopener noreferrer" className="text-ink no-underline hover:underline">
                  {s.name}
                </Link>
              </h3>
              <p className="text-xs text-muted">
                {s.state ?? "India"}, {s.ownerName}
              </p>
              <p className="mt-2 line-clamp-2 text-sm text-ink">{s.description}</p>
              <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="What the testing site offers">
                <li className="rounded bg-surface-alt px-2 py-0.5 text-xs text-muted">
                  {s.padCount} pad{s.padCount === 1 ? "" : "s"}
                </li>
                {s.kinds
                  .filter((k) => k !== "pad")
                  .map((k) => (
                    <li key={k} className="rounded bg-surface-alt px-2 py-0.5 text-xs text-muted">
                      {kindInfo(k).label}
                    </li>
                  ))}
              </ul>
              <p className="mt-2 text-xs text-muted">{limitsSummary(s.limits)}</p>
              <Link href={hrefOf(s)} target="_blank" rel="noopener noreferrer" className="mt-auto pt-4 text-xs font-bold uppercase tracking-wide">
                View testing site
              </Link>
            </li>
          ))}
        </ul>

        {shown.length === 0 && <p className="rounded border border-line bg-surface-alt p-5 text-sm text-ink">No testing sites match. Try fewer filters.</p>}
      </div>
    </div>
  );
}
