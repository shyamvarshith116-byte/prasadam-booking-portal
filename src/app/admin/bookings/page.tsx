import { createClient } from "@/lib/supabase/server";
import { GlobalBookingsManager } from "@/components/admin/global-bookings-manager";
import type { Booking, Temple } from "@/types/database";

export default async function AdminBookingsPage() {
  const supabase = await createClient();

  const [{ data: bookings }, { data: temples }] = await Promise.all([
    supabase
      .from("bookings")
      .select("*, temple:temples(id, name), customer:profiles!bookings_customer_id_fkey(id, full_name, email)")
      .order("created_at", { ascending: false })
      .limit(200),
    supabase.from("temples").select("id, name").order("name", { ascending: true }),
  ]);

  return (
    <GlobalBookingsManager
      bookings={(bookings as Booking[]) ?? []}
      temples={(temples as Temple[]) ?? []}
    />
  );
}
