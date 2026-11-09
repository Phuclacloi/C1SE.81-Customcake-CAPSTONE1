"use client";

import React from "react";
import { AdminSidebar, AdminHeader } from "@/components/Common";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex bg-[#FFF8F4] text-[#1D1B19]">
      {/* 1. Pure Hover-to-expand Fixed Left Admin Sidebar */}
      <AdminSidebar />

      {/* 2. Main Admin Workspace Area (Offset for Sidebar) */}
      <div className="flex-1 ml-[68px] flex flex-col min-h-screen min-w-0 bg-[#FFF8F4]">
        {/* Top Sticky Header */}
        <AdminHeader />
        
        <main className="flex-1 w-full p-4 sm:p-5 lg:p-6 flex flex-col gap-4">
          {children}
        </main>
      </div>
    </div>
  );
}
