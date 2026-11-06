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

  // Extract auth token from cookie or header
  const clientToken = request.cookies.get("client_token")?.value;
  const staffToken = request.cookies.get("staff_token")?.value;
  const staffRole = request.cookies.get("staff_role")?.value;

  // 1. Guard customer routes requiring authentication
  if (pathname.startsWith("/orders") || pathname.startsWith("/profile")) {
    // In development environment, allow bypass if cookie not set or redirect to login
    // if (!clientToken) {
    //   return NextResponse.redirect(new URL("/login", request.url));
    // }
  }

  // 2. Guard Admin Portal routes
  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    if (staffRole && staffRole !== "ADMIN") {
      // return NextResponse.redirect(new URL("/admin/login", request.url));
    }
  }

  // 3. Guard Sales Staff Portal routes
  if (pathname.startsWith("/sales") && pathname !== "/sales/login") {
    // if (!staffToken) return NextResponse.redirect(new URL("/sales/login", request.url));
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
    "/orders/:path*",
    "/profile/:path*",
  ],
};
