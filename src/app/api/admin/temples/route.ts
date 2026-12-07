import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createTempleSchema } from "@/lib/validations";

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
      .select("role, is_active")
      .eq("id", user.id)
      .single();

    if (!profile?.is_active || profile.role !== "main_admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = createTempleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }

    const v = parsed.data;
    const imageUrls: string[] = Array.isArray(body.imageUrls) ? body.imageUrls : [];
    const adminClient = createAdminClient();

    // 1. Create Temple Admin Auth User
    const { data: createdAuth, error: authErr } = await adminClient.auth.admin.createUser({
      email: v.adminEmail,
      password: v.adminPassword,
      email_confirm: true,
      user_metadata: {
        full_name: v.adminName,
        phone: v.adminPhone || null,
        role: "temple_admin",
      },
    });

    if (authErr || !createdAuth.user) {
      return NextResponse.json(
        { error: authErr?.message || "Failed to create temple admin account" },
        { status: 400 }
      );
    }

    const adminUserId = createdAuth.user.id;

    // Ensure profile role is temple_admin
    await adminClient
      .from("profiles")
      .upsert({
        id: adminUserId,
        full_name: v.adminName,
        email: v.adminEmail,
        phone: v.adminPhone || null,
        role: "temple_admin",
        is_active: true,
      });

    // 2. Create Temple
    const { data: temple, error: templeErr } = await adminClient
      .from("temples")
      .insert({
        name: v.name,
        location: v.location,
        address: v.address,
        description: v.description,
        contact_phone: v.contactPhone || null,
        contact_email: v.contactEmail || null,
        grace_period_minutes: v.gracePeriodMinutes,
        payment_qr_upi_id: v.paymentQrUpiId || null,
        image_urls: imageUrls,
        is_active: true,
      })
      .select()
      .single();

    if (templeErr || !temple) {
      await adminClient.auth.admin.deleteUser(adminUserId);
      return NextResponse.json(
        { error: templeErr?.message || "Failed to create temple" },
        { status: 500 }
      );
    }

    // 3. Link Temple Admin to Temple
    const { error: linkErr } = await adminClient.from("temple_admins").insert({
      profile_id: adminUserId,
      temple_id: temple.id,
      is_active: true,
    });

    if (linkErr) {
      await adminClient.from("temples").delete().eq("id", temple.id);
      await adminClient.auth.admin.deleteUser(adminUserId);
      return NextResponse.json({ error: linkErr.message }, { status: 500 });
    }

    return NextResponse.json({ temple }, { status: 201 });
  } catch (err) {
    console.error("Create temple error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
