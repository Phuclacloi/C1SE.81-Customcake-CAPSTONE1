"use client";

import React from "react";
import Link from "next/link";
import { mockOrders } from "@/data/mockOrders";

export default function AdminDashboardView() {
  return (
    <div className="w-full space-y-8">
      {/* Top Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#7A3E2D]/20">
        <div>
          <span className="text-[11px] font-bold text-[#71594D] uppercase tracking-wider">
            Executive Atelier Portal • GD-38
          </span>
          <h1 className="font-headline text-3xl font-bold text-[#4C0816]">
            Bakery Manager Executive Dashboard
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/admin/revenue"
            className="px-4 py-2 rounded-xl bg-[#4C0816] text-white text-xs font-bold hover:bg-[#280006] transition-all shadow"
          >
            📈 View Revenue Reports ➔
          </Link>
          <Link
            href="/admin/pricing"
            className="px-4 py-2 rounded-xl bg-white border border-[#7A3E2D] text-[#4C0816] text-xs font-bold hover:bg-[#F3EDE9] transition-all"
          >
            💰 Pricing Matrix
          </Link>
        </div>
      </div>

      {/* KPI Financial Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card A: Net Cake Revenue */}
        <div className="bg-white rounded-2xl p-5 border border-[#7A3E2D]/20 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#71594D]">
              Net Cake Revenue
            </span>
            <span className="text-[10px] bg-[#F3EDE9] text-[#4C0816] font-bold px-2 py-0.5 rounded">
              Taxable
            </span>
          </div>
          <div className="text-2xl font-bold text-[#4C0816] tabular-nums">
            86,500,000 <span className="text-xs font-normal text-[#71594D]">₫</span>
          </div>
          <div className="text-[11px] text-[#2D6A4F] font-bold">↑ +14.2% vs prior month</div>
        </div>

        {/* Card B: Cash-in-Cake Escrow Handled */}
        <div className="bg-white rounded-2xl p-5 border-2 border-[#C9A45C] shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#71594D]">
              Cash Gift Escrow
            </span>
            <span className="text-[10px] bg-[#FEF3C7] text-[#B45309] font-bold px-2 py-0.5 rounded border border-[#C9A45C]">
              100% Passthrough
            </span>
          </div>
          <div className="text-2xl font-bold text-[#B45309] tabular-nums">
            12,000,000 <span className="text-xs font-normal text-[#71594D]">₫</span>
          </div>
          <div className="text-[11px] text-[#71594D]">0 VND margin • 0% tax</div>
        </div>

        {/* Card C: Average Order Value */}
        <div className="bg-white rounded-2xl p-5 border border-[#7A3E2D]/20 shadow-sm space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#71594D]">
            Average Order Value (AOV)
          </span>
          <div className="text-2xl font-bold text-[#1D1B19] tabular-nums">
            385,000 <span className="text-xs font-normal text-[#71594D]">₫</span>
          </div>
          <div className="text-[11px] text-[#71594D]">Pure cake average (excludes cash gift)</div>
        </div>

        {/* Card D: Total Cash Inflow */}
        <div className="bg-white rounded-2xl p-5 border border-[#7A3E2D]/20 shadow-sm space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#71594D]">
            Total Inflow (Combined)
          </span>
          <div className="text-2xl font-bold text-[#1D1B19] tabular-nums">
            98,500,000 <span className="text-xs font-normal text-[#71594D]">₫</span>
          </div>
          <div className="text-[11px] text-[#2D6A4F] font-bold flex items-center gap-1">
            <span>✓</span> Reconciled via SePay & Counter
          </div>
        </div>
      </div>

      {/* Escrow Notice Banner */}
      <div className="bg-[#FFF8EE] border-2 border-[#C9A45C] rounded-2xl p-5 shadow-sm flex items-start gap-4">
        <span className="text-3xl">🛡️</span>
        <div className="space-y-1">
          <h3 className="font-bold text-sm text-[#280006]">
            Strict 100% Non-Dilution Financial Separation Standard
          </h3>
          <p className="text-xs text-[#5D4200] leading-relaxed">
            Cash-in-Cake surprise funds are customer-owned passthrough escrow. Bakery pricing formulas (GD-40), promotional discounts (GD-41), and merchant tax liabilities strictly exclude gift money.
          </p>
        </div>
      </div>

      {/* Modules Quick Access Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <Link
          href="/admin/pricing"
          className="bg-white rounded-2xl p-6 border border-[#7A3E2D]/20 shadow-sm hover:shadow-md transition-all group space-y-2"
        >
          <div className="text-3xl">💰</div>
          <h4 className="font-bold text-sm text-[#4C0816] group-hover:underline">
            Cake Pricing Settings (GD-40)
          </h4>
          <p className="text-xs text-[#71594D]">
            Manage diameters, tier structuring fees, and accessory prices with Live Simulator.
          </p>
        </Link>

        <Link
          href="/admin/vouchers"
          className="bg-white rounded-2xl p-6 border border-[#7A3E2D]/20 shadow-sm hover:shadow-md transition-all group space-y-2"
        >
          <div className="text-3xl">🎟️</div>
          <h4 className="font-bold text-sm text-[#4C0816] group-hover:underline">
            Discounts & Vouchers (GD-41)
          </h4>
          <p className="text-xs text-[#71594D]">
            Configure custom percentage discount coupons with Max Redemptions limits.
          </p>
        </Link>

        <Link
          href="/admin/revenue"
          className="bg-white rounded-2xl p-6 border border-[#7A3E2D]/20 shadow-sm hover:shadow-md transition-all group space-y-2"
        >
          <div className="text-3xl">📈</div>
          <h4 className="font-bold text-sm text-[#4C0816] group-hover:underline">
            Bakery Revenue Reports (GD-43)
          </h4>
          <p className="text-xs text-[#71594D]">
            Financial analytics separating cake operating earnings from customer cash gift escrow.
          </p>
        </Link>
      </div>
    </div>
  );
}
