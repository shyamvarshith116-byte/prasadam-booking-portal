import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatCurrency, formatDate, formatTimeRange } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BookingTrendsChart } from "@/components/admin/booking-trends-chart";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  IndianRupee,
  Ticket,
} from "lucide-react";
import type { TimeSlot } from "@/types/database";

export default async function TempleAdminDashboardPage() {
  const ctx = await requireRole(["temple_admin"]);
  const supabase = await createClient();
  const today = new Date().toISOString().split("T")[0];

  const [{ data: bookingsData }, { data: slotsData }] = await Promise.all([
    supabase
      .from("bookings")
      .select("id, total_amount, booking_status, payment_status, collection_date, created_at")
      .eq("temple_id", ctx.templeId!)
      .order("created_at", { ascending: false })
      .limit(500),
    supabase
      .from("time_slots")
      .select("*")
      .eq("temple_id", ctx.templeId!)
      .gte("slot_date", today)
      .order("slot_date", { ascending: true })
      .order("start_time", { ascending: true })
      .limit(6),
  ]);

  const bookings = bookingsData ?? [];
  const upcomingSlots = (slotsData as TimeSlot[]) ?? [];

  const totalBookings = bookings.length;
  const todaysBookings = bookings.filter((b) => b.collection_date === today).length;
  const pendingCollections = bookings.filter((b) =>
    ["CONFIRMED", "RESCHEDULED"].includes(b.booking_status)
  ).length;
  const completedCollections = bookings.filter((b) => b.booking_status === "COMPLETED").length;
  const missedBookings = bookings.filter((b) => b.booking_status === "MISSED").length;
  const totalRevenue = bookings
    .filter((b) => b.payment_status === "PAID")
    .reduce((sum, b) => sum + Number(b.total_amount), 0);
  const pendingPayments = bookings
    .filter((b) => b.payment_status === "PENDING" && b.booking_status !== "CANCELLED")
    .reduce((sum, b) => sum + Number(b.total_amount), 0);

  const trendMap = new Map<string, { bookings: number; revenue: number }>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    trendMap.set(d.toISOString().split("T")[0], { bookings: 0, revenue: 0 });
  }
  for (const b of bookings) {
    const key = b.created_at.split("T")[0];
    if (trendMap.has(key)) {
      const curr = trendMap.get(key)!;
      curr.bookings += 1;
      if (b.payment_status === "PAID") curr.revenue += Number(b.total_amount);
    }
  }
  const trendData = Array.from(trendMap.entries()).map(([date, val]) => ({
    date: date.slice(5),
    bookings: val.bookings,
    revenue: val.revenue,
  }));

  const stats = [
    { label: "Total Bookings", value: totalBookings, sub: `${todaysBookings} scheduled today`, icon: Ticket },
    { label: "Pending Collections", value: pendingCollections, sub: "Awaiting counter pickup", icon: Clock },
    { label: "Completed Collections", value: completedCollections, sub: "Verified at counter", icon: CheckCircle2 },
    { label: "Missed Bookings", value: missedBookings, sub: "Require attention", icon: AlertTriangle },
    { label: "Paid Revenue", value: formatCurrency(totalRevenue), sub: "Collected payments", icon: IndianRupee },
    { label: "Pending Payments", value: formatCurrency(pendingPayments), sub: "COD / unconfirmed", icon: IndianRupee },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-foreground">Temple Counter Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Monitor slot occupancy, pending collections, and counter verification metrics.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="flex flex-col justify-between">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 gap-2 pb-2">
                <CardDescription className="text-xs font-medium uppercase tracking-wider">
                  {stat.label}
                </CardDescription>
                <Icon className="h-4 w-4 shrink-0 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-foreground">{stat.value}</div>
                <p className="mt-1 text-xs text-muted-foreground">{stat.sub}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>7-Day Booking Volume</CardTitle>
            <CardDescription>Daily prasadam orders for your temple</CardDescription>
          </CardHeader>
          <CardContent>
            <BookingTrendsChart data={trendData} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-primary" />
              Upcoming Time Slots
            </CardTitle>
            <CardDescription>Next scheduled collection windows</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcomingSlots.length === 0 ? (
              <p className="text-sm text-muted-foreground">No upcoming time slots configured.</p>
            ) : (
              upcomingSlots.map((slot) => (
                <div
                  key={slot.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border/70 p-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{formatDate(slot.slot_date)}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatTimeRange(slot.start_time, slot.end_time)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold text-primary">
                      {slot.booked_count} / {slot.max_capacity}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {slot.is_closed ? "Closed" : "Booked"}
                    </p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
