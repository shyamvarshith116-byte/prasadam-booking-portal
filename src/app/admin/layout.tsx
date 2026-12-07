import { requireRole } from "@/lib/auth";
import { DashboardShell, type NavItem } from "@/components/shared/dashboard-shell";

const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Overview", icon: "dashboard" },
  { href: "/admin/temples", label: "Temples", icon: "temples" },
  { href: "/admin/temple-admins", label: "Temple Admins", icon: "admins" },
  { href: "/admin/customers", label: "Customers", icon: "customers" },
  { href: "/admin/bookings", label: "All Bookings", icon: "bookings" },
];

export default async function MainAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireRole(["main_admin"]);

  return (
    <DashboardShell
      title="Prasadam Portal"
      subtitle="Platform Administration"
      userName={ctx.profile.full_name}
      userEmail={ctx.profile.email}
      roleLabel="Main Admin"
      navItems={ADMIN_NAV}
    >
      {children}
    </DashboardShell>
  );
}
