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
        statusText="Decor Workbench Live"
        roleBadgeText="NV-DECOR • Senior Artisan"
        roleShortCode="🧁"
        exitHref="/home"
      />

      {/* 2. Full-Width 100% Fluid Decor Kanban Body taking remaining viewport height */}
      <main className="flex-1 w-full p-2 sm:p-2.5 flex flex-col min-h-0 overflow-hidden">
        {children}
      </main>

      {/* 3. Consolidated Minimal Footer (1 single thin line <= 28px) */}
      <footer className="w-full shrink-0 h-6 px-4 border-t border-[#7A3E2D]/15 bg-white/70 flex items-center justify-between text-[11px] text-[#71594D] select-none">
        <span>CustomCakeAI Atelier • 439 Phan Châu Trinh, Hải Châu, Đà Nẵng</span>
        <span className="font-mono">Hotline: 0774568612 • Station DEC-01 Active</span>
      </footer>
    </div>
  );
}
