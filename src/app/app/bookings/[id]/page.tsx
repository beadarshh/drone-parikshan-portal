import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { loadBookingDetail } from "@/lib/booking-detail";
import { formatDateTime } from "@/lib/format";
import BookingDetailView from "@/components/booking/BookingDetailView";
import { CancelButton } from "@/components/booking/BookingActions";
import { Panel } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "Booking" };

export default async function BookingDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUser("operator");
  const data = await loadBookingDetail(id);
  if (!data) notFound();
  const { booking } = data;
  const live = ["pending_approval", "approved", "confirmed"].includes(booking.status);

  return (
    <BookingDetailView data={data}>
      <Panel title="Next step">
        <div className="space-y-4 p-5 text-sm">
          {booking.status === "pending_approval" && (
            <p className="text-ink">Waiting for the site owner to decide. The hold ends on {formatDateTime(booking.hold_expires_at)}.</p>
          )}
          {booking.status === "confirmed" && <p className="text-ink">Your booking is confirmed. The pads, airspace and items are reserved for you.</p>}
          {booking.status === "rejected" && <p className="text-ink">The request was refused and everything you held has been released.</p>}
          {booking.status === "expired" && <p className="text-ink">The approval time ran out and everything you held has been released.</p>}
          {booking.status === "cancelled" && <p className="text-ink">This booking was cancelled.</p>}
          {live && <CancelButton bookingId={booking.id} />}
        </div>
      </Panel>
    </BookingDetailView>
  );
}
