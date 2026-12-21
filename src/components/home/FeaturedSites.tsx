import Link from "next/link";
import { loadSiteSummaries } from "@/lib/site-summaries";
import { formatMoney } from "@/lib/format";
import { kindInfo } from "@/lib/site-model";
import { limitsSummary } from "@/lib/fit";

// A few live testing sites, read from the portal, as small cards.
export default async function FeaturedSites() {
  const sites = (await loadSiteSummaries()).slice(0, 4);
  if (sites.length === 0) return null;

  return (
    <section aria-labelledby="featured-heading" className="container mx-auto px-4 pb-12">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3">
        <h2 id="featured-heading" className="text-2xl font-semibold text-ink">
          Testing sites
        </h2>
        <Link href="/sites" className="text-sm font-semibold">
          View all testing sites
        </Link>
      </div>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {sites.map((s) => {
          const facilities = [
            s.padCount > 0 ? `${s.padCount} pad${s.padCount === 1 ? "" : "s"}` : null,
            s.kinds.includes("runway") ? "Runway" : null,
            ...s.kinds.filter((k) => k !== "pad" && k !== "runway").slice(0, 3).map((k) => kindInfo(k).label),
          ].filter(Boolean) as string[];
          return (
            <li key={s.id} className="flex flex-col overflow-hidden rounded border border-line bg-surface-raised">
              <div className="border-b border-line bg-surface-alt px-4 py-2 text-xs font-medium text-muted">{s.state ?? "India"}</div>
              <div className="flex flex-1 flex-col p-4">
                <h3 className="text-base font-semibold text-ink">
                  <Link href={`/sites/${s.slug}`} target="_blank" rel="noopener noreferrer" className="text-ink no-underline hover:underline">
                    {s.name}
                  </Link>
                </h3>
                {s.description && <p className="mt-1 line-clamp-2 text-sm text-muted">{s.description}</p>}
                <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="What the testing site offers">
                  {facilities.map((f) => (
                    <li key={f} className="rounded bg-surface-alt px-2 py-0.5 text-xs text-ink">
                      {f}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs text-muted">{limitsSummary(s.limits)}</p>
                <div className="mt-auto pt-4">
                  <p className="text-sm text-ink">
                    {s.lowestPrice != null ? (
                      s.lowestPrice > 0 ? (
                        <>
                          <span className="text-xs text-muted">From </span>
                          <span className="text-base font-semibold">{formatMoney(s.lowestPrice)}</span>
                          <span className="text-xs text-muted"> per day</span>
                        </>
                      ) : (
                        "Free"
                      )
                    ) : (
                      <span>&nbsp;</span>
                    )}
                  </p>
                  <Link
                    href={`/sites/${s.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 block rounded border border-t23-blue px-3 py-2 text-center text-sm font-semibold text-t23-blue no-underline hover:bg-t23-blue/10 dark:text-link"
                  >
                    View testing site
                  </Link>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
