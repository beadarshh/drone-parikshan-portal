"use client";

import { useState, useTransition } from "react";
import { cancelBooking, payBooking, recordPermission } from "@/app/app/bookings/actions";
import { ErrorNote, TextInput, primaryButton, secondaryButton } from "@/components/auth/fields";

// The operator's recorded permission for a yellow or red airspace approval.
export function PermissionForm({ bookingId, approvalId, label }: { bookingId: string; approvalId: string; label: string }) {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="mt-3 flex flex-wrap items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        const ref = String(new FormData(e.currentTarget).get("reference") ?? "");
        setError("");
        startTransition(async () => {
          const result = await recordPermission(bookingId, approvalId, ref);
          if (!result.ok) setError(result.error);
        });
      }}
    >
      <div className="min-w-[14rem] flex-1">
        <label htmlFor={`ref-${approvalId}`} className="mb-1 block text-xs font-semibold text-ink">
          {label}: permission reference
        </label>
        <TextInput id={`ref-${approvalId}`} name="reference" required minLength={3} placeholder="For example ATC/BLR/2026/118" />
      </div>
      <button type="submit" className={primaryButton} disabled={pending}>
        {pending ? "Saving..." : "Record permission"}
      </button>
      {error && <div className="w-full"><ErrorNote>{error}</ErrorNote></div>}
    </form>
  );
}

export function PayButton({ bookingId, total }: { bookingId: string; total: string }) {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  return (
    <div>
      <button
        type="button"
        className={primaryButton}
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setError("");
            const result = await payBooking(bookingId);
            if (!result.ok) setError(result.error);
          })
        }
      >
        {pending ? "Processing..." : `Pay ${total}`}
      </button>
      {error && <div className="mt-3"><ErrorNote>{error}</ErrorNote></div>}
    </div>
  );
}

export function CancelButton({ bookingId }: { bookingId: string }) {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  return (
    <div>
      <button
        type="button"
        className={secondaryButton}
        disabled={pending}
        onClick={() => {
          if (!window.confirm("Cancel this booking? Everything you held is released.")) return;
          startTransition(async () => {
            setError("");
            const result = await cancelBooking(bookingId);
            if (!result.ok) setError(result.error);
          });
        }}
      >
        {pending ? "Cancelling..." : "Cancel booking"}
      </button>
      {error && <div className="mt-3"><ErrorNote>{error}</ErrorNote></div>}
    </div>
  );
}
