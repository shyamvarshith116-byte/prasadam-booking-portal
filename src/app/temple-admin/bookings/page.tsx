import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { TempleBookingsManager } from "@/components/temple-admin/temple-bookings-manager";
import { getIstTodayDateString, filterOpenUpcomingSlots } from "@/lib/utils";
import type { Booking, TimeSlot } from "@/types/database";

export default async function TempleAdminBookingsPage() {
  const ctx = await requireRole(["temple_admin"]);
  const supabase = await createClient();
  const today = getIstTodayDateString();

  const [{ data: bookings }, { data: slots }] = await Promise.all([
    supabase
      .from("bookings")
      .select("*, customer:profiles!bookings_customer_id_fkey(id, full_name, email, phone)")
      .eq("temple_id", ctx.templeId!)
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("time_slots")
      .select("*")
      .eq("temple_id", ctx.templeId!)
      .eq("is_closed", false)
      .gte("slot_date", today)
      .order("slot_date", { ascending: true })
      .order("start_time", { ascending: true }),
  ]);

  const openSlots = filterOpenUpcomingSlots((slots as TimeSlot[]) ?? []);

  return (
    <TempleBookingsManager
      bookings={(bookings as Booking[]) ?? []}
      availableSlots={openSlots}
    />
  );
}
