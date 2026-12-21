import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import SiteEditor, { type EditorSite } from "@/components/owner/SiteEditor";
import { DEFAULT_HOURS, DEFAULT_LIMITS, EMPTY_ADDRESS } from "@/lib/site-model";

export const metadata: Metadata = { title: "Add a Testing Site" };

// Adding a testing site uses the same editor as changing one: details, map and items, and going live.
const blankSite: EditorSite = {
  id: null,
  slug: "",
  status: "draft",
  websiteLive: false,
  details: { name: "", state: "", address: EMPTY_ADDRESS, description: "", hours: DEFAULT_HOURS, limits: DEFAULT_LIMITS },
  boundary: null,
  area: null,
  items: [],
};

export default async function NewSitePage() {
  await requireUser("owner");
  return <SiteEditor site={blankSite} />;
}
