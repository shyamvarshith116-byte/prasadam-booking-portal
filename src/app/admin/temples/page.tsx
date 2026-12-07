import { createClient } from "@/lib/supabase/server";
import { TemplesManager } from "@/components/admin/temples-manager";
import type { Temple } from "@/types/database";

export default async function AdminTemplesPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("temples")
    .select("*")
    .order("created_at", { ascending: false });

  return <TemplesManager initialTemples={(data as Temple[]) ?? []} />;
}
