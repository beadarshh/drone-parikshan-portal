import type { CSSProperties } from "react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";

export const bookButtonClass =
  "inline-flex items-center justify-center rounded bg-accent px-6 py-3 text-sm font-bold text-white no-underline shadow-md transition hover:bg-accent-dark";

// The booking button for a site, for people who are signed out, operators and everyone else.
// It reads the session, so it is rendered inside <Suspense>.
export default async function BookButton({ slug, className = bookButtonClass, style }: { slug: string; className?: string; style?: CSSProperties }) {
  const user = await getCurrentUser();
  if (user?.role === "operator") {
    return (
      <Link href={`/app/book?site=${slug}`} className={className} style={style}>
        Book this testing site
      </Link>
    );
  }
  if (!user) {
    return (
      <Link href={`/login?next=${encodeURIComponent(`/app/book?site=${slug}`)}`} className={className} style={style}>
        Log in to book this testing site
      </Link>
    );
  }
  return <p className="rounded bg-surface-alt p-3 text-sm text-muted">Booking is for operator accounts.</p>;
}
