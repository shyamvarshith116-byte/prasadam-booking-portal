import { createClient } from "@/lib/supabase/server";
import { CustomersManager } from "@/components/admin/customers-manager";
import type { Profile } from "@/types/database";

export default async function AdminCustomersPage() {
  const supabase = await createClient();

  const [{ data: profiles }, { data: bookings }] = await Promise.all([
    supabase
      .from("profiles")
      .select("*")
      .eq("role", "customer")
      .order("created_at", { ascending: false })
      .limit(200),
    supabase.from("bookings").select("customer_id"),
  ]);

  const countMap = new Map<string, number>();
  for (const b of bookings ?? []) {
    countMap.set(b.customer_id, (countMap.get(b.customer_id) ?? 0) + 1);
  }

  const enriched = ((profiles as Profile[]) ?? []).map((p) => ({
    ...p,
    bookingCount: countMap.get(p.id) ?? 0,
  }));

  return <CustomersManager initialCustomers={enriched} />;
}
