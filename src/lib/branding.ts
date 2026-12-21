// What an owner can set for the website of a site. It is kept in sites.branding.

export type Branding = {
  logo?: string; // an image address or a small uploaded image
  hero?: string;
  colour?: string; // the theme colour, as #rrggbb
  tagline?: string;
  about?: string;
  contact_email?: string;
  contact_phone?: string;
  address?: string;
  website_url?: string; // the owner's own website, if they have one
};

export const DEFAULT_COLOUR = "#0262af";
export const LOGO_MAX_BYTES = 150_000;
export const HERO_MAX_BYTES = 400_000;

const text = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);

// An https address, or an image uploaded as a data address. Anything else is dropped.
const image = (v: unknown, maxLen: number) => {
  const t = String(v ?? "").trim();
  if (!t) return undefined;
  if (/^https:\/\/[^\s]+$/i.test(t) && t.length <= 500) return t;
  if (/^data:image\/(png|jpe?g|webp|svg\+xml|gif);base64,[A-Za-z0-9+/=]+$/.test(t) && t.length <= maxLen * 1.4) return t;
  return undefined;
};

const url = (v: unknown) => {
  const t = text(v, 300);
  return /^https?:\/\/[^\s]+$/i.test(t) ? t : undefined;
};

export function cleanBranding(input: Record<string, unknown>): Branding {
  const colour = String(input.colour ?? "").trim();
  const out: Branding = {
    logo: image(input.logo, LOGO_MAX_BYTES),
    hero: image(input.hero, HERO_MAX_BYTES),
    colour: /^#[0-9a-fA-F]{6}$/.test(colour) ? colour : DEFAULT_COLOUR,
    tagline: text(input.tagline, 120) || undefined,
    about: text(input.about, 1500) || undefined,
    contact_email: text(input.contact_email, 120) || undefined,
    contact_phone: text(input.contact_phone, 30) || undefined,
    address: text(input.address, 200) || undefined,
    website_url: url(input.website_url),
  };
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== undefined)) as Branding;
}

// The colour mixed with black, for hover states and darker shades of the theme colour. amount is 0 to 1.
export function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const part = (shift: number) => Math.round(((n >> shift) & 255) * (1 - amount)).toString(16).padStart(2, "0");
  return `#${part(16)}${part(8)}${part(0)}`;
}

// Black or white text, whichever reads better on the theme colour.
export function onColour(hex: string): "#ffffff" | "#111827" {
  const n = parseInt(hex.slice(1), 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.6 ? "#111827" : "#ffffff";
}
