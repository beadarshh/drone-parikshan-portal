// The website of one testing site, as its owner has set it up. It has its own header, colours and logo and none of
// the portal's frame, so owners can link to it or embed it from their own website.
import { Suspense, type CSSProperties } from "react";
import SiteMapView from "@/components/map/SiteMapView";
import BookButton from "@/components/site/BookButton";
import { zonesToCollection } from "@/lib/airspace";
import { DEFAULT_COLOUR, onColour, type Branding } from "@/lib/branding";
import { limitsSummary, type SiteLimits } from "@/lib/fit";
import { formatMoney } from "@/lib/format";
import { cleanGeometry, cleanPolygon } from "@/lib/site-geo";
import { hoursSummary, kindInfo, type Hours } from "@/lib/site-model";
import type { SiteDetailData } from "@/lib/site-detail";
import { zoneInfo, zoneLabel, zonePermission } from "@/config/airspace";
import { site as portal } from "@/config/site";


const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

export default function HostedSite({ data }: { data: SiteDetailData }) {
  const { site, geo, items, zoneRows } = data;
  const b = (site.branding ?? {}) as Branding;
  const colour = b.colour ?? DEFAULT_COLOUR;
  const ink = onColour(colour);
  const limits = site.limits as SiteLimits | null;
  const provided = items.filter((i) => i.mode === "provided");
  const broughtIn = items.filter((i) => i.mode === "brought_in");
  const accent: CSSProperties = { backgroundColor: colour, color: ink };

  return (
    <div className="min-h-screen scroll-smooth bg-white text-slate-800" style={{ colorScheme: "light" }}>
      <title>{`${site.name} | ${site.owner_name}`}</title>

      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-3">
          <a href="#top" className="flex items-center gap-3 no-underline">
            {b.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={b.logo} alt={`${site.owner_name} logo`} className="h-10 w-auto max-w-[9rem] object-contain" />
            ) : (
              <span className="flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold" style={accent}>
                {initials(site.owner_name)}
              </span>
            )}
            <span className="leading-tight">
              <span className="block text-base font-bold text-slate-900">{site.name}</span>
              <span className="block text-xs text-slate-500">{site.owner_name}</span>
            </span>
          </a>
          <nav aria-label="Website" className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm font-semibold">
            <a href="#about" className="text-slate-700 no-underline hover:underline">About</a>
            <a href="#facilities" className="text-slate-700 no-underline hover:underline">Facilities</a>
            <a href="#map" className="text-slate-700 no-underline hover:underline">Map</a>
            <a href="#contact" className="text-slate-700 no-underline hover:underline">Contact</a>
            <Suspense fallback={null}>
              <BookButton slug={site.slug} className="rounded px-4 py-2 text-sm font-bold no-underline shadow" style={accent} />
            </Suspense>
          </nav>
        </div>
      </header>

      <section
        id="top"
        className="relative"
        style={{
          ...accent,
          backgroundImage: b.hero ? `linear-gradient(rgba(0,0,0,.55), rgba(0,0,0,.55)), url("${b.hero}")` : `linear-gradient(135deg, ${colour}, #0f172a)`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          color: "#ffffff",
        }}
      >
        <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
          <p className="text-sm font-semibold uppercase tracking-widest opacity-90">{site.state ?? "India"}</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-bold leading-tight md:text-5xl">{site.name}</h1>
          <p className="mt-4 max-w-2xl text-lg opacity-95">{b.tagline ?? site.description}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Suspense fallback={null}>
              <BookButton slug={site.slug} className="rounded bg-white px-6 py-3 text-sm font-bold text-slate-900 no-underline shadow-md hover:bg-slate-100" />
            </Suspense>
            <a href="#facilities" className="rounded border border-white/70 px-6 py-3 text-sm font-bold text-white no-underline hover:bg-white/10">
              See what we offer
            </a>
          </div>
        </div>
      </section>

      <main>
        <section id="about" className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-[1.4fr_1fr]">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">About the testing site</h2>
            <p className="mt-4 whitespace-pre-line leading-relaxed text-slate-700">{b.about ?? site.description}</p>
          </div>
          <dl className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-5 text-sm">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Open</dt>
              <dd>{hoursSummary(site.hours as Partial<Hours>)}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Accepts</dt>
              <dd>{limitsSummary(limits) || "-"}</dd>
            </div>
            {limits?.categories && (
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Drone categories</dt>
                <dd className="capitalize">{limits.categories.join(", ")}</dd>
              </div>
            )}
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Airspace</dt>
              <dd>
                {zoneRows.length === 0
                  ? `${zoneInfo.green.label}. ${zoneInfo.green.permission}`
                  : zoneRows.map((z) => `${z.name} (${zoneLabel(z.zone)}: ${zonePermission(z.zone)})`).join("; ")}
              </dd>
            </div>
          </dl>
        </section>

        <section id="facilities" className="border-y border-slate-200 bg-slate-50 py-14">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
            <div className="min-w-0">
              <h2 className="text-2xl font-bold text-slate-900">Facilities and prices</h2>
              <div className="mt-6 overflow-x-auto border border-slate-300 bg-white">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="text-xs uppercase tracking-wide" style={accent}>
                      <th className="px-4 py-2.5 font-semibold">Facility</th>
                      <th className="px-4 py-2.5 font-semibold">Availability</th>
                      <th className="px-4 py-2.5 text-right font-semibold">Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {provided.map((i) => (
                      <tr key={i.id} className="border-t border-slate-200">
                        <td className="px-4 py-2.5">
                          <span className="font-semibold text-slate-900">{i.name}</span>
                          <span className="block text-xs text-slate-500">{kindInfo(i.kind).label}</span>
                        </td>
                        <td className="px-4 py-2.5 text-slate-700">{i.kind === "pad" || i.kind === "runway" ? "Book by time" : `${i.stock} available`}</td>
                        <td className="px-4 py-2.5 text-right text-slate-900">{i.price > 0 ? `${formatMoney(i.price)}${i.unit ? ` per ${i.unit}` : ""}` : "Free"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {broughtIn.length > 0 && (
                <p className="mt-6 text-sm text-slate-700">
                  <strong>You may bring your own:</strong> {broughtIn.map((i) => kindInfo(i.kind).label).join(", ")}, in the marked zones.
                </p>
              )}
            </div>
            <div id="map" className="min-w-0 scroll-mt-20">
              <h2 className="text-2xl font-bold text-slate-900">Where to find us</h2>
              <div className="mt-6">
                <SiteMapView
              boundary={cleanPolygon(geo?.boundary)}
              area={cleanPolygon(geo?.operating_area)}
              items={items.map((i) => ({ key: i.id, kind: i.kind, mode: i.mode, name: i.name, geometry: cleanGeometry(i.geometry), bad: false }))}
              zones={zonesToCollection(zoneRows)}
            />
              </div>
            </div>
          </div>
        </section>

        <section id="contact" className="py-14" style={accent}>
          <div className="mx-auto grid max-w-6xl gap-8 px-5 md:grid-cols-[1.2fr_1fr]">
            <div>
              <h2 className="text-2xl font-bold">Book a slot</h2>
              <p className="mt-3 max-w-xl opacity-90">
                Requests are made through the Drone Parikshan Portal, which reserves the pads, the airspace over the site and the items you need in one request.
              </p>
              <div className="mt-6">
                <Suspense fallback={null}>
                  <BookButton slug={site.slug} className="inline-block rounded bg-white px-6 py-3 text-sm font-bold text-slate-900 no-underline shadow-md hover:bg-slate-100" />
                </Suspense>
              </div>
            </div>
            <dl className="space-y-2 text-sm">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide opacity-80">Owner</dt>
                <dd>{site.owner_name}</dd>
              </div>
              {b.address && (
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide opacity-80">Address</dt>
                  <dd>{b.address}</dd>
                </div>
              )}
              {b.contact_email && (
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide opacity-80">Email</dt>
                  <dd><a href={`mailto:${b.contact_email}`} style={{ color: ink }}>{b.contact_email}</a></dd>
                </div>
              )}
              {b.contact_phone && (
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide opacity-80">Phone</dt>
                  <dd><a href={`tel:${b.contact_phone}`} style={{ color: ink }}>{b.contact_phone}</a></dd>
                </div>
              )}
              {b.website_url && (
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide opacity-80">Website</dt>
                  <dd><a href={b.website_url} rel="noopener noreferrer" style={{ color: ink }}>{b.website_url}</a></dd>
                </div>
              )}
            </dl>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} {site.owner_name}. Bookings run on the {portal.name}.
      </footer>
    </div>
  );
}
