import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import {
  getAdminAllowlistEmails,
  getSupabaseAnonKey,
  getSupabaseUrl,
} from "@/lib/supabase/config";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

async function checkAdminAccess(
  userId: string,
  email?: string | null
): Promise<boolean> {
  const normalizedEmail = (email ?? "").trim().toLowerCase();
  const allowlist = getAdminAllowlistEmails();

  const admin = createAdminSupabaseClient();
  if (admin) {
    try {
      const { data } = await admin
        .from("admin_users")
        .select("user_id")
        .eq("user_id", userId)
        .maybeSingle();

      if (data?.user_id) return true;
    } catch {
      // Fallback to allowlist
    }
  }

  return Boolean(normalizedEmail && allowlist.includes(normalizedEmail));
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAdminRoute = pathname.startsWith("/admin");
  const isAdminLoginRoute = pathname === "/admin/login";
  const isAccountAuthRoute =
    pathname === "/account/login" ||
    pathname === "/account/register" ||
    pathname === "/account/forgot-password";
  const isResetPasswordRoute = pathname === "/account/reset-password";
  const isProtectedAccountRoute =
    pathname === "/account" ||
    (pathname.startsWith("/account/") &&
      !isAccountAuthRoute &&
      !isResetPasswordRoute);

  const url = getSupabaseUrl();
  const anonKey = getSupabaseAnonKey();

  if (!url || !anonKey) {
    if (isAdminRoute && !isAdminLoginRoute) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
    if (isProtectedAccountRoute) {
      return NextResponse.redirect(new URL("/account/login", request.url));
    }
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Admin gateway protection (strictly isolated from customer accounts)
  if (isAdminRoute) {
    if (isAdminLoginRoute) {
      if (user) {
        const isAdmin = await checkAdminAccess(user.id, user.email);
        if (isAdmin) {
          return NextResponse.redirect(new URL("/admin", request.url));
        }
      }
      return response;
    }

    if (!user) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }

    const isAdmin = await checkAdminAccess(user.id, user.email);
    if (!isAdmin) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("error", "unauthorized");
      return NextResponse.redirect(loginUrl);
    }

    return response;
  }

  // Customer Account route protection
  if (isAccountAuthRoute) {
    if (user) {
      return NextResponse.redirect(new URL("/account", request.url));
    }
    return response;
  }

  if (isProtectedAccountRoute && !user) {
    return NextResponse.redirect(new URL("/account/login", request.url));
  }

  return response;
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/account", "/account/:path*"],
};
