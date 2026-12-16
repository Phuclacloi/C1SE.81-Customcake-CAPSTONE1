"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { StationHeader } from "@/components/Common";
import {
  useStaffAuthStore,
  getStaffAuthToken,
  getStaffHomeByRole,
  verifyStaffSessionWithServer,
} from "@/stores/staffAuthStore";

export default function KitchenLayout({ children }: { children: React.ReactNode }) {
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
    if (role !== "KITCHEN_STAFF" && role !== "KITCHEN") {
      setAuthorized(false);
      router.replace(
        `/staff/login?requiredRole=KITCHEN_STAFF&next=${encodeURIComponent(pathname || "/kitchen/board")}`
      );
      return;
    }
    verifyStaffSessionWithServer("KITCHEN_STAFF").then((valid) => {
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
        Verifying Kitchen Workstation Authorization...
      </div>
    );
  }

  return (
    <div className="h-[100dvh] max-h-[100dvh] w-full flex flex-col bg-[#FFF8F4] text-[#1D1B19] overflow-hidden">
      <StationHeader
        stationIcon="🔥"
        stationTitle="Kitchen Task Board"
        stationSubtitle="Station BEP-01 • Sponge Baking & Oven Deck Coordination"
        roleBadgeText="STAFF-KITCHEN • Head Baker"
        roleShortCode="🍳"
        exitHref="/home"
      />

      <main className="flex-1 w-full p-2 sm:p-2.5 flex flex-col min-h-0 overflow-hidden">
        {children}
      </main>
    </div>
  );
}
