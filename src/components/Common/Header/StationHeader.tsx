"use client";

import React from "react";
import Link from "next/link";
import { useStaffAuthStore } from "@/stores/staffAuthStore";

export interface StationHeaderProps {
  stationIcon: string;
  stationTitle: string;
  stationSubtitle: string;
  statusText?: string;
  roleBadgeText: string;
  roleShortCode: string;
  exitHref?: string;
}

export default function StationHeader({
  stationIcon,
  stationTitle,
  stationSubtitle,
  roleBadgeText,
  roleShortCode,
}: StationHeaderProps) {
  const staff = useStaffAuthStore((s) => s.currentStaff);

  return (
    <header className="w-full bg-[#FFFFFF] border-b border-[#7A3E2D]/20 px-4 sm:px-6 py-3 flex items-center justify-between shadow-xs sticky top-0 z-30">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-[#4C0816] text-white flex items-center justify-center font-bold text-lg shadow-xs">
          {stationIcon}
        </div>
        <div>
          <div className="font-headline text-base sm:text-lg font-bold text-[#4C0816] leading-none">
            {stationTitle}
          </div>
          <div className="text-[11px] text-[#71594D] font-bold uppercase tracking-wider mt-0.5">
            {staff.stationName || stationSubtitle}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Link
          href="/staff/login"
          title="Switch Staff Account"
          className="flex items-center gap-2.5 bg-[#FFF8F4] border border-[#7A3E2D]/60 px-3 py-1.5 rounded-full shadow-xs hover:bg-[#F3EDE9] transition-colors"
        >
          <div className="w-7 h-7 rounded-full bg-[#4C0816] text-white flex items-center justify-center text-xs font-bold">
            {roleShortCode}
          </div>
          <div className="text-left">
            <span className="block text-xs font-bold text-[#4C0816] leading-tight">
              {staff.fullName}
            </span>
            <span className="block text-[10px] text-[#71594D] font-mono leading-none">
              {staff.staffCode || staff.roleCode} • {staff.specialty || roleBadgeText}
            </span>
          </div>
        </Link>

        <Link
          href="/staff/login"
          className="text-xs text-[#71594D] hover:text-[#4C0816] underline font-semibold"
        >
          Switch Staff
        </Link>
      </div>
    </header>
  );
}
