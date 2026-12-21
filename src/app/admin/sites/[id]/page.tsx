import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { loadSiteDetailById } from "@/lib/site-detail";
import { loadOrgs, statusBadge, statusText } from "@/lib/admin-data";
import { bookingStatusLabel, formatDateTime, formatMoney, formatRange } from "@/lib/format";
import type { Branding } from "@/lib/branding";
import SiteDetailBody from "@/components/site/SiteDetailBody";
import { Badge, EmptyRow, Panel, tableClass, tdClass, thClass, LinkRow } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "Testing site details" };

export default function AdminSiteDetail({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded bg-line/50" />}>
      <Detail params={params} />
    </Suspense>
  );
}

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUser("admin");
  const data = await loadSiteDetailById(id);
  if (!data) notFound();

  const supabase = await createClient();
  const [{ peopleOf }, bookingsResult] = await Promise.all([
    loadOrgs(),
    supabase
      .from("bookings")
      .select("id, reference_no, period, status, total, payment_status, snapshot, created_at")
      .eq("site_id", id)
      .neq("status", "draft")
      .order("created_at", { ascending: false }),
  ]);
  const bookings = (bookingsResult.data ?? []) as {
    id: string;
    reference_no: string;
    period: string;
    status: string;
    total: number;
    payment_status: string;
    snapshot: { operator?: string; drone?: { name?: string } } | null;
  }[];

  const { site, extra } = data;
  const org = extra.org as { id: string; name: string; type: string; status: string; pan: string | null; gstin: string | null; address: string | null } | null;
  const b = (site.branding ?? {}) as Branding;
  const people = org ? peopleOf(org.id) : [];

  const fact = (label: string, value: React.ReactNode) => (
    <div>
      <dt className="text-xs uppercase tracking-wide text-muted">{label}</dt>
      <dd className="text-ink">{value || "-"}</dd>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-3">
        <Panel title="Testing site">
          <dl className="space-y-3 p-5 text-sm">
            {fact("Name", site.name)}
            {fact("Address on the portal", `/sites/${site.slug}`)}
            {fact("State", site.state)}
            {fact("Description", site.description)}
            {fact("Status", <Badge tone={extra.status === "live" ? "live" : "draft"}>{extra.status === "live" ? "Live" : "Draft"}</Badge>)}
            {fact(
              "Website",
              site.website_live ? (
                <Link href={`/sites/${site.slug}`} target="_blank" rel="noopener noreferrer">
                  Published, open it
                </Link>
              ) : (
                "Not published"
              )
            )}
            {fact("Added", formatDateTime(extra.created_at))}
            {fact("Last updated", formatDateTime(extra.updated_at))}
          </dl>
        </Panel>

        <Panel title="Owner">
          <dl className="space-y-3 p-5 text-sm">
            {fact("Organisation", org?.name)}
            {fact("Approval", org && <Badge tone={statusBadge(org.status)}>{statusText[org.status]}</Badge>)}
            {fact("PAN", org?.pan)}
            {fact("GSTIN", org?.gstin)}
            {fact("Address", org?.address)}
            {fact(
              "People",
              people.length > 0 && (
                <div className="space-y-1">
                  {people.map((p) => (
                    <p key={p.id}>
                      {p.name} <span className="text-xs text-muted">{p.email}{p.mobile ? `, ${p.mobile}` : ""}</span>
                    </p>
                  ))}
                </div>
              )
            )}
          </dl>
        </Panel>

        <Panel title="Website settings">
          <dl className="space-y-3 p-5 text-sm">
            {fact("Tagline", b.tagline)}
            {fact("About", b.about)}
            {fact("Contact email", b.contact_email)}
            {fact("Contact phone", b.contact_phone)}
            {fact("Address", b.address)}
            {fact("Own website", b.website_url)}
            {fact("Logo", b.logo ? "Added" : "None")}
            {fact("Theme colour", b.colour)}
          </dl>
        </Panel>
      </div>

      <SiteDetailBody data={data} action={null} />

      <Panel title={`Bookings on this testing site (${bookings.length})`}>
        <div className="overflow-x-auto">
          <table className={`${tableClass} lg:min-w-[48rem]`}>
            <thead>
              <tr>
                <th className={thClass}>Reference</th>
                <th className={thClass}>Operator and drone</th>
                <th className={thClass}>When</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>Payment</th>
                <th className={thClass}>Total</th>
              </tr>
            </thead>
            <tbody>
              {bookings.length === 0 ? (
                <EmptyRow colSpan={6}>No bookings on this testing site yet.</EmptyRow>
              ) : (
                bookings.map((x) => (
                  <LinkRow key={x.id} href={`/admin/bookings/${x.id}`}>
                    <td className={`${tdClass} font-mono text-xs`}>{x.reference_no}</td>
                    <td className={tdClass}>
                      <p>{x.snapshot?.operator ?? "-"}</p>
                      <p className="text-xs text-muted">{x.snapshot?.drone?.name ?? "-"}</p>
                    </td>
                    <td className={tdClass}>{formatRange(x.period)}</td>
                    <td className={tdClass}>{bookingStatusLabel[x.status] ?? x.status}</td>
                    <td className={tdClass}>{x.payment_status === "paid" ? "Paid" : "Unpaid"}</td>
                    <td className={tdClass}>{formatMoney(x.total)}</td>
                  </LinkRow>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
