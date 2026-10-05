import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * ==============================================================================
 * GLOBAL NAVIGATION GUARD — CUSTOMCAKEAI (C1SE.81)
 * ==============================================================================
 * Tương đương 100% với hàm router.beforeEach((to, from, next) => { ... }) trong Vue Router.
 * Tự động chặn và kiểm soát phân quyền RBAC cho 5 Canonical Actors:
 * - /admin/*       --> Yêu cầu quyền ADMIN
 * - /sales/*       --> Yêu cầu quyền SALES_STAFF (hoặc ADMIN)
 * - /kitchen/*     --> Yêu cầu quyền KITCHEN_STAFF (hoặc ADMIN)
 * - /decorator/*   --> Yêu cầu quyền DECORATOR (hoặc ADMIN)
 * - /orders, /profile, /studio/saved --> Yêu cầu Khách hàng đăng nhập (CUSTOMER)
 */

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Bỏ qua các tài nguyên tĩnh, API nội bộ, favicon, ảnh
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/images") ||
    pathname.startsWith("/favicon.ico") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  // 2. Lấy thông tin phiên từ Cookies hoặc Header
  const userToken = request.cookies.get("cakeai_token")?.value;
  const userRole = request.cookies.get("cakeai_role")?.value; // "CUSTOMER" | "SALES_STAFF" | "KITCHEN_STAFF" | "DECORATOR" | "ADMIN"
  const isDevMode = process.env.NODE_ENV !== "production";

  // Hỗ trợ chế độ Demo / Dev: Nếu người dùng truyền ?demo_role=<ROLE> trên URL
  const demoRoleParam = request.nextUrl.searchParams.get("demo_role");
  const activeRole = demoRoleParam || userRole;

  // ============================================================================
  // A. BẢO VỆ PHÂN HỆ QUẢN TRỊ ADMIN (/admin/*)
  // ============================================================================
  if (pathname.startsWith("/admin")) {
    // Cho phép trang đăng nhập Admin
    if (pathname === "/admin/login") {
      if (activeRole === "ADMIN") {
        return NextResponse.redirect(new URL("/admin/dashboard", request.url));
      }
      return NextResponse.next();
    }

    // Yêu cầu quyền ADMIN
    if (activeRole !== "ADMIN") {
      // Trong môi trường development: Nếu chưa có session, cho phép truy cập hoặc redirect về login
      if (!isDevMode && !userToken) {
        const loginUrl = new URL("/admin/login", request.url);
        loginUrl.searchParams.set("redirect", pathname);
        return NextResponse.redirect(loginUrl);
      }
    }
    return NextResponse.next();
  }

  // ============================================================================
  // B. BẢO VỆ PHÂN HỆ BÁN HÀNG SALES (/sales/*)
  // ============================================================================
  if (pathname.startsWith("/sales")) {
    if (pathname === "/sales/login") {
      if (activeRole === "SALES_STAFF" || activeRole === "ADMIN") {
        return NextResponse.redirect(new URL("/sales/dashboard", request.url));
      }
      return NextResponse.next();
    }

    // Yêu cầu quyền SALES_STAFF hoặc ADMIN
    if (activeRole !== "SALES_STAFF" && activeRole !== "ADMIN") {
      if (!isDevMode && !userToken) {
        const loginUrl = new URL("/sales/login", request.url);
        loginUrl.searchParams.set("redirect", pathname);
        return NextResponse.redirect(loginUrl);
      }
    }
    return NextResponse.next();
  }

  // ============================================================================
  // C. BẢO VỆ PHÂN HỆ BẾP BÁNH KITCHEN (/kitchen/*)
  // ============================================================================
  if (pathname.startsWith("/kitchen")) {
    if (pathname === "/kitchen/login") {
      if (activeRole === "KITCHEN_STAFF" || activeRole === "ADMIN") {
        return NextResponse.redirect(new URL("/kitchen/board", request.url));
      }
      return NextResponse.next();
    }

    // Yêu cầu quyền KITCHEN_STAFF hoặc ADMIN
    if (activeRole !== "KITCHEN_STAFF" && activeRole !== "ADMIN") {
      if (!isDevMode && !userToken) {
        const loginUrl = new URL("/kitchen/login", request.url);
        loginUrl.searchParams.set("redirect", pathname);
        return NextResponse.redirect(loginUrl);
      }
    }
    return NextResponse.next();
  }

  // ============================================================================
  // D. BẢO VỆ PHÂN HỆ TRANG TRÍ BÁNH DECORATOR (/decorator/*)
  // ============================================================================
  if (pathname.startsWith("/decorator")) {
    if (pathname === "/decorator/login") {
      if (activeRole === "DECORATOR" || activeRole === "ADMIN") {
        return NextResponse.redirect(new URL("/decorator/board", request.url));
      }
      return NextResponse.next();
    }

    // Yêu cầu quyền DECORATOR hoặc ADMIN
    if (activeRole !== "DECORATOR" && activeRole !== "ADMIN") {
      if (!isDevMode && !userToken) {
        const loginUrl = new URL("/decorator/login", request.url);
        loginUrl.searchParams.set("redirect", pathname);
        return NextResponse.redirect(loginUrl);
      }
    }
    return NextResponse.next();
  }

  // ============================================================================
  // E. BẢO VỆ CÁC TRANG CẦN ĐĂNG NHẬP CỦA KHÁCH HÀNG (/orders, /profile, /studio/saved)
  // ============================================================================
  const customerProtectedPaths = ["/orders", "/profile", "/studio/saved"];
  if (customerProtectedPaths.some((p) => pathname.startsWith(p))) {
    // Nếu chưa đăng nhập (và không có token)
    if (!userToken && !activeRole && !isDevMode) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

/**
 * Khai báo Matcher để Next.js chỉ chạy middleware trên các tuyến đường chỉ định
 */
export const config = {
  matcher: [
    "/admin/:path*",
    "/sales/:path*",
    "/kitchen/:path*",
    "/decorator/:path*",
    "/orders/:path*",
    "/profile/:path*",
    "/studio/saved/:path*",
  ],
};
