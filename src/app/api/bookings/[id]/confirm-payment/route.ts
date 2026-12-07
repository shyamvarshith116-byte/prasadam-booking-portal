import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendPaymentConfirmationEmail } from "@/lib/email";
import { formatCurrency } from "@/lib/utils";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await context.params;
    const { transactionRef } = await request.json();

    if (!transactionRef || String(transactionRef).trim().length < 4) {
      return NextResponse.json(
        { error: "Enter a valid UPI / payment reference (min 4 characters)" },
        { status: 400 }
      );
    }

    const adminClient = createAdminClient();
    const { data, error } = await adminClient.rpc("confirm_online_qr_payment", {
      p_booking_id: id,
      p_customer_id: user.id,
      p_transaction_ref: String(transactionRef).trim(),
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    const { data: booking } = await adminClient
      .from("bookings")
      .select(
        "booking_reference, total_amount, temple:temples(name), customer:profiles!bookings_customer_id_fkey(full_name, email)"
      )
      .eq("id", id)
      .single();

    if (booking) {
      const cust = booking.customer as unknown as { full_name: string; email: string } | null;
      const temple = booking.temple as unknown as { name: string } | null;
      if (cust?.email) {
        await sendPaymentConfirmationEmail({
          to: cust.email,
          customerName: cust.full_name,
          bookingReference: booking.booking_reference,
          templeName: temple?.name || "Temple",
          amount: formatCurrency(Number(booking.total_amount)),
          transactionRef: String(transactionRef).trim(),
        });
      }
    }

    return NextResponse.json({ result: data });
  } catch (err) {
    console.error("Confirm payment error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
