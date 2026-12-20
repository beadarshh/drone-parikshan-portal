"use client";

import { useState, useTransition } from "react";
import { reviewOrg } from "@/app/admin/actions";
import { ErrorNote, TextInput, primaryButton, secondaryButton } from "@/components/auth/fields";

// Approve or reject a site owner's organisation. Rejecting asks for a short reason.
export default function OrgReviewActions({ orgId, status }: { orgId: string; status: "pending" | "approved" | "rejected" }) {
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const decide = (decision: "approved" | "rejected") =>
    startTransition(async () => {
      setError("");
      const result = await reviewOrg(orgId, decision, note);
      if (!result.ok) setError(result.error);
      else setRejecting(false);
    });

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {status !== "approved" && (
          <button type="button" className={primaryButton} disabled={pending} onClick={() => decide("approved")}>
            {pending && !rejecting ? "Saving..." : "Approve"}
          </button>
        )}
        {status !== "rejected" && (
          <button type="button" className={secondaryButton} disabled={pending} onClick={() => setRejecting((r) => !r)}>
            Reject
          </button>
        )}
      </div>
      {rejecting && (
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-[12rem] flex-1">
            <label htmlFor={`reject-${orgId}`} className="mb-1 block text-xs font-semibold text-ink">
              Reason for rejecting
            </label>
            <TextInput id={`reject-${orgId}`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
          </div>
          <button type="button" className={primaryButton} disabled={pending} onClick={() => decide("rejected")}>
            {pending ? "Saving..." : "Confirm"}
          </button>
        </div>
      )}
      {error && <ErrorNote>{error}</ErrorNote>}
    </div>
  );
}
