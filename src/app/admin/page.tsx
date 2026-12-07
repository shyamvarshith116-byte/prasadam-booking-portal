import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BookingTrendsChart } from "@/components/admin/booking-trends-chart";
import {
  Building2,
  CheckCircle2,
  Clock,
  IndianRupee,
  Shield,
  Ticket,
  Users,
} from "lucide-react";

export default async function MainAdminDashboardPage() {
  const supabase = await createClient();
  const today = new Date().toISOString().split("T")[0];

  const [
    { count: totalCustomers },
    { count: totalTemples },
    { count: activeTemples },
    { count: totalTempleAdmins },
    { data: bookingsData },
  ] = await Promise.all([
    supabase.from("profiles").select("*", { count: "exact", head: true }).eq("role", "customer"),
    supabase.from("temples").select("*", { count: "exact", head: true }),
    supabase.from("temples").select("*", { count: "exact", head: true }).eq("is_active", true),
    supabase.from("temple_admins").select("*", { count: "exact", head: true }),
    supabase
      .from("bookings")
      .select("id, total_amount, booking_status, payment_status, collection_date, created_at")
      .order("created_at", { ascending: false })
      .limit(500),
  ]);

  const bookings = bookingsData ?? [];
  const totalBookings = bookings.length;
  const todaysBookings = bookings.filter((b) => b.collection_date === today).length;
  const completedCollections = bookings.filter((b) => b.booking_status === "COMPLETED").length;
  const pendingCollections = bookings.filter((b) =>
    ["CONFIRMED", "RESCHEDULED"].includes(b.booking_status)
  ).length;
  const totalRevenue = bookings
    .filter((b) => b.payment_status === "PAID")
    .reduce((sum, b) => sum + Number(b.total_amount), 0);

  // Build 7-day trend
  const trendMap = new Map<string, { bookings: number; revenue: number }>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split("T")[0];
    trendMap.set(key, { bookings: 0, revenue: 0 });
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
    {
      label: "Total Customers",
      value: totalCustomers ?? 0,
      icon: Users,
      sub: "Registered devotees",
    },
    {
      label: "Active Temples",
      value: `${activeTemples ?? 0} / ${totalTemples ?? 0}`,
      icon: Building2,
      sub: "Temples onboarded",
    },
    {
      label: "Temple Admins",
      value: totalTempleAdmins ?? 0,
      icon: Shield,
      sub: "Assigned administrators",
    },
    {
      label: "Total Bookings",
      value: totalBookings,
      icon: Ticket,
      sub: `${todaysBookings} scheduled today`,
    },
    {
      label: "Completed Collections",
      value: completedCollections,
      icon: CheckCircle2,
      sub: "Verified via QR",
    },
    {
      label: "Pending Collections",
      value: pendingCollections,
      icon: Clock,
      sub: "Confirmed & rescheduled",
    },
    {
      label: "Total Paid Revenue",
      value: formatCurrency(totalRevenue),
      icon: IndianRupee,
      sub: "Confirmed payments",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-foreground">Platform Overview</h1>
        <p className="text-sm text-muted-foreground">
          Monitor temples, administrators, bookings, and counter collections across the portal.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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

      <Card>
        <CardHeader>
          <CardTitle>7-Day Booking Volume</CardTitle>
          <CardDescription>Daily prasadam bookings created across all active temples</CardDescription>
        </CardHeader>
        <CardContent>
          <BookingTrendsChart data={trendData} />
        </CardContent>
      </Card>
    </div>
  );
}
