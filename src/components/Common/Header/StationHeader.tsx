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
  statusText = "Real-Time Sync Active",
  roleBadgeText,
  roleShortCode,
  exitHref = "/home",
}: StationHeaderProps) {
  const staff = useStaffAuthStore((s) => s.currentStaff);

  return (
    <header className="w-full bg-[#FFFFFF] border-b-2 border-[#7A3E2D]/20 px-4 sm:px-6 py-3.5 flex items-center justify-between shadow-sm sticky top-0 z-30">
      {/* Brand & Station Info */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#4C0816] text-white flex items-center justify-center font-bold text-xl shadow">
          {stationIcon}
        </div>
        <div>
          <div className="font-headline text-lg sm:text-xl font-bold text-[#4C0816] leading-none">
            {stationTitle}
          </div>
          <div className="text-[11px] sm:text-xs text-[#71594D] font-bold uppercase tracking-wider mt-1">
            {stationSubtitle}
          </div>
        </div>
      </div>

      {/* Status Pills & Staff Account Chip */}
      <div className="flex items-center gap-3 sm:gap-4">
        {/* Live Indicator */}
        <div className="hidden md:flex items-center gap-2 bg-[#F3EDE9] px-3 py-1.5 rounded-lg border border-[#7A3E2D]/20 text-xs font-bold text-[#4C0816]">
          <span className="w-2 h-2 rounded-full bg-[#2D6A4F] animate-pulse"></span>
          <span>{statusText}</span>
        </div>

        {/* Authenticated Staff Chip */}
        <div className="flex items-center gap-2.5 bg-[#FFF8F4] border border-[#7A3E2D] px-3 py-1.5 rounded-full shadow-sm">
          <div className="w-7 h-7 rounded-full bg-[#4C0816] text-white flex items-center justify-center text-xs font-bold">
            {roleShortCode}
          </div>
          <div className="text-left">
            <span className="block text-xs font-bold text-[#4C0816] leading-tight">
              {staff.fullName}
            </span>
            <span className="block text-[10px] text-[#71594D] font-mono leading-none">
              {roleBadgeText}
            </span>
          </div>
        </div>

        <Link
          href={exitHref}
          className="text-xs text-[#71594D] hover:text-[#4C0816] underline font-medium"
        >
          Exit
        </Link>
      </div>
    </header>
  );
}
