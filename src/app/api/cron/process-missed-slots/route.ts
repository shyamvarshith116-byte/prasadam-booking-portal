import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendBookingRescheduledEmail } from "@/lib/email";
import { formatDate, formatTimeRange } from "@/lib/utils";

interface RescheduledRecord {
  booking_id: string;
  booking_reference: string;
  status: "RESCHEDULED" | "MISSED";
  customer_email: string;
  customer_name: string;
  temple_name: string;
  previous_date?: string;
  previous_start_time?: string;
  new_date?: string;
  new_start_time?: string;
  new_end_time?: string;
}

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const adminClient = createAdminClient();
    const { data, error } = await adminClient.rpc("process_missed_bookings");

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const records = (Array.isArray(data) ? data : []) as RescheduledRecord[];
    let emailsSent = 0;

    for (const rec of records) {
      if (
        rec.status === "RESCHEDULED" &&
        rec.customer_email &&
        rec.new_date &&
        rec.new_start_time &&
        rec.new_end_time
      ) {
        const ok = await sendBookingRescheduledEmail({
          to: rec.customer_email,
          customerName: rec.customer_name,
          bookingReference: rec.booking_reference,
          templeName: rec.temple_name,
          previousSlot: rec.previous_date
            ? `${formatDate(rec.previous_date)}`
            : "Previous Slot",
          newDate: formatDate(rec.new_date),
          newSlot: formatTimeRange(rec.new_start_time, rec.new_end_time),
        });
        if (ok) emailsSent++;
      }
    }

    return NextResponse.json({
      processed: records.length,
      emailsSent,
      records,
    });
  } catch (err) {
    console.error("Cron process_missed_bookings error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
