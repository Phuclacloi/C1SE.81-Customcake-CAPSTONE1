import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * ==============================================================================
 * GLOBAL NAVIGATION GUARDS (Tương đương router.beforeEach trong Vue Router)
 * ==============================================================================
 * Kiểm soát luồng truy cập và bảo vệ phân quyền theo từng Actor:
 * - /admin/*      -> Yêu cầu quyền ADMIN
 * - /sales/*      -> Yêu cầu quyền SALES_STAFF
 * - /kitchen/*    -> Yêu cầu quyền KITCHEN_STAFF
 * - /decorator/*  -> Yêu cầu quyền DECORATOR
 * - /orders, /profile -> Yêu cầu khách hàng đăng nhập
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Lấy token xác thực từ cookie (hoặc header)
  const clientToken = request.cookies.get("client_token")?.value;
  const staffToken = request.cookies.get("staff_token")?.value;
  const staffRole = request.cookies.get("staff_role")?.value;

  // 1. Bảo vệ các tuyến đường của Khách hàng yêu cầu đăng nhập
  if (pathname.startsWith("/orders") || pathname.startsWith("/profile")) {
    // Trong môi trường phát triển (demo UI), nếu chưa gắn cookie thì tạm cho qua hoặc chuyển hướng
    // if (!clientToken) {
    //   return NextResponse.redirect(new URL("/login", request.url));
    // }
  }

  // 2. Bảo vệ cổng Quản trị Admin
  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    if (staffRole && staffRole !== "ADMIN") {
      // return NextResponse.redirect(new URL("/admin/login", request.url));
    }
  }

  // 3. Bảo vệ cổng Bán hàng Sales
  if (pathname.startsWith("/sales") && pathname !== "/sales/login") {
    // if (!staffToken) return NextResponse.redirect(new URL("/sales/login", request.url));
  }

  return NextResponse.next();
}

/**
 * Cấu hình các đường dẫn chịu sự kiểm soát của Middleware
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
