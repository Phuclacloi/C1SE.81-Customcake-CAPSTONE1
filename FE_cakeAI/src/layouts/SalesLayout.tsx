"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useStaffAuthStore,
  getStaffAuthToken,
  getStaffHomeByRole,
  verifyStaffSessionWithServer,
} from "@/stores/staffAuthStore";

export const SalesLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();
  const router = useRouter();
  const staff = useStaffAuthStore((s) => s.currentStaff);
  const [authorized, setAuthorized] = useState(false);
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState<number>(0);
  const [readyHandoffCount, setReadyHandoffCount] = useState<number>(0);

  useEffect(() => {
    if (!authorized) return;
    let active = true;
    const apiBase =
      process.env.NEXT_PUBLIC_API_BASE_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      "http://localhost:8000/api/v1";

    const fetchBadgeCounts = async () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      const token = getStaffAuthToken();
      if (!token) return;
      const headers = { Authorization: `Bearer ${token}` };
      try {
        const [dashRes, remRes] = await Promise.all([
          fetch(`${apiBase}/sales/dashboard/overview`, { cache: "no-store", headers }),
          fetch(`${apiBase}/sales/remittance/overview`, { cache: "no-store", headers }),
        ]);
        if (!active) return;
        if (dashRes.ok) {
          const dJson = await dashRes.json();
          const cnt = Number(
            dJson?.data?.pending_approvals_count ??
              dJson?.data?.pending_approvals ??
              dJson?.data?.kpis?.pending_approvals ??
              0
          );
          if (Number.isFinite(cnt)) setPendingApprovalsCount(cnt);
        }
        if (remRes.ok) {
          const rJson = await remRes.json();
          const ready = Number(rJson?.data?.ready_count ?? 0);
          if (Number.isFinite(ready)) setReadyHandoffCount(ready);
        }
      } catch {
        // Ignore transient network errors
      }
    };

    fetchBadgeCounts();
    const timer = setInterval(fetchBadgeCounts, 6000);
    window.addEventListener("focus", fetchBadgeCounts);
    window.addEventListener("sales-refresh", fetchBadgeCounts);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", fetchBadgeCounts);
      window.removeEventListener("sales-refresh", fetchBadgeCounts);
    };
  }, [authorized]);

  useEffect(() => {
    let active = true;
    const token = getStaffAuthToken();
    const role = (staff?.role || localStorage.getItem("staff_role") || "").toUpperCase();
    if (!token || !role) {
      setAuthorized(false);
      router.replace("/staff/login");
      return;
    }
    if (role !== "SALES_STAFF" && role !== "SALES") {
      setAuthorized(false);
      router.replace(
        `/staff/login?requiredRole=SALES_STAFF&next=${encodeURIComponent(pathname || "/sales/dashboard")}`
      );
      return;
    }
    verifyStaffSessionWithServer("SALES_STAFF").then((valid) => {
      if (!active) return;
      if (!valid) {
        setAuthorized(false);
        router.replace("/staff/login");
      } else {
        setAuthorized(true);
      }
    });
    return () => {
      active = false;
    };
  }, [router, staff]);

  const activeName =
    staff?.role === "SALES_STAFF" ? staff.fullName : "Sales Staff";
  const activeCode =
    staff?.role === "SALES_STAFF" ? staff.staffCode || "NV-BH-01" : "NV-BH-01";
  const activeStation = (
    staff?.role === "SALES_STAFF"
      ? staff.stationName
      : "Front Counter & Consultation Desk"
  ).replace(/\s*\?\s*/g, " • ");
  const initials = activeName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  if (!authorized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF8F4] text-[#4C0816] text-xs font-bold">
        Verifying Sales Workstation Authorization...
      </div>
    );
  }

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
      badge: pendingApprovalsCount,
      match: (p: string) => p.startsWith("/sales/approvals") || p.startsWith("/sales/feasibility"),
    },
    {
      label: "Counter Checkout",
      href: "/sales/counter-pos",
      icon: "point_of_sale",
      badge: 0,
      match: (p: string) => p.startsWith("/sales/counter-pos"),
    },
    {
      label: "Delivery & COD",
      href: "/sales/remittance",
      icon: "local_shipping",
      badge: readyHandoffCount,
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
      <aside className="fixed inset-y-0 left-0 z-50 w-[68px] hover:w-[260px] bg-[#4C0816] text-[#FFF8F4] flex flex-col justify-between overflow-x-hidden overflow-y-auto border-r border-[#7A3E2D]/40 select-none group transition-all duration-300 ease-in-out p-2 hover:p-3.5 shadow-lg">
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-center group-hover:justify-start gap-2.5 px-1 pt-1 pb-0.5">
            <div className="w-8 h-8 rounded-lg bg-[#280006]/80 border border-[#C9A45C]/40 flex items-center justify-center shrink-0">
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

          <Link
            href="/staff/login"
            className="w-full bg-[#280006]/50 rounded-lg p-1.5 justify-center group-hover:p-2 group-hover:justify-start flex items-center gap-2 ring-1 ring-[#C9A45C]/25 transition-all"
            title={`${activeName} (${activeCode})`}
          >
            <div className="relative shrink-0">
              <div className="w-8 h-8 rounded-full bg-[#4C0816] border-2 border-[#C9A45C] flex items-center justify-center text-[#FFDEA4] font-headline font-bold text-xs">
                {initials}
              </div>
              <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-[#2D6A4F] ring-2 ring-[#280006]"></span>
            </div>
            <div className="flex flex-col min-w-0 flex-1 hidden group-hover:flex">
              <span className="text-xs text-[#FFF8F4] font-bold truncate">{activeName}</span>
              <span className="text-[10px] text-[#EDCDBE] truncate">
                Sales Staff [{activeCode}]
              </span>
            </div>
          </Link>

          <nav className="flex flex-col gap-1 mt-0.5">
            {navItems.map((item) => {
              const isActive = item.match(pathname);
              const badgeCount = Number((item as { badge?: number }).badge || 0);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={badgeCount > 0 ? `${item.label} (${badgeCount})` : item.label}
                  className={`relative flex items-center justify-center group-hover:justify-between p-2.5 group-hover:px-3 group-hover:py-2 rounded-lg text-xs transition-all ${
                    isActive
                      ? "bg-[#280006] text-[#FFDEA4] font-bold border border-[#C9A45C]/30"
                      : "text-[#EDCDBE] hover:bg-[#280006]/50 hover:text-[#FFF8F4] font-medium"
                  }`}
                >
                  <div className="flex items-center justify-center group-hover:gap-2.5 min-w-0">
                    <span className="relative inline-flex shrink-0">
                      <span
                        className={`material-symbols-outlined text-[18px] shrink-0 ${
                          isActive ? "text-[#FFDEA4]" : "text-[#EDCDBE]"
                        }`}
                      >
                        {item.icon}
                      </span>
                      {badgeCount > 0 && (
                        <span className="group-hover:hidden absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-[#E11D48] text-white text-[9px] font-bold flex items-center justify-center shadow-xs ring-2 ring-[#4C0816]">
                          {badgeCount > 99 ? "99+" : badgeCount}
                        </span>
                      )}
                    </span>
                    <span className="truncate hidden group-hover:inline">{item.label}</span>
                  </div>
                  {badgeCount > 0 && (
                    <span className="hidden group-hover:inline-flex items-center justify-center min-w-[20px] h-[20px] px-1.5 rounded-full bg-[#E11D48] text-white text-[10px] font-bold shadow-xs shrink-0">
                      {badgeCount > 99 ? "99+" : badgeCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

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
            href="/staff/login"
            title="Switch Staff / Log Out"
            className="w-full flex items-center justify-center group-hover:justify-start group-hover:gap-2 p-2 group-hover:px-3 group-hover:py-2 bg-[#280006] hover:bg-[#58111A] text-[#FFDEA4] hover:text-[#FFF8F4] rounded-lg text-xs font-semibold transition-colors border border-[#C9A45C]/30 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[17px] shrink-0">logout</span>
            <span className="truncate hidden group-hover:inline">Switch / Log Out</span>
          </Link>
        </div>
      </aside>

      <div className="pl-[68px] min-h-screen flex flex-col bg-[#FFF8F4]">
        <header className="fixed top-0 left-[68px] right-0 h-14 bg-white/95 backdrop-blur-xl border-b border-[#7A3E2D]/20 z-40 px-6 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2">
            <span className="text-sm sm:text-base text-[#280006] font-bold tracking-tight">
              Sales Portal • {activeStation}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/sales/counter-pos"
              className="h-8 px-3.5 rounded-full bg-[#4C0816] text-white font-bold text-xs shadow-xs hover:bg-[#5C0D1B] transition-all flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[15px]">add</span>
              <span>New Counter Order</span>
            </Link>
            <Link
              href="/staff/login"
              className="flex items-center gap-2 pl-3 border-l border-[#DAC1C1]/60"
            >
              <div className="flex flex-col text-right">
                <span className="font-bold text-[#280006] text-xs leading-none">{activeName}</span>
                <span className="text-[#71594D] text-[10px] mt-0.5 font-mono">{activeCode}</span>
              </div>
              <div className="w-7 h-7 rounded-full bg-[#280006] text-[#FFDEA4] flex items-center justify-center text-xs font-bold">
                {initials}
              </div>
            </Link>
          </div>
        </header>

        <div className="pt-14 flex-1 flex flex-col bg-[#FFF8F4]">{children}</div>
      </div>
    </div>
  );
};
