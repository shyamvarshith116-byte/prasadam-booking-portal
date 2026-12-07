import { requireRole } from "@/lib/auth";
import { getNavbarData } from "@/lib/customer-nav";
import { PublicNavbar } from "@/components/shared/public-navbar";
import { ProfileForm } from "@/components/customer/profile-form";

export default async function CustomerProfilePage() {
  const ctx = await requireRole(["customer"]);
  const { cartCount } = await getNavbarData();

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <PublicNavbar
        user={{ id: ctx.userId, fullName: ctx.profile.full_name, role: ctx.profile.role }}
        cartCount={cartCount}
      />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <ProfileForm profile={ctx.profile} />
      </main>
    </div>
  );
}
