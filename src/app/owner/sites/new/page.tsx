import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import NewSiteForm from "@/components/owner/NewSiteForm";
import { Panel } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "Add a Site" };

export default async function NewSitePage() {
  await requireUser("owner");
  return (
    <>
      <Panel title="Site details">
        <NewSiteForm />
      </Panel>
    </>
  );
}
