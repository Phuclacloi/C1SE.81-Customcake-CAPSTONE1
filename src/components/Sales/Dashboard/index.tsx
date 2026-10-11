"use client";

import React from "react";
import Link from "next/link";
import { mockOrders } from "@/data/mockOrders";

export default function SalesDashboardView() {
  const pendingApprovals = mockOrders.filter((o) => o.status === "APPROVED" || o.status === "PAID_PENDING_APPROVAL");

  return (
    <div className="w-full space-y-8">
      {/* Station Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#7A3E2D]/20">
        <div>
          <span className="text-[11px] font-bold text-[#71594D] uppercase tracking-wider">
            Sales & Order Desk • Workstation
          </span>
          <h1 className="font-headline text-3xl font-bold text-[#4C0816]">
            Station Overview & Order Dispatch
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/sales/approvals"
            className="px-4 py-2 rounded-xl bg-[#4C0816] text-white text-xs font-bold hover:bg-[#280006] transition-all shadow"
          >
            Review Approvals ({pendingApprovals.length}) ➔
          </Link>
          <Link
            href="/sales/counter-pos"
            className="px-4 py-2 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D] text-[#4C0816] text-xs font-bold hover:bg-[#F3EDE9] transition-all"
          >
            + New Walk-in Order
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-[#7A3E2D]/20 shadow-sm space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#71594D]">
            Pending Approvals
          </span>
          <div className="text-3xl font-bold text-[#4C0816]">05</div>
          <p className="text-xs text-[#71594D]">Bespoke 2D drafts awaiting review</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#7A3E2D]/20 shadow-sm space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#71594D]">
            Active in Baking (Oven)
          </span>
          <div className="text-3xl font-bold text-[#B45309]">08</div>
          <p className="text-xs text-[#71594D]">Station BEP-01 sponge deck</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#7A3E2D]/20 shadow-sm space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#71594D]">
            Active in Decorating
          </span>
          <div className="text-3xl font-bold text-[#4C0816]">04</div>
          <p className="text-xs text-[#71594D]">Station DEC-01 piping & QA</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#7A3E2D]/20 shadow-sm space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#71594D]">
            Settled Daily Orders
          </span>
          <div className="text-3xl font-bold text-[#2D6A4F]">34</div>
          <p className="text-xs text-[#71594D]">SePay & Counter reconciled</p>
        </div>
      </div>

      {/* Recent Orders Queue */}
      <div className="bg-white rounded-2xl border border-[#7A3E2D]/20 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#7A3E2D]/10">
          <h2 className="font-bold text-base text-[#4C0816]">Recent Orders Requiring Attention</h2>
          <span className="text-xs text-[#71594D]">Live Webhook Feed</span>
        </div>

        <div className="w-full overflow-x-auto min-w-0">
          <table className="w-full min-w-[700px] table-fixed text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F3EDE9] text-[#7A3E2D] font-bold uppercase tracking-wider h-10 border-b border-[#7A3E2D]/20">
                <th className="px-4 py-2 w-[18%]">Order Ref</th>
                <th className="px-4 py-2 w-[22%]">Customer</th>
                <th className="px-4 py-2 w-[20%]">Due Time</th>
                <th className="px-4 py-2 w-[20%]">Status</th>
                <th className="px-4 py-2 w-[20%] text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#7A3E2D]/10">
              {mockOrders.map((ord) => (
                <tr key={ord.id} className="h-14 hover:bg-[#FFF8F4]/80 transition-colors">
                  <td className="px-4 py-2 font-mono font-bold text-[#4C0816]">
                    {ord.orderCode}
                  </td>
                  <td className="px-4 py-2">
                    <div className="font-bold text-[#1D1B19]">{ord.customerName}</div>
                    <div className="text-[11px] text-[#71594D]">{ord.customerPhone}</div>
                  </td>
                  <td className="px-4 py-2 font-medium">{ord.dueTime}</td>
                  <td className="px-4 py-2">
                    <span className="bg-[#EDCDBE] text-[#4C0816] px-2 py-0.5 rounded-full font-bold text-[10px]">
                      {ord.status}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-right">
                    <Link
                      href={`/sales/feasibility/${ord.id}`}
                      className="px-3 py-1.5 rounded-lg bg-[#4C0816] text-white font-bold text-[11px] hover:bg-[#280006]"
                    >
                      Inspect ➔
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
