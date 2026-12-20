"use client";

import { useState, useTransition } from "react";
import { decideRequest } from "@/app/owner/bookings/actions";
import { ErrorNote, TextInput, primaryButton, secondaryButton } from "@/components/auth/fields";

export default function RequestActions({ approvalId }: { approvalId: string }) {
  const [note, setNote] = useState("");
  const [refusing, setRefusing] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const decide = (decision: "approved" | "rejected") =>
    startTransition(async () => {
      setError("");
      const result = await decideRequest(approvalId, decision, note);
      if (!result.ok) setError(result.error);
    });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={primaryButton} disabled={pending} onClick={() => decide("approved")}>
          {pending && !refusing ? "Saving..." : "Approve"}
        </button>
        <button type="button" className={secondaryButton} disabled={pending} onClick={() => setRefusing((r) => !r)}>
          Refuse
        </button>
      </div>
      {refusing && (
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-[14rem] flex-1">
            <label htmlFor={`note-${approvalId}`} className="mb-1 block text-xs font-semibold text-ink">
              Reason for refusing
            </label>
            <TextInput id={`note-${approvalId}`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
          </div>
          <button type="button" className={primaryButton} disabled={pending} onClick={() => decide("rejected")}>
            {pending ? "Saving..." : "Confirm refusal"}
          </button>
        </div>
      )}
      {error && <ErrorNote>{error}</ErrorNote>}
    </div>
  );
}
