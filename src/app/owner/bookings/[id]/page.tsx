import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { loadBookingDetail } from "@/lib/booking-detail";
import BookingDetailView from "@/components/booking/BookingDetailView";
import RequestActions from "@/components/owner/RequestActions";
import { Panel } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "Booking" };

export default async function OwnerBookingDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser("owner");
  const data = await loadBookingDetail(id);
  if (!data) notFound();

  // The decisions this owner still has to make on the booking.
  const mine = data.approvals.filter((a) => a.status === "pending" && a.party_org_id === user.orgId && (a.kind === "owner" || a.kind === "item"));

  return (
    <BookingDetailView data={data}>
      {mine.length > 0 && (
        <Panel title="Your decision">
          <div className="space-y-5 p-5 text-sm">
            {mine.map((a) => (
              <div key={a.id}>
                <p className="mb-2 font-semibold text-ink">{a.kind === "owner" ? "Approve this booking" : "Approve the items that need your approval"}</p>
                <RequestActions approvalId={a.id} />
              </div>
            ))}
          </div>
        </Panel>
      )}
    </BookingDetailView>
  );
}
