import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createSignedQrString, generateQrDataUrl } from "@/lib/qr";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const { data: booking } = await supabase
    .from("bookings")
    .select("id, booking_reference, customer_id, payment_method, payment_status")
    .eq("id", id)
    .single();

  if (!booking || booking.customer_id !== user.id) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  if (booking.payment_method === "ONLINE_QR" && booking.payment_status !== "PAID") {
    return NextResponse.json(
      { error: "Complete payment confirmation to generate your collection QR" },
      { status: 400 }
    );
  }

  const { data: tokenRow } = await supabase
    .from("booking_verification_tokens")
    .select("raw_token")
    .eq("booking_id", id)
    .single();

  if (!tokenRow) {
    return NextResponse.json({ error: "Verification token not found" }, { status: 404 });
  }

  const signedPayload = createSignedQrString(booking.booking_reference, tokenRow.raw_token);
  const qrDataUrl = await generateQrDataUrl(signedPayload);

  return NextResponse.json({ qrDataUrl, signedPayload });
}
