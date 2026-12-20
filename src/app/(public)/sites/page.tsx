import { Suspense } from "react";
import type { Metadata } from "next";
import InnerPage from "@/components/shell/InnerPage";
import PublicSitesExplorer from "@/components/sites/PublicSitesExplorer";
import { loadSiteSummaries } from "@/lib/site-summaries";

export const metadata: Metadata = { title: "Find Sites" };

export default function SitesPage() {
  return (
    <InnerPage title="Find Sites" intro="Test sites listed by their owners. Choose a site to see its map, items and airspace.">
      <Suspense fallback={<p className="text-sm text-muted">Loading sites...</p>}>
        <Sites />
      </Suspense>
    </InnerPage>
  );
}

async function Sites() {
  return <PublicSitesExplorer sites={await loadSiteSummaries()} />;
}
