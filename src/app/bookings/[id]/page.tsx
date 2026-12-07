import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getNavbarData } from "@/lib/customer-nav";
import { generateQrDataUrl } from "@/lib/qr";
import { PublicNavbar } from "@/components/shared/public-navbar";
import { BookingReceiptClient } from "@/components/customer/booking-receipt-client";
import type { Booking } from "@/types/database";

export default async function BookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user, cartCount } = await getNavbarData();
  if (!user) {
    redirect(`/login?redirect=/bookings/${id}`);
  }

  const supabase = await createClient();
  const { data: booking } = await supabase
    .from("bookings")
    .select(
      "*, temple:temples(id, name, address, location, payment_qr_upi_id), booking_items(*), booking_rescheduling_history(*)"
    )
    .eq("id", id)
    .eq("customer_id", user.id)
    .single();

  if (!booking) {
    notFound();
  }

  const typed = booking as unknown as Booking;
  let paymentQrDataUrl: string | null = null;
  if (typed.payment_method === "ONLINE_QR" && typed.payment_status === "PENDING") {
    const upiId = typed.temple?.payment_qr_upi_id || "templeprasadam@upi";
    const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
      typed.temple?.name || "Temple"
    )}&am=${typed.total_amount}&cu=INR&tn=${encodeURIComponent(typed.booking_reference)}`;
    paymentQrDataUrl = await generateQrDataUrl(upiUri);
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <PublicNavbar user={user} cartCount={cartCount} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <BookingReceiptClient booking={typed} paymentQrDataUrl={paymentQrDataUrl} />
      </main>
    </div>
  );
}
