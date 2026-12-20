import type { InputHTMLAttributes, ReactNode } from "react";

export const inputClass =
  "w-full rounded border border-line bg-surface-raised px-3 py-2 text-sm text-ink placeholder:text-muted/70 focus:border-t23-blue focus:outline-none focus:ring-2 focus:ring-t23-blue/30";

export const primaryButton =
  "inline-flex items-center justify-center rounded bg-t23-blue px-5 py-2.5 text-sm font-semibold text-white no-underline transition hover:bg-t23-blue-dark disabled:cursor-not-allowed disabled:opacity-60";

export const secondaryButton =
  "inline-flex items-center justify-center rounded border border-t23-blue px-5 py-2.5 text-sm font-semibold text-t23-blue no-underline transition hover:bg-t23-blue/10 disabled:cursor-not-allowed disabled:opacity-60 dark:text-link";

// A label, an input and an optional hint, as in the UXDT form templates.
export function Field({
  label,
  hint,
  children,
  required,
  htmlFor,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  required?: boolean;
  htmlFor: string;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1 block text-sm font-semibold text-ink">
        {label}
        {required && (
          <span className="text-red-600" aria-hidden="true">
            {" "}
            *
          </span>
        )}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement> & { id: string }) {
  return <input {...props} className={`${inputClass} ${props.className ?? ""}`} />;
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200">
      {children}
    </p>
  );
}
