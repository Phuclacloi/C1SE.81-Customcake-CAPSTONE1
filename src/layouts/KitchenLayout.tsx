"use client";

import React, { useEffect } from "react";
import { StationHeader, PortalComplianceFooter } from "@/components/Common";
import { useStaffAuthStore } from "@/stores/staffAuthStore";

export default function KitchenLayout({ children }: { children: React.ReactNode }) {
  const currentStaff = useStaffAuthStore((s) => s.currentStaff);
  const switchRole = useStaffAuthStore((s) => s.switchRole);

  useEffect(() => {
    if (currentStaff.role !== "KITCHEN_STAFF") {
      switchRole("KITCHEN_STAFF");
    }
  }, [currentStaff.role, switchRole]);

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#FFF8F4] text-[#1D1B19]">
      <StationHeader
        stationIcon="🔥"
        stationTitle="Kitchen Task Board"
        stationSubtitle="Sponge Baking & Oven Deck Coordination"
        roleBadgeText="NV-BEP • Pastry Baker"
        roleShortCode="🍳"
        exitHref="/staff/login"
      />

      <main className="flex-1 w-full p-4 sm:p-6 flex flex-col">{children}</main>

      <div className="px-6">
        <PortalComplianceFooter />
      </div>
    </div>
  );
}
