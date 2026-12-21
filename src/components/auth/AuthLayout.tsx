import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import Logo from "@/components/shell/Logo";
import { site } from "@/config/site";

// Login and register share one screen: a picture with the portal's name on the left, the form on the right. Below
// the large breakpoint the picture is dropped and the name moves above the form.
export default function AuthLayout({
  title,
  subtitle,
  wide = false,
  children,
}: {
  title: string;
  subtitle?: string;
  wide?: boolean;
  children: ReactNode;
}) {
  if (wide) {
    return (
      <div className="relative flex min-h-dvh flex-1 flex-col items-center bg-surface-alt px-4 py-10 sm:px-6 lg:px-8">
        <div className="absolute left-0 top-0 z-0 h-80 w-full overflow-hidden bg-gov-navy">
          <Image src="/images/auth-bg.png" alt="" fill priority sizes="100vw" className="object-cover opacity-20 mix-blend-overlay" />
          <div className="absolute bottom-0 h-24 w-full bg-gradient-to-t from-[var(--surface-alt)] to-transparent" />
        </div>

        <div className="relative z-10 w-full max-w-5xl">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <Link href="/login" className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-blue-100 no-underline backdrop-blur-sm hover:text-white">
              &larr; Back to Login
            </Link>
            <div className="text-right">
              <h1 className="text-3xl font-semibold text-white">{title}</h1>
              {subtitle && <p className="mt-1 text-sm text-blue-100">{subtitle}</p>}
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-line bg-surface-raised shadow-2xl">{children}</div>

          <div className="mt-8 text-center">
            {site.emblemSrc ? <Image src={site.emblemSrc} alt="State Emblem of India" width={48} height={60} unoptimized className="mx-auto h-12 w-auto opacity-50 grayscale dark:invert" /> : null}
            <p className="mt-3 text-xs text-muted">{site.name}, Government of India</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-1 bg-surface-alt">
      <div className="relative hidden bg-gov-navy lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-1/2 lg:self-start">
        <Image src="/images/auth-bg.png" alt="" fill priority sizes="50vw" className="object-cover object-center" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#003366] via-[#003366]/60 to-transparent" />
        <div className="relative mt-auto w-full p-12 text-white">
          <div className="mb-6 flex items-center gap-4">
            {site.emblemSrc ? (
              <Image src={site.emblemSrc} alt="State Emblem of India" width={64} height={80} unoptimized className="h-20 w-auto brightness-0 invert" />
            ) : null}
            <div className="border-l-2 border-orange-400 pl-4">
              <p lang="hi" className="text-sm text-blue-100">
                {site.nameHi}
              </p>
              <p className="text-2xl font-semibold uppercase tracking-wide">{site.name}</p>
              <p className="mt-1 text-xs font-medium tracking-widest text-orange-200">GOVERNMENT OF INDIA</p>
            </div>
          </div>
          <p className="max-w-lg text-base font-light leading-relaxed text-blue-100">
            Book drone testing sites online.
          </p>
        </div>
      </div>

      <div className="flex w-full flex-col lg:w-1/2">
        <div className="flex items-center justify-between gap-4 px-6 py-4 sm:px-10">
          <Link href="/" className="flex items-center gap-3 no-underline lg:invisible" aria-label={`${site.name}, website home`}>
            <Logo height={36} />
            <span className="text-sm font-semibold uppercase tracking-wide text-ink">{site.name}</span>
          </Link>
          <Link href="/" className="text-sm font-semibold">
            Back to website
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-6 pb-12 sm:px-10 lg:px-16">
          <div className="w-full max-w-md">
            <h1 className="text-3xl font-semibold text-ink">{title}</h1>
            {subtitle && <p className="mt-2 text-sm text-muted">{subtitle}</p>}
            <div className="mt-8">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
