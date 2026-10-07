"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ReferenceLine,
  PieChart,
  Pie,
  Cell,
} from "recharts";

interface AuditEvent {
  id: string;
  timestamp: string;
  operator: string;
  role: string;
  initials: string;
  avatarBg: string;
  avatarColor: string;
  action: string;
  targetOrder: string;
  targetDetail?: string;
  financialImpact: string;
  financialDetail?: string;
  impactColor?: string;
  status: string;
  statusBg: string;
  statusColor: string;
}

export default function AdminDashboardView() {
  // 1. Emergency Pause State with Smooth Interactive Feedback
  const [isEmergencyPaused, setIsEmergencyPaused] = useState(false);
  const [activePeriod, setActivePeriod] = useState<"week" | "month" | "quarter">("week");
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const chartDatasets = {
    week: [
      { name: "Mon 25", revenue: 7500000, target: 10000000, cakes: 10, label: "Mon 25 Oct" },
      { name: "Tue 26", revenue: 9000000, target: 10000000, cakes: 12, label: "Tue 26 Oct" },
      { name: "Wed 27", revenue: 10500000, target: 10000000, cakes: 14, label: "Wed 27 Oct" },
      { name: "Thu 28", revenue: 11200000, target: 10000000, cakes: 15, label: "Thu 28 Oct" },
      { name: "Fri 29", revenue: 12500000, target: 10000000, cakes: 16, label: "Fri 29 Oct" },
      { name: "Sat 30", revenue: 14000000, target: 10000000, cakes: 17, label: "Sat 30 Oct" },
      { name: "Sun 01", revenue: 14250000, target: 10000000, cakes: 18, label: "Today (Sun 01 Oct)" },
    ],
    month: [
      { name: "Week 1", revenue: 19500000, target: 20000000, cakes: 32, label: "Oct 01 - Oct 07" },
      { name: "Week 2", revenue: 22000000, target: 20000000, cakes: 36, label: "Oct 08 - Oct 14" },
      { name: "Week 3", revenue: 21800000, target: 20000000, cakes: 37, label: "Oct 15 - Oct 21" },
      { name: "Week 4", revenue: 23200000, target: 20000000, cakes: 43, label: "Oct 22 - Oct 28" },
    ],
    quarter: [
      { name: "August", revenue: 72000000, target: 80000000, cakes: 120, label: "Aug 2026" },
      { name: "September", revenue: 76000000, target: 80000000, cakes: 130, label: "Sep 2026" },
      { name: "October", revenue: 86500000, target: 80000000, cakes: 148, label: "Oct 2026 (MTD)" },
    ],
  };

  const donutData = [
    { name: "Strawberry Chiffon Cloud", value: 42, count: 62, revenue: "36.3M VND", color: "#4C0816" },
    { name: "Belgian Chocolate Ganache", value: 35, count: 52, revenue: "30.2M VND", color: "#8B3D14" },
    { name: "Korean Vintage Floral", value: 23, count: 34, revenue: "20.0M VND", color: "#C9A45C" },
  ];

  const handleToggleEmergencyPause = () => {
    setIsEmergencyPaused((prev) => !prev);
  };

  // Recent Critical Activity Ledger (Real operational events)
  const recentEvents: AuditEvent[] = [
    {
      id: "EVT-01",
      timestamp: "14:22 Today",
      operator: "Nguyen Huu Phuc",
      role: "Sales",
      initials: "NP",
      avatarBg: "bg-[#EDCDBE]",
      avatarColor: "text-[#4C0816]",
      action: "Approved Custom Order",
      targetOrder: "#CC-2609-881",
      targetDetail: "2-Tier Birthday",
      financialImpact: "+358,000 VND",
      financialDetail: "(+500k Cash)",
      impactColor: "text-[#4C0816]",
      status: "In Oven",
      statusBg: "bg-[#D8F3DC]",
      statusColor: "text-[#2D6A4F]",
    },
    {
      id: "EVT-02",
      timestamp: "13:45 Today",
      operator: "Le Thi Lan Anh",
      role: "Decor",
      initials: "LL",
      avatarBg: "bg-[#EDCDBE]",
      avatarColor: "text-[#4C0816]",
      action: "Uploaded 2 QA Photos",
      targetOrder: "#CC-2609-879",
      targetDetail: "Vanilla Chiffon",
      financialImpact: "Completed QA",
      impactColor: "text-[#71594D]",
      status: "Ready Dispatch",
      statusBg: "bg-[#D8F3DC]",
      statusColor: "text-[#2D6A4F]",
    },
    {
      id: "EVT-03",
      timestamp: "10:15 Today",
      operator: "VietQR SePay",
      role: "Automated",
      initials: "SY",
      avatarBg: "bg-[#4C0816]/10",
      avatarColor: "text-[#4C0816]",
      action: "Webhook Payment",
      targetOrder: "#CC-2609-881",
      targetDetail: "Online Invoice",
      financialImpact: "858,000 VND",
      financialDetail: "Matched",
      impactColor: "text-[#2D6A4F]",
      status: "Reconciled",
      statusBg: "bg-[#D8F3DC]",
      statusColor: "text-[#2D6A4F]",
    },
    {
      id: "EVT-04",
      timestamp: "Yesterday",
      operator: "Admin",
      role: "Executive",
      initials: "AD",
      avatarBg: "bg-[#FFDEA4]",
      avatarColor: "text-[#312100]",
      action: "Adjusted Baking Capacity",
      targetOrder: "03/10/2026",
      targetDetail: "Weekend Shift",
      financialImpact: "+5 cakes",
      financialDetail: "Capacity",
      impactColor: "text-[#B45309]",
      status: "Applied",
      statusBg: "bg-[#FEF3C7]",
      statusColor: "text-[#92400E]",
    },
  ];

  return (
    <div className="w-full flex flex-col gap-6 font-sans animate-fade-in">
      {/* =========================================================================
          1. TOP EXECUTIVE CONTROL STRIP (Operational Status & Emergency Intake)
         ========================================================================= */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left Status Card: Deck Oven & Kitchen Utilization */}
        <div className="lg:col-span-6 bg-white rounded-2xl p-5 shadow-xs border border-[#7A3E2D]/20 flex flex-col justify-center gap-2.5 transition-all">
          <div className="flex items-center gap-3 flex-wrap">
            {isEmergencyPaused ? (
              <span className="bg-[#FFDAD6] text-[#BA1A1A] px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap shadow-xs animate-pulse">
                <span className="w-2.5 h-2.5 rounded-full bg-[#BA1A1A]"></span>
                Emergency Intake Paused • Online Store Inflow Suspended
              </span>
            ) : (
              <span className="bg-[#D8F3DC] text-[#2D6A4F] px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap shadow-xs">
                <span className="w-2.5 h-2.5 rounded-full bg-[#2D6A4F] animate-pulse"></span>
                Bakery Open for Orders (Normal Load)
              </span>
            )}

            <span className="bg-[#F3EDE9] text-[#71594D] px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap">
              {isEmergencyPaused ? "Slot Intake: Halted" : "Slot Utilization: 90%"}
            </span>
          </div>

          <p className="text-xs text-[#71594D] flex items-center gap-2 leading-relaxed">
            <span className="material-symbols-outlined text-[18px] text-[#4C0816]">local_fire_department</span>
            <span>
              All 4 kitchen deck ovens active • Kitchen staff capacity 18/20 cakes booked for today
            </span>
          </p>
        </div>

        {/* Right Emergency Controls: Instant Online Intake Throttling */}
        <div
          className={`lg:col-span-6 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs transition-colors duration-300 ${
            isEmergencyPaused ? "bg-[#FFDAD6] border border-[#BA1A1A]/40" : "bg-[#FFF0ED] border border-[#7A3E2D]/20"
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                isEmergencyPaused ? "bg-[#BA1A1A] text-white" : "bg-[#BA1A1A]/10 text-[#BA1A1A]"
              }`}
            >
              <span className="material-symbols-outlined text-[22px]">warning</span>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-bold text-sm text-[#410002] leading-tight">
                Emergency Store Intake Control
              </span>
              <span className="text-xs text-[#93000A] leading-tight mt-0.5">
                {isEmergencyPaused
                  ? "Store currently NOT accepting new orders. Kitchen is clearing backlog."
                  : "Temporarily pause new web orders if kitchen gets overloaded."}
              </span>
            </div>
          </div>

          <button
            onClick={handleToggleEmergencyPause}
            className={`w-full sm:w-auto shrink-0 px-4 py-2 rounded-full text-xs font-bold shadow-md transition-all duration-300 flex items-center justify-center gap-1.5 whitespace-nowrap active:scale-95 ${
              isEmergencyPaused
                ? "bg-[#2D6A4F] hover:bg-[#1f4a37] text-white ring-2 ring-[#2D6A4F]/30"
                : "bg-[#4C0816] hover:bg-[#280006] text-white"
            }`}
            type="button"
          >
            <span className="material-symbols-outlined text-[16px]">
              {isEmergencyPaused ? "play_arrow" : "pause"}
            </span>
            <span>
              {isEmergencyPaused ? "Resume Online Orders" : "Emergency Pause"}
            </span>
          </button>
        </div>
      </section>

      {/* =========================================================================
          2. TOP 4 KPI METRIC CARDS (Financial & Operational Vitals)
         ========================================================================= */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Net Cake Revenue */}
        <div className="bg-white rounded-2xl p-6 shadow-xs border border-[#7A3E2D]/20 flex flex-col justify-between gap-3 relative overflow-hidden group hover:shadow-md transition-all">
          <div className="absolute -right-4 -bottom-4 w-28 h-28 rounded-full bg-[#4C0816]/5 pointer-events-none"></div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-[#71594D] uppercase tracking-wider font-bold">
              Net Bakery Cake Revenue (Month)
            </span>
            <div className="w-8 h-8 rounded-lg bg-[#F3EDE9] flex items-center justify-center text-[#4C0816] shrink-0 font-bold">
              <span className="material-symbols-outlined text-[20px]">payments</span>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="text-2xl sm:text-[26px] font-bold font-mono text-[#280006] tabular-nums tracking-tight">
                86,500,000 VND
              </span>
              <span className="bg-[#D8F3DC] text-[#2D6A4F] text-xs font-bold px-2 py-0.5 rounded-md whitespace-nowrap inline-flex items-center gap-1">
                <span>↑</span> +14.8% vs last month
              </span>
            </div>
            <p className="text-xs text-[#71594D] mt-1 leading-relaxed">
              Direct cake sales, size upgrades &amp; in-stock accessories (100% bakery operating revenue).
            </p>
          </div>
        </div>

        {/* Card 2: Cash Gift Money (100% Passthrough Escrow) */}
        <div className="bg-white rounded-2xl p-6 shadow-xs border-2 border-[#C9A45C] flex flex-col justify-between gap-3 relative overflow-hidden group hover:shadow-md transition-all">
          <div className="absolute -right-4 -bottom-4 w-28 h-28 rounded-full bg-[#FEF3C7]/40 pointer-events-none"></div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-col">
              <span className="text-xs text-[#71594D] uppercase tracking-wider font-bold">
                Cash-in-Cake Gift Money Handled
              </span>
              <div>
                <span className="bg-[#FEF3C7] text-[#92400E] text-[11px] font-bold px-2.5 py-0.5 rounded-md inline-flex items-center gap-1 whitespace-nowrap mt-1 border border-[#FDE68A]">
                  <span className="material-symbols-outlined text-[13px]">lock</span> Passthrough Escrow Money
                </span>
              </div>
            </div>
            <div className="w-8 h-8 rounded-lg bg-[#FEF3C7] flex items-center justify-center text-[#B45309] shrink-0 font-bold">
              <span className="material-symbols-outlined text-[20px]">featured_seasonal_and_gifts</span>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-2xl sm:text-[26px] font-bold font-mono text-[#B45309] tabular-nums tracking-tight">
              12,000,000 VND
            </span>
            <p className="text-xs text-[#71594D] mt-1 leading-relaxed">
              100% Passthrough customer cash rolled in cakes. Strictly separated from bakery income and untaxed.
            </p>
          </div>
        </div>

        {/* Card 3: Cakes Baked This Month */}
        <div className="bg-white rounded-2xl p-6 shadow-xs border border-[#7A3E2D]/20 flex flex-col justify-between gap-3 relative overflow-hidden group hover:shadow-md transition-all">
          <div className="absolute -right-4 -bottom-4 w-28 h-28 rounded-full bg-[#EDCDBE]/30 pointer-events-none"></div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-[#71594D] uppercase tracking-wider font-bold">
              Cakes Baked This Month
            </span>
            <div className="w-8 h-8 rounded-lg bg-[#F3EDE9] flex items-center justify-center text-[#4C0816] shrink-0 font-bold">
              <span className="material-symbols-outlined text-[20px]">cake</span>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="text-2xl sm:text-[26px] font-bold text-[#280006] tabular-nums">
                148 cakes
              </span>
              <span className="bg-[#D8F3DC] text-[#2D6A4F] text-xs font-bold px-2 py-0.5 rounded-md whitespace-nowrap">
                98.6% On-Time
              </span>
            </div>
            <p className="text-xs text-[#71594D] mt-1 leading-relaxed">
              112 Bespoke 2D Designs • 36 Catalog Direct Orders • 98.6% On-time dispatch rate.
            </p>
          </div>
        </div>

        {/* Card 4: Active Staff on Duty Today */}
        <div className="bg-white rounded-2xl p-6 shadow-xs border border-[#7A3E2D]/20 flex flex-col justify-between gap-3 relative overflow-hidden group hover:shadow-md transition-all">
          <div className="absolute -right-4 -bottom-4 w-28 h-28 rounded-full bg-[#4C0816]/5 pointer-events-none"></div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-col">
              <span className="text-xs text-[#71594D] uppercase tracking-wider font-bold">
                Active Staff on Duty Today
              </span>
              <span className="text-[11px] text-[#71594D] font-medium">
                Pastry Kitchen Bay 1 &amp; Bay 2 Active
              </span>
            </div>
            <div className="w-8 h-8 rounded-lg bg-[#F3EDE9] flex items-center justify-center text-[#4C0816] shrink-0 font-bold">
              <span className="material-symbols-outlined text-[20px]">group</span>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-2xl sm:text-[26px] font-bold text-[#280006]">
              6 Team Members
            </span>
            <p className="text-xs text-[#71594D] mt-1 leading-relaxed">
              2 Sales Staff [NV-BH] • 2 Bakers [NV-BEP] • 2 Decorators [NV-DECOR].
            </p>
          </div>
        </div>
      </section>

      {/* =========================================================================
          3. TWO-COLUMN ANALYTICS (Weekly Revenue Trajectory & Product Mix)
         ========================================================================= */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Panel: Weekly Revenue Trajectory (approx 67% width) */}
        <div className="lg:col-span-8 bg-white rounded-2xl p-6 shadow-xs border border-[#7A3E2D]/20 flex flex-col justify-between gap-6 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#7A3E2D]/10">
            <div className="flex flex-col">
              <span className="text-xs font-bold text-[#71594D] uppercase tracking-wider font-sans">
                Financial Performance
              </span>
              <h2 className="font-headline text-xl sm:text-2xl text-[#280006] font-bold">
                Weekly Cake Sales Revenue &amp; Trajectory (October 2026)
              </h2>
            </div>

            {/* Period Filter Toggle Pills */}
            <div className="inline-flex p-1 bg-[#F3EDE9] rounded-full self-start sm:self-auto shrink-0 shadow-inner">
              <button
                onClick={() => setActivePeriod("week")}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-300 ${
                  activePeriod === "week"
                    ? "bg-[#4C0816] text-[#FFF8F4] shadow-xs"
                    : "text-[#71594D] hover:text-[#280006]"
                }`}
                type="button"
              >
                This Week
              </button>
              <button
                onClick={() => setActivePeriod("month")}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-300 ${
                  activePeriod === "month"
                    ? "bg-[#4C0816] text-[#FFF8F4] shadow-xs"
                    : "text-[#71594D] hover:text-[#280006]"
                }`}
                type="button"
              >
                Month to Date
              </button>
              <button
                onClick={() => setActivePeriod("quarter")}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-300 ${
                  activePeriod === "quarter"
                    ? "bg-[#4C0816] text-[#FFF8F4] shadow-xs"
                    : "text-[#71594D] hover:text-[#280006]"
                }`}
                type="button"
              >
                Quarter
              </button>
            </div>
          </div>

          {/* Dynamic Recharts Area Chart */}
          <div className="w-full relative flex flex-col gap-3">
            {/* Legend Reference */}
            <div className="flex items-center gap-6 justify-end text-xs text-[#71594D]">
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-1.5 bg-[#4C0816] rounded-full"></span>
                <span className="font-semibold text-[#1D1B19]">Cake Revenue (Actual)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-0.5 bg-[#B45309] border-b border-dashed border-[#B45309]"></span>
                <span className="font-semibold text-[#B45309]">
                  {activePeriod === "week"
                    ? "Daily Target: 10M VND"
                    : activePeriod === "month"
                    ? "Weekly Target: 20M VND"
                    : "Monthly Target: 80M VND"}
                </span>
              </div>
            </div>

            {/* Recharts Area Container with Smooth Animation */}
            <div className="w-full h-64">
              {isMounted ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={chartDatasets[activePeriod]}
                    margin={{ top: 15, right: 20, left: 10, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4C0816" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#4C0816" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EEE7E3" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: "#71594D", fontSize: 12, fontFamily: "Plus Jakarta Sans" }}
                      axisLine={{ stroke: "#EEE7E3" }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: "#877273", fontSize: 11, fontFamily: "Plus Jakarta Sans" }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(val) => `${(val / 1000000).toFixed(0)}M`}
                    />
                    <ReferenceLine
                      y={
                        activePeriod === "week"
                          ? 10000000
                          : activePeriod === "month"
                          ? 20000000
                          : 80000000
                      }
                      stroke="#B45309"
                      strokeDasharray="4 4"
                      label={{
                        value: "Target",
                        fill: "#B45309",
                        fontSize: 10,
                        fontWeight: 700,
                        position: "right",
                      }}
                    />
                    <RechartsTooltip
                      content={({ active, payload, label }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload;
                          return (
                            <div className="bg-[#280006] text-white p-3 rounded-xl shadow-xl border border-[#C9A45C]/40 text-xs flex flex-col gap-1 min-w-[190px]">
                              <div className="flex items-center justify-between border-b border-white/10 pb-1 mb-1">
                                <span className="font-bold text-[#FFDEA4] uppercase tracking-wider text-[11px]">
                                  {data.label || label}
                                </span>
                                <span className="text-[10px] text-[#EDCDBE] font-medium">{data.cakes} cakes</span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-[#EDCDBE] text-[11px]">Actual Revenue:</span>
                                <span className="font-mono font-bold text-white text-sm tabular-nums">
                                  {data.revenue.toLocaleString("vi-VN")} VND
                                </span>
                              </div>
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="text-[#EDCDBE]">Target:</span>
                                <span className="font-mono font-semibold text-[#FFDEA4] tabular-nums">
                                  {data.target.toLocaleString("vi-VN")} VND
                                </span>
                              </div>
                              <div className="mt-1 pt-1 border-t border-white/10 text-[10px] flex items-center gap-1 font-bold">
                                {data.revenue >= data.target ? (
                                  <span className="text-emerald-400">✓ Exceeded Target (+{((data.revenue - data.target) / 1000).toFixed(0)}k)</span>
                                ) : (
                                  <span className="text-amber-400">⚠ Pace below target</span>
                                )}
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#4C0816"
                      strokeWidth={3}
                      fillOpacity={1}
                      fill="url(#revenueGradient)"
                      activeDot={{ r: 6, fill: "#4C0816", stroke: "#FFF", strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-full bg-[#F3EDE9]/50 rounded-xl animate-pulse flex items-center justify-center text-xs text-[#71594D]">
                  Loading Live Revenue Spline...
                </div>
              )}
            </div>
          </div>

          {/* Bottom Summary Strip of Chart */}
          <div className="bg-[#F3EDE9] rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#71594D]">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-[#4C0816]">monitoring</span>
              <span className="font-bold text-[#1D1B19]">Average Order Value (AOV):</span>
              <span className="font-mono font-bold text-[#4C0816] tabular-nums">385,000 VND</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-[#4C0816]">schedule</span>
              <span className="font-bold text-[#1D1B19]">Peak Ordering Hours:</span>
              <span className="font-semibold text-[#4C0816]">10:00 — 14:00 Daily</span>
            </div>
          </div>
        </div>

        {/* Right Panel: Best-Selling Cake Categories (approx 33% width) */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-6 shadow-xs border border-[#7A3E2D]/20 flex flex-col justify-between gap-6">
          <div className="flex items-center justify-between pb-2 border-b border-[#7A3E2D]/10">
            <div className="flex flex-col">
              <span className="text-xs font-bold text-[#71594D] uppercase tracking-wider font-sans">
                Product Mix
              </span>
              <h2 className="font-headline text-xl text-[#280006] font-bold">
                Best-Selling Cake Categories
              </h2>
            </div>
            <span className="text-xs font-bold text-[#C9A45C]">October MTD</span>
          </div>

          {/* Real Recharts Donut PieChart */}
          <div className="relative flex items-center justify-center my-2 h-48 w-full">
            {isMounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <RechartsTooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-[#280006] text-white p-2.5 rounded-xl shadow-2xl border border-[#C9A45C]/40 text-xs flex flex-col gap-0.5">
                            <span className="font-bold text-[#FFDEA4]">{data.name}</span>
                            <div className="flex items-center justify-between gap-3 text-[11px] text-[#EDCDBE]">
                              <span>Share:</span>
                              <span className="font-bold text-white">{data.value}%</span>
                            </div>
                            <div className="flex items-center justify-between gap-3 text-[11px] text-[#EDCDBE]">
                              <span>Volume:</span>
                              <span className="font-bold text-emerald-300">{data.count} cakes ({data.revenue})</span>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Pie
                    data={donutData}
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={84}
                    paddingAngle={3}
                    dataKey="value"
                    animationDuration={1000}
                  >
                    {donutData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} stroke="#FFF8F4" strokeWidth={2} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full bg-[#F3EDE9]/50 rounded-full animate-pulse flex items-center justify-center text-xs text-[#71594D]">
                Loading...
              </div>
            )}

            {/* Zero-Collision Center Stack */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
              <span className="text-[10px] font-bold text-[#71594D] uppercase tracking-widest leading-none mb-1">
                Total Baked
              </span>
              <span className="font-headline text-3xl font-bold text-[#280006] leading-none">
                148
              </span>
              <span className="text-[10px] text-[#71594D] font-medium leading-none mt-1">
                Cakes Delivered
              </span>
            </div>
          </div>

          {/* Categories Detail Breakdown Cards */}
          <div className="flex flex-col gap-2.5">
            {/* Category 1 */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15 hover:bg-[#F3EDE9] transition-colors">
              <div className="flex items-center gap-3">
                <span className="w-3.5 h-3.5 rounded-full bg-[#4C0816] shrink-0"></span>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-[#1D1B19]">Strawberry Chiffon Cloud</span>
                  <span className="text-[11px] text-[#71594D]">62 cakes • 36.3M VND</span>
                </div>
              </div>
              <span className="font-mono font-bold text-[#4C0816] text-xs bg-white px-2.5 py-1 rounded-md border border-[#7A3E2D]/15 tabular-nums">
                42%
              </span>
            </div>

            {/* Category 2 */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15 hover:bg-[#F3EDE9] transition-colors">
              <div className="flex items-center gap-3">
                <span className="w-3.5 h-3.5 rounded-full bg-[#8B3D14] shrink-0"></span>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-[#1D1B19]">Belgian Chocolate Ganache</span>
                  <span className="text-[11px] text-[#71594D]">52 cakes • 30.2M VND</span>
                </div>
              </div>
              <span className="font-mono font-bold text-[#4C0816] text-xs bg-white px-2.5 py-1 rounded-md border border-[#7A3E2D]/15 tabular-nums">
                35%
              </span>
            </div>

            {/* Category 3 */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15 hover:bg-[#F3EDE9] transition-colors">
              <div className="flex items-center gap-3">
                <span className="w-3.5 h-3.5 rounded-full bg-[#C9A45C] shrink-0"></span>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-[#1D1B19]">Korean Vintage Floral</span>
                  <span className="text-[11px] text-[#71594D]">34 cakes • 20.0M VND</span>
                </div>
              </div>
              <span className="font-mono font-bold text-[#4C0816] text-xs bg-white px-2.5 py-1 rounded-md border border-[#7A3E2D]/15 tabular-nums">
                23%
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          4. RECENT ATELIER CRITICAL OPERATIONS TABLE (Audit Ledger Preview)
         ========================================================================= */}
      <section className="bg-white rounded-2xl p-6 shadow-xs border border-[#7A3E2D]/20 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#7A3E2D]/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#4C0816]/10 flex items-center justify-center text-[#4C0816] shrink-0 font-bold text-lg">
              <span className="material-symbols-outlined text-[20px]">receipt_long</span>
            </div>
            <div>
              <h2 className="font-headline text-lg sm:text-xl text-[#280006] font-bold">
                Recent Atelier Critical Events
              </h2>
              <span className="text-xs text-[#71594D]">
                Live audit ledger of orders, pastry station overrides, and fiscal events
              </span>
            </div>
          </div>

          {/* Direct link to Audit Log without any internal code suffixes */}
          <Link
            href="/admin/audit"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4C0816] hover:text-[#280006] hover:underline transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            <span>View Full Audit Trail</span>
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </Link>
        </div>

        {/* Defensive Responsive Data Table */}
        <div className="w-full overflow-x-auto rounded-xl border border-[#7A3E2D]/15 shadow-inner bg-white">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="bg-[#F3EDE9] text-[#7A3E2D] text-[11px] font-bold uppercase tracking-wider h-10 border-b border-[#7A3E2D]/20">
                <th className="py-2.5 px-3 whitespace-nowrap" scope="col">Time</th>
                <th className="py-2.5 px-3" scope="col">Operator</th>
                <th className="py-2.5 px-3" scope="col">Action</th>
                <th className="py-2.5 px-3" scope="col">Target / Order</th>
                <th className="py-2.5 px-3 text-right" scope="col">Impact</th>
                <th className="py-2.5 px-3 text-center whitespace-nowrap" scope="col">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#7A3E2D]/10 text-xs text-[#1D1B19]">
              {recentEvents.map((evt) => (
                <tr key={evt.id} className="hover:bg-[#FFF8F4] transition-colors h-13">
                  {/* Timestamp */}
                  <td className="py-2.5 px-3 font-mono text-[#71594D] whitespace-nowrap font-medium text-[11px] align-middle">
                    {evt.timestamp}
                  </td>

                  {/* Operator */}
                  <td className="py-2.5 px-3 align-middle">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-6 h-6 rounded-full ${evt.avatarBg} ${evt.avatarColor} flex items-center justify-center font-bold text-[10px] shrink-0 border border-[#7A3E2D]/20`}
                      >
                        {evt.initials}
                      </span>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold text-[#1D1B19] leading-tight text-xs whitespace-nowrap">{evt.operator}</span>
                        <span className="text-[10px] text-[#71594D] leading-none mt-0.5">{evt.role}</span>
                      </div>
                    </div>
                  </td>

                  {/* Action */}
                  <td className="py-2.5 px-3 font-medium text-[#1D1B19] text-xs align-middle">
                    {evt.action}
                  </td>

                  {/* Target Order / Item */}
                  <td className="py-2.5 px-3 text-xs align-middle">
                    <span className="font-mono font-bold text-[#4C0816] block">{evt.targetOrder}</span>
                    {evt.targetDetail && (
                      <span className="text-[#71594D] text-[10px] block leading-tight">
                        {evt.targetDetail}
                      </span>
                    )}
                  </td>

                  {/* Financial Impact */}
                  <td className="py-2.5 px-3 text-right align-middle">
                    <span className={`font-mono font-bold tabular-nums text-xs block ${evt.impactColor || "text-[#1D1B19]"}`}>
                      {evt.financialImpact}
                    </span>
                    {evt.financialDetail && (
                      <span className="text-[#71594D] text-[10px] font-normal block leading-tight">
                        {evt.financialDetail}
                      </span>
                    )}
                  </td>

                  {/* Status Badge */}
                  <td className="py-2.5 px-3 text-center whitespace-nowrap align-middle">
                    <span
                      className={`${evt.statusBg} ${evt.statusColor} text-[10px] font-bold px-2.5 py-0.5 rounded-full inline-block border border-current/20 shadow-2xs`}
                    >
                      {evt.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
