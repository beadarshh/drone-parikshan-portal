import { Suspense } from "react";
import type { Metadata } from "next";
import InnerPage from "@/components/shell/InnerPage";
import PublicSitesExplorer from "@/components/sites/PublicSitesExplorer";
import { loadSiteSummaries } from "@/lib/site-summaries";

export const metadata: Metadata = { title: "Find Testing Sites" };

export default function SitesPage() {
  return (
    <InnerPage title="Find Testing Sites" intro="Testing sites listed by their owners. Choose a testing site to see its map, items and airspace.">
      <Suspense fallback={<p className="text-sm text-muted">Loading testing sites...</p>}>
        <Sites />
      </Suspense>
    </InnerPage>
  );
}

async function Sites() {
  return <PublicSitesExplorer sites={await loadSiteSummaries()} />;
}
