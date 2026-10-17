"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export const SalesLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();

  return (
    <div className="bg-[#FFF8F4] font-body text-[#1D1B19] antialiased min-h-screen">
      {/* UNIFIED ATELIER SIDEBAR (STANDARDIZED TO MATCH ADMIN SIDEBAR 100%) */}
      <aside className="fixed left-0 top-0 h-screen w-72 bg-[#4C0816] text-[#FFF8F4] z-50 flex flex-col justify-between overflow-y-auto p-4 shadow-2xl border-r border-[#7A3E2D]/40 select-none">
        <div className="flex flex-col gap-4">
          {/* Brand Emblem */}
          <div className="flex items-center gap-2.5 px-2 pt-2 pb-1">
            <div className="w-8 h-8 rounded-lg bg-[#280006]/80 border border-[#C9A45C]/40 flex items-center justify-center shrink-0 shadow-inner">
              <span className="material-symbols-outlined text-[#C9A45C] text-[20px]">cake</span>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-headline text-base font-bold text-[#FFF8F4] tracking-tight truncate">
                CustomCakeAI
              </span>
              <span className="text-[10px] font-bold text-[#C9A45C] uppercase tracking-wider leading-tight truncate">
                Sales Atelier Portal
              </span>
            </div>
          </div>

          {/* User Profile Card */}
          <div className="w-full bg-[#280006]/50 rounded-xl p-2.5 flex items-center gap-2.5 ring-1 ring-[#C9A45C]/25">
            <div className="relative shrink-0">
              <div className="w-9 h-9 rounded-full bg-[#4C0816] border-2 border-[#C9A45C] flex items-center justify-center text-[#FFDEA4] font-headline font-bold text-sm shadow-inner">
                TT
              </div>
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#2D6A4F] ring-2 ring-[#280006]"></span>
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-xs text-[#FFF8F4] font-bold truncate">Ta Quoc Thong</span>
              <span className="text-[11px] text-[#EDCDBE] truncate">Sales Staff [NV-BH]</span>
            </div>
          </div>

          {/* Module Nav Links */}
          <nav className="flex flex-col gap-1 mt-1">
            <Link
              href="/sales"
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs transition-all ${
                pathname === "/sales" || pathname === "/sales/dashboard"
                  ? "bg-[#280006] text-[#FFDEA4] font-bold shadow-inner border border-[#C9A45C]/30 ring-1 ring-[#C9A45C]/20"
                  : "text-[#EDCDBE] hover:bg-[#280006]/50 hover:text-[#FFF8F4] font-medium"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`material-symbols-outlined text-[19px] shrink-0 ${
                    pathname === "/sales" || pathname === "/sales/dashboard"
                      ? "text-[#FFDEA4]"
                      : "text-[#EDCDBE]"
                  }`}
                >
                  space_dashboard
                </span>
                <span className="truncate">Dashboard</span>
              </div>
            </Link>

            <Link
              href="/sales/approvals"
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs transition-all ${
                pathname.startsWith("/sales/approvals") || pathname.startsWith("/sales/feasibility")
                  ? "bg-[#280006] text-[#FFDEA4] font-bold shadow-inner border border-[#C9A45C]/30 ring-1 ring-[#C9A45C]/20"
                  : "text-[#EDCDBE] hover:bg-[#280006]/50 hover:text-[#FFF8F4] font-medium"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`material-symbols-outlined text-[19px] shrink-0 ${
                    pathname.startsWith("/sales/approvals") || pathname.startsWith("/sales/feasibility")
                      ? "text-[#FFDEA4]"
                      : "text-[#EDCDBE]"
                  }`}
                >
                  rate_review
                </span>
                <span className="truncate">Review Custom Orders</span>
              </div>
              <span className="bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A] px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap">
                3 pending
              </span>
            </Link>

            <Link
              href="/sales/counter-pos"
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs transition-all ${
                pathname.startsWith("/sales/counter-pos")
                  ? "bg-[#280006] text-[#FFDEA4] font-bold shadow-inner border border-[#C9A45C]/30 ring-1 ring-[#C9A45C]/20"
                  : "text-[#EDCDBE] hover:bg-[#280006]/50 hover:text-[#FFF8F4] font-medium"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`material-symbols-outlined text-[19px] shrink-0 ${
                    pathname.startsWith("/sales/counter-pos")
                      ? "text-[#FFDEA4]"
                      : "text-[#EDCDBE]"
                  }`}
                >
                  point_of_sale
                </span>
                <span className="truncate">Counter Checkout</span>
              </div>
            </Link>

            <Link
              href="/sales/remittance"
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs transition-all ${
                pathname.startsWith("/sales/remittance") || pathname.startsWith("/sales/delivery-note")
                  ? "bg-[#280006] text-[#FFDEA4] font-bold shadow-inner border border-[#C9A45C]/30 ring-1 ring-[#C9A45C]/20"
                  : "text-[#EDCDBE] hover:bg-[#280006]/50 hover:text-[#FFF8F4] font-medium"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`material-symbols-outlined text-[19px] shrink-0 ${
                    pathname.startsWith("/sales/remittance") || pathname.startsWith("/sales/delivery-note")
                      ? "text-[#FFDEA4]"
                      : "text-[#EDCDBE]"
                  }`}
                >
                  local_shipping
                </span>
                <span className="truncate">Delivery &amp; COD</span>
              </div>
            </Link>

            <Link
              href="/sales/customers"
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs transition-all ${
                pathname.startsWith("/sales/customers")
                  ? "bg-[#280006] text-[#FFDEA4] font-bold shadow-inner border border-[#C9A45C]/30 ring-1 ring-[#C9A45C]/20"
                  : "text-[#EDCDBE] hover:bg-[#280006]/50 hover:text-[#FFF8F4] font-medium"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`material-symbols-outlined text-[19px] shrink-0 ${
                    pathname.startsWith("/sales/customers")
                      ? "text-[#FFDEA4]"
                      : "text-[#EDCDBE]"
                  }`}
                >
                  group
                </span>
                <span className="truncate">Customer List</span>
              </div>
            </Link>

            <Link
              href="/sales/catalog"
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs transition-all ${
                pathname.startsWith("/sales/catalog")
                  ? "bg-[#280006] text-[#FFDEA4] font-bold shadow-inner border border-[#C9A45C]/30 ring-1 ring-[#C9A45C]/20"
                  : "text-[#EDCDBE] hover:bg-[#280006]/50 hover:text-[#FFF8F4] font-medium"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`material-symbols-outlined text-[19px] shrink-0 ${
                    pathname.startsWith("/sales/catalog")
                      ? "text-[#FFDEA4]"
                      : "text-[#EDCDBE]"
                  }`}
                >
                  menu_book
                </span>
                <span className="truncate">Cake Menu &amp; Categories</span>
              </div>
            </Link>

            <Link
              href="/sales/revenue"
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs transition-all ${
                pathname.startsWith("/sales/revenue")
                  ? "bg-[#280006] text-[#FFDEA4] font-bold shadow-inner border border-[#C9A45C]/30 ring-1 ring-[#C9A45C]/20"
                  : "text-[#EDCDBE] hover:bg-[#280006]/50 hover:text-[#FFF8F4] font-medium"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`material-symbols-outlined text-[19px] shrink-0 ${
                    pathname.startsWith("/sales/revenue")
                      ? "text-[#FFDEA4]"
                      : "text-[#EDCDBE]"
                  }`}
                >
                  monitoring
                </span>
                <span className="truncate">Revenue &amp; Analytics</span>
              </div>
            </Link>
          </nav>
        </div>

        {/* Unified Sidebar Footer with Station Status & Log Out */}
        <div className="pt-3 border-t border-[#7A3E2D]/40 flex flex-col gap-2">
          <div className="flex items-center justify-between text-[#DFC0B1] text-[11px] px-1 font-semibold">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#2D6A4F]"></span>
              <span>POS-DN-01 Online</span>
            </div>
            <span className="text-[#C9A45C] tracking-wider text-[10px]">DA NANG</span>
          </div>
          <Link
            href="/home"
            className="w-full flex items-center justify-center gap-2 bg-[#280006]/40 hover:bg-[#280006] text-[#EDCDBE] hover:text-[#FFF8F4] rounded-xl px-3 py-2 text-xs font-semibold transition-colors border border-[#7A3E2D]/30"
          >
            <span className="material-symbols-outlined text-[17px]">storefront</span>
            <span>View Client Store ↗</span>
          </Link>
          <Link
            href="/client"
            className="w-full flex items-center justify-center gap-2 bg-[#280006] hover:bg-[#58111A] text-[#FFDEA4] hover:text-[#FFF8F4] rounded-xl px-3 py-2.5 text-xs font-semibold transition-colors border border-[#C9A45C]/30 shadow-xs cursor-pointer"
          >
            <span className="material-symbols-outlined text-[17px]">logout</span>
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
