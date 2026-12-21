"use server";

import { redirect } from "next/navigation";
import { revalidatePath, updateTag } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { cleanBranding } from "@/lib/branding";
import { slugify } from "@/lib/format";
import { cleanAddress, cleanHours, cleanLimits, isPincode, type EditorItem, type PolygonGeometry, type SiteDetails } from "@/lib/site-model";

export type CreateSiteResult = { ok: false; error: string };

// Creates a testing site from the whole editor at once: its details, boundary, flying area, pads and items.
// Only the details are required to create it; the map can be drawn later, and the site stays a draft until it is
// complete. Then it opens in the editor.
export async function createSite(input: SaveInput): Promise<CreateSiteResult> {
  const user = await requireUser("owner");
  const details = input.details;
  const name = String(details?.name ?? "").trim();
  if (name.length < 3) return { ok: false, error: "Enter a name for the testing site (at least 3 characters)." };
  if (!user.orgId) return { ok: false, error: "Your account has no organisation." };
  const address = cleanAddress(details.address);
  const state = String(details.state ?? "").trim();
  if (!address.line1 || !address.city || !state) return { ok: false, error: "Enter the address of the testing site: address line 1, city and state." };
  if (!isPincode(address.pincode)) return { ok: false, error: "Enter a six-digit PIN code." };
  const hours = cleanHours(details.hours);
  const limits = cleanLimits(details.limits);
  if (hours.days.length === 0) return { ok: false, error: "Choose at least one day the testing site is open." };
  if (limits.categories.length === 0) return { ok: false, error: "Choose at least one drone class the testing site accepts." };
  if (limits.flight_modes.length === 0) return { ok: false, error: "Choose at least one flight mode." };

  const supabase = await createClient();
  const base = slugify(name);
  // A short random ending keeps the web address unique.
  for (let attempt = 0; attempt < 3; attempt++) {
    const slug = `${base}-${Math.random().toString(36).slice(2, 6)}`;
    const { data, error } = await supabase
      .from("sites")
      .insert({
        org_id: user.orgId,
        slug,
        name,
        state,
        address,
        description: String(details.description ?? "").trim() || null,
        hours,
        limits,
      })
      .select("id")
      .single();
    if (data) {
      // Save the map and items the same way the editor does.
      const saved = await saveSite(data.id, input);
      revalidatePath("/owner/dashboard");
      revalidatePath("/owner/sites");
      if (!saved.ok) {
        return { ok: false, error: "The testing site was created, but its map and items could not be saved. Open it from My Testing Sites and add them again." };
      }
      redirect(`/owner/sites/${data.id}`);
    }
    if (error && error.code !== "23505") return { ok: false, error: "The testing site could not be created. Please try again." };
  }
  return { ok: false, error: "The testing site could not be created. Please try again." };
}

export type SaveInput = {
  details: SiteDetails;
  boundary: PolygonGeometry | null;
  area: PolygonGeometry | null;
  items: EditorItem[];
};

export type SaveResult =
  | { ok: true; problems: string[]; status: "draft" | "live"; ids: string[] }
  | { ok: false; error: string; problems?: string[] };

export async function saveSite(siteId: string, input: SaveInput): Promise<SaveResult> {
  await requireUser("owner");
  const name = String(input.details?.name ?? "").trim();
  if (name.length < 3) return { ok: false, error: "Enter a name for the testing site (at least 3 characters)." };

  const address = cleanAddress(input.details?.address);
  if (address.pincode && !isPincode(address.pincode)) return { ok: false, error: "Enter a six-digit PIN code." };

  const items = (input.items ?? []).map((i) => ({
    id: i.id ?? null,
    kind: i.kind,
    mode: i.mode,
    name: String(i.name ?? "").trim() || i.kind,
    geometry: i.geometry,
    stock: Math.max(0, Math.round(Number(i.stock) || 0)),
    unit: i.unit?.trim() || null,
    price: Math.max(0, Number(i.price) || 0),
    rules: i.rules ?? {},
  }));

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("save_site", {
    p_site: siteId,
    p_details: { ...input.details, name, address },
    p_boundary: input.boundary,
    p_area: input.area,
    p_items: items,
  });
  if (error || !data) return { ok: false, error: "The testing site could not be saved. Please try again." };
  if (!data.ok) return { ok: false, error: "This testing site could not be found." };

  // The public site list and site pages are cached; clear them so the change shows at once.
  updateTag("sites");
  revalidatePath(`/owner/sites/${siteId}`);
  revalidatePath("/owner/sites");
  revalidatePath("/owner/dashboard");
  return { ok: true, problems: data.problems ?? [], status: data.status, ids: data.ids ?? [] };
}

export type LiveResult = { ok: true } | { ok: false; error: string; problems?: string[] };

export async function setSiteLive(siteId: string, live: boolean, website?: boolean): Promise<LiveResult> {
  await requireUser("owner");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("set_site_live", {
    p_site: siteId,
    p_live: live,
    p_website: website ?? null,
  });
  if (error || !data) return { ok: false, error: "The change could not be saved. Please try again." };
  if (!data.ok) {
    return {
      ok: false,
      error:
        data.error === "invalid"
          ? "Fix the points below before the testing site can go live."
          : data.error === "org_not_approved"
            ? "Your organisation has not been approved by the administrator yet. You can go live once it is."
            : "This testing site could not be found.",
      problems: data.problems ?? undefined,
    };
  }
  // The public site list and site pages are cached; clear them so the change shows at once.
  updateTag("sites");
  revalidatePath(`/owner/sites/${siteId}`);
  revalidatePath("/owner/sites");
  revalidatePath("/owner/dashboard");
  revalidatePath("/admin/dashboard");
  return { ok: true };
}

export type WebsiteResult = { ok: true } | { ok: false; error: string };

// Saves the website settings of a site, and publishes or unpublishes the website.
export async function saveWebsite(siteId: string, input: Record<string, unknown>, publish: boolean): Promise<WebsiteResult> {
  await requireUser("owner");
  const supabase = await createClient();
  const branding = cleanBranding(input);

  const { data: site } = await supabase.from("sites").select("id, status").eq("id", siteId).maybeSingle();
  if (!site) return { ok: false, error: "This testing site could not be found." };
  if (publish && site.status !== "live") return { ok: false, error: "Make the site live first. The website can be published only for a live site." };

  const { error } = await supabase.from("sites").update({ branding, website_live: publish, updated_at: new Date().toISOString() }).eq("id", siteId);
  if (error) return { ok: false, error: "The website settings could not be saved. Please try again." };

  // The public site list and site pages are cached; clear them so the change shows at once.
  updateTag("sites");
  revalidatePath(`/owner/sites/${siteId}/website`);
  revalidatePath("/owner/sites");
  revalidatePath("/owner/dashboard");
  revalidatePath("/admin/dashboard");
  return { ok: true };
}
