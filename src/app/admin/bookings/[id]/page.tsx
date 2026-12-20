import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { loadBookingDetail } from "@/lib/booking-detail";
import BookingDetailView from "@/components/booking/BookingDetailView";

export const metadata: Metadata = { title: "Booking" };

export default async function AdminBookingDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUser("admin");
  const data = await loadBookingDetail(id);
  if (!data) notFound();
  return <BookingDetailView data={data} />;
}
