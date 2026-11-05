"use client";

import React from "react";
import Link from "next/link";

export const SalesStationDashboard: React.FC = () => {
  return (
    <main className="w-full min-h-screen bg-[#FFF8F4] p-4 sm:p-5 lg:p-6 flex flex-col gap-4">
      <div className="flex flex-col w-full max-w-7xl mx-auto gap-4">
        {/* Operational Header Context - Clean, Zero Bloat */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white px-4 py-3 sm:py-3.5 rounded-2xl shadow-xs border border-[#7A3E2D]/20">
          <h1 className="font-display text-xl sm:text-2xl text-[#4C0816] font-bold leading-tight">
            Sales Operations Dashboard
          </h1>
          <div className="flex items-center gap-2.5 self-start sm:self-center flex-wrap">
            <Link
              href="/sales/revenue"
              className="h-8.5 px-3.5 rounded-full bg-[#F3EDE9] text-[#71594D] text-xs font-bold border border-[#71594D]/30 hover:bg-[#FDDCCC]/40 transition-colors flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">monitoring</span>
              <span>Revenue Analytics</span>
            </Link>
            <Link
              href="/sales/counter-pos"
              className="h-8.5 px-4 rounded-full bg-[#4C0816] text-white text-xs font-bold shadow-sm hover:bg-[#5C0D1B] transition-all flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">add_circle</span>
              <span>+ New Counter Order</span>
            </Link>
          </div>
        </div>

        {/* EDITORIAL KPI METRIC CARDS (4-Column Grid) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5">
          {/* Card 1: Pending Feasibility Review */}
          <div className="bg-white rounded-2xl border border-[#7A3E2D]/40 shadow-xs p-3.5 sm:p-4 flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-1.5">
                <span className="uppercase font-bold text-[10px] text-[#71594D] tracking-wider">PENDING FEASIBILITY</span>
                <span className="bg-[#FEF3C7] text-[#B45309] font-bold text-[10px] px-2 py-0.5 rounded-full whitespace-nowrap">
                  ⚠ Action Required
                </span>
              </div>
              <div className="mt-0.5">
                <span className="font-display text-xl sm:text-2xl font-bold text-[#4C0816] leading-none">3 Orders</span>
              </div>
              <p className="text-[11px] text-[#544243] font-medium">🕒 Oldest waiting: 14 mins ago</p>
            </div>
            <div>
              <div className="border-t border-[#7A3E2D]/15 my-2"></div>
              <div className="flex items-center justify-between">
                <Link className="font-bold text-xs text-[#4C0816] hover:underline inline-flex items-center gap-1" href="/sales/approvals">
                  Open Queue →
                </Link>
                <div className="w-7 h-7 rounded-full bg-[#FDDCCC] text-[#4C0816] flex items-center justify-center">
                  <span className="material-symbols-outlined text-[16px]">checklist</span>
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Today's Scheduled Deliveries */}
          <div className="bg-white rounded-2xl border border-[#7A3E2D]/40 shadow-xs p-3.5 sm:p-4 flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-1.5">
                <span className="uppercase font-bold text-[10px] text-[#71594D] tracking-wider">TODAY'S DELIVERIES</span>
                <span className="bg-[#D8F3DC] text-[#2D6A4F] font-bold text-[10px] px-2 py-0.5 rounded-full whitespace-nowrap">
                  16 Scheduled
                </span>
              </div>
              <div className="mt-0.5">
                <span className="font-display text-xl sm:text-2xl font-bold text-[#280006] leading-none">16 Cakes</span>
              </div>
              <p className="text-[11px] text-[#544243] font-medium">🚚 Next dispatch: 14:00 (Refrigerated Van)</p>
            </div>
            <div>
              <div className="border-t border-[#7A3E2D]/15 my-2"></div>
              <div className="flex items-center justify-between">
                <Link className="font-bold text-xs text-[#4C0816] hover:underline inline-flex items-center gap-1" href="/sales/remittance">
                  View Deliveries →
                </Link>
                <div className="w-7 h-7 rounded-full bg-[#D8F3DC] text-[#2D6A4F] flex items-center justify-center">
                  <span className="material-symbols-outlined text-[16px]">local_shipping</span>
                </div>
              </div>
            </div>
          </div>

          {/* Card 3: Awaiting COD Collection */}
          <div className="bg-white rounded-2xl border border-[#7A3E2D]/40 shadow-xs p-3.5 sm:p-4 flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-1.5">
                <span className="uppercase font-bold text-[10px] text-[#71594D] tracking-wider">AWAITING COD</span>
                <span className="bg-[#FDDCCC] text-[#71594D] font-bold text-[10px] px-2 py-0.5 rounded-full whitespace-nowrap">
                  2 Invoices
                </span>
              </div>
              <div className="mt-0.5">
                <span className="font-bold text-lg sm:text-xl text-[#7A3E2D] leading-none font-body">750,000 VND</span>
              </div>
              <p className="text-[11px] text-[#544243] font-medium">💵 Cash upon delivery handover (COD)</p>
            </div>
            <div>
              <div className="border-t border-[#7A3E2D]/15 my-2"></div>
              <div className="flex items-center justify-between">
                <Link className="font-bold text-xs text-[#4C0816] hover:underline inline-flex items-center gap-1" href="/sales/remittance">
                  Collect Cash →
                </Link>
                <div className="w-7 h-7 rounded-full bg-[#FDDCCC] text-[#7A3E2D] flex items-center justify-center">
                  <span className="material-symbols-outlined text-[16px]">payments</span>
                </div>
              </div>
            </div>
          </div>

          {/* Card 4: Store Daily Net Sales */}
          <div className="bg-white rounded-2xl border border-[#7A3E2D]/40 shadow-xs p-3.5 sm:p-4 flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-1.5">
                <span className="uppercase font-bold text-[10px] text-[#71594D] tracking-wider">STORE DAILY SALES</span>
                <span className="bg-[#D8F3DC] text-[#2D6A4F] font-bold text-[10px] px-2 py-0.5 rounded-full whitespace-nowrap">
                  +18.4% vs yday
                </span>
              </div>
              <div className="mt-0.5">
                <span className="font-bold text-lg sm:text-xl text-[#4C0816] leading-none font-body">6,850,000 VND</span>
              </div>
              <p className="text-[11px] text-[#544243] font-medium">📈 Net sales (Daily counter volume)</p>
            </div>
            <div>
              <div className="border-t border-[#7A3E2D]/15 my-2"></div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-[#4C0816] inline-flex items-center gap-1">Daily Ledger →</span>
                <div className="w-7 h-7 rounded-full bg-[#D8F3DC] text-[#2D6A4F] flex items-center justify-center">
                  <span className="material-symbols-outlined text-[16px]">trending_up</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGID TABLE FOR PRIORITY CUSTOM ORDERS */}
        <div className="w-full overflow-x-auto min-w-0 rounded-2xl border border-[#7A3E2D]/40 bg-white shadow-xs flex flex-col">
          {/* Table Controls Header */}
          <div className="p-3.5 sm:p-4 border-b border-[#7A3E2D]/20 flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[#F9F2EE]/50">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#4C0816] text-[#E8C176] flex items-center justify-center flex-shrink-0 shadow-xs">
                <span className="material-symbols-outlined text-[18px]">verified</span>
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-base font-bold text-[#4C0816]">Priority Custom Orders Awaiting Review</h2>
                  <span className="px-2 py-0.2 rounded-full bg-[#4C0816] text-white font-body text-[10px] font-bold">
                    3 Action Required
                  </span>
                </div>
                <p className="text-[11px] text-[#544243]">
                  3 bespoke designs flagged for prompt artisan approval &amp; kitchen handover within strict 30-minute SLA window.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap lg:flex-nowrap">
              <div className="relative w-full sm:w-56">
                <span className="material-symbols-outlined text-[#71594D] absolute left-2.5 top-2 text-[16px]">search</span>
                <input
                  className="w-full h-8 pl-8 pr-2.5 rounded-lg bg-[#FFF8F4] border border-[#71594D]/30 text-xs text-[#1D1B19] placeholder:text-[#71594D]/60 focus:outline-none focus:ring-1 focus:ring-[#4C0816] transition-all"
                  placeholder="Search code, phone..."
                  type="text"
                />
              </div>
              <div className="h-8 px-3 rounded-lg bg-[#FFF8F4] border border-[#71594D]/30 flex items-center gap-1.5 text-[#71594D] text-xs font-semibold whitespace-nowrap">
                <span className="material-symbols-outlined text-[14px]">calendar_today</span>
                <span>Today, 26 Sep 2024</span>
              </div>
              <button
                className="w-8 h-8 rounded-lg bg-[#FFF8F4] border border-[#71594D]/30 text-[#71594D] hover:text-[#4C0816] hover:bg-[#FDDCCC]/40 transition-colors flex items-center justify-center flex-shrink-0"
                title="Refresh Live Queue"
                type="button"
              >
                <span className="material-symbols-outlined text-[16px]">refresh</span>
              </button>
            </div>
          </div>

          {/* Rigid Table */}
          <div className="w-full overflow-x-auto">
            <table className="table-fixed w-full min-w-[950px] border-collapse text-left">
              <thead>
                <tr className="bg-[#F3EDE9] text-[#7A3E2D] font-bold text-[11px] uppercase tracking-wider h-9 border-b border-[#7A3E2D]/40">
                  <th className="w-[14%] px-3.5 py-2 font-bold">ORDER REF</th>
                  <th className="w-[20%] px-3.5 py-2 font-bold">CUSTOMER</th>
                  <th className="w-[12%] px-3.5 py-2 font-bold">2D PREVIEW</th>
                  <th className="w-[20%] px-3.5 py-2 font-bold">DELIVERY SCHEDULE</th>
                  <th className="w-[18%] px-3.5 py-2 font-bold">PAYMENT STATUS</th>
                  <th className="w-[16%] px-3.5 py-2 font-bold text-right">STAFF ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#7A3E2D]/15 font-body text-xs text-[#1D1B19]">
                {/* Row 1 */}
                <tr className="h-13 hover:bg-[#FFF8F4]/60 transition-colors border-b border-[#7A3E2D]/15">
                  <td className="px-3.5 py-2 align-middle">
                    <div className="flex flex-col leading-tight">
                      <span className="font-mono font-bold text-[#4C0816] text-xs">#CC-2609-881</span>
                      <span className="text-[10px] text-[#71594D]">12m ago • Web Portal</span>
                    </div>
                  </td>
                  <td className="px-3.5 py-2 align-middle">
                    <div className="flex flex-col leading-tight max-w-[180px]">
                      <span className="font-bold text-[#1D1B19] text-xs truncate">Thach Hoai Trang</span>
                      <span className="text-[11px] text-[#71594D] font-mono">0905 123 456</span>
                    </div>
                  </td>
                  <td className="px-3.5 py-2 align-middle">
                    <div className="relative w-9 h-9 rounded-md overflow-hidden border border-[#7A3E2D]/30 bg-[#F3EDE9] flex-shrink-0 group cursor-pointer shadow-xs">
                      <img
                        alt="Bespoke custom pastel two-tier cake"
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                        src="https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=600"
                      />
                      <div className="absolute inset-0 bg-[#280006]/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <span className="material-symbols-outlined text-white text-[14px]">visibility</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-3.5 py-2 align-middle">
                    <div className="flex flex-col leading-tight">
                      <div className="flex items-center gap-1 font-bold text-[#1D1B19] text-xs">
                        <span className="material-symbols-outlined text-[14px] text-[#71594D]">schedule</span>
                        <span>Tomorrow • 14:00 - 15:00</span>
                      </div>
                      <span className="text-[10px] text-[#71594D] font-medium">Metro Van Express (Da Nang)</span>
                    </div>
                  </td>
                  <td className="px-3.5 py-2 align-middle">
                    <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-[10px] font-bold border border-[#B7E4C7] whitespace-nowrap">
                      <span className="material-symbols-outlined text-[13px]">check_circle</span>
                      <span>Paid (VietQR 160,000 VND)</span>
                    </div>
                  </td>
                  <td className="px-3.5 py-2 align-middle text-right">
                    <Link
                      href="/sales/feasibility/ord-8812"
                      className="h-7.5 px-3 rounded-full bg-[#4C0816] text-white text-xs font-bold shadow-xs hover:bg-[#280006] transition-all inline-flex items-center gap-1"
                    >
                      <span>Review</span>
                      <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                    </Link>
                  </td>
                </tr>

                {/* Row 2 */}
                <tr className="h-13 hover:bg-[#FFF8F4]/60 transition-colors border-b border-[#7A3E2D]/15">
                  <td className="px-3.5 py-2 align-middle">
                    <div className="flex flex-col leading-tight">
                      <span className="font-mono font-bold text-[#4C0816] text-xs">#CC-2609-884</span>
                      <span className="text-[10px] text-[#71594D]">18m ago • In-Store POS</span>
                    </div>
                  </td>
                  <td className="px-3.5 py-2 align-middle">
                    <div className="flex flex-col leading-tight max-w-[180px]">
                      <span className="font-bold text-[#1D1B19] text-xs truncate">Tran Minh Quan</span>
                      <span className="text-[11px] text-[#71594D] font-mono">0914 987 654</span>
                    </div>
                  </td>
                  <td className="px-3.5 py-2 align-middle">
                    <div className="relative w-9 h-9 rounded-md overflow-hidden border border-[#7A3E2D]/30 bg-[#F3EDE9] flex-shrink-0 group cursor-pointer shadow-xs">
                      <img
                        alt="Artisanal chocolate ganache cake"
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                        src="https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600"
                      />
                      <div className="absolute inset-0 bg-[#280006]/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <span className="material-symbols-outlined text-white text-[14px]">visibility</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-3.5 py-2 align-middle">
                    <div className="flex flex-col leading-tight">
                      <div className="flex items-center gap-1 font-bold text-[#1D1B19] text-xs">
                        <span className="material-symbols-outlined text-[14px] text-[#71594D]">storefront</span>
                        <span>Today • 17:30</span>
                      </div>
                      <span className="text-[10px] text-[#71594D] font-medium">Counter Self-Pickup (Desk A)</span>
                    </div>
                  </td>
                  <td className="px-3.5 py-2 align-middle">
                    <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-[10px] font-bold border border-[#B7E4C7] whitespace-nowrap">
                      <span className="material-symbols-outlined text-[13px]">check_circle</span>
                      <span>Paid (VietQR 130,000 VND)</span>
                    </div>
                  </td>
                  <td className="px-3.5 py-2 align-middle text-right">
                    <Link
                      href="/sales/feasibility/ord-8813"
                      className="h-7.5 px-3 rounded-full bg-[#4C0816] text-white text-xs font-bold shadow-xs hover:bg-[#280006] transition-all inline-flex items-center gap-1"
                    >
                      <span>Review</span>
                      <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                    </Link>
                  </td>
                </tr>

                {/* Row 3 */}
                <tr className="h-13 hover:bg-[#FFF8F4]/60 transition-colors border-b border-[#7A3E2D]/15">
                  <td className="px-3.5 py-2 align-middle">
                    <div className="flex flex-col leading-tight">
                      <span className="font-mono font-bold text-[#4C0816] text-xs">#CC-2609-889</span>
                      <span className="text-[10px] text-[#71594D]">24m ago • Mobile App</span>
                    </div>
                  </td>
                  <td className="px-3.5 py-2 align-middle">
                    <div className="flex flex-col leading-tight max-w-[180px]">
                      <span className="font-bold text-[#1D1B19] text-xs truncate">Le Bao Ngoc</span>
                      <span className="text-[11px] text-[#71594D] font-mono">0935 222 333</span>
                    </div>
                  </td>
                  <td className="px-3.5 py-2 align-middle">
                    <div className="relative w-9 h-9 rounded-md overflow-hidden border border-[#7A3E2D]/30 bg-[#F3EDE9] flex-shrink-0 group cursor-pointer shadow-xs">
                      <img
                        alt="Vintage aesthetic strawberry shortcake"
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                        src="https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?w=600"
                      />
                      <div className="absolute inset-0 bg-[#280006]/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <span className="material-symbols-outlined text-white text-[14px]">visibility</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-3.5 py-2 align-middle">
                    <div className="flex flex-col leading-tight">
                      <div className="flex items-center gap-1 font-bold text-[#1D1B19] text-xs">
                        <span className="material-symbols-outlined text-[14px] text-[#71594D]">schedule</span>
                        <span>Tomorrow • 10:00</span>
                      </div>
                      <span className="text-[10px] text-[#71594D] font-medium">Express Dedicated Courier</span>
                    </div>
                  </td>
                  <td className="px-3.5 py-2 align-middle">
                    <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-[10px] font-bold border border-[#B7E4C7] whitespace-nowrap">
                      <span className="material-symbols-outlined text-[13px]">check_circle</span>
                      <span>Paid (VietQR 175,000 VND)</span>
                    </div>
                  </td>
                  <td className="px-3.5 py-2 align-middle text-right">
                    <Link
                      href="/sales/feasibility/ord-8814"
                      className="h-7.5 px-3 rounded-full bg-[#4C0816] text-white text-xs font-bold shadow-xs hover:bg-[#280006] transition-all inline-flex items-center gap-1"
                    >
                      <span>Review</span>
                      <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                    </Link>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Table Footer */}
          <div className="px-4 py-2.5 bg-[#F3EDE9] border-t border-[#7A3E2D]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[#71594D] text-xs">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[15px]">info</span>
              <span>Showing 3 urgent custom designs requiring pastry lead verification</span>
            </div>
            <div className="flex items-center gap-3">
              <span>
                Auto-refresh in <strong className="text-[#4C0816] font-mono font-bold">42s</strong>
              </span>
              <Link className="font-bold text-[#4C0816] hover:underline inline-flex items-center gap-1" href="/sales/approvals">
                <span>View All 18 Orders Today</span>
                <span className="material-symbols-outlined text-[14px]">chevron_right</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Atelier Operating Protocol Banner */}
        <div className="bg-white rounded-xl border border-[#7A3E2D]/40 p-3 px-4 flex flex-col md:flex-row items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full bg-[#FDDCCC]/70 flex items-center justify-center text-[#4C0816] flex-shrink-0">
              <span className="material-symbols-outlined text-[16px]">verified_user</span>
            </div>
            <span className="text-xs font-medium text-[#1D1B19]">
              <strong className="font-bold text-[#4C0816]">Atelier Operating Protocol:</strong> Validate custom 2D cake orders within 30 minutes of payment confirmation.
            </span>
          </div>
          <div className="flex items-center gap-2 font-mono text-[#71594D] font-bold text-[11px] whitespace-nowrap bg-[#F9F2EE] px-2.5 py-1 rounded-md border border-[#7A3E2D]/20">
            <span>Turnaround: 14.2m</span>
            <span className="text-[#71594D]/40">•</span>
            <span>SLA: &lt; 30m</span>
            <span className="text-[#71594D]/40">•</span>
            <span className="text-[#4C0816] font-bold">Sales Station (Da Nang)</span>
          </div>
        </div>
      </div>
    </main>
  );
};
