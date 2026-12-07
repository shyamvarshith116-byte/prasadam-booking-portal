import { createClient } from "@/lib/supabase/server";
import { getNavbarData } from "@/lib/customer-nav";
import { PublicNavbar } from "@/components/shared/public-navbar";
import { TempleDiscoveryGrid, type TempleWithCount } from "@/components/customer/temple-discovery-grid";
import type { Temple } from "@/types/database";

export default async function TemplesPage() {
  const supabase = await createClient();
  const [{ user, cartCount }, { data: temples }, { data: prasadamRows }] = await Promise.all([
    getNavbarData(),
    supabase.from("temples").select("*").eq("is_active", true).order("name", { ascending: true }),
    supabase.from("prasadam_items").select("temple_id").eq("is_available", true),
  ]);

  const countMap = new Map<string, number>();
  for (const row of prasadamRows ?? []) {
    countMap.set(row.temple_id, (countMap.get(row.temple_id) ?? 0) + 1);
  }

  const enriched: TempleWithCount[] = ((temples as Temple[]) ?? []).map((t) => ({
    ...t,
    prasadamCount: countMap.get(t.id) ?? 0,
  }));

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <PublicNavbar user={user} cartCount={cartCount} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-bold text-foreground">Discover Temples</h1>
          <p className="text-sm text-muted-foreground">
            Browse active temples and reserve prasadam for your preferred collection time.
          </p>
        </div>
        <TempleDiscoveryGrid temples={enriched} />
      </main>
    </div>
  );
}
