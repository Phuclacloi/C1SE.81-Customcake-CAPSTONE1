import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

function normalizeStaffRole(raw?: string | null): string {
  const r = (raw || "").toUpperCase();
  if (r === "ADMIN") return "ADMIN";
  if (r === "SALES" || r === "SALES_STAFF") return "SALES_STAFF";
  if (r === "KITCHEN" || r === "KITCHEN_STAFF") return "KITCHEN_STAFF";
  if (r === "DECORATOR") return "DECORATOR";
  return "";
}

function getRoleDashboardPath(role: string): string {
  if (role === "ADMIN") return "/admin/dashboard";
  if (role === "SALES_STAFF") return "/sales/dashboard";
  if (role === "KITCHEN_STAFF") return "/kitchen/board";
  if (role === "DECORATOR") return "/decorator/board";
  return "/staff/login";
}

function decodeJwtRole(token?: string | null): string {
  if (!token) return "";
  const trimmed = token.trim();
  if (
    trimmed.startsWith("mock-") ||
    trimmed.startsWith("staff-token-") ||
    trimmed.startsWith("dev-") ||
    trimmed.startsWith("token-")
  ) {
    return "";
  }
  const parts = trimmed.split(".");
  if (parts.length !== 3) return "";
  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const json = JSON.parse(atob(padded));
    if (typeof json?.exp === "number" && json.exp * 1000 <= Date.now()) {
      return "";
    }
    return normalizeStaffRole(json?.role);
  } catch {
    return "";
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isStaffAuthRoute = pathname === "/staff/login" || pathname === "/admin/login";
  if (isStaffAuthRoute) {
    return NextResponse.next();
  }

  const isAdminRoute = pathname.startsWith("/admin");
  const isSalesRoute = pathname.startsWith("/sales");
  const isKitchenRoute = pathname.startsWith("/kitchen");
  const isDecoratorRoute = pathname.startsWith("/decorator") || pathname.startsWith("/decor");

  if (isAdminRoute || isSalesRoute || isKitchenRoute || isDecoratorRoute) {
    const staffToken = request.cookies.get("staff_token")?.value || "";
    const effectiveRole = decodeJwtRole(staffToken);

    if (!effectiveRole) {
      const loginUrl = new URL("/staff/login", request.url);
      const res = NextResponse.redirect(loginUrl);
      res.cookies.delete("staff_token");
      res.cookies.delete("staff_role");
      res.cookies.delete("cakeai_role");
      return res;
    }

    if (isAdminRoute && effectiveRole !== "ADMIN") {
      return NextResponse.redirect(new URL(getRoleDashboardPath(effectiveRole), request.url));
    }
    if (isSalesRoute && effectiveRole !== "SALES_STAFF") {
      return NextResponse.redirect(new URL(getRoleDashboardPath(effectiveRole), request.url));
    }
    if (isKitchenRoute && effectiveRole !== "KITCHEN_STAFF") {
      return NextResponse.redirect(new URL(getRoleDashboardPath(effectiveRole), request.url));
    }
    if (isDecoratorRoute && effectiveRole !== "DECORATOR") {
      return NextResponse.redirect(new URL(getRoleDashboardPath(effectiveRole), request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/sales/:path*",
    "/kitchen/:path*",
    "/decorator/:path*",
    "/decor/:path*",
    "/orders/:path*",
    "/profile/:path*",
  ],
};
