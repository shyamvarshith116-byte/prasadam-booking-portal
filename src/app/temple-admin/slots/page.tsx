import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { SlotsManager } from "@/components/temple-admin/slots-manager";
import type { TimeSlot } from "@/types/database";

export default async function TempleAdminSlotsPage() {
  const ctx = await requireRole(["temple_admin"]);
  const supabase = await createClient();

  const [{ data: temple }, { data: slots }] = await Promise.all([
    supabase
      .from("temples")
      .select("grace_period_minutes")
      .eq("id", ctx.templeId!)
      .single(),
    supabase
      .from("time_slots")
      .select("*")
      .eq("temple_id", ctx.templeId!)
      .order("slot_date", { ascending: false })
      .order("start_time", { ascending: true })
      .limit(100),
  ]);

  return (
    <SlotsManager
      templeId={ctx.templeId!}
      initialGracePeriod={temple?.grace_period_minutes ?? 15}
      initialSlots={(slots as TimeSlot[]) ?? []}
    />
  );
}
