import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getNavbarData } from "@/lib/customer-nav";
import { formatCurrency, formatDate, formatTimeRange } from "@/lib/utils";
import { PublicNavbar } from "@/components/shared/public-navbar";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/shared/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { QrCode, Ticket, User } from "lucide-react";
import type { Booking } from "@/types/database";

export default async function CustomerDashboardPage() {
  const ctx = await requireRole(["customer"]);
  const [{ cartCount }, supabase] = await Promise.all([
    getNavbarData(),
    createClient(),
  ]);

  const { data: bookingsData } = await supabase
    .from("bookings")
    .select("*, temple:temples(id, name, location), booking_items(*)")
    .eq("customer_id", ctx.userId)
    .order("created_at", { ascending: false })
    .limit(100);

  const bookings = (bookingsData as unknown as Booking[]) ?? [];
  const total = bookings.length;
  const upcoming = bookings.filter((b) =>
    ["CONFIRMED", "RESCHEDULED"].includes(b.booking_status)
  ).length;
  const completed = bookings.filter((b) => b.booking_status === "COMPLETED").length;
  const missed = bookings.filter((b) => b.booking_status === "MISSED").length;
  const cancelled = bookings.filter((b) => b.booking_status === "CANCELLED").length;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <PublicNavbar
        user={{ id: ctx.userId, fullName: ctx.profile.full_name, role: ctx.profile.role }}
        cartCount={cartCount}
      />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-bold text-foreground">
              Welcome, {ctx.profile.full_name}
            </h1>
            <p className="text-sm text-muted-foreground">
              Track your prasadam bookings, collection slots, and QR receipts.
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/profile" className={buttonVariants({ variant: "outline", size: "sm" })}>
              <User className="h-4 w-4" />
              Profile
            </Link>
            <Link href="/temples" className={buttonVariants({ size: "sm" })}>
              Book Prasadam
            </Link>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {[
            { label: "Total Bookings", value: total },
            { label: "Upcoming", value: upcoming },
            { label: "Completed", value: completed },
            { label: "Missed", value: missed },
            { label: "Cancelled", value: cancelled },
          ].map((stat) => (
            <Card key={stat.label} className="flex flex-col justify-between">
              <CardHeader className="pb-2">
                <CardDescription className="text-xs uppercase tracking-wider">
                  {stat.label}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-foreground">{stat.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Order History */}
        <div className="space-y-4">
          <h2 className="font-serif text-2xl font-bold text-foreground">Your Bookings</h2>

          {bookings.length === 0 ? (
            <Card className="py-14 text-center">
              <CardContent className="pt-6 space-y-4">
                <Ticket className="mx-auto h-10 w-10 text-muted-foreground/50" />
                <div>
                  <p className="font-medium text-foreground">No bookings yet</p>
                  <p className="text-sm text-muted-foreground">
                    Discover a temple and reserve your first prasadam slot.
                  </p>
                </div>
                <Link href="/temples" className={buttonVariants()}>
                  Browse Temples
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {bookings.map((b) => (
                <Card key={b.id}>
                  <CardContent className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-primary">
                          {b.booking_reference}
                        </span>
                        <BookingStatusBadge status={b.booking_status} />
                        <PaymentStatusBadge status={b.payment_status} />
                        {b.reschedule_count > 0 && (
                          <span className="text-xs text-amber-700 font-medium">
                            (Rescheduled ×{b.reschedule_count})
                          </span>
                        )}
                      </div>
                      <p className="font-semibold text-foreground">{b.temple?.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {b.booking_items
                          ?.map((i) => `${i.prasadam_name} × ${i.quantity}`)
                          .join(", ")}
                      </p>
                      <p className="text-xs text-foreground">
                        Slot:{" "}
                        <span className="font-medium">
                          {formatDate(b.collection_date)} •{" "}
                          {formatTimeRange(b.collection_start_time, b.collection_end_time)}
                        </span>
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center justify-between md:justify-end gap-4 border-t md:border-t-0 pt-3 md:pt-0">
                      <div className="text-left md:text-right">
                        <p className="text-xs text-muted-foreground">{b.payment_method}</p>
                        <p className="text-lg font-bold text-foreground">
                          {formatCurrency(Number(b.total_amount))}
                        </p>
                      </div>
                      <Link
                        href={`/bookings/${b.id}`}
                        className={buttonVariants({ variant: "outline", size: "sm" })}
                      >
                        <QrCode className="h-4 w-4" />
                        View QR & Details
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
