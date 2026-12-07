import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendBookingRescheduledEmail } from "@/lib/email";
import { formatDate, formatTimeRange } from "@/lib/utils";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { bookingId, newSlotId, reason } = await request.json();
    if (!bookingId || !newSlotId) {
      return NextResponse.json({ error: "bookingId and newSlotId are required" }, { status: 400 });
    }

    const adminClient = createAdminClient();
    const { data: before } = await adminClient
      .from("bookings")
      .select(
        "*, temple:temples(name), customer:profiles!bookings_customer_id_fkey(full_name, email)"
      )
      .eq("id", bookingId)
      .single();

    const { data, error } = await adminClient.rpc("manual_reschedule_booking", {
      p_booking_id: bookingId,
      p_new_slot_id: newSlotId,
      p_admin_id: user.id,
      p_reason: reason || "Manually rescheduled by temple admin",
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    const { data: slot } = await adminClient
      .from("time_slots")
      .select("*")
      .eq("id", newSlotId)
      .single();

    if (before?.customer?.email && slot) {
      await sendBookingRescheduledEmail({
        to: before.customer.email,
        customerName: before.customer.full_name,
        bookingReference: before.booking_reference,
        templeName: before.temple?.name || "Temple",
        previousSlot: `${formatDate(before.collection_date)} ${formatTimeRange(
          before.collection_start_time,
          before.collection_end_time
        )}`,
        newDate: formatDate(slot.slot_date),
        newSlot: formatTimeRange(slot.start_time, slot.end_time),
      });
    }

    return NextResponse.json({ result: data });
  } catch (err) {
    console.error("Manual reschedule error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
