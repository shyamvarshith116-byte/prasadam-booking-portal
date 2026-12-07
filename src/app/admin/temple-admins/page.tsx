import { createClient } from "@/lib/supabase/server";
import { TempleAdminsManager } from "@/components/admin/temple-admins-manager";
import type { Temple, TempleAdmin } from "@/types/database";

export default async function AdminTempleAdminsPage() {
  const supabase = await createClient();

  const [{ data: admins }, { data: temples }] = await Promise.all([
    supabase
      .from("temple_admins")
      .select("*, profile:profiles(*), temple:temples(*)")
      .order("created_at", { ascending: false }),
    supabase.from("temples").select("*").order("name", { ascending: true }),
  ]);

  return (
    <TempleAdminsManager
      initialAdmins={(admins as TempleAdmin[]) ?? []}
      temples={(temples as Temple[]) ?? []}
    />
  );
}
