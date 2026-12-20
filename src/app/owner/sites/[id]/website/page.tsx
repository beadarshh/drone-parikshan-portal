import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Branding } from "@/lib/branding";
import WebsiteForm from "@/components/owner/WebsiteForm";
import { PageHeader } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "Testing site website" };

export default function WebsitePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded bg-line/50" />}>
      <Website params={params} />
    </Suspense>
  );
}

async function Website({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUser("owner");
  const supabase = await createClient();
  const { data: site } = await supabase.from("sites").select("id, slug, name, status, website_live, branding").eq("id", id).maybeSingle();
  if (!site) notFound();

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");

  return (
    <>
      <PageHeader
        description={`The website of ${site.name}, as visitors see it.`}
        actions={
          <Link href={`/owner/sites/${site.id}`} className="self-center text-sm font-semibold">
            Back to the testing site editor
          </Link>
        }
      />
      <WebsiteForm
        siteId={site.id}
        slug={site.slug}
        name={site.name}
        siteLive={site.status === "live"}
        initial={(site.branding ?? {}) as Branding}
        published={site.website_live}
        origin={`${proto}://${host}`}
      />
    </>
  );
}
