import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { loadSiteDetail } from "@/lib/site-detail";
import SiteDetailBody from "@/components/site/SiteDetailBody";
import { PageHeader, buttonClass } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "Testing site details" };

export default async function OperatorSiteDetail({ params }: { params: Promise<{ slug: string }> }) {
  await requireUser("operator");
  const { slug } = await params;
  const data = await loadSiteDetail(slug);
  if (!data) notFound();

  return (
    <>
      <PageHeader
        description={`${data.site.name}${data.site.description ? `: ${data.site.description}` : ""}`}
        actions={
          <Link href="/app/sites" className="self-center text-sm font-semibold">
            All testing sites
          </Link>
        }
      />
      <SiteDetailBody
        data={data}
        action={
          <Link href={`/app/book?site=${data.site.slug}`} className={`${buttonClass} w-full justify-center py-3`}>
            Book this testing site
          </Link>
        }
      />
    </>
  );
}
