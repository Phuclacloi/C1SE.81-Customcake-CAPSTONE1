"use client";

import React from "react";
import { StationHeader, PortalComplianceFooter } from "@/components/Common";

export default function DecoratorLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen w-full flex flex-col bg-[#FFF8F4] text-[#1D1B19]">
      {/* 1. Inherited Fixed Station Header for Decorator */}
      <StationHeader
        stationIcon="🎨"
        stationTitle="Decor Board"
        stationSubtitle="Station DEC-01 • Cake Piping, Toppings & QA Verification"
        statusText="Decor Workbench Live"
        roleBadgeText="NV-DECOR • Senior Artisan"
        roleShortCode="🧁"
        exitHref="/sales/dashboard"
      />

      {/* 2. Full-Width 100% Fluid Decor Kanban Body */}
      <main className="flex-1 w-full p-4 sm:p-6 flex flex-col">{children}</main>

      {/* 3. Inherited Compliance Footer */}
      <div className="px-6">
        <PortalComplianceFooter />
      </div>
    </div>
  );
}
