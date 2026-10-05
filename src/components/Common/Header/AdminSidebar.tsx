"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStaffAuthStore } from "@/stores/staffAuthStore";

export default function AdminSidebar() {
  const pathname = usePathname();
  const staff = useStaffAuthStore((s) => s.currentStaff);

  const menuItems = [
    { label: "Executive Dashboard", href: "/admin/dashboard", icon: "📊" },
    { label: "Staff Accounts", href: "/admin/staff", icon: "👥" },
    { label: "Cake Pricing Matrix", href: "/admin/pricing", icon: "💰" },
    { label: "Vouchers & Promos", href: "/admin/vouchers", icon: "🎟️" },
    { label: "Baking Capacity", href: "/admin/capacity", icon: "⏲️" },
    { label: "Revenue Reports", href: "/admin/revenue", icon: "📈" },
    { label: "Settlement & Drawer", href: "/admin/settlement", icon: "🏦" },
    { label: "Audit Log Trail", href: "/admin/audit", icon: "📑" },
  ];

  return (
    <aside className="fixed left-0 top-0 h-screen w-72 bg-[#4C0816] text-[#FFF8F4] z-50 flex flex-col justify-between overflow-y-auto p-5 shadow-2xl border-r border-[#7A3E2D]/40">
      <div className="flex flex-col gap-6">
        {/* Brand Emblem */}
        <Link href="/admin/dashboard" className="flex items-center gap-3 px-2 pt-2">
          <div className="w-10 h-10 rounded-xl bg-[#280006] text-white flex items-center justify-center font-bold text-xl shadow-inner border border-[#C9A45C]/30">
            🎂
          </div>
          <div>
            <div className="font-headline text-lg font-bold text-[#FFF8F4] tracking-tight leading-tight">
              CustomCakeAI
            </div>
            <div className="text-[10px] uppercase tracking-widest text-[#EDCDBE] font-bold">
              Admin Atelier Portal
            </div>
          </div>
        </Link>

        {/* User Profile Card */}
        <div className="bg-[#280006] rounded-xl p-3.5 flex items-center gap-3 border border-[#C9A45C]/20">
          <div className="relative">
            <div className="w-9 h-9 rounded-full bg-[#EDCDBE] text-[#4C0816] flex items-center justify-center font-bold text-xs border border-[#7A3E2D]">
              CH
            </div>
            <span className="w-2.5 h-2.5 rounded-full bg-[#2D6A4F] border-2 border-[#280006] absolute -bottom-0.5 -right-0.5"></span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-bold text-white truncate">{staff.fullName}</div>
            <div className="text-[10px] text-[#EDCDBE] truncate">Bakery Owner • Admin</div>
          </div>
        </div>

        {/* Module Nav Links */}
        <nav className="flex flex-col gap-1.5">
          <div className="text-[10px] uppercase font-bold text-[#EDCDBE]/70 px-3 tracking-widest mb-1">
            Atelier Management
          </div>
          {menuItems.map((item) => {
            const isActive = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  isActive
                    ? "bg-[#FFF8F4] text-[#4C0816] shadow-md"
                    : "text-[#EDCDBE] hover:bg-[#280006] hover:text-white"
                }`}
              >
                <span className="text-sm">{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Sidebar Footer */}
      <div className="pt-4 border-t border-white/10 flex items-center justify-between text-[11px] text-[#EDCDBE]/70 font-mono">
        <span>ENGINE V2.4</span>
        <Link href="/home" className="hover:text-white underline">
          Client Store ↗
        </Link>
      </div>
    </aside>
  );
}
