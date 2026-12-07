import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { DashboardShell, type NavItem } from "@/components/shared/dashboard-shell";

const TEMPLE_ADMIN_NAV: NavItem[] = [
  { href: "/temple-admin", label: "Dashboard", icon: "dashboard" },
  { href: "/temple-admin/scanner", label: "QR Scanner", icon: "scanner" },
  { href: "/temple-admin/prasadam", label: "Prasadam Menu", icon: "prasadam" },
  { href: "/temple-admin/slots", label: "Time Slots", icon: "slots" },
  { href: "/temple-admin/bookings", label: "Bookings", icon: "bookings" },
];

export default async function TempleAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireRole(["temple_admin"]);
  const supabase = await createClient();

  const { data: temple } = await supabase
    .from("temples")
    .select("name, location")
    .eq("id", ctx.templeId!)
    .single();

  return (
    <DashboardShell
      title={temple?.name || "Temple Admin"}
      subtitle={temple ? `${temple.location} • Counter Operations` : "Counter Operations"}
      userName={ctx.profile.full_name}
      userEmail={ctx.profile.email}
      roleLabel="Temple Admin"
      navItems={TEMPLE_ADMIN_NAV}
    >
      {children}
    </DashboardShell>
  );
}
