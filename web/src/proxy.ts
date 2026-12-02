import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getPasswordChangeState } from "@/utils/passwordChange";
import { logger } from "@/lib/logger";
import { NOMBRE_COOKIE_SESION } from "@/lib/supabase/cookie";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookieOptions: { name: NOMBRE_COOKIE_SESION },
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  let user = null;
  try {
    const { data } = await supabase.auth.getUser();
    user = data.user;
  } catch (err: unknown) {
    logger.error("Error obteniendo usuario en proxy middleware:", err);
    user = null;
  }

  const path = request.nextUrl.pathname;
  const isLoginPage = path === "/login";
  const isForgotPasswordPage = path === "/auth/forgot-password";
  const isAuthPage = path.startsWith("/auth/");
  const isPublicRoute = isLoginPage || isAuthPage;
  const isProtectedRoute = !isPublicRoute;

  const isChangePasswordPage = path === "/cambiar-password";
  const pwState = user ? getPasswordChangeState(user.app_metadata) : "none";

  const redirectTo = (pathname: string, search = "") => {
    const url = request.nextUrl.clone();
    url.pathname = pathname;
    url.search = search;
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  };

  if (user && pwState === "expired") {
    try {
      await supabase.auth.signOut();
    } catch (signOutErr: unknown) {
      logger.error("Error cerrando sesión expirada en proxy:", signOutErr);
    }
    if (isLoginPage || isForgotPasswordPage) return response;
    return redirectTo("/login", "?error=temp_password_expired");
  }

  if (user && pwState === "required" && !isChangePasswordPage) {
    return redirectTo("/cambiar-password");
  }

  if (user && pwState === "none" && isChangePasswordPage) {
    return redirectTo("/");
  }

  if (!user && isProtectedRoute) {
    return redirectTo("/login");
  }

  if (user && (isLoginPage || isForgotPasswordPage) && pwState === "none") {
    return redirectTo("/");
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$|api).*)",
  ],
};
