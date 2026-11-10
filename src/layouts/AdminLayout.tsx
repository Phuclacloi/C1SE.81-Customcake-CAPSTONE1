"use client";

import React from "react";
import { AdminSidebar, AdminHeader } from "@/components/Common";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex bg-[#FFF8F4] text-[#1D1B19] text-[13px]">
      <AdminSidebar />
      <div className="flex-1 ml-[60px] flex flex-col min-h-screen min-w-0 bg-[#FFF8F4]">
        <AdminHeader />
        <main
          style={{ zoom: 0.8 }}
          className="flex-1 w-full p-3 sm:p-4 lg:p-4.5 flex flex-col gap-3"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
