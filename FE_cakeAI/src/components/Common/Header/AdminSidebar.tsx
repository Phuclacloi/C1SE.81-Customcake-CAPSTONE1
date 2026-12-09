"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useStaffAuthStore } from "@/stores/staffAuthStore";

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const staff = useStaffAuthStore((s) => s.currentStaff);
  const logoutStaff = useStaffAuthStore((s) => s.logoutStaff);

  const menuItems = [
    { label: "Dashboard", href: "/admin/dashboard", icon: "space_dashboard" },
    { label: "Staff Accounts", href: "/admin/staff", icon: "badge" },
    { label: "Cake Catalog", href: "/admin/catalog", icon: "menu_book" },
    { label: "Cake Pricing", href: "/admin/pricing", icon: "payments" },
    { label: "Vouchers", href: "/admin/vouchers", icon: "loyalty" },
    { label: "Notifications", href: "/admin/notifications", icon: "campaign" },
    { label: "Baking Capacity", href: "/admin/capacity", icon: "oven_gen" },
    { label: "Revenue Reports", href: "/admin/revenue", icon: "monitoring" },
    { label: "Settlement & Drawer", href: "/admin/settlement", icon: "point_of_sale" },
    { label: "Audit Log", href: "/admin/audit", icon: "security_update_good" },
    { label: "AI Studio", href: "/admin/ai-gateway", icon: "hub" },
  ];

  const displayName = staff?.fullName || "Atelier Admin";
  const displayRoleCode = staff?.roleCode || "ADMIN";
  const displayStaffCode = staff?.staffCode || "ADM-01";
  const initials = displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = () => {
    logoutStaff();
    router.push("/staff/login");
  };

  return (
    <aside className="fixed inset-y-0 left-0 z-50 w-[60px] hover:w-[235px] bg-[#4C0816] text-[#FFF8F4] flex flex-col justify-between overflow-x-hidden overflow-y-auto border-r border-[#7A3E2D]/40 select-none group transition-all duration-200 ease-in-out p-2 hover:p-3 shadow-lg">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-center group-hover:justify-start gap-2 px-1 pt-0.5">
          <div className="w-7 h-7 rounded-lg bg-[#280006]/80 border border-[#C9A45C]/40 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[#C9A45C] text-[16px]">cake</span>
          </div>
          <div className="flex flex-col min-w-0 hidden group-hover:flex">
            <span className="font-headline text-xs font-bold text-[#FFF8F4] tracking-tight truncate">
              CustomCakeAI
            </span>
            <span className="text-[9px] font-bold text-[#C9A45C] uppercase tracking-wider leading-tight truncate">
              Admin Portal
            </span>
          </div>
        </div>

        <Link
          href="/staff/login"
          className="w-full bg-[#280006]/50 rounded-lg p-1.5 justify-center group-hover:p-2 group-hover:justify-start flex items-center gap-2 ring-1 ring-[#C9A45C]/25 transition-all hover:bg-[#280006]"
          title={`${displayName} (${displayRoleCode})`}
        >
          <div className="relative shrink-0">
            <div className="w-7 h-7 rounded-full bg-[#4C0816] border border-[#C9A45C] flex items-center justify-center text-[#FFDEA4] font-headline font-bold text-[11px]">
              {initials}
            </div>
            <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-[#2D6A4F] ring-1 ring-[#280006]"></span>
          </div>
          <div className="flex flex-col min-w-0 flex-1 hidden group-hover:flex">
            <span className="text-[11px] text-[#FFF8F4] font-bold truncate">{displayName}</span>
            <span className="text-[9px] text-[#EDCDBE] truncate">
              {displayRoleCode} • {displayStaffCode}
            </span>
          </div>
        </Link>

        <nav className="flex flex-col gap-0.5 mt-0.5">
          {menuItems.map((item) => {
            const isActive =
              pathname.startsWith(item.href) ||
              (item.href === "/admin/ai-gateway" && pathname.startsWith("/admin/ai"));
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                className={`relative flex items-center justify-center group-hover:justify-start group-hover:gap-2 p-2 group-hover:px-2.5 group-hover:py-1.5 rounded-lg text-[11px] transition-all ${
                  isActive
                    ? "bg-[#280006] text-[#FFDEA4] font-bold border border-[#C9A45C]/30"
                    : "text-[#EDCDBE] hover:bg-[#280006]/50 hover:text-[#FFF8F4] font-medium"
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[17px] shrink-0 ${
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

      <div className="pt-2 border-t border-[#7A3E2D]/40 flex flex-col gap-1">
        <Link
          href="/home"
          title="View Client Store ↗"
          className="w-full flex items-center justify-center group-hover:justify-start group-hover:gap-2 p-1.5 group-hover:px-2.5 group-hover:py-1.5 bg-[#280006]/40 hover:bg-[#280006] text-[#EDCDBE] hover:text-[#FFF8F4] rounded-lg text-[11px] font-semibold transition-colors border border-[#7A3E2D]/30"
        >
          <span className="material-symbols-outlined text-[16px] shrink-0">storefront</span>
          <span className="truncate hidden group-hover:inline">Client Store ↗</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          title="Staff Login / Switch Account"
          className="w-full flex items-center justify-center group-hover:justify-start group-hover:gap-2 p-1.5 group-hover:px-2.5 group-hover:py-1.5 bg-[#280006] hover:bg-[#58111A] text-[#FFDEA4] hover:text-[#FFF8F4] rounded-lg text-[11px] font-semibold transition-colors border border-[#C9A45C]/30 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px] shrink-0">logout</span>
          <span className="truncate hidden group-hover:inline">Staff Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
