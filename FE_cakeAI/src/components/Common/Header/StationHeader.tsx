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
  statusText,
  roleBadgeText,
  roleShortCode,
  exitHref = "/home",
}: StationHeaderProps) {
  const staff = useStaffAuthStore((s) => s.currentStaff);

  return (
    <header className="w-full h-14 max-h-14 shrink-0 bg-[#FFFFFF] border-b border-[#7A3E2D]/20 px-4 sm:px-6 flex items-center justify-between shadow-2xs sticky top-0 z-30">
      {/* Brand & Station Info */}
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-[#4C0816] text-white flex items-center justify-center font-bold text-lg shadow-xs">
          {stationIcon}
        </div>
        <div>
          <div className="font-headline text-base sm:text-lg font-bold text-[#4C0816] leading-none">
            {stationTitle}
          </div>
          <div className="text-[10px] text-[#71594D] font-bold uppercase tracking-wider mt-0.5">
            {stationSubtitle}
          </div>
        </div>
      </div>

      {/* Status Pills & Staff Account Chip */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Live Indicator (only rendered when statusText is explicitly provided) */}
        {statusText && (
          <div className="hidden md:flex items-center gap-1.5 bg-[#F3EDE9] px-2.5 py-1 rounded-md border border-[#7A3E2D]/20 text-[11px] font-bold text-[#4C0816]">
            <span className="w-2 h-2 rounded-full bg-[#2D6A4F] animate-pulse"></span>
            <span>{statusText}</span>
          </div>
        )}

        {/* Authenticated Staff Chip */}
        <div className="flex items-center gap-2 bg-[#FFF8F4] border border-[#7A3E2D]/40 px-2.5 py-1 rounded-full shadow-2xs">
          <div className="w-6 h-6 rounded-full bg-[#4C0816] text-white flex items-center justify-center text-[10px] font-bold">
            {roleShortCode}
          </div>
          <div className="text-left">
            <span className="block text-xs font-bold text-[#4C0816] leading-tight">
              {staff?.fullName || "Atelier Staff"}
            </span>
            <span className="block text-[9px] text-[#71594D] font-mono leading-none">
              {roleBadgeText}
            </span>
          </div>
        </div>

        <Link
          href="/staff/login"
          className="text-xs font-bold text-[#4C0816] hover:underline px-2 py-1 rounded-md hover:bg-[#F3EDE9] transition-colors"
        >
          Switch Account
        </Link>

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
