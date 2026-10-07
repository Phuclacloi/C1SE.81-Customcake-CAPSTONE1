"use client";

import React from "react";
import { AdminSidebar, AdminHeader, PortalComplianceFooter } from "@/components/Common";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex bg-[#FFF8F4] text-[#1D1B19]">
      {/* 1. Inherited Fixed Left Admin Sidebar */}
      <AdminSidebar />

      {/* 2. Main Admin Workspace Area (Offset by 288px / w-72 for Sidebar) */}
      <div className="flex-1 ml-72 flex flex-col min-h-screen min-w-0">
        {/* Top Sticky Header */}
        <AdminHeader />
        
        <main className="flex-1 w-full p-4 sm:p-6 lg:p-8 flex flex-col gap-6">
          {children}
          {/* 3. Inherited Fixed Portal Compliance Footer */}
          <PortalComplianceFooter />
        </main>
      </div>
    </div>
  );
}
