import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile, UserRole } from "@/types/database";

export interface AuthContext {
  userId: string;
  profile: Profile;
  templeId: string | null;
}

export const getAuthContext = cache(async (): Promise<AuthContext | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile || !profile.is_active) return null;

  let templeId: string | null = null;
  if (profile.role === "temple_admin") {
    const { data: ta } = await supabase
      .from("temple_admins")
      .select("temple_id")
      .eq("profile_id", user.id)
      .eq("is_active", true)
      .single();
    templeId = ta?.temple_id ?? null;
  }

  return {
    userId: user.id,
    profile: profile as Profile,
    templeId,
  };
});

export async function requireRole(allowedRoles: UserRole[]): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect("/login");
  }
  if (!allowedRoles.includes(ctx.profile.role)) {
    if (ctx.profile.role === "main_admin") redirect("/admin");
    if (ctx.profile.role === "temple_admin") redirect("/temple-admin");
    redirect("/dashboard");
  }
  if (ctx.profile.role === "temple_admin" && !ctx.templeId) {
    redirect("/login?error=no_temple_assigned");
  }
  return ctx;
}

export function getHomePathForRole(role: UserRole): string {
  switch (role) {
    case "main_admin":
      return "/admin";
    case "temple_admin":
      return "/temple-admin";
    default:
      return "/dashboard";
  }
}
