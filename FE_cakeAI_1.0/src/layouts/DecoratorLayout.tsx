"use client";

import React, { useEffect } from "react";
import { StationHeader } from "@/components/Common";
import { useStaffAuthStore } from "@/stores/staffAuthStore";

export default function DecoratorLayout({ children }: { children: React.ReactNode }) {
  const switchRole = useStaffAuthStore((s) => s.switchRole);

  useEffect(() => {
    switchRole("DECORATOR");
  }, [switchRole]);

  return (
    <div className="h-[100dvh] max-h-[100dvh] w-full flex flex-col bg-[#FFF8F4] text-[#1D1B19] overflow-hidden">
      {/* 1. Inherited Fixed Station Header for Decorator (<= 56px) */}
      <StationHeader
        stationIcon="🎨"
        stationTitle="Decor Board"
        stationSubtitle="Station DEC-01 • Cake Piping, Toppings & QA Verification"
        roleBadgeText="STAFF-DECOR • Senior Artisan"
        roleShortCode="🧁"
        exitHref="/home"
      />

      {/* 2. Full-Width 100% Fluid Decor Kanban Body taking remaining viewport height */}
      <main className="flex-1 w-full p-2 sm:p-2.5 flex flex-col min-h-0 overflow-hidden">
        {children}
      </main>
    </div>
  );
}
