import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/types/database";

export async function getNavbarData() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { user: null, cartCount: 0 };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", user.id)
    .single();

  let cartCount = 0;
  if (profile?.role === "customer") {
    const { data: cart } = await supabase
      .from("carts")
      .select("id, cart_items(quantity)")
      .eq("customer_id", user.id)
      .single();

    if (cart?.cart_items) {
      cartCount = (cart.cart_items as { quantity: number }[]).reduce(
        (sum, i) => sum + i.quantity,
        0
      );
    }
  }

  return {
    user: profile
      ? {
          id: profile.id,
          fullName: profile.full_name,
          role: profile.role as UserRole,
        }
      : null,
    cartCount,
  };
}
