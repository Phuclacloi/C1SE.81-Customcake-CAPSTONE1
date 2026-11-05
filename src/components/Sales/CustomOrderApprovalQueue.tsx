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
    <main className="w-full min-h-screen bg-[#FFF8F4] px-4 sm:px-6 py-4 flex flex-col gap-4">
      <div className="flex flex-col w-full gap-4">
        {/* Operational Header Context - Clean, Zero Bloat */}
        <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white px-4 py-3 sm:py-3.5 rounded-2xl shadow-xs border border-[#7A3E2D]/20">
          <h1 className="font-display text-xl sm:text-2xl text-[#4C0816] font-bold leading-tight">
            Custom Cake Approval Queue
          </h1>
          <div className="flex items-center gap-2.5 self-start sm:self-center flex-shrink-0">
            <button
              className="h-8.5 px-4 rounded-full bg-[#4C0816] text-white text-xs font-bold shadow-xs hover:bg-[#280006] transition-all flex items-center gap-1.5 cursor-pointer"
              title="Refresh Live Queue"
              type="button"
            >
              <span className="material-symbols-outlined text-[16px]">refresh</span>
              <span>Sync Queue</span>
            </button>
          </div>
        </div>

        {/* Filter & Status Tabs Bar - Full Width */}
        <div className="w-full flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3 p-3 rounded-xl bg-white border border-[#7A3E2D]/20 shadow-xs">
          {/* Search & Date Filter */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-72">
              <span className="material-symbols-outlined absolute left-2.5 top-2 text-[#71594D] text-[16px]">
                search
              </span>
              <input
                className="h-8.5 w-full pl-8 pr-3 rounded-lg bg-[#FFF8F4] text-[#1D1B19] placeholder:text-[#71594D]/60 text-xs shadow-xs outline-none border border-[#7A3E2D]/25 focus:border-[#4C0816]"
                placeholder="Search order code, customer name, phone..."
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="h-8.5 px-3 rounded-lg bg-[#FFF8F4] border border-[#7A3E2D]/25 flex items-center gap-1.5 text-[#71594D] text-xs font-semibold whitespace-nowrap">
              <span className="material-symbols-outlined text-[14px]">calendar_today</span>
              <span>Today, 26 Sep 2024</span>
            </div>
          </div>

          {/* Status Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 xl:pb-0">
            <button
              className={`h-8 px-4 rounded-full text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === "pending"
                  ? "bg-[#4C0816] text-[#FFF8F4] shadow-xs ring-1 ring-[#4C0816]"
                  : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#FFF8F4] hover:text-[#4C0816]"
              }`}
              onClick={() => setActiveTab("pending")}
              type="button"
            >
              <span>Pending Review</span>
              <span className="bg-[#E8C176] text-[#280006] font-bold px-1.5 py-0.2 rounded-full text-[10px]">
                {pendingOrders.length || 3}
              </span>
            </button>
            <button
              className={`h-8 px-4 rounded-full text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === "approved"
                  ? "bg-[#4C0816] text-[#FFF8F4] font-bold shadow-xs ring-1 ring-[#4C0816]"
                  : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#FFF8F4] hover:text-[#4C0816]"
              }`}
              onClick={() => setActiveTab("approved")}
              type="button"
            >
              <span>Approved Today</span>
              <span className="text-[11px] font-semibold">12</span>
            </button>
            <button
              className={`h-8 px-4 rounded-full text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                activeTab === "clarification"
                  ? "bg-[#B45309] text-white font-bold shadow-xs ring-1 ring-[#B45309]"
                  : "bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A] hover:bg-[#fde8a0]"
              }`}
              onClick={() => setActiveTab("clarification")}
              type="button"
            >
              <span className="material-symbols-outlined text-[15px]">help_center</span>
              <span>Clarification Needed</span>
              <span className="bg-[#B45309] text-white font-bold px-1.5 py-0.2 rounded-full text-[10px]">1</span>
            </button>
            <button
              className={`h-8 px-4 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                activeTab === "rejected"
                  ? "bg-[#4C0816] text-[#FFF8F4] font-bold shadow-xs ring-1 ring-[#4C0816]"
                  : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#FFF8F4] hover:text-[#4C0816]"
              }`}
              onClick={() => setActiveTab("rejected")}
              type="button"
            >
              <span>Rejected & Refunded (0)</span>
            </button>
          </div>
        </div>

        {/* Actionable Order Data Table - Stretched Full Width & Evenly Spaced */}
        <div className="w-full rounded-2xl bg-white border border-[#7A3E2D]/20 shadow-xs overflow-hidden">
          <div className="w-full overflow-x-auto min-w-0">
            <table className="table-fixed w-full border-collapse text-left">
              <colgroup>
                <col style={{ width: "11%" }} />
                <col style={{ width: "11%" }} />
                <col style={{ width: "15%" }} />
                <col style={{ width: "8%" }} />
                <col style={{ width: "26%" }} />
                <col style={{ width: "13%" }} />
                <col style={{ width: "16%" }} />
              </colgroup>
              <thead>
                <tr className="bg-[#F3EDE9] text-[#7A3E2D] font-bold text-[11px] uppercase tracking-wider h-11 border-b border-[#7A3E2D]/30">
                  <th className="px-4 py-3 align-middle text-left font-bold">ORDER CODE</th>
                  <th className="px-4 py-3 align-middle text-left font-bold">PLACED TIME</th>
                  <th className="px-4 py-3 align-middle text-left font-bold">CUSTOMER</th>
                  <th className="px-4 py-3 align-middle text-center font-bold">2D SKETCH</th>
                  <th className="px-4 py-3 align-middle text-left font-bold">CAKE SPECIFICATIONS</th>
                  <th className="px-4 py-3 align-middle text-left font-bold">PAYMENT</th>
                  <th className="px-4 py-3 align-middle text-right font-bold pr-5">DECISION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#7A3E2D]/15 font-body text-xs text-[#1D1B19]">
                {/* Row 1 */}
                <tr className="h-14 hover:bg-[#FFF8F4]/80 transition-colors">
                  <td className="px-4 py-3 align-middle whitespace-nowrap">
                    <span className="font-mono font-bold text-[#4C0816] text-xs">#CC-2609-881</span>
                  </td>
                  <td className="px-4 py-3 align-middle whitespace-nowrap">
                    <div className="flex flex-col leading-tight">
                      <span className="text-xs text-[#1D1B19] font-semibold">10:15 AM</span>
                      <span className="text-[10px] text-[#B45309] font-medium flex items-center gap-1 mt-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse"></span>
                        14m ago
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-middle">
                    <div className="flex flex-col leading-tight max-w-full">
                      <span className="font-semibold text-xs text-[#1D1B19] truncate">Thach Hoai Trang</span>
                      <span className="text-[11px] font-mono text-[#71594D] mt-0.5">0905 123 456</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-middle text-center">
                    <div className="inline-flex items-center justify-center">
                      <img
                        className="w-10 h-10 rounded-lg border border-[#7A3E2D]/30 object-cover shadow-xs"
                        src="https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=600"
                        alt="2D Sketch"
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3 align-middle">
                    <div className="flex flex-col leading-tight pr-4">
                      <span className="font-semibold text-xs text-[#1D1B19] truncate">1 Tier • 20cm • Vanilla Chiffon</span>
                      <span className="text-[11px] text-[#71594D] font-medium truncate mt-0.5">
                        Pastel Pink Buttercream • Crown Topper
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-middle whitespace-nowrap">
                    <div className="flex flex-col gap-0.5 leading-tight">
                      <span className="bg-[#D8F3DC] text-[#2D6A4F] text-[10px] font-bold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 shadow-xs whitespace-nowrap w-fit">
                        <span className="material-symbols-outlined text-[13px]">check_circle</span>
                        Paid (VietQR 160k)
                      </span>
                      <span className="font-mono text-[11px] text-[#71594D] font-semibold px-1">160,000 VND</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-middle text-right whitespace-nowrap pr-5">
                    <Link
                      href="/sales/feasibility/ord-8812"
                      className="h-7.5 px-3 rounded-full bg-[#4C0816] text-white text-xs font-bold shadow-xs hover:bg-[#280006] transition-all inline-flex items-center gap-1 active:scale-95 cursor-pointer whitespace-nowrap"
                    >
                      <span>Inspect & Approve</span>
                      <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                    </Link>
                  </td>
                </tr>

                {/* Row 2 */}
                <tr className="h-14 hover:bg-[#FFF8F4]/80 transition-colors">
                  <td className="px-4 py-3 align-middle whitespace-nowrap">
                    <span className="font-mono font-bold text-[#4C0816] text-xs">#CC-2609-884</span>
                  </td>
                  <td className="px-4 py-3 align-middle whitespace-nowrap">
                    <div className="flex flex-col leading-tight">
                      <span className="text-xs text-[#1D1B19] font-semibold">09:55 AM</span>
                      <span className="text-[10px] text-[#71594D] font-medium mt-0.5">34m ago • Del 16:30</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-middle">
                    <div className="flex flex-col leading-tight max-w-full">
                      <span className="font-semibold text-xs text-[#1D1B19] truncate">Tran Minh Quan</span>
                      <span className="text-[11px] font-mono text-[#71594D] mt-0.5">0914 987 654</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-middle text-center">
                    <div className="inline-flex items-center justify-center">
                      <img
                        className="w-10 h-10 rounded-lg border border-[#7A3E2D]/30 object-cover shadow-xs"
                        src="https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600"
                        alt="2D Sketch"
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3 align-middle">
                    <div className="flex flex-col leading-tight pr-4">
                      <span className="font-semibold text-xs text-[#1D1B19] truncate">2 Tiers (16cm+22cm) • Truffle Choco</span>
                      <span className="text-[11px] text-[#71594D] font-medium truncate mt-0.5">
                        Gold HBD Topper • Ribbon Band
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-middle whitespace-nowrap">
                    <div className="flex flex-col gap-0.5 leading-tight">
                      <span className="bg-[#D8F3DC] text-[#2D6A4F] text-[10px] font-bold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 shadow-xs whitespace-nowrap w-fit">
                        <span className="material-symbols-outlined text-[13px]">check_circle</span>
                        Paid (VietQR 200k)
                      </span>
                      <span className="font-mono text-[11px] text-[#71594D] font-semibold px-1">200,000 VND</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-middle text-right whitespace-nowrap pr-5">
                    <Link
                      href="/sales/feasibility/ord-8813"
                      className="h-7.5 px-3 rounded-full bg-[#4C0816] text-white text-xs font-bold shadow-xs hover:bg-[#280006] transition-all inline-flex items-center gap-1 active:scale-95 cursor-pointer whitespace-nowrap"
                    >
                      <span>Inspect & Approve</span>
                      <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                    </Link>
                  </td>
                </tr>

                {/* Row 3 */}
                <tr className="h-14 hover:bg-[#FFF8F4]/80 transition-colors">
                  <td className="px-4 py-3 align-middle whitespace-nowrap">
                    <span className="font-mono font-bold text-[#4C0816] text-xs">#CC-2609-889</span>
                  </td>
                  <td className="px-4 py-3 align-middle whitespace-nowrap">
                    <div className="flex flex-col leading-tight">
                      <span className="text-xs text-[#1D1B19] font-semibold">09:30 AM</span>
                      <span className="text-[10px] text-[#71594D] font-medium mt-0.5">59m ago • Pick 18:00</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-middle">
                    <div className="flex flex-col leading-tight max-w-full">
                      <span className="font-semibold text-xs text-[#1D1B19] truncate">Le Bao Ngoc</span>
                      <span className="text-[11px] font-mono text-[#71594D] mt-0.5">0935 222 333</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-middle text-center">
                    <div className="inline-flex items-center justify-center">
                      <img
                        className="w-10 h-10 rounded-lg border border-[#7A3E2D]/30 object-cover shadow-xs"
                        src="https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?w=600"
                        alt="2D Sketch"
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3 align-middle">
                    <div className="flex flex-col leading-tight pr-4">
                      <span className="font-semibold text-xs text-[#1D1B19] truncate">1 Tier • 16cm • Dalat Strawberry</span>
                      <span className="text-[11px] text-[#71594D] font-medium truncate mt-0.5">
                        Artisanal Gold Candles • Satin Ribbon
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-middle whitespace-nowrap">
                    <div className="flex flex-col gap-0.5 leading-tight">
                      <span className="bg-[#D8F3DC] text-[#2D6A4F] text-[10px] font-bold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 shadow-xs whitespace-nowrap w-fit">
                        <span className="material-symbols-outlined text-[13px]">check_circle</span>
                        Paid (VietQR 135k)
                      </span>
                      <span className="font-mono text-[11px] text-[#71594D] font-semibold px-1">135,000 VND</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-middle text-right whitespace-nowrap pr-5">
                    <Link
                      href="/sales/feasibility/ord-8814"
                      className="h-7.5 px-3 rounded-full bg-[#4C0816] text-white text-xs font-bold shadow-xs hover:bg-[#280006] transition-all inline-flex items-center gap-1 active:scale-95 cursor-pointer whitespace-nowrap"
                    >
                      <span>Inspect & Approve</span>
                      <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                    </Link>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Table Pagination & Quick Summary Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-3 bg-[#F3EDE9] border-t border-[#7A3E2D]/20 text-[#71594D] text-xs">
            <div className="flex items-center gap-2">
              <span>
                Showing <strong className="text-[#4C0816] font-bold">1 to 3</strong> of <strong>3</strong> pending custom orders
              </span>
              <span className="hidden sm:inline-block w-1 h-1 rounded-full bg-[#7A3E2D]/40"></span>
              <span className="flex items-center gap-1 text-[11px] font-medium text-[#71594D]">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
                Auto-refresh in <span className="font-mono font-bold text-[#4C0816]">40s</span>
              </span>
            </div>
            {/* Pagination Buttons */}
            <div className="flex items-center gap-1.5">
              <button
                className="h-7 px-2.5 rounded-md bg-white border border-[#7A3E2D]/25 text-[#71594D] text-xs opacity-60 cursor-not-allowed flex items-center gap-1"
                disabled
                type="button"
              >
                <span className="material-symbols-outlined text-[14px]">chevron_left</span>
                <span>Prev</span>
              </button>
              <span className="h-7 w-7 rounded-md bg-[#4C0816] text-white font-bold text-xs flex items-center justify-center shadow-xs">
                1
              </span>
              <button
                className="h-7 px-2.5 rounded-md bg-white border border-[#7A3E2D]/25 text-[#1D1B19] text-xs hover:bg-[#FFF8F4] transition-all flex items-center gap-1 cursor-pointer"
                type="button"
              >
                <span>Next</span>
                <span className="material-symbols-outlined text-[14px]">chevron_right</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};
