"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Landmark, LayoutDashboard, LogOut, Menu, ShoppingBag, User, X } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/database";

interface PublicNavbarProps {
  user?: {
    id: string;
    fullName: string;
    role: UserRole;
  } | null;
  cartCount?: number;
}

export function PublicNavbar({ user, cartCount = 0 }: PublicNavbarProps) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const dashboardHref =
    user?.role === "main_admin"
      ? "/admin"
      : user?.role === "temple_admin"
        ? "/temple-admin"
        : "/dashboard";

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      toast.success("Signed out");
      window.location.assign("/login");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 text-primary shrink-0">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Landmark className="h-5 w-5" />
          </span>
          <span className="font-serif text-xl font-bold tracking-tight text-foreground">
            Prasadam Portal
          </span>
        </Link>

        {/* Desktop links */}
        <nav className="hidden md:flex items-center gap-2">
          <Link href="/temples" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            Temples
          </Link>

          {(!user || user.role === "customer") && (
            <Link href="/cart" className={buttonVariants({ variant: "ghost", size: "sm" })}>
              <ShoppingBag className="h-4 w-4" />
              Cart
              {cartCount > 0 && (
                <span className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground">
                  {cartCount}
                </span>
              )}
            </Link>
          )}

          {user ? (
            <>
              <Link
                href={dashboardHref}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </Link>
              {user.role === "customer" && (
                <Link href="/profile" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                  <User className="h-4 w-4" />
                  {user.fullName.split(" ")[0]}
                </Link>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSignOut}
                isLoading={signingOut}
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </Button>
            </>
          ) : (
            <>
              <Link href="/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                Sign In
              </Link>
              <Link href="/register" className={buttonVariants({ size: "sm" })}>
                Register
              </Link>
            </>
          )}
        </nav>

        {/* Mobile menu controls */}
        <div className="flex md:hidden items-center gap-1">
          {(!user || user.role === "customer") && (
            <Link
              href="/cart"
              className="relative flex h-11 w-11 items-center justify-center rounded-lg text-foreground hover:bg-muted touch-manipulation"
              aria-label="Cart"
            >
              <ShoppingBag className="h-5 w-5" />
              {cartCount > 0 && (
                <span className="absolute right-1 top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
                  {cartCount}
                </span>
              )}
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-foreground hover:bg-muted cursor-pointer touch-manipulation"
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu dropdown */}
      {menuOpen && (
        <div className="md:hidden border-t border-border bg-card px-4 py-3 space-y-2 shadow-lg">
          <Link
            href="/temples"
            onClick={() => setMenuOpen(false)}
            className={cn(buttonVariants({ variant: "ghost" }), "w-full justify-start")}
          >
            Browse Temples
          </Link>
          {user ? (
            <>
              <Link
                href={dashboardHref}
                onClick={() => setMenuOpen(false)}
                className={cn(buttonVariants({ variant: "outline" }), "w-full justify-start")}
              >
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </Link>
              {user.role === "customer" && (
                <Link
                  href="/profile"
                  onClick={() => setMenuOpen(false)}
                  className={cn(buttonVariants({ variant: "ghost" }), "w-full justify-start")}
                >
                  <User className="h-4 w-4" />
                  Profile
                </Link>
              )}
              <Button
                variant="ghost"
                className="w-full justify-start text-destructive"
                onClick={handleSignOut}
                isLoading={signingOut}
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </Button>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className={cn(buttonVariants({ variant: "outline" }), "w-full")}
              >
                Sign In
              </Link>
              <Link
                href="/register"
                onClick={() => setMenuOpen(false)}
                className={cn(buttonVariants(), "w-full")}
              >
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
