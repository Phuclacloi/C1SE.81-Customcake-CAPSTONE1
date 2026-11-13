"use client";

import React, { useEffect } from "react";
import { StationHeader } from "@/components/Common";
import { useStaffAuthStore } from "@/stores/staffAuthStore";

export default function KitchenLayout({ children }: { children: React.ReactNode }) {
  const switchRole = useStaffAuthStore((s) => s.switchRole);

  useEffect(() => {
    switchRole("KITCHEN_STAFF");
  }, [switchRole]);

  return (
    <div className="h-[100dvh] max-h-[100dvh] w-full flex flex-col bg-[#FFF8F4] text-[#1D1B19] overflow-hidden">
      {/* 1. Fixed Compact Station Header for Kitchen (<= 56px) */}
      <StationHeader
        stationIcon="🔥"
        stationTitle="Kitchen Task Board"
        stationSubtitle="Station BEP-01 • Sponge Baking & Oven Deck Coordination"
        roleBadgeText="STAFF-KITCHEN • Head Baker"
        roleShortCode="🍳"
        exitHref="/home"
      />

      {/* 2. Full-Width 100% Fluid Kanban Body taking remaining viewport height */}
      <main className="flex-1 w-full p-2 sm:p-2.5 flex flex-col min-h-0 overflow-hidden">
        {children}
      </main>
    </div>
  );
}
