import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

async function assertMainAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", user.id)
    .single();
  if (!profile?.is_active || profile.role !== "main_admin") return null;
  return user;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await assertMainAdmin();
  if (!user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await context.params;
  const body = await request.json();
  const adminClient = createAdminClient();

  const updateData: Record<string, unknown> = {};
  if (typeof body.name === "string") updateData.name = body.name;
  if (typeof body.location === "string") updateData.location = body.location;
  if (typeof body.address === "string") updateData.address = body.address;
  if (typeof body.description === "string") updateData.description = body.description;
  if (typeof body.contact_phone === "string" || body.contact_phone === null) {
    updateData.contact_phone = body.contact_phone;
  }
  if (typeof body.contact_email === "string" || body.contact_email === null) {
    updateData.contact_email = body.contact_email;
  }
  if (typeof body.grace_period_minutes === "number") {
    updateData.grace_period_minutes = body.grace_period_minutes;
  }
  if (typeof body.payment_qr_upi_id === "string" || body.payment_qr_upi_id === null) {
    updateData.payment_qr_upi_id = body.payment_qr_upi_id;
  }
  if (Array.isArray(body.image_urls)) updateData.image_urls = body.image_urls;
  if (typeof body.is_active === "boolean") updateData.is_active = body.is_active;

  const { data, error } = await adminClient
    .from("temples")
    .update(updateData)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ temple: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await assertMainAdmin();
  if (!user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await context.params;
  const adminClient = createAdminClient();

  const { error } = await adminClient.from("temples").delete().eq("id", id);
  if (error) {
    return NextResponse.json(
      { error: "Cannot delete temple with existing bookings. Deactivate it instead." },
      { status: 400 }
    );
  }

  return NextResponse.json({ success: true });
}
