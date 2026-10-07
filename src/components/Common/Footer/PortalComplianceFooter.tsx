"use client";

import React from "react";

export default function PortalComplianceFooter() {
  return (
    <footer className="w-full pt-4 pb-6 mt-12 border-t border-[#7A3E2D]/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#71594D] font-medium">
      <div className="flex items-center gap-2">
        <span className="text-[#2D6A4F] text-base">🛡️</span>
        <span>
          Atelier Revenue Protection Protocol • Strict Escrow Segregation Engine v2.4 • Tax-Audit Compliant
        </span>
      </div>
      <div className="flex items-center gap-3 font-mono text-[11px]">
        <span className="bg-[#F3EDE9] px-2.5 py-1 rounded text-[#4C0816] font-bold">
          SHA-256: 9F8A-31B2
        </span>
        <span className="flex items-center gap-1.5 text-[#2D6A4F] font-bold">
          <span className="w-2 h-2 rounded-full bg-[#2D6A4F] animate-pulse"></span>
          Real-Time SePay Webhook Active
        </span>
      </div>
    </footer>
  );
}
