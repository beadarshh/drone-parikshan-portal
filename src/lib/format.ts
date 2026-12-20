// Small helpers for showing dates and database values.

export function formatDate(value: string | null | undefined): string {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

// A Postgres time range comes back as text like ["2026-12-20 09:00:00+00","2026-12-20 12:00:00+00").
export function formatRange(range: string | null | undefined): string {
  if (!range) return "-";
  const parts = range.match(/"([^"]+)"/g)?.map((p) => p.replace(/"/g, ""));
  if (!parts || parts.length < 2) return range;
  // Postgres writes the offset as "+00"; JavaScript needs "+00:00".
  const iso = (p: string) => p.replace(" ", "T").replace(/([+-]\d{2})$/, "$1:00");
  const [from, to] = [iso(parts[0]), iso(parts[1])];
  const day = (v: string) => formatDate(v);
  if (day(from) === day(to)) {
    const time = new Date(to).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
    return `${formatDateTime(from)} to ${time}`;
  }
  return `${formatDateTime(from)} to ${formatDateTime(to)}`;
}

export const formatMoney = (value: number | string | null | undefined) =>
  `₹${Number(value ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "site"
  );
}

export const bookingStatusLabel: Record<string, string> = {
  draft: "Draft",
  pending_approval: "Pending approval",
  approved: "Approved, payment due",
  confirmed: "Confirmed",
  completed: "Completed",
  rejected: "Rejected",
  expired: "Expired",
  cancelled: "Cancelled",
};
