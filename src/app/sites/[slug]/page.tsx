import { Suspense } from "react";
import { io } from "next/cache";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PublicFrame from "@/components/shell/PublicFrame";
import InnerPage from "@/components/shell/InnerPage";
import SiteDetailBody from "@/components/site/SiteDetailBody";
import HostedSite from "@/components/site/HostedSite";
import BookButton from "@/components/site/BookButton";
import { loadSiteDetail } from "@/lib/site-detail";

export const metadata: Metadata = { title: "Testing Site" };

// A site's public page. If its owner has published a website, that website is shown on its own, with the owner's
// logo and colours. Otherwise it is the portal's page for the site, inside the website frame.
export default function SitePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <SiteOrWebsite params={params} />
    </Suspense>
  );
}

async function SiteOrWebsite({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await loadSiteDetail(slug);
  if (!data) notFound();

  if (data.site.website_live) {
    // The year in the footer changes with the clock, so it is read at request time, not baked into the cached page.
    await io();
    return <HostedSite data={data} year={new Date().getFullYear()} />;
  }

  return (
    <PublicFrame>
      <InnerPage title={data.site.name} intro={data.site.description ?? undefined}>
        <SiteDetailBody
          data={data}
          action={
            <Suspense fallback={<div className="h-12 rounded bg-surface-alt" />}>
              <BookButton slug={data.site.slug} />
            </Suspense>
          }
        />
      </InnerPage>
    </PublicFrame>
  );
}
