"use client";

import React from "react";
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
    <aside className="fixed left-0 top-0 h-screen w-72 bg-[#4C0816] text-[#FFF8F4] z-50 flex flex-col justify-between overflow-y-auto p-4 shadow-2xl border-r border-[#7A3E2D]/40">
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
              Admin Atelier Portal
            </span>
          </div>
        </div>

        {/* User Profile Card */}
        <div className="w-full bg-[#280006]/50 rounded-xl p-2.5 flex items-center gap-2.5 ring-1 ring-[#C9A45C]/25">
          <div className="relative shrink-0">
            <div className="w-9 h-9 rounded-full bg-[#4C0816] border-2 border-[#C9A45C] flex items-center justify-center text-[#FFDEA4] font-headline font-bold text-sm shadow-inner">
              A
            </div>
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#2D6A4F] ring-2 ring-[#280006]"></span>
          </div>
          <div className="flex flex-col min-w-0 flex-1">
            <span className="text-xs text-[#FFF8F4] font-bold truncate">Bakery Owner / Admin</span>
            <span className="text-[11px] text-[#EDCDBE] truncate">Atelier Executive</span>
          </div>
        </div>

        {/* Module Nav Links */}
        <nav className="flex flex-col gap-1 mt-1">
          {menuItems.map((item) => {
            const isActive = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs transition-all ${
                  isActive
                    ? "bg-[#280006] text-[#FFDEA4] font-bold shadow-inner border border-[#C9A45C]/30 ring-1 ring-[#C9A45C]/20"
                    : "text-[#EDCDBE] hover:bg-[#280006]/50 hover:text-[#FFF8F4] font-medium"
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[19px] shrink-0 ${
                    isActive ? "text-[#FFDEA4]" : "text-[#EDCDBE]"
                  }`}
                >
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Sidebar Footer */}
      <div className="pt-3 border-t border-[#7A3E2D]/40 flex flex-col gap-2">
        <div className="flex items-center justify-between text-[#DFC0B1] text-[11px] px-1 font-semibold">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#2D6A4F]"></span>
            <span>Admin Online</span>
          </div>
          <span className="text-[#C9A45C] tracking-wider text-[10px]">MASTER ATELIER</span>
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
          <span>Log Out Session</span>
        </Link>
      </div>
    </aside>
  );
}
