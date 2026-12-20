import type { ReactNode } from "react";

// The page behind a login or register form: a blue-to-violet gradient with a white card, as in the UXDT
// login form templates.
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
  return (
    <div className="flex flex-1 items-center bg-gradient-to-br from-[#1f6fb8] via-[#3f63c0] to-[#6b4fb8] px-4 py-12 md:py-16">
      <div className={`mx-auto my-auto w-full rounded-lg bg-surface-raised p-6 shadow-2xl md:p-10 ${wide ? "max-w-3xl" : "max-w-md"}`}>
        <h1 className="text-center text-2xl font-bold text-ink">{title}</h1>
        {subtitle && <p className="mt-2 text-center text-sm text-muted">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}
