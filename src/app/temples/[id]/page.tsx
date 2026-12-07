import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getNavbarData } from "@/lib/customer-nav";
import { PublicNavbar } from "@/components/shared/public-navbar";
import { TempleDetailsClient } from "@/components/customer/temple-details-client";
import type { PrasadamItem, Temple } from "@/types/database";

export default async function TempleDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ user, cartCount }, { data: temple }, { data: prasadamItems }] = await Promise.all([
    getNavbarData(),
    supabase.from("temples").select("*").eq("id", id).eq("is_active", true).single(),
    supabase
      .from("prasadam_items")
      .select("*")
      .eq("temple_id", id)
      .order("name", { ascending: true }),
  ]);

  if (!temple) {
    notFound();
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <PublicNavbar user={user} cartCount={cartCount} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <TempleDetailsClient
          temple={temple as Temple}
          prasadamItems={(prasadamItems as PrasadamItem[]) ?? []}
          isLoggedIn={!!user}
        />
      </main>
    </div>
  );
}
