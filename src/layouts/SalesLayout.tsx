"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export const SalesLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();

  const navItems = [
    {
      label: "Dashboard",
      href: "/sales",
      icon: "space_dashboard",
      match: (p: string) => p === "/sales" || p === "/sales/dashboard",
    },
    {
      label: "Review Custom Orders",
      href: "/sales/approvals",
      icon: "rate_review",
      match: (p: string) => p.startsWith("/sales/approvals") || p.startsWith("/sales/feasibility"),
      badge: "3 pending",
    },
    {
      label: "Counter Checkout",
      href: "/sales/counter-pos",
      icon: "point_of_sale",
      match: (p: string) => p.startsWith("/sales/counter-pos"),
    },
    {
      label: "Delivery & COD",
      href: "/sales/remittance",
      icon: "local_shipping",
      match: (p: string) => p.startsWith("/sales/remittance") || p.startsWith("/sales/delivery-note"),
    },
    {
      label: "Customer List",
      href: "/sales/customers",
      icon: "group",
      match: (p: string) => p.startsWith("/sales/customers"),
    },
    {
      label: "Cake Menu & Categories",
      href: "/sales/catalog",
      icon: "menu_book",
      match: (p: string) => p.startsWith("/sales/catalog"),
    },
    {
      label: "Revenue & Analytics",
      href: "/sales/revenue",
      icon: "monitoring",
      match: (p: string) => p.startsWith("/sales/revenue"),
    },
  ];

  return (
    <div className="bg-[#FFF8F4] font-body text-[#1D1B19] antialiased min-h-screen">
      {/* HOVER-TO-EXPAND & AUTO-COLLAPSE SALES SIDEBAR (FULL VIEWPORT HEIGHT INSET-Y-0) */}
      <aside className="fixed inset-y-0 left-0 z-50 w-[68px] hover:w-[270px] bg-[#4C0816] text-[#FFF8F4] flex flex-col justify-between overflow-x-hidden overflow-y-auto border-r border-[#7A3E2D]/40 select-none group transition-all duration-300 ease-in-out p-2 hover:p-3.5 shadow-lg hover:shadow-2xl">
        <div className="flex flex-col gap-2.5">
          {/* Brand Emblem */}
          <div className="flex items-center justify-center group-hover:justify-start gap-2.5 px-1 pt-1 pb-0.5">
            <div className="w-8 h-8 rounded-lg bg-[#280006]/80 border border-[#C9A45C]/40 flex items-center justify-center shrink-0 shadow-inner">
              <span className="material-symbols-outlined text-[#C9A45C] text-[18px]">cake</span>
            </div>
            <div className="flex flex-col min-w-0 hidden group-hover:flex">
              <span className="font-headline text-sm font-bold text-[#FFF8F4] tracking-tight truncate">
                CustomCakeAI
              </span>
              <span className="text-[9px] font-bold text-[#C9A45C] uppercase tracking-wider leading-tight truncate">
                Sales Atelier Portal
              </span>
            </div>
          </div>

          {/* User Profile Card */}
          <div
            className="w-full bg-[#280006]/50 rounded-lg p-1.5 justify-center group-hover:p-2 group-hover:justify-start flex items-center gap-2 ring-1 ring-[#C9A45C]/25 transition-all"
            title="Ta Quoc Thong (Sales Staff [NV-BH])"
          >
            <div className="relative shrink-0">
              <div className="w-8 h-8 rounded-full bg-[#4C0816] border-2 border-[#C9A45C] flex items-center justify-center text-[#FFDEA4] font-headline font-bold text-xs shadow-inner">
                TT
              </div>
              <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-[#2D6A4F] ring-2 ring-[#280006]"></span>
            </div>
            <div className="flex flex-col min-w-0 flex-1 hidden group-hover:flex">
              <span className="text-xs text-[#FFF8F4] font-bold truncate">Ta Quoc Thong</span>
              <span className="text-[10px] text-[#EDCDBE] truncate">Sales Staff [NV-BH]</span>
            </div>
          </div>

          {/* Module Nav Links */}
          <nav className="flex flex-col gap-1 mt-0.5">
            {navItems.map((item) => {
              const isActive = item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={item.label}
                  className={`relative flex items-center justify-center group-hover:justify-between p-2.5 group-hover:px-3 group-hover:py-2 rounded-lg text-xs transition-all ${
                    isActive
                      ? "bg-[#280006] text-[#FFDEA4] font-bold shadow-inner border border-[#C9A45C]/30 ring-1 ring-[#C9A45C]/20"
                      : "text-[#EDCDBE] hover:bg-[#280006]/50 hover:text-[#FFF8F4] font-medium"
                  }`}
                >
                  <div className="flex items-center justify-center group-hover:gap-2.5 min-w-0">
                    <span
                      className={`material-symbols-outlined text-[18px] shrink-0 ${
                        isActive ? "text-[#FFDEA4]" : "text-[#EDCDBE]"
                      }`}
                    >
                      {item.icon}
                    </span>
                    <span className="truncate hidden group-hover:inline">
                      {item.label}
                    </span>
                  </div>
                  {item.badge && (
                    <>
                      <span className="bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A] px-1.5 py-0.2 rounded-full text-[9px] font-bold whitespace-nowrap hidden group-hover:inline-block">
                        {item.badge}
                      </span>
                      <span
                        className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-400 ring-1 ring-[#280006] group-hover:hidden"
                        title={item.badge}
                      ></span>
                    </>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Unified Sidebar Footer */}
        <div className="pt-2.5 border-t border-[#7A3E2D]/40 flex flex-col gap-1.5">
          <Link
            href="/home"
            title="View Client Store ↗"
            className="w-full flex items-center justify-center group-hover:justify-start group-hover:gap-2 p-2 group-hover:px-3 group-hover:py-2 bg-[#280006]/40 hover:bg-[#280006] text-[#EDCDBE] hover:text-[#FFF8F4] rounded-lg text-xs font-semibold transition-colors border border-[#7A3E2D]/30"
          >
            <span className="material-symbols-outlined text-[17px] shrink-0">storefront</span>
            <span className="truncate hidden group-hover:inline">
              View Client Store ↗
            </span>
          </Link>
          <Link
            href="/client"
            title="Log Out Station"
            className="w-full flex items-center justify-center group-hover:justify-start group-hover:gap-2 p-2 group-hover:px-3 group-hover:py-2 bg-[#280006] hover:bg-[#58111A] text-[#FFDEA4] hover:text-[#FFF8F4] rounded-lg text-xs font-semibold transition-colors border border-[#C9A45C]/30 shadow-xs cursor-pointer"
          >
            <span className="material-symbols-outlined text-[17px] shrink-0">logout</span>
            <span className="truncate hidden group-hover:inline">
              Log Out Station
            </span>
          </Link>
        </div>
      </aside>

      {/* MAIN VIEW CONTAINER - FLUSH FULL HEIGHT OFFSET */}
      <div className="pl-[68px] min-h-screen flex flex-col bg-[#FFF8F4]">
        {/* Top Utility Header */}
        <header className="fixed top-0 left-[68px] right-0 h-14 bg-white/95 backdrop-blur-xl border-b border-[#7A3E2D]/20 z-40 px-6 flex items-center justify-between shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
          {pathname.startsWith("/sales/remittance") ? (
            <>
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold uppercase text-[#71594D] tracking-wider text-[10px]">WORKSTATION</span>
                  <span className="text-[#7A3E2D]/40 text-xs">/</span>
                  <span className="font-bold text-[#280006] text-sm">Order Handoff &amp; COD Collection</span>
                </div>
              </div>
              <div className="hidden lg:flex items-center gap-2.5 px-3 py-1 rounded-full bg-[#F3EDE9] border border-[#7A3E2D]/30">
                <div className="relative flex items-center justify-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2D6A4F]"></span>
                  <span className="absolute w-3 h-3 rounded-full bg-[#2D6A4F]/25 animate-ping"></span>
                </div>
                <span className="text-xs text-[#1D1B19] font-semibold">
                  Dispatch Terminal <span className="text-[#71594D] font-mono text-[10px]">(DISPATCH-01)</span>
                </span>
                <span className="whitespace-nowrap px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-[#D8F3DC] text-[#2D6A4F] border border-[#B7E4C7]">
                  Active Sync
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2.5 pl-3 border-l border-[#DAC1C1]/60">
                  <div className="flex flex-col text-right">
                    <span className="font-bold text-[#280006] text-xs leading-none">Ta Quoc Thong</span>
                    <span className="text-[#71594D] text-[10px] mt-0.5 font-semibold">NV-BH #4810</span>
                  </div>
                  <div className="w-7 h-7 rounded-full bg-[#280006] flex items-center justify-center">
                    <span className="material-symbols-outlined text-white text-[16px]">person</span>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center">
                <span className="text-sm sm:text-base text-[#280006] font-bold tracking-tight">Workstation / Sales Dashboard</span>
              </div>
              <div className="flex items-center gap-3">
                <Link
                  href="/sales/counter-pos"
                  className="h-8.5 px-4 rounded-full bg-[#4C0816] text-white font-bold text-xs shadow-sm hover:bg-[#5C0D1B] transition-all flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px]">add</span>
                  <span>+ New Counter Order</span>
                </Link>
                <div className="w-7 h-7 rounded-full bg-[#280006] flex items-center justify-center">
                  <span className="material-symbols-outlined text-white text-[16px]">person</span>
                </div>
              </div>
            </>
          )}
        </header>

        {/* Nội dung trang con */}
        <div className="pt-14 flex-1 flex flex-col bg-[#FFF8F4]">
          {children}
        </div>
      </div>
    </div>
  );
};
