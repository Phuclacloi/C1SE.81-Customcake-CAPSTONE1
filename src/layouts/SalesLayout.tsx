"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStaffAuthStore } from "@/stores/staffAuthStore";
import { PortalComplianceFooter } from "@/components/Common";

export default function SalesLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const staff = useStaffAuthStore((s) => s.currentStaff);

  const links = [
    { label: "Station Overview", href: "/sales/dashboard" },
    { label: "Custom Order Approvals", href: "/sales/approvals", badge: "5" },
    { label: "Counter Web Checkout", href: "/sales/counter-pos" },
    { label: "Carrier Remittance", href: "/sales/remittance" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF8F4] text-[#1D1B19]">
      {/* Sales Header */}
      <header className="bg-[#FFFFFF] border-b border-[#7A3E2D]/20 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/sales/dashboard" className="flex items-center gap-2">
              <span className="text-2xl">📋</span>
              <div>
                <span className="font-headline font-bold text-lg text-[#4C0816] block leading-tight">
                  CustomCakeAI • Sales
                </span>
                <span className="text-[10px] text-[#71594D] uppercase font-bold tracking-wider block">
                  NV-BH Order Management & Feasibility
                </span>
              </div>
            </Link>
          </div>

          <nav className="flex items-center gap-6">
            {links.map((link) => {
              const active = pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`text-xs font-bold transition-colors py-2 px-3 rounded-lg flex items-center gap-1.5 ${
                    active
                      ? "bg-[#F3EDE9] text-[#4C0816] border border-[#7A3E2D]/30"
                      : "text-[#71594D] hover:text-[#4C0816]"
                  }`}
                >
                  {link.label}
                  {link.badge && (
                    <span className="bg-[#4C0816] text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                      {link.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-xs font-bold text-[#4C0816]">{staff.fullName}</div>
              <div className="text-[10px] text-[#71594D] font-mono">NV-BH • Sales Consultant</div>
            </div>
            <div className="w-8 h-8 rounded-full bg-[#4C0816] text-white flex items-center justify-center font-bold text-xs">
              BH
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 flex flex-col">
        {children}
        <PortalComplianceFooter />
      </main>
    </div>
  );
}
