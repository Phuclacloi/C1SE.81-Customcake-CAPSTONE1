"use client";

import React from "react";
import Link from "next/link";

export const SalesStationDashboard: React.FC = () => {
  return (
    <main className="w-full min-h-screen bg-[#FFF8F4] p-8 flex flex-col gap-6">
      <div className="flex flex-col w-full max-w-7xl mx-auto gap-6">
        {/* Operational Header Context */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border-[1.5px] border-[#7A3E2D]/25">
          <div className="flex flex-col gap-1.5 max-w-2xl">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 animate-pulse"></span>
              <span className="text-xs text-[#71594D] font-bold uppercase tracking-wider">
                Counter Synchronized • Da Nang Atelier
              </span>
            </div>
            <h1 className="font-display text-3xl md:text-4xl text-[#4C0816] font-bold leading-tight">
              Sales Operations Dashboard
            </h1>
            <p className="text-sm text-[#544243] leading-relaxed">
              Monitor live customer orders, verify bespoke 2D designs, and coordinate counter fulfillment with real-time Da Nang counter sync.
            </p>
          </div>
          <div className="flex items-center gap-3 self-start md:self-auto flex-shrink-0">
            <Link
              href="/sales/revenue"
              className="h-11 px-5 rounded-full bg-[#F3EDE9] text-[#71594D] text-sm font-bold border border-[#71594D]/30 hover:bg-[#FDDCCC]/40 transition-colors flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">monitoring</span>
              <span>Revenue Analytics</span>
            </Link>
            <Link
              href="/sales/counter-pos"
              className="h-11 px-6 rounded-full bg-[#4C0816] text-white text-sm font-bold shadow-md hover:bg-[#5C0D1B] transition-all flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">add_circle</span>
              <span>+ New Counter Walk-In Order</span>
            </Link>
          </div>
        </div>

        {/* EDITORIAL KPI METRIC CARDS (4-Column Grid) - KHỚP 100% STITCH */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Pending Feasibility Review */}
          <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] shadow-sm p-5 flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="uppercase font-bold text-xs text-[#71594D] tracking-wider">PENDING FEASIBILITY</span>
                <span className="bg-[#FEF3C7] text-[#B45309] font-bold text-xs px-2.5 py-0.5 rounded-full whitespace-nowrap">
                  ⚠ Action Required
                </span>
              </div>
              <div className="mt-1">
                <span className="font-display text-[28px] font-bold text-[#4C0816] leading-none">3 Orders</span>
              </div>
              <p className="text-xs text-[#544243] font-medium mt-1">🕒 Oldest waiting: 14 mins ago</p>
            </div>
            <div>
              <div className="border-t border-[#7A3E2D]/15 my-3"></div>
              <div className="flex items-center justify-between">
                <Link className="font-bold text-sm text-[#4C0816] hover:underline inline-flex items-center gap-1" href="/sales/approvals">
                  Open Queue →
                </Link>
                <div className="w-8 h-8 rounded-full bg-[#FDDCCC] text-[#4C0816] flex items-center justify-center">
                  <span className="material-symbols-outlined text-[18px]">checklist</span>
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Today's Scheduled Deliveries */}
          <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] shadow-sm p-5 flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="uppercase font-bold text-xs text-[#71594D] tracking-wider">TODAY'S DELIVERIES</span>
                <span className="bg-[#D8F3DC] text-[#2D6A4F] font-bold text-xs px-2.5 py-0.5 rounded-full whitespace-nowrap">
                  16 Scheduled
                </span>
              </div>
              <div className="mt-1">
                <span className="font-display text-[28px] font-bold text-[#280006] leading-none">16 Cakes</span>
              </div>
              <p className="text-xs text-[#544243] font-medium mt-1">🚚 Next dispatch: 14:00 (Refrigerated Van)</p>
            </div>
            <div>
              <div className="border-t border-[#7A3E2D]/15 my-3"></div>
              <div className="flex items-center justify-between">
                <Link className="font-bold text-sm text-[#4C0816] hover:underline inline-flex items-center gap-1" href="/sales/remittance">
                  View Deliveries →
                </Link>
                <div className="w-8 h-8 rounded-full bg-[#D8F3DC] text-[#2D6A4F] flex items-center justify-center">
                  <span className="material-symbols-outlined text-[18px]">local_shipping</span>
                </div>
              </div>
            </div>
          </div>

          {/* Card 3: Awaiting COD Collection */}
          <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] shadow-sm p-5 flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="uppercase font-bold text-xs text-[#71594D] tracking-wider">AWAITING COD</span>
                <span className="bg-[#FDDCCC] text-[#71594D] font-bold text-xs px-2.5 py-0.5 rounded-full whitespace-nowrap">
                  2 Invoices
                </span>
              </div>
              <div className="mt-1">
                <span className="font-bold text-[24px] text-[#7A3E2D] leading-none font-body">750,000 VND</span>
              </div>
              <p className="text-xs text-[#544243] font-medium mt-1">💵 Cash upon delivery handover (COD)</p>
            </div>
            <div>
              <div className="border-t border-[#7A3E2D]/15 my-3"></div>
              <div className="flex items-center justify-between">
                <Link className="font-bold text-sm text-[#4C0816] hover:underline inline-flex items-center gap-1" href="/sales/remittance">
                  Collect Cash →
                </Link>
                <div className="w-8 h-8 rounded-full bg-[#FDDCCC] text-[#7A3E2D] flex items-center justify-center">
                  <span className="material-symbols-outlined text-[18px]">payments</span>
                </div>
              </div>
            </div>
          </div>

          {/* Card 4: Store Daily Net Sales */}
          <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] shadow-sm p-5 flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="uppercase font-bold text-xs text-[#71594D] tracking-wider">STORE DAILY SALES</span>
                <span className="bg-[#D8F3DC] text-[#2D6A4F] font-bold text-xs px-2.5 py-0.5 rounded-full whitespace-nowrap">
                  +18.4% vs yday
                </span>
              </div>
              <div className="mt-1">
                <span className="font-bold text-[24px] text-[#4C0816] leading-none font-body">6,850,000 VND</span>
              </div>
              <p className="text-xs text-[#544243] font-medium mt-1">📈 Net sales (Passthrough gift money excluded)</p>
            </div>
            <div>
              <div className="border-t border-[#7A3E2D]/15 my-3"></div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-[#4C0816] inline-flex items-center gap-1">Daily Ledger →</span>
                <div className="w-8 h-8 rounded-full bg-[#D8F3DC] text-[#2D6A4F] flex items-center justify-center">
                  <span className="material-symbols-outlined text-[18px]">trending_up</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGID TABLE FOR PRIORITY CUSTOM ORDERS - KHỚP 100% STITCH */}
        <div className="w-full overflow-x-auto min-w-0 rounded-2xl border-[1.5px] border-[#7A3E2D] bg-white shadow-sm flex flex-col">
          {/* Table Controls Header */}
          <div className="p-6 border-b border-[#7A3E2D]/20 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#F9F2EE]/50">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#4C0816] text-[#E8C176] flex items-center justify-center flex-shrink-0 shadow-sm mt-0.5">
                <span className="material-symbols-outlined text-[22px]">verified</span>
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-2.5">
                  <h2 className="font-display text-[20px] text-[#4C0816] font-bold">Priority Custom Orders Awaiting Review</h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#4C0816] text-white font-body text-[11px] font-bold">
                    3 Action Required
                  </span>
                </div>
                <p className="text-xs text-[#544243] mt-0.5">
                  3 bespoke designs flagged for prompt artisan approval &amp; kitchen handover within strict 30-minute SLA window.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 flex-wrap lg:flex-nowrap">
              <div className="relative w-full sm:w-64">
                <span className="material-symbols-outlined text-[#71594D] absolute left-3 top-2.5 text-[18px]">search</span>
                <input
                  className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#FFF8F4] border border-[#71594D]/30 text-xs text-[#1D1B19] placeholder:text-[#71594D]/60 focus:outline-none focus:ring-1 focus:ring-[#4C0816] transition-all"
                  placeholder="Search order code, phone..."
                  type="text"
                />
              </div>
              <div className="h-9 px-3.5 rounded-lg bg-[#FFF8F4] border border-[#71594D]/30 flex items-center gap-2 text-[#71594D] text-xs font-semibold whitespace-nowrap">
                <span className="material-symbols-outlined text-[16px]">calendar_today</span>
                <span>Today, 26 Sep 2024</span>
              </div>
              <button
                className="w-9 h-9 rounded-lg bg-[#FFF8F4] border border-[#71594D]/30 text-[#71594D] hover:text-[#4C0816] hover:bg-[#FDDCCC]/40 transition-colors flex items-center justify-center flex-shrink-0"
                title="Refresh Live Queue"
                type="button"
              >
                <span className="material-symbols-outlined text-[18px]">refresh</span>
              </button>
            </div>
          </div>

          {/* Rigid Table */}
          <div className="w-full overflow-x-auto">
            <table className="table-fixed w-full min-w-[950px] border-collapse text-left">
              <thead>
                <tr className="bg-[#F3EDE9] text-[#7A3E2D] font-bold text-xs uppercase tracking-wider h-12 border-b border-[#7A3E2D]/40">
                  <th className="w-[14%] px-4 py-3 font-bold">ORDER REF</th>
                  <th className="w-[20%] px-4 py-3 font-bold">CUSTOMER</th>
                  <th className="w-[12%] px-4 py-3 font-bold">2D PREVIEW</th>
                  <th className="w-[18%] px-4 py-3 font-bold">DELIVERY SCHEDULE</th>
                  <th className="w-[18%] px-4 py-3 font-bold">PAYMENT STATUS</th>
                  <th className="w-[18%] px-4 py-3 font-bold text-right">STAFF ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#7A3E2D]/15 font-body text-sm text-[#1D1B19]">
                {/* Row 1 */}
                <tr className="h-16 hover:bg-[#FFF8F4]/60 transition-colors border-b border-[#7A3E2D]/20">
                  <td className="px-4 py-3.5 align-middle">
                    <div className="flex flex-col leading-tight">
                      <span className="font-mono font-bold text-[#4C0816] text-[14px]">#CC-2609-881</span>
                      <span className="text-[11px] text-[#71594D]">12m ago • Web Portal</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle">
                    <div className="flex flex-col leading-tight max-w-[180px]">
                      <span className="font-bold text-[#1D1B19] truncate">Thach Hoai Trang</span>
                      <span className="text-[12px] text-[#71594D] font-mono">0905 123 456</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle">
                    <div className="relative w-11 h-11 rounded-lg overflow-hidden border border-[#7A3E2D]/30 bg-[#F3EDE9] flex-shrink-0 group cursor-pointer shadow-sm">
                      <img
                        alt="Bespoke custom pastel two-tier cake"
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                        src="https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=600"
                      />
                      <div className="absolute inset-0 bg-[#280006]/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <span className="material-symbols-outlined text-white text-[16px]">visibility</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle">
                    <div className="flex flex-col leading-tight">
                      <div className="flex items-center gap-1.5 font-bold text-[#1D1B19] text-[13px]">
                        <span className="material-symbols-outlined text-[16px] text-[#71594D]">schedule</span>
                        <span>Tomorrow • 14:00 - 15:00</span>
                      </div>
                      <span className="text-[11px] text-[#71594D] font-medium">Metro Van Express (Da Nang)</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-[11px] font-bold border border-[#B7E4C7] whitespace-nowrap">
                      <span className="material-symbols-outlined text-[14px]">check_circle</span>
                      <span>Paid (VietQR 858,000 VND)</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle text-right">
                    <Link
                      href="/sales/feasibility/ord-8812"
                      className="h-9 px-4 rounded-full bg-[#4C0816] text-white text-xs font-bold shadow-sm hover:bg-[#280006] transition-all inline-flex items-center gap-1.5"
                    >
                      <span>Review &amp; Approve</span>
                      <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
                    </Link>
                  </td>
                </tr>

                {/* Row 2 */}
                <tr className="h-16 hover:bg-[#FFF8F4]/60 transition-colors border-b border-[#7A3E2D]/20">
                  <td className="px-4 py-3.5 align-middle">
                    <div className="flex flex-col leading-tight">
                      <span className="font-mono font-bold text-[#4C0816] text-[14px]">#CC-2609-884</span>
                      <span className="text-[11px] text-[#71594D]">18m ago • In-Store POS</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle">
                    <div className="flex flex-col leading-tight max-w-[180px]">
                      <span className="font-bold text-[#1D1B19] truncate">Tran Minh Quan</span>
                      <span className="text-[12px] text-[#71594D] font-mono">0914 987 654</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle">
                    <div className="relative w-11 h-11 rounded-lg overflow-hidden border border-[#7A3E2D]/30 bg-[#F3EDE9] flex-shrink-0 group cursor-pointer shadow-sm">
                      <img
                        alt="Artisanal chocolate ganache cake"
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                        src="https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600"
                      />
                      <div className="absolute inset-0 bg-[#280006]/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <span className="material-symbols-outlined text-white text-[16px]">visibility</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle">
                    <div className="flex flex-col leading-tight">
                      <div className="flex items-center gap-1.5 font-bold text-[#1D1B19] text-[13px]">
                        <span className="material-symbols-outlined text-[16px] text-[#71594D]">storefront</span>
                        <span>Today • 17:30</span>
                      </div>
                      <span className="text-[11px] text-[#71594D] font-medium">Counter Self-Pickup (Desk A)</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-[11px] font-bold border border-[#B7E4C7] whitespace-nowrap">
                      <span className="material-symbols-outlined text-[14px]">check_circle</span>
                      <span>Paid (VietQR 520,000 VND)</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle text-right">
                    <Link
                      href="/sales/feasibility/ord-8813"
                      className="h-9 px-4 rounded-full bg-[#4C0816] text-white text-xs font-bold shadow-sm hover:bg-[#280006] transition-all inline-flex items-center gap-1.5"
                    >
                      <span>Review &amp; Approve</span>
                      <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
                    </Link>
                  </td>
                </tr>

                {/* Row 3 */}
                <tr className="h-16 hover:bg-[#FFF8F4]/60 transition-colors border-b border-[#7A3E2D]/20">
                  <td className="px-4 py-3.5 align-middle">
                    <div className="flex flex-col leading-tight">
                      <span className="font-mono font-bold text-[#4C0816] text-[14px]">#CC-2609-889</span>
                      <span className="text-[11px] text-[#71594D]">24m ago • Mobile App</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle">
                    <div className="flex flex-col leading-tight max-w-[180px]">
                      <span className="font-bold text-[#1D1B19] truncate">Le Bao Ngoc</span>
                      <span className="text-[12px] text-[#71594D] font-mono">0935 222 333</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle">
                    <div className="relative w-11 h-11 rounded-lg overflow-hidden border border-[#7A3E2D]/30 bg-[#F3EDE9] flex-shrink-0 group cursor-pointer shadow-sm">
                      <img
                        alt="Vintage aesthetic strawberry shortcake"
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                        src="https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?w=600"
                      />
                      <div className="absolute inset-0 bg-[#280006]/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <span className="material-symbols-outlined text-white text-[16px]">visibility</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle">
                    <div className="flex flex-col leading-tight">
                      <div className="flex items-center gap-1.5 font-bold text-[#1D1B19] text-[13px]">
                        <span className="material-symbols-outlined text-[16px] text-[#71594D]">schedule</span>
                        <span>Tomorrow • 10:00</span>
                      </div>
                      <span className="text-[11px] text-[#71594D] font-medium">Express Dedicated Courier</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-[11px] font-bold border border-[#B7E4C7] whitespace-nowrap">
                      <span className="material-symbols-outlined text-[14px]">check_circle</span>
                      <span>Paid (VietQR 275,000 VND)</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle text-right">
                    <Link
                      href="/sales/feasibility/ord-8814"
                      className="h-9 px-4 rounded-full bg-[#4C0816] text-white text-xs font-bold shadow-sm hover:bg-[#280006] transition-all inline-flex items-center gap-1.5"
                    >
                      <span>Review &amp; Approve</span>
                      <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
                    </Link>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Table Footer */}
          <div className="px-6 py-3.5 bg-[#F3EDE9] border-t border-[#7A3E2D]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[#71594D] text-xs">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[16px]">info</span>
              <span>Showing 3 urgent custom designs requiring pastry lead verification</span>
            </div>
            <div className="flex items-center gap-4">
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
        <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-4 flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[#FDDCCC]/70 flex items-center justify-center text-[#4C0816] flex-shrink-0">
              <span className="material-symbols-outlined text-[18px]">verified_user</span>
            </div>
            <span className="text-sm font-medium text-[#1D1B19]">
              <strong className="font-bold text-[#4C0816]">Atelier Operating Protocol:</strong> Validate custom 2D cake orders within 30 minutes of payment confirmation.
            </span>
          </div>
          <div className="flex items-center gap-2 font-mono text-[#71594D] font-bold text-xs whitespace-nowrap bg-[#F9F2EE] px-3 py-1.5 rounded-lg border border-[#7A3E2D]/20">
            <span>Turnaround: 14.2m</span>
            <span className="text-[#71594D]/40">•</span>
            <span>SLA: &lt; 30m</span>
            <span className="text-[#71594D]/40">•</span>
            <span className="text-[#4C0816] font-bold">POS #01 (Da Nang)</span>
          </div>
        </div>
      </div>
    </main>
  );
};
