import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getNavbarData } from "@/lib/customer-nav";
import { PublicNavbar } from "@/components/shared/public-navbar";
import { CheckoutClient } from "@/components/customer/checkout-client";
import type { CartItemRow } from "@/components/customer/cart-client";
import { getIstTodayDateString, filterOpenUpcomingSlots } from "@/lib/utils";
import type { TimeSlot } from "@/types/database";

export default async function CheckoutPage() {
  const ctx = await requireRole(["customer"]);
  const { user, cartCount } = await getNavbarData();
  const supabase = await createClient();

  const { data: cart } = await supabase
    .from("carts")
    .select("id, temple:temples(id, name, location), cart_items(id, quantity, prasadam:prasadam_items(*))")
    .eq("customer_id", ctx.userId)
    .single();

  const temple = (cart?.temple as unknown as { id: string; name: string; location: string }) ?? null;
  const items = (cart?.cart_items as unknown as CartItemRow[]) ?? [];

  if (!temple || items.length === 0) {
    redirect("/cart");
  }

  const today = getIstTodayDateString();
  const { data: slotsData } = await supabase
    .from("time_slots")
    .select("*")
    .eq("temple_id", temple.id)
    .eq("is_closed", false)
    .gte("slot_date", today)
    .order("slot_date", { ascending: true })
    .order("start_time", { ascending: true });

  const openSlots = filterOpenUpcomingSlots((slotsData as TimeSlot[]) ?? []);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <PublicNavbar user={user} cartCount={cartCount} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <CheckoutClient
          customer={ctx.profile}
          temple={temple}
          items={items}
          slots={openSlots}
        />
      </main>
    </div>
  );
}
