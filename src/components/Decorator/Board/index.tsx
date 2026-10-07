"use client";

import React from "react";
import Link from "next/link";
import { mockOrders } from "@/data/mockOrders";

export default function DecorBoardView() {
  const queuedDecor = mockOrders.filter((o) => o.status === "BAKING" || o.status === "SPONGE_READY");
  const inDecorating = mockOrders.filter((o) => o.status === "DECORATING");
  const qaInspecting = mockOrders.filter((o) => o.status === "QA_VERIFIED");

  return (
    <div className="w-full flex-1 flex flex-col gap-6">
      {/* 3-Column Fluid Practical Kanban */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 items-start w-full">
        {/* Col 1: Sponges Awaiting Decor */}
        <div className="bg-white rounded-2xl border-2 border-[#7A3E2D]/20 shadow-sm flex flex-col overflow-hidden">
          <div className="bg-[#F3EDE9] px-5 py-4 border-b border-[#7A3E2D]/20 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-[#B45309]"></span>
              <h2 className="font-bold text-sm text-[#4C0816] uppercase tracking-wider">
                1. Awaiting Decor
              </h2>
            </div>
            <span className="bg-white px-2.5 py-0.5 rounded-full text-xs font-bold text-[#4C0816] shadow-sm">
              {queuedDecor.length}
            </span>
          </div>

          <div className="p-4 space-y-4">
            {queuedDecor.map((ord) => (
              <div
                key={ord.id}
                className="bg-[#FFF8F4] rounded-xl p-4 border border-[#7A3E2D]/30 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-[#4C0816] text-sm">
                    {ord.orderCode}
                  </span>
                  <span className="text-xs text-[#71594D] font-medium">{ord.dueTime}</span>
                </div>
                <div>
                  <div className="font-bold text-sm text-[#1D1B19]">20cm Pastel Pink Princess</div>
                  <div className="text-xs text-[#71594D]">Lettering: Happy 5th Birthday An</div>
                </div>
                <button
                  type="button"
                  className="w-full py-2.5 rounded-lg bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold transition-all shadow"
                >
                  Start Decorating Station ➔
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Col 2: Active Piping Workbench */}
        <div className="bg-white rounded-2xl border-2 border-[#4C0816]/30 shadow-sm flex flex-col overflow-hidden">
          <div className="bg-[#EDCDBE]/50 px-5 py-4 border-b border-[#7A3E2D]/20 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-[#4C0816] animate-pulse"></span>
              <h2 className="font-bold text-sm text-[#4C0816] uppercase tracking-wider">
                2. On Decor Table
              </h2>
            </div>
            <span className="bg-white px-2.5 py-0.5 rounded-full text-xs font-bold text-[#4C0816] shadow-sm">
              {inDecorating.length}
            </span>
          </div>

          <div className="p-4 space-y-4">
            {inDecorating.map((ord) => (
              <div
                key={ord.id}
                className="bg-[#FFF8F4] rounded-xl p-4 border-2 border-[#4C0816]/40 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-[#4C0816] text-sm">
                    {ord.orderCode}
                  </span>
                  <span className="bg-[#FEF3C7] text-[#B45309] font-bold text-[10px] px-2 py-0.5 rounded-full">
                    Cash Gift Included: 1M ₫
                  </span>
                </div>
                <div>
                  <div className="font-bold text-sm text-[#1D1B19]">Vintage Buttercream Garden</div>
                  <div className="text-xs text-[#71594D]">Required: Gold Topper + Silk Ribbon</div>
                </div>
                <Link
                  href={`/decorator/qa-photo/${ord.id}`}
                  className="w-full py-2.5 rounded-lg bg-[#C9A45C] hover:bg-[#b5924b] text-[#280006] text-xs font-bold transition-all shadow flex items-center justify-center gap-1.5"
                >
                  <span>📷</span> Capture 2 Mandatory QA Photos ➔
                </Link>
              </div>
            ))}
          </div>
        </div>

        {/* Col 3: QA Verified & Packed */}
        <div className="bg-white rounded-2xl border-2 border-[#2D6A4F]/30 shadow-sm flex flex-col overflow-hidden">
          <div className="bg-[#D8F3DC] px-5 py-4 border-b border-[#2D6A4F]/30 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-[#2D6A4F]"></span>
              <h2 className="font-bold text-sm text-[#2D6A4F] uppercase tracking-wider">
                3. QA Verified (Ready)
              </h2>
            </div>
            <span className="bg-white px-2.5 py-0.5 rounded-full text-xs font-bold text-[#2D6A4F] shadow-sm">
              {qaInspecting.length}
            </span>
          </div>

          <div className="p-4 space-y-4">
            {qaInspecting.map((ord) => (
              <div
                key={ord.id}
                className="bg-[#FFF8F4] rounded-xl p-4 border border-[#2D6A4F]/30 shadow-sm space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-[#4C0816] text-sm">
                    {ord.orderCode}
                  </span>
                  <span className="text-xs text-[#2D6A4F] font-bold">✓ 2 Photos Verified</span>
                </div>
                <div className="text-xs text-[#71594D]">
                  Ready for Delivery / Handoff
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
