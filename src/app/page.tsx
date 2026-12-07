import Link from "next/link";
import { CalendarClock, QrCode, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getNavbarData } from "@/lib/customer-nav";
import { PublicNavbar } from "@/components/shared/public-navbar";
import { TempleDiscoveryGrid, type TempleWithCount } from "@/components/customer/temple-discovery-grid";
import { buttonVariants } from "@/components/ui/button";
import type { Temple } from "@/types/database";

export default async function HomePage() {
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

  const enrichedTemples: TempleWithCount[] = ((temples as Temple[]) ?? []).map((t) => ({
    ...t,
    prasadamCount: countMap.get(t.id) ?? 0,
  }));

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <PublicNavbar user={user} cartCount={cartCount} />

      {/* Focused Hero */}
      <section className="border-b border-border bg-card">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="max-w-3xl space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              Organized Time-Slot Prasadam Collection
            </div>
            <h1 className="font-serif text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              Smart Multi-Temple Prasadam Booking Portal
            </h1>
            <p className="text-base text-muted-foreground sm:text-lg">
              Reserve temple prasadam online, select a dedicated collection window, and collect
              smoothly at the counter with a verified QR receipt.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link href="#temples" className={buttonVariants({ size: "lg" })}>
                Browse Temples
              </Link>
              {!user && (
                <Link
                  href="/register"
                  className={buttonVariants({ variant: "outline", size: "lg" })}
                >
                  Create Devotee Account
                </Link>
              )}
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3 border-t border-border pt-8">
            <div className="flex items-start gap-3">
              <CalendarClock className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-foreground">Capacity-Controlled Slots</p>
                <p className="text-xs text-muted-foreground">
                  Prevents counter crowding with real-time slot limits.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <QrCode className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-foreground">Instant QR Counter Pickup</p>
                <p className="text-xs text-muted-foreground">
                  Unique encrypted booking QR verified at the temple counter.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-foreground">Auto-Rescheduling</p>
                <p className="text-xs text-muted-foreground">
                  Missed slots are automatically reassigned to the next open window.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Active Temples Discovery */}
      <section id="temples" className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h2 className="font-serif text-2xl font-bold text-foreground sm:text-3xl">
            Participating Temples
          </h2>
          <p className="text-sm text-muted-foreground">
            Select a temple to browse available prasadam and collection time slots.
          </p>
        </div>

        <TempleDiscoveryGrid temples={enrichedTemples} />
      </section>
    </div>
  );
}
