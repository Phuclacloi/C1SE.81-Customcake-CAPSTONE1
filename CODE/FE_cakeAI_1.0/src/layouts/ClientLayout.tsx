"use client";

import React from "react";
import { StorefrontHeader, StorefrontFooter } from "@/components/Common";

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#FFF8F4] text-[#1D1B19]">
      {/* 1. Inherited Fixed Storefront Header */}
      <StorefrontHeader />

      {/* 2. Main Content Body */}
      <main className="flex-1 w-full">{children}</main>

      {/* 3. Inherited Fixed Storefront Footer */}
      <StorefrontFooter />
    </div>
  );
}
