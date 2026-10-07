"use client";

import React from "react";
import { mockOrders } from "@/data/mockOrders";

export default function KitchenBoardView() {
  const queuedSponges = mockOrders.filter((o) => o.status === "APPROVED");
  const bakingSponges = mockOrders.filter((o) => o.status === "BAKING");
  const readySponges = mockOrders.filter((o) => o.status === "DECORATING" || o.status === "SPONGE_READY");

  return (
    <div className="w-full flex-1 flex flex-col gap-6">
      {/* 3-Column Fluid Touch Kanban (Each Column Strictly 33.33% Width) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 items-start w-full">
        {/* Col 1: Queued for Oven */}
        <div className="bg-white rounded-2xl border-2 border-[#7A3E2D]/20 shadow-sm flex flex-col overflow-hidden">
          <div className="bg-[#F3EDE9] px-5 py-4 border-b border-[#7A3E2D]/20 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-[#B45309]"></span>
              <h2 className="font-bold text-sm text-[#4C0816] uppercase tracking-wider">
                1. Queued for Oven
              </h2>
            </div>
            <span className="bg-white px-2.5 py-0.5 rounded-full text-xs font-bold text-[#4C0816] shadow-sm">
              {queuedSponges.length}
            </span>
          </div>

          <div className="p-4 space-y-4">
            {queuedSponges.map((ord) => (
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
                  <div className="font-bold text-sm text-[#1D1B19]">20cm Chiffon Sponge</div>
                  <div className="text-xs text-[#71594D]">Flavor: Vanilla Strawberry Puree</div>
                </div>
                <button
                  type="button"
                  className="w-full py-2.5 rounded-lg bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold transition-all shadow"
                >
                  Start Baking (Load Deck) ➔
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Col 2: In Oven Deck */}
        <div className="bg-white rounded-2xl border-2 border-[#B45309]/40 shadow-sm flex flex-col overflow-hidden">
          <div className="bg-[#FEF3C7] px-5 py-4 border-b border-[#B45309]/30 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-[#B45309] animate-pulse"></span>
              <h2 className="font-bold text-sm text-[#B45309] uppercase tracking-wider">
                2. Baking in Deck
              </h2>
            </div>
            <span className="bg-white px-2.5 py-0.5 rounded-full text-xs font-bold text-[#B45309] shadow-sm">
              {bakingSponges.length}
            </span>
          </div>

          <div className="p-4 space-y-4">
            {bakingSponges.map((ord) => (
              <div
                key={ord.id}
                className="bg-[#FFF8F4] rounded-xl p-4 border-2 border-[#B45309]/40 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-[#4C0816] text-sm">
                    {ord.orderCode}
                  </span>
                  <span className="bg-[#FEF3C7] text-[#B45309] font-bold text-[10px] px-2 py-0.5 rounded-full">
                    Oven Deck 1
                  </span>
                </div>
                <div>
                  <div className="font-bold text-sm text-[#1D1B19]">18cm Earl Grey Chiffon</div>
                  <div className="text-xs text-[#71594D]">Baking timer: 18 mins remaining</div>
                </div>
                <button
                  type="button"
                  className="w-full py-2.5 rounded-lg bg-[#2D6A4F] hover:bg-[#1f4a37] text-white text-xs font-bold transition-all shadow"
                >
                  Mark Baked & Cooled ➔
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Col 3: Sponge Ready for Decor */}
        <div className="bg-white rounded-2xl border-2 border-[#2D6A4F]/30 shadow-sm flex flex-col overflow-hidden">
          <div className="bg-[#D8F3DC] px-5 py-4 border-b border-[#2D6A4F]/30 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-[#2D6A4F]"></span>
              <h2 className="font-bold text-sm text-[#2D6A4F] uppercase tracking-wider">
                3. Transferred to Decor
              </h2>
            </div>
            <span className="bg-white px-2.5 py-0.5 rounded-full text-xs font-bold text-[#2D6A4F] shadow-sm">
              {readySponges.length}
            </span>
          </div>

          <div className="p-4 space-y-4">
            {readySponges.map((ord) => (
              <div
                key={ord.id}
                className="bg-[#FFF8F4] rounded-xl p-4 border border-[#2D6A4F]/30 shadow-sm space-y-2 opacity-80"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-[#4C0816] text-sm">
                    {ord.orderCode}
                  </span>
                  <span className="text-xs text-[#2D6A4F] font-bold">Transferred</span>
                </div>
                <div className="text-xs text-[#71594D]">
                  Customer: {ord.customerName}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
