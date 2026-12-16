"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import { getStaffAuthHeaders } from "@/stores/staffAuthStore";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";

interface TrajectoryPoint {
  label: string;
  revenue: number;
  revenueVnd: number;
  orders: number;
}

interface CategoryMixItem {
  name: string;
  percent: number;
  revenue: number;
  orders: number;
  color: string;
}

interface RecentEventItem {
  id: string;
  actor: string;
  action: string;
  details: string;
  time: string;
  severity: string;
  category: string;
}

interface DashboardPayload {
  net_revenue: number;
  settled_count: number;
  aov: number;
  total_orders: number;
  cakes_baked: number;
  pending_approval: number;
  custom_orders_count: number;
  catalog_orders_count: number;
  active_staff_total: number;
  staff_breakdown: {
    ADMIN?: number;
    SALES?: number;
    KITCHEN?: number;
    DECORATOR?: number;
  };
  capacity_today: {
    target_date: string;
    timezone: string;
    max_capacity: number;
    current_active_orders: number;
    remaining_slots: number;
    is_available: boolean;
    is_closed: boolean;
    emergency_pause: boolean;
    message: string;
  };
  trajectory: {
    "7D": TrajectoryPoint[];
    "30D": TrajectoryPoint[];
  };
  category_mix: CategoryMixItem[];
  recent_events: RecentEventItem[];
}

export default function AdminDashboardView() {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [activePeriod, setActivePeriod] = useState<"7D" | "30D">("7D");
  const [isMounted, setIsMounted] = useState(false);
  const [isTogglingPause, setIsTogglingPause] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/admin/dashboard`, {
        cache: "no-store",
        headers: getStaffAuthHeaders(),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.status === 1 && json.data) {
        setData(json.data);
        setErrorMsg(null);
      } else {
        setErrorMsg(json?.detail || json?.message || "Failed to load executive dashboard metrics.");
      }
    } catch {
      setErrorMsg("Network error loading dashboard metrics.");
    }
  }, []);

  useEffect(() => {
    setIsMounted(true);
    fetchDashboard();
    const timer = setInterval(fetchDashboard, 10000);
    const onRefresh = () => fetchDashboard();
    window.addEventListener("focus", onRefresh);
    window.addEventListener("admin-refresh", onRefresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", onRefresh);
      window.removeEventListener("admin-refresh", onRefresh);
    };
  }, [fetchDashboard]);

  const handleToggleEmergencyPause = async () => {
    if (!data || isTogglingPause) return;
    setIsTogglingPause(true);
    const nextPause = !data.capacity_today.emergency_pause;
    try {
      const res = await fetch(`${API_BASE}/admin/capacity/emergency-pause`, {
        method: "PUT",
        headers: getStaffAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          emergency_pause: nextPause,
          paused: nextPause,
          reason: nextPause
            ? "Emergency pause triggered from Executive Dashboard"
            : "Online intake resumed from Executive Dashboard",
        }),
      });
      if (res.ok) {
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("admin-refresh"));
        }
        await fetchDashboard();
      } else {
        const json = await res.json().catch(() => ({}));
        setErrorMsg(json?.detail || json?.message || "Failed to update Emergency Store Pause.");
      }
    } catch {
      setErrorMsg("Network error toggling Emergency Store Pause.");
    }
    setIsTogglingPause(false);
  };

  const isEmergencyPaused = data?.capacity_today?.emergency_pause ?? false;
  const maxCap = data?.capacity_today?.max_capacity ?? 15;
  const activeOrdersToday = data?.capacity_today?.current_active_orders ?? 0;
  const remainingToday = data?.capacity_today?.remaining_slots ?? 15;
  const targetDate = data?.capacity_today?.target_date ?? "";

  const chartPoints = data?.trajectory?.[activePeriod] ?? [];
  const categoryMix = data?.category_mix ?? [];
  const recentEvents = data?.recent_events ?? [];

  const getSeverityBadge = (sev: string) => {
    if (sev === "SUCCESS") return "bg-[#D8F3DC] text-[#2D6A4F]";
    if (sev === "WARNING") return "bg-[#FEF3C7] text-[#92400E]";
    if (sev === "CRITICAL") return "bg-[#FFDAD6] text-[#BA1A1A]";
    return "bg-[#F3EDE9] text-[#4C0816]";
  };

  return (
    <div className="w-full flex flex-col gap-4 font-sans">
      {errorMsg && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-900 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px] text-red-700">error</span>
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-red-700 hover:text-red-950 font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
        <div className="lg:col-span-6 bg-white rounded-xl p-4 shadow-xs border border-[#7A3E2D]/20 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#4C0816]/10 text-[#4C0816] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]">oven_gen</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-[#280006]">
                  Today&apos;s Production Slot Counter ({targetDate || "UTC+7"})
                </span>
                <span className="px-2 py-0.5 rounded-md bg-[#F3EDE9] text-[#4C0816] font-mono text-[11px] font-bold">
                  {activeOrdersToday} / {maxCap} Booked
                </span>
              </div>
              <p className="text-xs text-[#71594D] mt-0.5">
                {remainingToday} slots remaining today • {data?.pending_approval ?? 0} orders awaiting Sales review
              </p>
            </div>
          </div>
          <Link
            href="/admin/capacity"
            className="text-xs font-bold text-[#4C0816] hover:underline shrink-0"
          >
            Manage Slots →
          </Link>
        </div>

        <div
          className={`lg:col-span-6 rounded-xl p-4 flex items-center justify-between gap-3 shadow-xs transition-colors ${
            isEmergencyPaused
              ? "bg-[#FFDAD6] border border-[#BA1A1A]/40"
              : "bg-[#FFF0ED] border border-[#7A3E2D]/20"
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                isEmergencyPaused ? "bg-[#BA1A1A] text-white" : "bg-[#BA1A1A]/10 text-[#BA1A1A]"
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">warning</span>
            </div>
            <div>
              <span className="font-bold text-sm text-[#410002] block leading-tight">
                Storefront Intake Control
              </span>
              <span className="text-xs text-[#93000A] block mt-0.5">
                {isEmergencyPaused
                  ? "New online orders are currently paused."
                  : "Accepting online orders in real time (UTC+7)."}
              </span>
            </div>
          </div>

          <button
            onClick={handleToggleEmergencyPause}
            disabled={isTogglingPause}
            className={`shrink-0 px-3.5 py-2 rounded-lg text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer ${
              isEmergencyPaused
                ? "bg-[#2D6A4F] hover:bg-[#1f4a37] text-white"
                : "bg-[#4C0816] hover:bg-[#280006] text-white"
            }`}
            type="button"
          >
            <span className="material-symbols-outlined text-[15px]">
              {isEmergencyPaused ? "play_arrow" : "pause"}
            </span>
            <span>{isEmergencyPaused ? "Resume Orders" : "Emergency Pause"}</span>
          </button>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-xl p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-[#71594D] uppercase tracking-wider font-bold">
              Settled Net Revenue
            </span>
            <span className="material-symbols-outlined text-[18px] text-[#4C0816]">payments</span>
          </div>
          <div>
            <div className="text-xl font-bold font-mono text-[#280006] tabular-nums">
              {Math.round(data?.net_revenue ?? 0).toLocaleString("vi-VN")} VND
            </div>
            <p className="text-[11px] text-[#71594D] mt-1">
              {data?.settled_count ?? 0} paid &amp; settled orders in PostgreSQL
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 shadow-xs border border-[#C9A45C] flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-[#71594D] uppercase tracking-wider font-bold">
              Average Order Value (AOV)
            </span>
            <span className="material-symbols-outlined text-[18px] text-[#4C0816]">analytics</span>
          </div>
          <div>
            <div className="text-xl font-bold font-mono text-[#4C0816] tabular-nums">
              {Math.round(data?.aov ?? 0).toLocaleString("vi-VN")} VND
            </div>
            <p className="text-[11px] text-[#71594D] mt-1">
              Calculated across {data?.settled_count ?? 0} settled orders
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-[#71594D] uppercase tracking-wider font-bold">
              Cakes Baked &amp; Fulfilled
            </span>
            <span className="material-symbols-outlined text-[18px] text-[#4C0816]">cake</span>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold text-[#280006] tabular-nums">
                {data?.cakes_baked ?? 0} cakes
              </span>
              <span className="text-[11px] font-semibold text-[#2D6A4F]">
                / {data?.total_orders ?? 0} orders
              </span>
            </div>
            <p className="text-[11px] text-[#71594D] mt-1">
              {data?.custom_orders_count ?? 0} Custom Studio • {data?.catalog_orders_count ?? 0} Catalog Orders
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-[#71594D] uppercase tracking-wider font-bold">
              Active Staff Roster
            </span>
            <span className="material-symbols-outlined text-[18px] text-[#4C0816]">group</span>
          </div>
          <div>
            <div className="text-xl font-bold text-[#280006]">
              {data?.active_staff_total ?? 0} Active Accounts
            </div>
            <p className="text-[11px] text-[#71594D] mt-1">
              {data?.staff_breakdown?.ADMIN ?? 0} Admin • {data?.staff_breakdown?.SALES ?? 0} Sales [NV-BH] • {data?.staff_breakdown?.KITCHEN ?? 0} Kitchen [NV-BEP] • {data?.staff_breakdown?.DECORATOR ?? 0} Decor [NV-DECOR]
            </p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-8 bg-white rounded-xl p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-col justify-between gap-4 min-w-0">
          <div className="flex items-center justify-between gap-3 pb-2 border-b border-[#7A3E2D]/10">
            <div>
              <h2 className="font-headline text-base sm:text-lg text-[#280006] font-bold">
                Settled Revenue Trajectory
              </h2>
            </div>

            <div className="inline-flex p-0.5 bg-[#F3EDE9] rounded-lg shrink-0">
              <button
                onClick={() => setActivePeriod("7D")}
                className={`px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                  activePeriod === "7D"
                    ? "bg-[#4C0816] text-[#FFF8F4]"
                    : "text-[#71594D] hover:text-[#280006]"
                }`}
                type="button"
              >
                Last 7 Days
              </button>
              <button
                onClick={() => setActivePeriod("30D")}
                className={`px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                  activePeriod === "30D"
                    ? "bg-[#4C0816] text-[#FFF8F4]"
                    : "text-[#71594D] hover:text-[#280006]"
                }`}
                type="button"
              >
                4-Week Window
              </button>
            </div>
          </div>

          <div className="w-full h-56">
            {isMounted && chartPoints.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartPoints} margin={{ top: 10, right: 16, left: 4, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4C0816" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#4C0816" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EEE7E3" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: "#71594D", fontSize: 11 }}
                    axisLine={{ stroke: "#EEE7E3" }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: "#877273", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(val) => `${(val / 1000000).toFixed(1)}M`}
                  />
                  <RechartsTooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const pt = payload[0].payload as TrajectoryPoint;
                        return (
                          <div className="bg-[#280006] text-white p-2.5 rounded-lg shadow-lg border border-[#C9A45C]/40 text-xs">
                            <div className="font-bold text-[#FFDEA4] mb-1">{pt.label}</div>
                            <div className="font-mono font-bold">
                              {Math.round(pt.revenueVnd).toLocaleString("vi-VN")} VND
                            </div>
                            <div className="text-[11px] text-[#EDCDBE]">{pt.orders} settled orders</div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenueVnd"
                    stroke="#4C0816"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#revenueGrad)"
                    activeDot={{ r: 5, fill: "#4C0816", stroke: "#FFF", strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full bg-[#F3EDE9]/40 rounded-lg flex items-center justify-center text-xs text-[#71594D]">
                Loading revenue data...
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-xl p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between pb-2 border-b border-[#7A3E2D]/10">
            <h2 className="font-headline text-base sm:text-lg text-[#280006] font-bold">
              Order Mix Breakdown
            </h2>
            <span className="text-[11px] font-bold text-[#71594D]">
              {data?.total_orders ?? 0} Orders
            </span>
          </div>

          <div className="relative flex items-center justify-center h-40 w-full">
            {isMounted && categoryMix.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryMix}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={68}
                    paddingAngle={3}
                    dataKey="percent"
                  >
                    {categoryMix.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} stroke="#FFF8F4" strokeWidth={2} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            ) : null}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
              <span className="font-headline text-xl font-bold text-[#280006] leading-none">
                {data?.total_orders ?? 0}
              </span>
              <span className="text-[10px] text-[#71594D] font-semibold mt-0.5">Orders</span>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            {categoryMix.map((cat) => (
              <div
                key={cat.name}
                className="flex items-center justify-between p-2 rounded-lg bg-[#FFF8F4] border border-[#7A3E2D]/15"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: cat.color }}
                  ></span>
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-[#1D1B19] block truncate">
                      {cat.name}
                    </span>
                    <span className="text-[10px] text-[#71594D]">
                      {cat.orders} orders • {Math.round(cat.revenue).toLocaleString("vi-VN")} VND
                    </span>
                  </div>
                </div>
                <span className="font-mono font-bold text-[#4C0816] text-xs px-2 py-0.5 bg-white rounded border border-[#7A3E2D]/15">
                  {cat.percent}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white rounded-xl p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-col gap-3">
        <div className="flex items-center justify-between pb-2 border-b border-[#7A3E2D]/10">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-[#4C0816]">receipt_long</span>
            <h2 className="font-headline text-base sm:text-lg text-[#280006] font-bold">
              Recent Operational Activity
            </h2>
          </div>
          <Link
            href="/admin/audit"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#4C0816] hover:underline"
          >
            <span>Full Audit Log</span>
            <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
          </Link>
        </div>

        <div className="w-full overflow-x-auto rounded-lg border border-[#7A3E2D]/15">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="bg-[#F3EDE9] text-[#7A3E2D] text-[10px] font-bold uppercase tracking-wider h-9 border-b border-[#7A3E2D]/20">
                <th className="py-2 px-3 whitespace-nowrap">Time</th>
                <th className="py-2 px-3">Actor</th>
                <th className="py-2 px-3">Action</th>
                <th className="py-2 px-3">Details</th>
                <th className="py-2 px-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#7A3E2D]/10 text-xs text-[#1D1B19]">
              {recentEvents.map((evt) => (
                <tr key={evt.id} className="hover:bg-[#FFF8F4] transition-colors">
                  <td className="py-2 px-3 font-mono text-[#71594D] whitespace-nowrap text-[11px]">
                    {evt.time}
                  </td>
                  <td className="py-2 px-3 font-bold text-[#280006] whitespace-nowrap">
                    {evt.actor}
                  </td>
                  <td className="py-2 px-3 font-semibold text-[#4C0816]">{evt.action}</td>
                  <td className="py-2 px-3 text-[#71594D] max-w-md truncate">{evt.details}</td>
                  <td className="py-2 px-3 text-center whitespace-nowrap">
                    <span
                      className={`${getSeverityBadge(
                        evt.severity
                      )} text-[10px] font-bold px-2 py-0.5 rounded-full`}
                    >
                      {evt.severity}
                    </span>
                  </td>
                </tr>
              ))}
              {recentEvents.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-xs text-[#71594D]">
                    No recent operational events recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
