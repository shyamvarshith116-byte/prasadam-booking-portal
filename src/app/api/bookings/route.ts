import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createBookingSchema } from "@/lib/validations";
import { sendBookingConfirmationEmail } from "@/lib/email";
import { formatCurrency, formatDate, formatTimeRange } from "@/lib/utils";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name, email, role, is_active")
      .eq("id", user.id)
      .single();

    if (!profile?.is_active || profile.role !== "customer") {
      return NextResponse.json({ error: "Only active customer accounts can book" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = createBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid booking payload" },
        { status: 400 }
      );
    }

    const v = parsed.data;
    const adminClient = createAdminClient();

    const { data: rpcResult, error: rpcErr } = await adminClient.rpc("create_prasadam_booking", {
      p_customer_id: user.id,
      p_temple_id: v.templeId,
      p_time_slot_id: v.timeSlotId,
      p_payment_method: v.paymentMethod,
      p_items: v.items.map((i) => ({ prasadam_id: i.prasadamId, quantity: i.quantity })),
      p_notes: v.notes || null,
      p_clear_cart: v.clearCart,
    });

    if (rpcErr || !rpcResult) {
      return NextResponse.json(
        { error: rpcErr?.message || "Failed to place booking" },
        { status: 400 }
      );
    }

    // Fetch temple & slot details for email confirmation
    const [{ data: temple }, { data: slot }] = await Promise.all([
      adminClient.from("temples").select("name").eq("id", v.templeId).single(),
      adminClient.from("time_slots").select("*").eq("id", v.timeSlotId).single(),
    ]);

    if (v.paymentMethod === "COD" && temple && slot) {
      await sendBookingConfirmationEmail({
        to: profile.email,
        customerName: profile.full_name,
        bookingReference: rpcResult.booking_reference,
        templeName: temple.name,
        collectionDate: formatDate(slot.slot_date),
        collectionTime: formatTimeRange(slot.start_time, slot.end_time),
        totalAmount: formatCurrency(Number(rpcResult.total_amount)),
        paymentMethod: "Cash on Delivery",
        paymentStatus: "PENDING",
      });
    }

    return NextResponse.json({
      bookingId: rpcResult.booking_id,
      bookingReference: rpcResult.booking_reference,
      totalAmount: rpcResult.total_amount,
    });
  } catch (err) {
    console.error("Create booking error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
