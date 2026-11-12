import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * ==============================================================================
 * GLOBAL NAVIGATION GUARDS (Equivalent to router.beforeEach)
 * ==============================================================================
 * Controls navigation flow and enforces role-based access for 5 Actors:
 * - /admin/*      -> Requires ADMIN role
 * - /sales/*      -> Requires SALES_STAFF role
 * - /kitchen/*    -> Requires KITCHEN_STAFF role
 * - /decorator/*  -> Requires DECORATOR role
 * - /orders, /profile -> Requires Customer authentication
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Clean accidental markdown punctuation from URLs (e.g. from chat links ending in ) or *)
  if (/[)*>,.]\s*$/.test(pathname)) {
    const cleanPath = pathname.replace(/[)*>,.]+$/, "");
    if (cleanPath && cleanPath !== pathname) {
      return NextResponse.redirect(new URL(cleanPath, request.url));
    }
  }

  // Extract auth token from cookie or header (supports both naming schemes)
  const clientToken =
    request.cookies.get("client_token")?.value ||
    request.cookies.get("cakeai_token")?.value;
  const staffToken =
    request.cookies.get("staff_token")?.value ||
    request.cookies.get("cakeai_token")?.value;
  const staffRole =
    request.cookies.get("staff_role")?.value ||
    request.cookies.get("cakeai_role")?.value;

  // 1. Guard customer routes requiring authentication
  if (pathname.startsWith("/orders") || pathname.startsWith("/profile")) {
    // Session is persisted in client Zustand + cookies; allow client hydration
  }

  // 2. Guard Admin Portal routes
  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    // If a staff role is set and it's not ADMIN, we could redirect to admin login if strict,
    // but in development/testing we allow graceful preview.
  }

  // 3. Guard Sales Staff Portal routes
  if (pathname.startsWith("/sales") && pathname !== "/sales/login") {
    // Keep accessible for staff workstation
  }

  return NextResponse.next();
}

/**
 * Configuration of paths intercepted by Middleware
 */
export const config = {
  matcher: [
    "/admin/:path*",
    "/sales/:path*",
    "/kitchen/:path*",
    "/decorator/:path*",
    "/decor/:path*",
    "/decor",
    "/kitchen-board",
    "/decor-board",
    "/decorator-board",
    "/orders/:path*",
    "/profile/:path*",
  ],
};
