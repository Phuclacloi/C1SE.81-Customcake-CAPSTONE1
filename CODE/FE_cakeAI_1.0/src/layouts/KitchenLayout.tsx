"use client";

import React, { useEffect } from "react";
import { StationHeader, PortalComplianceFooter } from "@/components/Common";
import { useStaffAuthStore } from "@/stores/staffAuthStore";

export default function KitchenLayout({ children }: { children: React.ReactNode }) {
  const switchRole = useStaffAuthStore((s) => s.switchRole);

  useEffect(() => {
    switchRole("KITCHEN_STAFF");
  }, [switchRole]);

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#FFF8F4] text-[#1D1B19]">
      {/* 1. Inherited Fixed Station Header for Kitchen */}
      <StationHeader
        stationIcon="🔥"
        stationTitle="Kitchen Task Board"
        stationSubtitle="Station BEP-01 • Sponge Baking & Oven Deck Coordination"
        statusText="Real-Time Deck Sync Active"
        roleBadgeText="NV-BEP • Head Baker"
        roleShortCode="🍳"
        exitHref="/home"
      />

      {/* 2. Full-Width 100% Fluid Kanban Body */}
      <main className="flex-1 w-full p-4 sm:p-6 flex flex-col">{children}</main>

      {/* 3. Inherited Compliance Footer */}
      <div className="px-6">
        <PortalComplianceFooter />
      </div>
    </div>
  );
}
