"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useOrderStore } from "@/stores/orderStore";

export const CustomOrderApprovalQueue: React.FC = () => {
  const { orders } = useOrderStore();
  const [activeTab, setActiveTab] = useState<"pending" | "approved" | "clarification" | "rejected">("pending");
  const [searchTerm, setSearchTerm] = useState("");

  const pendingOrders = orders.filter((o) => o.status === "PAID_PENDING_APPROVAL");

  return (
    <main className="w-full min-h-screen bg-[#FFF8F4] p-8 flex flex-col gap-6">
      <div className="flex flex-col w-full">
        {/* Operational Header & Queue Filter Bar */}
        <div className="flex flex-col gap-6 w-full">
          {/* Top Row: Page Title + SLA Metrics */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-3">
                <span className="font-display text-3xl font-bold text-primary-container">
                  Custom Cake Approval Queue
                </span>
                <span className="bg-primary text-tertiary-fixed font-bold text-xs px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                  NV-BH Desk
                </span>
              </div>
              <p className="text-sm text-on-surface-variant max-w-3xl">
                Review generative AI cake concept parameters against chef bakery capacity before approving production tickets within the mandatory 30-minute SLA.
              </p>
            </div>
            <div className="flex items-center gap-3 flex-shrink-0">
              {/* Live SLA Turnaround Badge */}
              <div className="bg-[#D8F3DC] text-[#2D6A4F] text-xs font-bold px-3.5 py-2 rounded-full flex items-center gap-2 shadow-sm whitespace-nowrap">
                <span className="material-symbols-outlined text-[16px] text-[#2D6A4F]" style={{ fontVariationSettings: "'FILL' 1" }}>
                  speed
                </span>
                <span>
                  Avg Turnaround: <strong>14.2m</strong> • SLA &lt; 30m
                </span>
              </div>
              {/* Refresh Button */}
              <button
                className="h-10 px-4 rounded-full bg-surface-container-lowest text-primary-container text-xs font-bold flex items-center gap-2 shadow-sm hover:bg-surface-container transition-all"
                title="Refresh Live Queue"
                type="button"
              >
                <span className="material-symbols-outlined text-[18px]">refresh</span>
                <span>Sync Queue</span>
              </button>
            </div>
          </div>

          {/* Filter & Status Tabs Bar */}
          <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-4 p-4 rounded-2xl bg-surface-container-low shadow-sm">
            {/* Search & Date Filter */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-80">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-secondary text-[20px]">
                  search
                </span>
                <input
                  className="h-11 w-full pl-11 pr-4 rounded-xl bg-surface-container-lowest text-on-surface placeholder:text-secondary text-xs shadow-sm outline-none focus:ring-2 focus:ring-tertiary-fixed-dim"
                  placeholder="Search by Order Code (#CC-...) or phone..."
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="h-11 px-4 rounded-xl bg-surface-container-lowest flex items-center gap-2 text-on-surface-variant text-xs shadow-sm whitespace-nowrap">
                <span className="material-symbols-outlined text-secondary text-[18px]">calendar_today</span>
                <span className="text-on-surface font-semibold">Today, 26 Sep 2024</span>
              </div>
            </div>

            {/* Status Filter Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 xl:pb-0">
              <button
                className={`h-10 px-4 rounded-full text-xs font-bold whitespace-nowrap shadow-sm flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === "pending"
                    ? "bg-[#4C0816] text-[#FFF8F4] ring-1 ring-[#4C0816]"
                    : "bg-white text-[#71594D] border border-[#7A3E2D]/20 hover:bg-[#FFF8F4] hover:text-[#4C0816]"
                }`}
                onClick={() => setActiveTab("pending")}
                type="button"
              >
                <span>Pending Review</span>
                <span className="bg-[#E8C176] text-[#280006] font-bold px-2 py-0.5 rounded-full text-xs">
                  {pendingOrders.length || 3}
                </span>
              </button>
              <button
                className={`h-10 px-4 rounded-full text-xs font-bold whitespace-nowrap shadow-sm transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeTab === "approved"
                    ? "bg-[#4C0816] text-[#FFF8F4] ring-1 ring-[#4C0816]"
                    : "bg-white text-[#71594D] border border-[#7A3E2D]/20 hover:bg-[#FFF8F4] hover:text-[#4C0816]"
                }`}
                onClick={() => setActiveTab("approved")}
                type="button"
              >
                <span>Approved Today</span>
                <span className="text-xs font-semibold">12</span>
              </button>
              <button
                className={`h-10 px-4 rounded-full text-xs font-bold whitespace-nowrap shadow-sm flex items-center gap-1.5 cursor-pointer ${
                  activeTab === "clarification"
                    ? "bg-[#B45309] text-white ring-1 ring-[#B45309]"
                    : "bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A] hover:bg-[#fde8a0]"
                }`}
                onClick={() => setActiveTab("clarification")}
                type="button"
              >
                <span className="material-symbols-outlined text-[16px]">help_center</span>
                <span>Clarification Needed</span>
                <span className="bg-[#B45309] text-white font-bold px-2 py-0.5 rounded-full text-[10px]">1</span>
              </button>
              <button
                className={`h-10 px-4 rounded-full text-xs font-bold whitespace-nowrap shadow-sm transition-all cursor-pointer ${
                  activeTab === "rejected"
                    ? "bg-[#4C0816] text-[#FFF8F4] ring-1 ring-[#4C0816]"
                    : "bg-white text-[#71594D] border border-[#7A3E2D]/20 hover:bg-[#FFF8F4] hover:text-[#4C0816]"
                }`}
                onClick={() => setActiveTab("rejected")}
                type="button"
              >
                <span>Rejected &amp; Refunded (0)</span>
              </button>
            </div>
          </div>
        </div>

        {/* Actionable Order Data Table (Rigid Table-Fixed Grid - Zero Column Wobble) */}
        <div className="w-full mt-6 rounded-2xl bg-surface-container-lowest shadow-sm overflow-hidden">
          <div className="w-full overflow-x-auto min-w-0">
            <table className="table-fixed w-full border-collapse text-left">
              <colgroup>
                <col style={{ width: "12%" }} />
                <col style={{ width: "12%" }} />
                <col style={{ width: "18%" }} />
                <col style={{ width: "10%" }} />
                <col style={{ width: "22%" }} />
                <col style={{ width: "14%" }} />
                <col style={{ width: "12%" }} />
              </colgroup>
              <thead className="bg-surface-container text-secondary font-bold text-xs uppercase tracking-wider h-12">
                <tr className="h-12 border-b border-[#280006]/40">
                  <th className="px-4 py-3.5 align-middle text-left font-bold text-xs uppercase tracking-wider text-[#71594D]">
                    ORDER CODE
                  </th>
                  <th className="px-4 py-3.5 align-middle text-left font-bold text-xs uppercase tracking-wider text-[#71594D]">
                    PLACED TIME
                  </th>
                  <th className="px-4 py-3.5 align-middle text-left font-bold text-xs uppercase tracking-wider text-[#71594D]">
                    CUSTOMER
                  </th>
                  <th className="px-4 py-3.5 align-middle text-center font-bold text-xs uppercase tracking-wider text-[#71594D]">
                    2D SKETCH
                  </th>
                  <th className="px-4 py-3.5 align-middle text-left font-bold text-xs uppercase tracking-wider text-[#71594D]">
                    CAKE SPECIFICATIONS
                  </th>
                  <th className="px-4 py-3.5 align-middle text-left font-bold text-xs uppercase tracking-wider text-[#71594D]">
                    PAYMENT
                  </th>
                  <th className="px-4 py-3.5 align-middle text-right font-bold text-xs uppercase tracking-wider text-[#71594D]">
                    DECISION
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y-0 text-on-surface">
                {/* Row 1 */}
                <tr className="h-16 hover:bg-surface-container-low transition-colors border-b border-[#280006]/40">
                  <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                    <span className="font-mono font-bold text-[#4C0816] text-sm tracking-wider">#CC-2609-881</span>
                  </td>
                  <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                    <div className="flex flex-col">
                      <span className="text-xs text-secondary font-semibold">10:15 AM</span>
                      <span className="text-[11px] text-[#B45309] font-medium flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse"></span>
                        14m ago (Due 16m)
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle">
                    <div className="truncate block max-w-full">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-sm text-[#1D1B19] truncate">Thach Hoai Trang</span>
                        <span className="bg-tertiary-fixed text-tertiary text-[10px] font-bold px-1.5 py-0.2 rounded whitespace-nowrap">
                          VIP
                        </span>
                      </div>
                      <span className="text-xs font-mono text-secondary block mt-0.5">0905 123 456</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle text-center">
                    <div className="relative inline-block">
                      <img
                        className="w-11 h-11 rounded-lg border border-[#7A3E2D]/40 object-cover shadow-sm"
                        src="https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=600"
                        alt="2D Sketch"
                      />
                      <span className="material-symbols-outlined absolute -bottom-1 -right-1 bg-primary text-tertiary-fixed text-[13px] rounded-full p-0.5 shadow">
                        zoom_in
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle">
                    <div className="truncate block max-w-full text-sm text-[#1D1B19]">
                      <span className="font-semibold block truncate">1 Tier • 20cm • Vanilla Chiffon</span>
                      <span className="text-xs text-secondary font-medium block truncate mt-0.5">
                        Pastel Pink Buttercream • Crown Topper
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                    <div className="flex flex-col gap-0.5">
                      <span className="bg-[#D8F3DC] text-[#2D6A4F] text-xs font-bold px-2.5 py-1 rounded-full inline-flex items-center gap-1 shadow-xs whitespace-nowrap w-fit">
                        <span className="material-symbols-outlined text-[14px]">check_circle</span>
                        Paid (VietQR 858k)
                      </span>
                      <span className="font-mono text-[11px] text-secondary font-semibold px-1">858,000 VND</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle text-right whitespace-nowrap">
                    <Link
                      href="/sales/feasibility/ord-8812"
                      className="h-8 px-4 rounded-full bg-[#4C0816] text-white text-xs font-bold shadow-sm hover:bg-[#5C0D1B] transition-all inline-flex items-center gap-1 active:scale-95"
                    >
                      <span>Inspect &amp; Approve</span>
                      <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                    </Link>
                  </td>
                </tr>

                {/* Row 2 */}
                <tr className="h-16 hover:bg-surface-container-low transition-colors border-b border-[#280006]/40">
                  <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                    <span className="font-mono font-bold text-[#4C0816] text-sm tracking-wider">#CC-2609-884</span>
                  </td>
                  <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                    <div className="flex flex-col">
                      <span className="text-xs text-secondary font-semibold">09:55 AM</span>
                      <span className="text-[11px] text-secondary font-medium">34m ago • Del 16:30</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle">
                    <div className="truncate block max-w-full">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-sm text-[#1D1B19] truncate">Tran Minh Quan</span>
                        <span className="bg-surface-container text-secondary text-[10px] font-bold px-1.5 py-0.2 rounded whitespace-nowrap">
                          Walk-in
                        </span>
                      </div>
                      <span className="text-xs font-mono text-secondary block mt-0.5">0914 987 654</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle text-center">
                    <div className="relative inline-block">
                      <img
                        className="w-11 h-11 rounded-lg border border-[#7A3E2D]/40 object-cover shadow-sm"
                        src="https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600"
                        alt="2D Sketch"
                      />
                      <span className="material-symbols-outlined absolute -bottom-1 -right-1 bg-primary text-tertiary-fixed text-[13px] rounded-full p-0.5 shadow">
                        zoom_in
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle">
                    <div className="truncate block max-w-full text-sm text-[#1D1B19]">
                      <span className="font-semibold block truncate">2 Tiers (16cm+22cm) • Truffle Choco</span>
                      <span className="text-xs text-secondary font-medium block truncate mt-0.5">
                        Gold HBD Topper • Ribbon Band
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                    <div className="flex flex-col gap-0.5">
                      <span className="bg-[#D8F3DC] text-[#2D6A4F] text-xs font-bold px-2.5 py-1 rounded-full inline-flex items-center gap-1 shadow-xs whitespace-nowrap w-fit">
                        <span className="material-symbols-outlined text-[14px]">check_circle</span>
                        Paid (VietQR 520k)
                      </span>
                      <span className="font-mono text-[11px] text-secondary font-semibold px-1">520,000 VND</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle text-right whitespace-nowrap">
                    <Link
                      href="/sales/feasibility/ord-8813"
                      className="h-8 px-4 rounded-full bg-[#4C0816] text-white text-xs font-bold shadow-sm hover:bg-[#5C0D1B] transition-all inline-flex items-center gap-1 active:scale-95"
                    >
                      <span>Inspect &amp; Approve</span>
                      <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                    </Link>
                  </td>
                </tr>

                {/* Row 3 */}
                <tr className="h-16 hover:bg-surface-container-low transition-colors">
                  <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                    <span className="font-mono font-bold text-[#4C0816] text-sm tracking-wider">#CC-2609-889</span>
                  </td>
                  <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                    <div className="flex flex-col">
                      <span className="text-xs text-secondary font-semibold">09:30 AM</span>
                      <span className="text-[11px] text-secondary font-medium">59m ago • Pick 18:00</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle">
                    <div className="truncate block max-w-full">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-sm text-[#1D1B19] truncate">Le Bao Ngoc</span>
                        <span className="bg-surface-container text-secondary text-[10px] font-bold px-1.5 py-0.2 rounded whitespace-nowrap">
                          New
                        </span>
                      </div>
                      <span className="text-xs font-mono text-secondary block mt-0.5">0935 222 333</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle text-center">
                    <div className="relative inline-block">
                      <img
                        className="w-11 h-11 rounded-lg border border-[#7A3E2D]/40 object-cover shadow-sm"
                        src="https://images.unsplash.com/photo-1535141192574-5d4897c13136?w=600"
                        alt="2D Sketch"
                      />
                      <span className="material-symbols-outlined absolute -bottom-1 -right-1 bg-primary text-tertiary-fixed text-[13px] rounded-full p-0.5 shadow">
                        zoom_in
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle">
                    <div className="truncate block max-w-full text-sm text-[#1D1B19]">
                      <span className="font-semibold block truncate">1 Tier • 16cm • Dalat Strawberry</span>
                      <span className="text-xs text-secondary font-medium block truncate mt-0.5">
                        Artisanal Gold Candles • Satin Ribbon
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                    <div className="flex flex-col gap-0.5">
                      <span className="bg-[#D8F3DC] text-[#2D6A4F] text-xs font-bold px-2.5 py-1 rounded-full inline-flex items-center gap-1 shadow-xs whitespace-nowrap w-fit">
                        <span className="material-symbols-outlined text-[14px]">check_circle</span>
                        Paid (VietQR 275k)
                      </span>
                      <span className="font-mono text-[11px] text-secondary font-semibold px-1">275,000 VND</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle text-right whitespace-nowrap">
                    <Link
                      href="/sales/feasibility/ord-8814"
                      className="h-8 px-4 rounded-full bg-[#4C0816] text-white text-xs font-bold shadow-sm hover:bg-[#5C0D1B] transition-all inline-flex items-center gap-1 active:scale-95"
                    >
                      <span>Inspect &amp; Approve</span>
                      <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                    </Link>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Table Pagination & Quick Summary Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-4 bg-surface-container-low">
            <div className="flex items-center gap-3">
              <span className="text-xs text-on-surface-variant">
                Showing <strong className="text-on-surface font-bold">1 to 3</strong> of <strong>3</strong> pending custom orders requiring sales validation
              </span>
              <span className="hidden sm:inline-block w-1.5 h-1.5 rounded-full bg-secondary-fixed-dim"></span>
              <span className="flex items-center gap-1 text-[11px] font-semibold text-secondary">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                Auto-refresh in <span className="font-mono font-bold text-primary-container">40s</span>
              </span>
            </div>
            {/* Pagination Buttons */}
            <div className="flex items-center gap-2">
              <button
                className="h-8 px-3 rounded-lg bg-surface-container-lowest text-secondary text-xs opacity-60 cursor-not-allowed flex items-center gap-1"
                disabled
                type="button"
              >
                <span className="material-symbols-outlined text-[16px]">chevron_left</span>
                <span>Previous</span>
              </button>
              <span className="h-8 w-8 rounded-lg bg-primary-container text-on-primary font-bold text-xs flex items-center justify-center shadow-xs">
                1
              </span>
              <button
                className="h-8 px-3 rounded-lg bg-surface-container-lowest text-on-surface text-xs hover:bg-surface-container transition-all flex items-center gap-1"
                type="button"
              >
                <span>Next</span>
                <span className="material-symbols-outlined text-[16px]">chevron_right</span>
              </button>
            </div>
          </div>
        </div>

        {/* Operating SOP Reminder Box */}
        <div className="mt-4 p-5 rounded-2xl bg-surface-container-lowest shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-tertiary-fixed flex items-center justify-center text-tertiary flex-shrink-0 mt-0.5">
              <span className="material-symbols-outlined text-[22px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                verified_user
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-bold text-primary-container">Sales Feasibility Protocol</span>
              <p className="text-xs text-on-surface-variant max-w-2xl">
                Custom 2D AI cake generation orders must be validated by sales staff within 30 minutes of payment confirmation to schedule kitchen baking slots and assign a master cake decorator.
              </p>
            </div>
          </div>
          {/* Terminal Status Tag */}
          <div className="flex flex-col items-start md:items-end gap-1 flex-shrink-0">
            <span className="text-[11px] font-mono font-bold text-secondary uppercase tracking-wider">
              Workstation Node
            </span>
            <div className="bg-surface-container px-3 py-1.5 rounded-lg flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span className="font-mono text-xs font-semibold text-on-surface">Counter Terminal #01 (Da Nang Flagship)</span>
              <span className="text-xs text-secondary">•</span>
              <span className="font-mono text-xs text-[#2D6A4F] font-bold">SePay 200 OK</span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};
