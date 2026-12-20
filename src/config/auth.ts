// Account settings shared by the login, register and dashboard code.

export type Role = "operator" | "owner" | "admin";

// The one-time code accepted at the end of registration. The code is not sent anywhere yet.
export const DEMO_OTP = "111111";

export const MIN_PASSWORD_LENGTH = 8;

export const roleHome: Record<Role, string> = {
  operator: "/app/dashboard",
  owner: "/owner/dashboard",
  admin: "/admin/dashboard",
};

export const roleLabel: Record<Role, string> = {
  operator: "Operator",
  owner: "Site Owner",
  admin: "Administrator",
};

export const isRole = (value: unknown): value is Role =>
  value === "operator" || value === "owner" || value === "admin";

// PAN: five letters, four digits, one letter. GSTIN: 15 characters.
export const PAN_PATTERN = "[A-Za-z]{5}[0-9]{4}[A-Za-z]";
export const GSTIN_PATTERN = "[0-9]{2}[A-Za-z]{5}[0-9]{4}[A-Za-z][0-9A-Za-z]Z[0-9A-Za-z]";
export const panOk = (v: string) => new RegExp(`^${PAN_PATTERN}$`).test(v);
export const gstinOk = (v: string) => new RegExp(`^${GSTIN_PATTERN}$`).test(v);
export const mobileOk = (v: string) => /^[6-9][0-9]{9}$/.test(v);
export const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
