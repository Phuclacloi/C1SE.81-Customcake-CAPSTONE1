"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStaffAuthStore } from "@/stores/staffAuthStore";

export default function AdminSidebar() {
  const pathname = usePathname();
  const staff = useStaffAuthStore((s) => s.currentStaff);

  const menuItems = [
    { label: "Executive Dashboard", href: "/admin/dashboard", icon: "space_dashboard" },
    { label: "Staff Accounts", href: "/admin/staff", icon: "badge" },
    { label: "Cake Menu & Categories", href: "/admin/catalog", icon: "menu_book" },
    { label: "Cake Pricing", href: "/admin/pricing", icon: "payments" },
    { label: "Vouchers", href: "/admin/vouchers", icon: "loyalty" },
    { label: "Notifications", href: "/admin/notifications", icon: "campaign" },
    { label: "Baking Capacity", href: "/admin/capacity", icon: "oven_gen" },
    { label: "Revenue Reports", href: "/admin/revenue", icon: "monitoring" },
    { label: "Settlement & Drawer", href: "/admin/settlement", icon: "point_of_sale" },
    { label: "Audit Log", href: "/admin/audit", icon: "security_update_good" },
  ];

  return (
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
              Admin Atelier Portal
            </span>
          </div>
        </div>

        {/* User Profile Card */}
        <div
          className="w-full bg-[#280006]/50 rounded-lg p-1.5 justify-center group-hover:p-2 group-hover:justify-start flex items-center gap-2 ring-1 ring-[#C9A45C]/25 transition-all"
          title="Bakery Owner / Admin"
        >
          <div className="relative shrink-0">
            <div className="w-8 h-8 rounded-full bg-[#4C0816] border-2 border-[#C9A45C] flex items-center justify-center text-[#FFDEA4] font-headline font-bold text-xs shadow-inner">
              A
            </div>
            <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-[#2D6A4F] ring-2 ring-[#280006]"></span>
          </div>
          <div className="flex flex-col min-w-0 flex-1 hidden group-hover:flex">
            <span className="text-xs text-[#FFF8F4] font-bold truncate">Bakery Owner / Admin</span>
            <span className="text-[10px] text-[#EDCDBE] truncate">Atelier Executive</span>
          </div>
        </div>

        {/* Module Nav Links */}
        <nav className="flex flex-col gap-1 mt-0.5">
          {menuItems.map((item) => {
            const isActive = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                className={`relative flex items-center justify-center group-hover:justify-start group-hover:gap-2.5 p-2.5 group-hover:px-3 group-hover:py-2 rounded-lg text-xs transition-all ${
                  isActive
                    ? "bg-[#280006] text-[#FFDEA4] font-bold shadow-inner border border-[#C9A45C]/30 ring-1 ring-[#C9A45C]/20"
                    : "text-[#EDCDBE] hover:bg-[#280006]/50 hover:text-[#FFF8F4] font-medium"
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[18px] shrink-0 ${
                    isActive ? "text-[#FFDEA4]" : "text-[#EDCDBE]"
                  }`}
                >
                  {item.icon}
                </span>
                <span className="truncate hidden group-hover:inline">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Sidebar Footer */}
      <div className="pt-2.5 border-t border-[#7A3E2D]/40 flex flex-col gap-1.5">
        <Link
          href="/home"
          title="View Client Store ↗"
          className="w-full flex items-center justify-center group-hover:justify-start group-hover:gap-2 p-2 group-hover:px-3 group-hover:py-2 bg-[#280006]/40 hover:bg-[#280006] text-[#EDCDBE] hover:text-[#FFF8F4] rounded-lg text-xs font-semibold transition-colors border border-[#7A3E2D]/30"
        >
          <span className="material-symbols-outlined text-[17px] shrink-0">storefront</span>
          <span className="truncate hidden group-hover:inline">View Client Store ↗</span>
        </Link>
        <Link
          href="/client"
          title="Log Out Session"
          className="w-full flex items-center justify-center group-hover:justify-start group-hover:gap-2 p-2 group-hover:px-3 group-hover:py-2 bg-[#280006] hover:bg-[#58111A] text-[#FFDEA4] hover:text-[#FFF8F4] rounded-lg text-xs font-semibold transition-colors border border-[#C9A45C]/30 shadow-xs cursor-pointer"
        >
          <span className="material-symbols-outlined text-[17px] shrink-0">logout</span>
          <span className="truncate hidden group-hover:inline">Log Out Session</span>
        </Link>
      </div>
    </aside>
  );
}
