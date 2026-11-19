"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { StorefrontHeader, StorefrontFooter } from "@/components/Common";

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const isHomeRoute = pathname === "/" || pathname.startsWith("/home");

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF8F4] text-[#1D1B19]">
      {/* 1. Inherited Fixed Storefront Header */}
      <StorefrontHeader />

      {/* 2. Main Content Body (Leave /home choreography untouched; smooth route glide elsewhere) */}
      <main className="flex-1 w-full">
        {isHomeRoute ? (
          children
        ) : (
          <div key={pathname} className="w-full client-route-enter">
            {children}
          </div>
        )}
      </main>

      {/* 3. Inherited Fixed Storefront Footer */}
      <StorefrontFooter />
    </div>
  );
}
