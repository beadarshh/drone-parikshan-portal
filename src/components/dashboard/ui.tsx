import type { ReactNode } from "react";

// Small building blocks for the dashboards, in the style of the UXDT Bootstrap application template.

// The page title and breadcrumb live in the dashboard's top bar. This row holds what is left: a short line of
// text and the page's main buttons. It shows nothing when it has neither.
export function PageHeader({ description, actions }: { description?: ReactNode; actions?: ReactNode }) {
  if (!description && !actions) return null;
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      {description ? <p className="text-lg font-semibold text-ink">{description}</p> : <span />}
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

// A count with its icon: a label and a number in a bordered box.
export function StatCard({ label, value, icon }: { label: string; value: ReactNode; icon?: ReactNode; tone?: string }) {
  return (
    <div className="flex items-center gap-4 rounded border border-line bg-surface-raised px-5 py-4">
      {icon && (
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface-alt text-xl text-gov-blue" aria-hidden="true">
          {icon}
        </span>
      )}
      <div>
        <p className="text-sm text-muted">{label}</p>
        <p className="text-3xl font-bold leading-tight text-ink">{value}</p>
      </div>
    </div>
  );
}

export function Panel({
  title,
  id,
  actions,
  children,
}: {
  title: string;
  id?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 rounded border border-line bg-surface-raised">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3">
        <h2 className="text-base font-bold text-ink">{title}</h2>
        {actions}
      </div>
      <div>{children}</div>
    </section>
  );
}

export const tableClass = "stack-table w-full text-left text-sm lg:min-w-[34rem]";
export const thClass = "bg-surface-alt px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted";
export const tdClass = "border-t border-line px-5 py-3 align-middle text-ink";

export function EmptyRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="border-t border-line px-5 py-8 text-center text-sm text-muted">
        {children}
      </td>
    </tr>
  );
}

const badgeTones: Record<string, string> = {
  live: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  draft: "bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-200",
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  confirmed: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  rejected: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300",
  info: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
};

export function Badge({ tone, children }: { tone: keyof typeof badgeTones; children: ReactNode }) {
  return <span className={`inline-block rounded px-2 py-0.5 text-xs font-semibold ${badgeTones[tone]}`}>{children}</span>;
}

export const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded bg-t23-blue px-4 py-2 text-sm font-semibold text-white no-underline transition hover:bg-t23-blue-dark disabled:cursor-not-allowed disabled:opacity-60";
export const ghostButtonClass =
  "inline-flex items-center justify-center gap-2 rounded border border-line bg-surface-raised px-4 py-2 text-sm font-semibold text-ink no-underline transition hover:bg-surface-alt disabled:cursor-not-allowed disabled:opacity-60";

export { LinkRow } from "./LinkRow";
