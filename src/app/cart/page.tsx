import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getNavbarData } from "@/lib/customer-nav";
import { PublicNavbar } from "@/components/shared/public-navbar";
import { CartClient, type CartItemRow } from "@/components/customer/cart-client";

export default async function CartPage() {
  const { user, cartCount } = await getNavbarData();
  if (!user) {
    redirect("/login?redirect=/cart");
  }

  const supabase = await createClient();
  const { data: cart } = await supabase
    .from("carts")
    .select("id, temple:temples(id, name, location), cart_items(id, quantity, prasadam:prasadam_items(*))")
    .eq("customer_id", user.id)
    .single();

  const temple = (cart?.temple as unknown as { id: string; name: string; location: string }) ?? null;
  const items = (cart?.cart_items as unknown as CartItemRow[]) ?? [];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <PublicNavbar user={user} cartCount={cartCount} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <CartClient temple={temple} initialItems={items} />
      </main>
    </div>
  );
}
