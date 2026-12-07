import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PrasadamManager } from "@/components/temple-admin/prasadam-manager";
import type { PrasadamItem } from "@/types/database";

export default async function TempleAdminPrasadamPage() {
  const ctx = await requireRole(["temple_admin"]);
  const supabase = await createClient();

  const { data } = await supabase
    .from("prasadam_items")
    .select("*")
    .eq("temple_id", ctx.templeId!)
    .order("created_at", { ascending: false });

  return (
    <PrasadamManager
      templeId={ctx.templeId!}
      initialItems={(data as PrasadamItem[]) ?? []}
    />
  );
}
