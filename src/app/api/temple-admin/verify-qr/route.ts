import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { parseAndVerifyQrString } from "@/lib/qr";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data: ta } = await supabase
      .from("temple_admins")
      .select("temple_id, is_active")
      .eq("profile_id", user.id)
      .eq("is_active", true)
      .single();

    if (!ta) {
      return NextResponse.json({ error: "Forbidden: Not an active temple admin" }, { status: 403 });
    }

    const body = await request.json();
    const { qrData, action, markCodPaid } = body as {
      qrData: string;
      action: "inspect" | "complete";
      markCodPaid?: boolean;
    };

    if (!qrData) {
      return NextResponse.json({ error: "QR data is required" }, { status: 400 });
    }

    const parsed = parseAndVerifyQrString(qrData);
    if (!parsed.valid || !parsed.rawToken) {
      return NextResponse.json(
        { error: parsed.error || "Invalid QR verification code" },
        { status: 400 }
      );
    }

    const adminClient = createAdminClient();

    if (action === "inspect") {
      const { data: tokenRow } = await adminClient
        .from("booking_verification_tokens")
        .select("booking_id, is_used, used_at")
        .eq("raw_token", parsed.rawToken)
        .single();

      if (!tokenRow) {
        return NextResponse.json({ error: "Booking QR not found in system" }, { status: 404 });
      }

      const { data: booking } = await adminClient
        .from("bookings")
        .select(
          "*, customer:profiles!bookings_customer_id_fkey(id, full_name, email, phone), booking_items(*)"
        )
        .eq("id", tokenRow.booking_id)
        .single();

      if (!booking) {
        return NextResponse.json({ error: "Booking record not found" }, { status: 404 });
      }

      if (booking.temple_id !== ta.temple_id) {
        return NextResponse.json(
          { error: "This QR code belongs to a different temple" },
          { status: 403 }
        );
      }

      return NextResponse.json({
        booking,
        tokenUsed: tokenRow.is_used,
        tokenUsedAt: tokenRow.used_at,
      });
    }

    if (action === "complete") {
      const { data: result, error } = await adminClient.rpc("verify_and_complete_booking", {
        p_token: parsed.rawToken,
        p_admin_id: user.id,
        p_mark_cod_paid: Boolean(markCodPaid),
      });

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      return NextResponse.json({ result });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err) {
    console.error("Verify QR error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
