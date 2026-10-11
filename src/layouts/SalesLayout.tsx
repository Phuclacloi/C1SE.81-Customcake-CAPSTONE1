"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export const SalesLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();

  return (
    <div className="bg-[#FFF8F4] font-body text-[#1D1B19] antialiased min-h-screen">
      {/* OFFICIAL VELVET BURGUNDY SIDEBAR - KHỚP 100% STITCH */}
      <aside className="fixed left-0 top-0 h-full w-72 bg-[#4C0816] z-50 flex flex-col justify-between py-6 px-4 shadow-[0px_4px_20px_-2px_rgba(76,8,22,0.3)] select-none">
        <div className="flex flex-col">
          {/* Brand Header */}
          <div className="h-[79px] px-2 py-2 flex items-center gap-2.5 border-b border-[#280006]/40">
            <div className="w-8 h-8 rounded-lg bg-[#280006] flex items-center justify-center text-[#E8C176]">
              <span className="material-symbols-outlined text-[20px]">cake</span>
            </div>
            <div className="flex flex-col">
              <span className="font-display text-[20px] font-bold text-[#FFF8F4] leading-tight">CustomCakeAI</span>
              <span className="font-body text-[11px] font-bold text-[#E8C176] uppercase tracking-[1.1px]">SALES ATELIER PORTAL</span>
            </div>
          </div>

          {/* Staff Profile Overlay Pill */}
          <div className="w-[240px] h-[48px] bg-[rgba(40,0,6,0.4)] rounded-xl p-2 flex items-center gap-2.5 my-2 border border-[#7A3E2D]/40">
            <div className="relative flex-shrink-0">
              <div className="w-8 h-8 rounded-full bg-[#71594D] flex items-center justify-center text-white text-[12px] font-bold">
                TT
              </div>
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-[#2D6A4F] rounded-full ring-2 ring-[#4C0816]"></span>
            </div>
            <div className="flex flex-col leading-tight min-w-0 flex-1">
              <span className="font-body text-[12px] font-bold text-[#FFF8F4] truncate">Ta Quoc Thong</span>
              <span className="font-body text-[11px] text-[#DFC0B1] truncate">Sales Staff [NV-BH]</span>
            </div>
          </div>

          {/* Nav Items */}
          <nav className="flex flex-col gap-1.5 mt-2">
            <Link
              href="/sales"
              className={`w-[256px] h-9 px-4 rounded-xl flex items-center justify-between transition-all ${
                pathname === "/sales" || pathname === "/sales/dashboard"
                  ? "bg-[#280006] text-[#FFDEA4] font-bold shadow-[inset_0px_2px_4px_rgba(0,0,0,0.05)] border-l-4 border-[#E8C176]"
                  : "text-sm text-[#FFF8F4]/80 hover:bg-white/10 hover:text-[#FFF8F4]"
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[#E8C176] text-[20px]">grid_view</span>
                <span className="text-sm">Dashboard</span>
              </div>
            </Link>

            <Link
              href="/sales/approvals"
              className={`w-[256px] h-9 px-4 rounded-xl flex items-center justify-between text-sm transition-all ${
                pathname.startsWith("/sales/approvals") || pathname.startsWith("/sales/feasibility")
                  ? "bg-[#280006] text-[#FFDEA4] font-bold shadow-[inset_0px_2px_4px_rgba(0,0,0,0.05)] border-l-4 border-[#E8C176]"
                  : "text-[#FFF8F4]/80 hover:bg-white/10 hover:text-[#FFF8F4]"
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[#E8C176] text-[20px]">rate_review</span>
                <span>Review Custom Orders</span>
              </div>
              <span className="bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A] px-2 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap">3 pending</span>
            </Link>

            <Link
              href="/sales/counter-pos"
              className={`w-[256px] h-9 px-4 rounded-xl flex items-center justify-between text-sm transition-all ${
                pathname.startsWith("/sales/counter-pos")
                  ? "bg-[#280006] text-[#FFDEA4] font-bold shadow-[inset_0px_2px_4px_rgba(0,0,0,0.05)] border-l-4 border-[#E8C176]"
                  : "text-[#FFF8F4]/80 hover:bg-white/10 hover:text-[#FFF8F4]"
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[#E8C176] text-[20px]">point_of_sale</span>
                <span>Counter Checkout</span>
              </div>
            </Link>

            <Link
              href="/sales/remittance"
              className={`w-[256px] h-9 px-4 rounded-xl flex items-center justify-between text-sm transition-all ${
                pathname.startsWith("/sales/remittance") || pathname.startsWith("/sales/delivery-note")
                  ? "bg-[#280006] text-[#FFDEA4] font-bold border-l-4 border-[#E8C176] shadow-sm"
                  : "text-[#FFF8F4]/80 hover:bg-white/10 hover:text-[#FFF8F4]"
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[#E8C176] text-[20px]">local_shipping</span>
                <span>Delivery &amp; COD</span>
              </div>
              {pathname.startsWith("/sales/remittance") && (
                <span className="material-symbols-outlined text-[16px] text-[#E8C176]">chevron_right</span>
              )}
            </Link>

            <Link
              href="/sales/customers"
              className={`w-[256px] h-9 px-4 rounded-xl flex items-center justify-between text-sm transition-all ${
                pathname.startsWith("/sales/customers")
                  ? "bg-[#280006] text-[#FFDEA4] font-bold shadow-[inset_0px_2px_4px_rgba(0,0,0,0.05)] border-l-4 border-[#E8C176]"
                  : "text-[#FFF8F4]/80 hover:bg-white/10 hover:text-[#FFF8F4]"
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[#E8C176] text-[20px]">group</span>
                <span>Customer List</span>
              </div>
            </Link>

            <Link
              href="/sales/catalog"
              className={`w-[256px] h-9 px-4 rounded-xl flex items-center justify-between text-sm transition-all ${
                pathname.startsWith("/sales/catalog")
                  ? "bg-[#280006] text-[#FFDEA4] font-bold shadow-[inset_0px_2px_4px_rgba(0,0,0,0.05)] border-l-4 border-[#E8C176]"
                  : "text-[#FFF8F4]/80 hover:bg-white/10 hover:text-[#FFF8F4]"
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[#E8C176] text-[20px]">menu_book</span>
                <span>Cake Menu</span>
              </div>
            </Link>
          </nav>
        </div>

        {/* Bottom Status & Logout */}
        <div className="p-4 border-t border-[#7A3E2D]/40 bg-[#280006]/40 rounded-b-xl">
          <div className="flex items-center justify-between text-[#DFC0B1] text-[11px] mb-2 font-semibold">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#2D6A4F]"></span>
              <span>POS-DN-01 Online</span>
            </div>
            <span className="tracking-wider">DA NANG</span>
          </div>
          <Link
            href="/client"
            className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-lg bg-[#280006] hover:bg-[#58111A] text-[#E8C176] text-xs font-semibold border border-[#7A3E2D]/60 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">logout</span>
            <span>Log Out Station</span>
          </Link>
        </div>
      </aside>

      {/* MAIN VIEW CONTAINER - THỤT LỀ pl-72 CHUẨN STITCH */}
      <div className="pl-72 min-h-screen flex flex-col">
        {/* Top Utility Header */}
        <header className="fixed top-0 left-72 right-0 h-20 bg-white/95 backdrop-blur-xl border-b border-[#7A3E2D]/20 z-40 px-8 flex items-center justify-between shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
          {pathname.startsWith("/sales/remittance") ? (
            <>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="font-bold uppercase text-[#71594D] tracking-wider text-[11px]">WORKSTATION</span>
                  <span className="text-[#7A3E2D]/40 text-sm">/</span>
                  <span className="font-bold text-[#280006] text-base">Order Handoff &amp; COD Collection</span>
                </div>
              </div>
              <div className="hidden lg:flex items-center gap-3 px-3.5 py-1.5 rounded-full bg-[#F3EDE9] border border-[#7A3E2D]/30">
                <div className="relative flex items-center justify-center">
                  <span className="w-2 h-2 rounded-full bg-[#2D6A4F]"></span>
                  <span className="absolute w-3.5 h-3.5 rounded-full bg-[#2D6A4F]/25 animate-ping"></span>
                </div>
                <span className="text-xs text-[#1D1B19] font-semibold">
                  Dispatch Terminal <span className="text-[#71594D] font-mono text-[11px]">(DISPATCH-01)</span>
                </span>
                <span className="whitespace-nowrap px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#D8F3DC] text-[#2D6A4F] border border-[#B7E4C7]">
                  Active Sync
                </span>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-3 pl-4 border-l border-[#DAC1C1]/60">
                  <div className="flex flex-col text-right">
                    <span className="font-bold text-[#280006] text-xs leading-none">Ta Quoc Thong</span>
                    <span className="text-[#71594D] text-[11px] mt-1 font-semibold">NV-BH #4810</span>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-[#280006] flex items-center justify-center">
                    <span className="material-symbols-outlined text-white text-[18px]">person</span>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-col gap-0.5">
                <div>
                  <span className="text-[18px] text-[#280006] font-bold tracking-tight">Workstation / Sales Dashboard</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#544243] font-medium">Morning Shift (07:00 - 15:00)</span>
                  <span className="text-[#71594D]/40 text-xs">•</span>
                  <span className="text-xs text-[#71594D] font-semibold">Active Da Nang Counter (439 Phan Chau Trinh)</span>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <Link
                  href="/sales/counter-pos"
                  className="h-11 px-6 rounded-full bg-[#4C0816] text-white font-bold text-sm shadow-md hover:bg-[#5C0D1B] transition-all flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]">add</span>
                  <span>+ New Counter Walk-In Order</span>
                </Link>
                <div className="w-8 h-8 rounded-full bg-[#280006] flex items-center justify-center">
                  <span className="material-symbols-outlined text-white text-[18px]">person</span>
                </div>
              </div>
            </>
          )}
        </header>

        {/* Nội dung trang con */}
        <div className="pt-20 flex-1 flex flex-col">
          {children}
        </div>
      </div>
    </div>
  );
};
