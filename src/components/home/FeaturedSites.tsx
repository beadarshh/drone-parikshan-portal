import Link from "next/link";
import { sampleSites } from "@/data/sample-sites";

// "Photo gallery" block of Template 23, used here for featured sites.
export default function FeaturedSites() {
  return (
    <section aria-labelledby="featured-heading" className="mx-auto max-w-7xl px-4 pb-6">
      <div className="mb-4 flex items-stretch text-xs font-bold uppercase tracking-wide">
        <h2 id="featured-heading" className="bg-t23-yellow px-4 py-2 text-black">
          Featured sites
        </h2>
        <Link href="/sites" className="bg-t23-blue px-4 py-2 text-white no-underline hover:bg-t23-blue-dark">
          View all
        </Link>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {sampleSites.map((s) => (
          <li key={s.slug} className="overflow-hidden rounded border border-line bg-surface-raised">
            <div className={`relative h-32 bg-gradient-to-br ${s.gradient}`}>
              <div className="bg-grid absolute inset-0" aria-hidden="true" />
              <span className="absolute left-3 top-3 rounded bg-black/50 px-2 py-0.5 text-[0.6875rem] font-semibold text-white">
                {s.state}
              </span>
            </div>
            <div className="p-4">
              <h3 className="text-sm font-bold text-ink">{s.name}</h3>
              <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Features">
                {s.features.map((f) => (
                  <li key={f} className="rounded bg-surface-alt px-2 py-0.5 text-[0.6875rem] text-muted">
                    {f}
                  </li>
                ))}
              </ul>
              <Link href="/sites" className="mt-3 inline-block text-xs font-bold uppercase">
                View site
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
