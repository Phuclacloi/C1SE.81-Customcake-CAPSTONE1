"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStaffAuthStore } from "@/stores/staffAuthStore";

export default function AdminHeader() {
  const pathname = usePathname();
  const staff = useStaffAuthStore((s) => s.currentStaff);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const getPageTitle = () => {
    if (pathname.includes("/pricing")) return "Cake Pricing Matrix";
    if (pathname.includes("/vouchers")) return "Promotion Vouchers";
    if (pathname.includes("/notifications")) return "Customer Notifications";
    if (pathname.includes("/capacity")) return "Baking Capacity & Intake Control";
    if (pathname.includes("/revenue")) return "Revenue Reports";
    if (pathname.includes("/settlement")) return "Payment Settlement & Drawer";
    if (pathname.includes("/staff")) return "Staff Accounts & Permissions";
    if (pathname.includes("/catalog")) return "Cake Menu & Categories";
    if (pathname.includes("/ai-gateway") || pathname.includes("/admin/ai")) return "AI Studio Management";
    if (pathname.includes("/audit")) return "System Activity Audit Log";
    return "Executive Dashboard";
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    window.dispatchEvent(new CustomEvent("admin-refresh"));
    setTimeout(() => setIsRefreshing(false), 600);
  };

  const displayName = staff?.fullName || "Atelier Admin";
  const displayCode = staff?.staffCode || staff?.roleCode || "ADMIN";
  const displayStation = (staff?.stationName || "Central Administration").replace(/\s*\?\s*/g, " • ");
  const initials = displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-40 h-13 bg-white/95 backdrop-blur-xl border-b border-[#7A3E2D]/20 px-4 sm:px-6 flex items-center justify-between shadow-xs">
      <div className="flex items-center gap-2.5">
        <div className="w-2 h-2 rounded-full bg-[#4C0816] hidden sm:block"></div>
        <h1 className="font-headline text-base sm:text-lg font-bold text-[#280006] leading-tight">
          {getPageTitle()}
        </h1>
      </div>

      <div className="flex items-center gap-3">
        <div className="text-right hidden md:flex flex-col">
          <span className="text-xs font-bold text-[#280006] leading-tight">
            {displayName}
          </span>
          <span className="text-[10px] text-[#71594D] font-mono">
            {displayCode} • {displayStation}
          </span>
        </div>

        <button
          onClick={handleRefresh}
          title="Refresh Data"
          className="w-8 h-8 rounded-full bg-[#F3EDE9] hover:bg-[#EDCDBE] flex items-center justify-center text-[#71594D] hover:text-[#4C0816] transition-all cursor-pointer"
          type="button"
        >
          <span
            className={`material-symbols-outlined text-[18px] transition-transform duration-700 ${
              isRefreshing ? "rotate-180" : ""
            }`}
          >
            refresh
          </span>
        </button>

        <Link
          href="/staff/login"
          title="Switch Staff / Workstation Login"
          className="flex items-center gap-2 pl-2.5 border-l border-[#7A3E2D]/20 group"
        >
          <div className="w-8 h-8 rounded-full bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center font-bold text-xs shadow-xs border border-[#C9A45C]/40 group-hover:bg-[#5E0B1D]">
            {initials}
          </div>
        </Link>
      </div>
    </header>
  );
}
