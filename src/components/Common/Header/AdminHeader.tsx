"use client";

import React, { useState } from "react";
import { usePathname } from "next/navigation";
import { useStaffAuthStore } from "@/stores/staffAuthStore";

export default function AdminHeader() {
  const pathname = usePathname();
  const staff = useStaffAuthStore((s) => s.currentStaff);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hasUnreadNotification, setHasUnreadNotification] = useState(true);

  // Dynamic titles based on pathname (without ANY internal code names)
  const getPageTitle = () => {
    if (pathname.includes("/pricing")) return "Cake Pricing Matrix & Live Calculator";
    if (pathname.includes("/vouchers")) return "Promotion Vouchers & Discount Control";
    if (pathname.includes("/notifications")) return "Notifications Hub";
    if (pathname.includes("/capacity")) return "Kitchen Baking Capacity & Intake Control";
    if (pathname.includes("/revenue")) return "Bakery Revenue Reports & Fiscal Separation";
    if (pathname.includes("/settlement")) return "Payment Settlement & Cash Drawer Balancing";
    if (pathname.includes("/staff")) return "Staff Accounts & Role-Based Permissions";
    if (pathname.includes("/audit")) return "Atelier Operational Activity Audit Trail";
    return "Executive Management Dashboard";
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => setIsRefreshing(false), 800);
  };

  return (
    <header className="sticky top-0 z-40 h-16 bg-white/90 backdrop-blur-xl border-b border-[#7A3E2D]/20 px-6 sm:px-8 flex items-center justify-between shadow-xs">
      {/* 1. Left Breadcrumb & Title */}
      <div className="flex items-center gap-3">
        <div className="w-2.5 h-2.5 rounded-full bg-[#7A3E2D]/60 hidden sm:block"></div>
        <div className="flex flex-col">
          <span className="text-[11px] font-bold text-[#71594D] uppercase tracking-wider font-sans">
            Admin Workbench
          </span>
          <h1 className="font-headline text-lg sm:text-xl font-bold text-[#280006] leading-tight">
            {getPageTitle()}
          </h1>
        </div>
      </div>

      {/* 2. Center Live Sync Badge */}
      <div className="hidden md:flex items-center gap-2.5 bg-[#FFF8F4] px-4 py-2 rounded-full border border-[#7A3E2D]/20 shadow-xs">
        <span className="w-2 h-2 rounded-full bg-[#2D6A4F] animate-pulse"></span>
        <span className="text-xs font-semibold text-[#1D1B19] whitespace-nowrap">
          Live Sync Online • Da Nang Central Atelier
        </span>
      </div>

      {/* 3. Right Station & Profile Metadata */}
      <div className="flex items-center gap-4">
        <div className="text-right hidden xl:flex flex-col">
          <span className="text-xs font-bold text-[#280006]">Station ADM-01</span>
          <span className="text-[11px] text-[#71594D] font-mono">Executive Atelier</span>
        </div>

        <div className="flex items-center gap-2">
          {/* Refresh Station Button */}
          <button
            onClick={handleRefresh}
            title="Refresh Station Data"
            className="w-9 h-9 rounded-full bg-[#F3EDE9] hover:bg-[#EDCDBE] flex items-center justify-center text-[#71594D] hover:text-[#4C0816] transition-all"
            type="button"
          >
            <span
              className={`material-symbols-outlined text-[20px] transition-transform duration-700 ${
                isRefreshing ? "rotate-180" : ""
              }`}
            >
              refresh
            </span>
          </button>

          {/* Notifications Bell */}
          <button
            onClick={() => setHasUnreadNotification(false)}
            title="System Notifications"
            className="w-9 h-9 rounded-full bg-[#F3EDE9] hover:bg-[#EDCDBE] flex items-center justify-center text-[#71594D] hover:text-[#4C0816] transition-all relative"
            type="button"
          >
            <span className="material-symbols-outlined text-[20px]">notifications</span>
            {hasUnreadNotification && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#4C0816] ring-2 ring-white"></span>
            )}
          </button>
        </div>

        {/* Profile Avatar Badge */}
        <div className="flex items-center gap-2 pl-2 border-l border-[#7A3E2D]/20">
          <div className="w-9 h-9 rounded-full bg-[#4C0816] text-[#FFF8F4] flex items-center justify-center font-bold text-xs shadow-sm border border-[#C9A45C]/30">
            {staff.fullName.charAt(0)}
          </div>
        </div>
      </div>
    </header>
  );
}
