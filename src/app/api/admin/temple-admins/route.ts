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

export async function POST(request: Request) {
  const user = await assertMainAdmin();
  if (!user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await request.json();
  const adminClient = createAdminClient();

  if (body.action === "create") {
    const { fullName, email, phone, password, templeId } = body;
    if (!fullName || !email || !password || !templeId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const { data: authData, error: authErr } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName, phone: phone || null, role: "temple_admin" },
    });

    if (authErr || !authData.user) {
      return NextResponse.json(
        { error: authErr?.message || "Failed to create account" },
        { status: 400 }
      );
    }

    await adminClient.from("profiles").upsert({
      id: authData.user.id,
      full_name: fullName,
      email,
      phone: phone || null,
      role: "temple_admin",
      is_active: true,
    });

    const { error: linkErr } = await adminClient.from("temple_admins").insert({
      profile_id: authData.user.id,
      temple_id: templeId,
      is_active: true,
    });

    if (linkErr) {
      await adminClient.auth.admin.deleteUser(authData.user.id);
      return NextResponse.json({ error: linkErr.message }, { status: 400 });
    }

    return NextResponse.json({ success: true }, { status: 201 });
  }

  if (body.action === "reassign") {
    const { templeAdminId, templeId } = body;
    const { error } = await adminClient
      .from("temple_admins")
      .update({ temple_id: templeId })
      .eq("id", templeAdminId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ success: true });
  }

  if (body.action === "toggle_active") {
    const { templeAdminId, profileId, isActive } = body;
    await adminClient.from("temple_admins").update({ is_active: isActive }).eq("id", templeAdminId);
    await adminClient.from("profiles").update({ is_active: isActive }).eq("id", profileId);
    return NextResponse.json({ success: true });
  }

  if (body.action === "reset_password") {
    const { email } = body;
    const { error } = await adminClient.auth.resetPasswordForEmail(email, {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/auth/callback?next=/reset-password`,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
