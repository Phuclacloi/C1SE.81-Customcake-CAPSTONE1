import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Here in a real app, you would check a cookie or token
  // const token = request.cookies.get('token');
  // const userRole = getTokenRole(token);
  // For UI implementation, we will skip hard blocking if token is missing
  // to allow the user (Trang) to view the UI components easily.

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/sales/:path*',
    '/kitchen/:path*',
    '/decorator/:path*',
    '/orders/:path*',
    '/profile/:path*'
  ]
};
