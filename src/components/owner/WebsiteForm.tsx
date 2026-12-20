"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { saveWebsite } from "@/app/owner/actions";
import { ErrorNote, Field, TextInput, inputClass, primaryButton, secondaryButton } from "@/components/auth/fields";
import { Badge } from "@/components/dashboard/ui";
import { DEFAULT_COLOUR, HERO_MAX_BYTES, LOGO_MAX_BYTES, onColour, type Branding } from "@/lib/branding";

// Image choice: paste an https address, or upload a small image from the computer.
function ImagePicker({ id, label, value, onChange, maxBytes, hint }: { id: string; label: string; value: string; onChange: (v: string) => void; maxBytes: number; hint: string }) {
  const [error, setError] = useState("");
  const isData = value.startsWith("data:");
  return (
    <Field label={label} htmlFor={id} hint={hint}>
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          {value && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className="h-12 w-auto max-w-[8rem] rounded border border-line bg-white object-contain" />
          )}
          <TextInput
            id={id}
            value={isData ? "" : value}
            placeholder={isData ? "An uploaded image is in use" : "https://..."}
            onChange={(e) => {
              setError("");
              onChange(e.target.value);
            }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className={`${secondaryButton} cursor-pointer !px-3 !py-1.5`}>
            Upload an image
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                if (file.size > maxBytes) {
                  setError(`That image is larger than ${Math.round(maxBytes / 1000)} KB. Choose a smaller one.`);
                  return;
                }
                const reader = new FileReader();
                reader.onload = () => {
                  setError("");
                  onChange(String(reader.result));
                };
                reader.readAsDataURL(file);
              }}
            />
          </label>
          {value && (
            <button type="button" className="text-sm font-semibold text-link" onClick={() => onChange("")}>
              Remove
            </button>
          )}
        </div>
        {error && <ErrorNote>{error}</ErrorNote>}
      </div>
    </Field>
  );
}

export default function WebsiteForm({
  siteId,
  slug,
  name,
  siteLive,
  initial,
  published: initialPublished,
  origin,
}: {
  siteId: string;
  slug: string;
  name: string;
  siteLive: boolean;
  initial: Branding;
  published: boolean;
  origin: string;
}) {
  const [b, setB] = useState({
    logo: initial.logo ?? "",
    hero: initial.hero ?? "",
    colour: initial.colour ?? DEFAULT_COLOUR,
    tagline: initial.tagline ?? "",
    about: initial.about ?? "",
    contact_email: initial.contact_email ?? "",
    contact_phone: initial.contact_phone ?? "",
    address: initial.address ?? "",
    website_url: initial.website_url ?? "",
  });
  const [published, setPublished] = useState(initialPublished);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const set = (k: keyof typeof b) => (v: string) => setB((cur) => ({ ...cur, [k]: v }));

  const url = `${origin}/sites/${slug}`;
  const iframe = `<iframe src="${url}" title="${name}" width="100%" height="900" style="border:0"></iframe>`;

  const submit = (publish: boolean) =>
    startTransition(async () => {
      setMessage(null);
      const result = await saveWebsite(siteId, b, publish);
      if (result.ok) {
        setPublished(publish);
        setMessage({ ok: true, text: publish ? "Saved. The website is published." : "Saved. The website is not published." });
      } else setMessage({ ok: false, text: result.error });
    });

  return (
    <div className="grid gap-8 xl:grid-cols-[1fr_24rem]">
      <form
        className="space-y-5 rounded bg-surface-raised p-5 shadow-sm"
        onSubmit={(e) => {
          e.preventDefault();
          submit(published);
        }}
      >
        <ImagePicker id="logo" label="Logo" value={b.logo} onChange={set("logo")} maxBytes={LOGO_MAX_BYTES} hint="Shown in the website's header. Up to 150 KB. Without one, your initials are shown." />
        <ImagePicker id="hero" label="Banner picture" value={b.hero} onChange={set("hero")} maxBytes={HERO_MAX_BYTES} hint="The wide picture at the top of the page. Up to 400 KB." />
        <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
          <Field label="Theme colour" htmlFor="colour">
            <input id="colour" type="color" value={b.colour} onChange={(e) => set("colour")(e.target.value)} className="h-10 w-full cursor-pointer rounded border border-line bg-surface-raised p-1" />
          </Field>
          <Field label="Tagline" htmlFor="tagline" hint="One line under the site name.">
            <TextInput id="tagline" maxLength={120} value={b.tagline} onChange={(e) => set("tagline")(e.target.value)} />
          </Field>
        </div>
        <Field label="About the site" htmlFor="about" hint="A few lines for visitors.">
          <textarea id="about" rows={5} maxLength={1500} value={b.about} onChange={(e) => set("about")(e.target.value)} className={inputClass} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Contact email" htmlFor="contact_email">
            <TextInput id="contact_email" type="email" value={b.contact_email} onChange={(e) => set("contact_email")(e.target.value)} />
          </Field>
          <Field label="Contact phone" htmlFor="contact_phone">
            <TextInput id="contact_phone" type="tel" value={b.contact_phone} onChange={(e) => set("contact_phone")(e.target.value)} />
          </Field>
        </div>
        <Field label="Address" htmlFor="address">
          <TextInput id="address" maxLength={200} value={b.address} onChange={(e) => set("address")(e.target.value)} />
        </Field>
        <Field label="Your own website (optional)" htmlFor="website_url" hint="Shown as a link on this page.">
          <TextInput id="website_url" type="url" placeholder="https://" value={b.website_url} onChange={(e) => set("website_url")(e.target.value)} />
        </Field>

        {message && (message.ok ? <p role="status" className="rounded border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-800">{message.text}</p> : <ErrorNote>{message.text}</ErrorNote>)}

        <div className="flex flex-wrap gap-3">
          <button type="submit" className={primaryButton} disabled={pending}>
            {pending ? "Saving..." : "Save settings"}
          </button>
          {published ? (
            <button type="button" className={secondaryButton} disabled={pending} onClick={() => submit(false)}>
              Unpublish website
            </button>
          ) : (
            <button type="button" className={secondaryButton} disabled={pending || !siteLive} onClick={() => submit(true)}>
              Save and publish website
            </button>
          )}
        </div>
        {!siteLive && <p className="text-xs text-muted">The site must be live before its website can be published.</p>}
      </form>

      <aside className="space-y-6">
        <section className="rounded bg-surface-raised p-5 text-sm shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-bold text-ink">Preview</h2>
            {published ? <Badge tone="info">Published</Badge> : <Badge tone="draft">Not published</Badge>}
          </div>
          <div className="mt-3 overflow-hidden rounded border border-line">
            <div className="flex items-center gap-2 border-b border-line bg-white px-3 py-2">
              {b.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={b.logo} alt="" className="h-6 w-auto max-w-[5rem] object-contain" />
              ) : (
                <span className="h-6 w-6 rounded-full" style={{ backgroundColor: b.colour }} />
              )}
              <span className="text-xs font-bold text-slate-900">{name}</span>
            </div>
            <div
              className="px-4 py-8"
              style={{
                color: "#fff",
                backgroundImage: b.hero ? `linear-gradient(rgba(0,0,0,.55), rgba(0,0,0,.55)), url("${b.hero}")` : `linear-gradient(135deg, ${b.colour}, #0f172a)`,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }}
            >
              <p className="text-base font-bold">{name}</p>
              <p className="text-xs opacity-90">{b.tagline || "Your tagline appears here"}</p>
              <span className="mt-3 inline-block rounded px-3 py-1 text-xs font-bold" style={{ backgroundColor: b.colour, color: onColour(b.colour) }}>
                Book this site
              </span>
            </div>
          </div>
          {published ? (
            <Link href={`/sites/${slug}`} target="_blank" className="mt-3 inline-block font-semibold">
              Open the website
            </Link>
          ) : (
            <p className="mt-3 text-xs text-muted">Publish the website to open it.</p>
          )}
        </section>

        <section className="rounded bg-surface-raised p-5 text-sm shadow-sm">
          <h2 className="text-base font-bold text-ink">Use it on your own website</h2>
          <p className="mt-2 text-muted">Link to the website, or put it inside a page of your own.</p>
          <label className="mt-3 block text-xs font-semibold text-ink" htmlFor="host-url">
            Website address
          </label>
          <input id="host-url" readOnly value={url} onFocus={(e) => e.currentTarget.select()} className={`${inputClass} font-mono text-xs`} />
          <label className="mt-3 block text-xs font-semibold text-ink" htmlFor="host-embed">
            Embed code
          </label>
          <textarea id="host-embed" readOnly rows={4} value={iframe} onFocus={(e) => e.currentTarget.select()} className={`${inputClass} font-mono text-xs`} />
        </section>
      </aside>
    </div>
  );
}
