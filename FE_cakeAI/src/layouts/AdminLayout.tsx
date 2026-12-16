"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AdminSidebar, AdminHeader } from "@/components/Common";
import {
  useStaffAuthStore,
  getStaffAuthToken,
  getStaffHomeByRole,
  verifyStaffSessionWithServer,
} from "@/stores/staffAuthStore";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const staff = useStaffAuthStore((s) => s.currentStaff);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let active = true;
    const token = getStaffAuthToken();
    const role = (staff?.role || localStorage.getItem("staff_role") || "").toUpperCase();
    if (!token || !role) {
      setAuthorized(false);
      router.replace("/staff/login");
      return;
    }
    if (role !== "ADMIN") {
      setAuthorized(false);
      router.replace(
        `/staff/login?requiredRole=ADMIN&next=${encodeURIComponent(pathname || "/admin/dashboard")}`
      );
      return;
    }
    verifyStaffSessionWithServer("ADMIN").then((valid) => {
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

  if (!authorized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF8F4] text-[#4C0816] text-xs font-bold">
        Verifying Admin Workstation Authorization...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#FFF8F4] text-[#1D1B19] text-[14px]">
      <AdminSidebar />
      <div className="flex-1 ml-[60px] flex flex-col min-h-screen min-w-0 bg-[#FFF8F4]">
        <AdminHeader />
        <main
          style={{ zoom: 0.9 }}
          className="admin-viewport flex-1 w-full p-3.5 sm:p-4.5 lg:p-5 flex flex-col gap-3.5 text-[14px] leading-relaxed"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
