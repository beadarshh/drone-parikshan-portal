import Link from "next/link";

// The inner-page layout from Template 23: breadcrumb, main heading, then content.
export default function InnerPage({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children?: React.ReactNode;
}) {
  return (
    <>
      <div className="border-b border-line bg-surface-alt">
        <nav aria-label="Breadcrumb" className="mx-auto max-w-7xl px-4 py-2 text-xs">
          <ol className="flex items-center gap-1.5">
            <li>
              <Link href="/">Home</Link>
            </li>
            <li aria-hidden="true" className="text-muted">
              &gt;
            </li>
            <li aria-current="page" className="text-muted">
              {title}
            </li>
          </ol>
        </nav>
      </div>
      <div className="mx-auto max-w-7xl px-4 py-8">
        <h1 className="border-b border-line pb-2 text-2xl font-bold text-ink">{title}</h1>
        {intro && <p className="mt-4 max-w-4xl text-base text-ink">{intro}</p>}
        {children && <div className="mt-6">{children}</div>}
      </div>
    </>
  );
}
