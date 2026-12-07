import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return supabaseResponse;
  }

  const pathname = request.nextUrl.pathname;
  const isAdminRoute = pathname.startsWith("/admin");
  const isTempleAdminRoute = pathname.startsWith("/temple-admin");
  const isCustomerProtected =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/profile");
  const isAuthRoute =
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/forgot-password";

  const needsRoleCheck =
    isAdminRoute || isTempleAdminRoute || isCustomerProtected || isAuthRoute;

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && (isAdminRoute || isTempleAdminRoute || isCustomerProtected)) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (user && needsRoleCheck) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, is_active")
      .eq("id", user.id)
      .single();

    const role = profile?.role ?? "customer";
    const isActive = profile?.is_active ?? true;

    if (!isActive && !pathname.startsWith("/login")) {
      await supabase.auth.signOut();
      return NextResponse.redirect(new URL("/login?error=account_disabled", request.url));
    }

    if (isAuthRoute) {
      if (role === "main_admin") return NextResponse.redirect(new URL("/admin", request.url));
      if (role === "temple_admin") return NextResponse.redirect(new URL("/temple-admin", request.url));
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    if (isAdminRoute && role !== "main_admin") {
      return NextResponse.redirect(
        new URL(role === "temple_admin" ? "/temple-admin" : "/dashboard", request.url)
      );
    }

    if (isTempleAdminRoute && role !== "temple_admin") {
      return NextResponse.redirect(
        new URL(role === "main_admin" ? "/admin" : "/dashboard", request.url)
      );
    }

    if (isCustomerProtected && role !== "customer") {
      return NextResponse.redirect(
        new URL(role === "main_admin" ? "/admin" : "/temple-admin", request.url)
      );
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
