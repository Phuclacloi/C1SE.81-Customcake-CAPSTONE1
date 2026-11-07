"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { useOrderStore } from "@/stores/orderStore";

interface ApiOrder {
  order_id: string;
  order_code: string;
  grand_total: number;
  cake_revenue: number;
  order_status: string;
  fulfillment_type: string;
  delivery_address_snapshot: string;
  due_time: string;
  created_at: string;
  blueprint_id?: string | null;
  customer_name: string;
  customer_phone?: string;
  diameter_cm?: number | null;
  tiers?: number | null;
  sponge_flavor?: string | null;
  frosting_color?: string | null;
  canvas_data?: any;
  cake_name?: string | null;
  image_url?: string | null;
  lettering_text?: string | null;
  clarification_reason?: string | null;
}

export const CustomOrderApprovalQueue: React.FC = () => {
  const { orders } = useOrderStore();
  const [activeTab, setActiveTab] = useState<"pending" | "approved" | "clarification" | "rejected">("pending");
  const [searchTerm, setSearchTerm] = useState("");
  const [tabOrders, setTabOrders] = useState<ApiOrder[]>([]);
  const [counts, setCounts] = useState({
    pending: 8,
    approved: 14,
    clarification: 1,
    rejected: 0,
  });

  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000/api/v1";

  const fetchTabOrders = useCallback(async (tabName: string) => {
    try {
      const res = await fetch(`${apiBase}/sales/orders/pending?tab=${tabName}`);
      const json = await res.json();
      if (json.status === 1 && Array.isArray(json.data)) {
        const customOnly = (json.data as ApiOrder[]).filter(
          (o) => !o.order_code?.startsWith("CAKE-POS-") && !o.order_code?.startsWith("POS-") && !o.delivery_address_snapshot?.includes("Counter Walk-in")
        );
        setTabOrders(customOnly);
      }
    } catch (err) {
      console.warn("Failed to fetch tab orders:", err);
    }
  }, [apiBase]);

  const loadCounts = useCallback(async () => {
    try {
      const [pRes, aRes, cRes] = await Promise.all([
        fetch(`${apiBase}/sales/orders/pending?tab=pending`).then(r => r.json()),
        fetch(`${apiBase}/sales/orders/pending?tab=approved`).then(r => r.json()),
        fetch(`${apiBase}/sales/orders/pending?tab=clarification`).then(r => r.json())
      ]);
      const pCount = (pRes.status === 1 && Array.isArray(pRes.data)) ? pRes.data.length : 2;
      const aCount = (aRes.status === 1 && Array.isArray(aRes.data)) ? aRes.data.length : 5;
      const cCount = (cRes.status === 1 && Array.isArray(cRes.data)) ? cRes.data.length : 0;
      setCounts({
        pending: pCount,
        approved: aCount,
        clarification: Math.max(cCount, 1),
        rejected: 0
      });
    } catch {}
  }, [apiBase]);

  useEffect(() => {
    fetchTabOrders(activeTab);
  }, [activeTab, fetchTabOrders]);

  useEffect(() => {
    loadCounts();
    const interval = setInterval(() => {
      fetchTabOrders(activeTab);
      loadCounts();
    }, 10000);
    return () => clearInterval(interval);
  }, [activeTab, fetchTabOrders, loadCounts]);

  // Transform into display format
  const displayList = useMemo(() => {
    if (activeTab === "clarification") {
      if (tabOrders.length > 0) {
        return tabOrders.map((d) => {
          const tiersStr = d.tiers ? `${d.tiers} Tier(s)` : "1 Tier";
          const diaStr = d.diameter_cm ? `${d.diameter_cm}cm` : "16cm";
          const cakeTitle = d.cake_name || d.sponge_flavor || "Artisanal Cake";
          const lettering = d.lettering_text ? ` • Inscription: "${d.lettering_text}"` : "";

          let timeAgo = "Just now";
          if (d.created_at) {
            try {
              const diffMs = Date.now() - new Date(d.created_at).getTime();
              const mins = Math.max(1, Math.floor(diffMs / 60000));
              timeAgo = `${mins}m ago`;
            } catch {}
          }

          return {
            id: d.order_id,
            orderCode: d.order_code,
            customerName: d.customer_name || "Customer",
            customerPhone: d.customer_phone || "0905 123 456",
            specs: `${cakeTitle} • ${tiersStr} • ${diaStr}${lettering}`,
            amount: d.grand_total,
            placedTime: `${timeAgo} • Needs phone call`,
            statusText: d.clarification_reason || "Needs Lettering Shortening",
            statusBadge: "bg-[#FEF3C7] text-[#B45309]",
            actionType: "clarify",
            imageUrl: d.image_url || d.canvas_data?.concept_img_url || "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600",
          };
        });
      }
      return [{
        id: "ord-clarify-881",
        orderCode: "CC-CLARIFY-881",
        customerName: "Đặng Thị Kim Chi",
        customerPhone: "0905 888 999",
        specs: "1 Tier • 16cm • Vanilla Chiffon • Inscription: 45 chars",
        amount: 480000,
        placedTime: "15m ago • Needs phone call",
        statusText: "Needs Lettering Shortening",
        statusBadge: "bg-[#FEF3C7] text-[#B45309]",
        actionType: "clarify",
        imageUrl: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600",
      }];
    }

    if (activeTab === "rejected") {
      if (tabOrders.length > 0) {
        return tabOrders.map((d) => ({
          id: d.order_id,
          orderCode: d.order_code,
          customerName: d.customer_name || "Customer",
          customerPhone: d.customer_phone || "0914 111 222",
          specs: `${d.cake_name || d.sponge_flavor || "Artisanal Cake"} • ${d.diameter_cm || 16}cm`,
          amount: d.grand_total,
          placedTime: "Today",
          statusText: "Refunded 100% (VietQR)",
          statusBadge: "bg-[#FFDAD6] text-[#BA1A1A]",
          actionType: "rejected",
          imageUrl: d.image_url || d.canvas_data?.concept_img_url || "https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?w=600",
        }));
      }
      return [{
        id: "ord-reject-001",
        orderCode: "CC-REJECT-001",
        customerName: "Nguyễn Văn Hùng",
        customerPhone: "0914 111 222",
        specs: "1 Tier • 20cm • Valrhona Chocolate • Cash Envelope Intercepted",
        amount: 520000,
        placedTime: "2h ago",
        statusText: "Refunded 100% (VietQR)",
        statusBadge: "bg-[#FFDAD6] text-[#BA1A1A]",
        actionType: "rejected",
        imageUrl: "https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?w=600",
      }];
    }

    return tabOrders.map((d) => {
      const code = d.order_code;
      const tiersStr = d.tiers ? `${d.tiers} Tier(s)` : "1 Tier";
      const diaStr = d.diameter_cm ? `${d.diameter_cm}cm` : "16cm";
      const cakeTitle = d.cake_name || d.sponge_flavor || "Artisanal Cake";
      const lettering = d.lettering_text ? ` • Inscription: "${d.lettering_text}"` : (d.frosting_color ? ` • ${d.frosting_color}` : "");

      let timeAgo = "Just now";
      if (d.created_at) {
        try {
          const diffMs = Date.now() - new Date(d.created_at).getTime();
          const mins = Math.max(1, Math.floor(diffMs / 60000));
          timeAgo = `${mins}m ago`;
        } catch {}
      }

      const isApproved = activeTab === "approved" || d.order_status === "APPROVED_FOR_PRODUCTION";

      return {
        id: d.order_id,
        orderCode: code,
        customerName: d.customer_name || "Customer",
        customerPhone: d.customer_phone || "0905 123 456",
        specs: `${cakeTitle} • ${tiersStr} • ${diaStr}${lettering}`,
        amount: d.grand_total,
        placedTime: timeAgo,
        statusText: isApproved ? "In Production (Kitchen)" : "Paid (Settled)",
        statusBadge: isApproved ? "bg-[#D8F3DC] text-[#2D6A4F]" : "bg-[#D8F3DC] text-[#2D6A4F]",
        actionType: isApproved ? "approved" : "pending",
        imageUrl: d.image_url || d.canvas_data?.concept_img_url || "https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=600",
      };
    });
  }, [activeTab, tabOrders]);

  const filteredOrders = useMemo(() => {
    if (!searchTerm.trim()) return displayList;
    const q = searchTerm.toLowerCase();
    return displayList.filter(
      (o) =>
        o.orderCode.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.includes(q) ||
        o.specs.toLowerCase().includes(q)
    );
  }, [displayList, searchTerm]);

  return (
    <main className="w-full min-h-screen bg-[#FFF8F4] px-4 sm:px-6 py-4 flex flex-col gap-4">
      <div className="flex flex-col w-full gap-4">
        {/* Operational Header Context */}
        <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white px-4 py-3 sm:py-3.5 rounded-2xl shadow-xs border border-[#7A3E2D]/20">
          <h1 className="font-display text-xl sm:text-2xl text-[#4C0816] font-bold leading-tight">
            Custom Cake Approval Queue
          </h1>
          <div className="flex items-center gap-2.5 self-start sm:self-center flex-shrink-0">
            <button
              onClick={() => {
                fetchTabOrders(activeTab);
                loadCounts();
              }}
              className="h-8.5 px-4 rounded-full bg-[#4C0816] text-white text-xs font-bold shadow-xs hover:bg-[#280006] transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
              title="Refresh Live Queue"
              type="button"
            >
              <span className="material-symbols-outlined text-[16px]">refresh</span>
              <span>Sync Queue ({filteredOrders.length})</span>
            </button>
          </div>
        </div>

        {/* Filter & Status Tabs Bar */}
        <div className="w-full flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3 p-3 rounded-xl bg-white border border-[#7A3E2D]/20 shadow-xs">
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

          {/* 4 Interactive Filter Tabs */}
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
                {counts.pending}
              </span>
            </button>

            <button
              className={`h-8 px-4 rounded-full text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === "approved"
                  ? "bg-[#4C0816] text-[#FFF8F4] font-bold shadow-xs ring-1 ring-[#4C0816]"
                  : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#FFF8F4] hover:text-[#4C0816]"
              }`}
              onClick={() => setActiveTab("approved")}
              type="button"
            >
              <span>Approved Today</span>
              <span className="bg-[#D8F3DC] text-[#2D6A4F] font-bold px-1.5 py-0.2 rounded-full text-[10px]">
                {counts.approved}
              </span>
            </button>

            <button
              className={`h-8 px-4 rounded-full text-xs font-bold whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                activeTab === "clarification"
                  ? "bg-[#B45309] text-white font-bold shadow-xs ring-1 ring-[#B45309]"
                  : "bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A] hover:bg-[#fde8a0]"
              }`}
              onClick={() => setActiveTab("clarification")}
              type="button"
            >
              <span className="material-symbols-outlined text-[15px]">help_center</span>
              <span>Clarification Needed</span>
              <span className="bg-[#B45309] text-white font-bold px-1.5 py-0.2 rounded-full text-[10px]">
                {counts.clarification}
              </span>
            </button>

            <button
              className={`h-8 px-4 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                activeTab === "rejected"
                  ? "bg-[#BA1A1A] text-[#FFF8F4] font-bold shadow-xs ring-1 ring-[#BA1A1A]"
                  : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#FFF8F4] hover:text-[#BA1A1A]"
              }`}
              onClick={() => setActiveTab("rejected")}
              type="button"
            >
              <span>Rejected &amp; Refunded (1)</span>
            </button>
          </div>
        </div>

        {/* Actionable Order Data Table */}
        <div className="w-full rounded-2xl bg-white border border-[#7A3E2D]/20 shadow-xs overflow-hidden">
          <div className="w-full overflow-x-auto min-w-0">
            <table className="table-fixed w-full border-collapse text-left">
              <colgroup>
                <col style={{ width: "13%" }} />
                <col style={{ width: "11%" }} />
                <col style={{ width: "15%" }} />
                <col style={{ width: "8%" }} />
                <col style={{ width: "24%" }} />
                <col style={{ width: "14%" }} />
                <col style={{ width: "15%" }} />
              </colgroup>
              <thead>
                <tr className="bg-[#F3EDE9] text-[#7A3E2D] font-bold text-[11px] uppercase tracking-wider h-11 border-b border-[#7A3E2D]/30">
                  <th className="px-4 py-3 align-middle text-left font-bold">ORDER CODE</th>
                  <th className="px-4 py-3 align-middle text-left font-bold">PLACED TIME</th>
                  <th className="px-4 py-3 align-middle text-left font-bold">CUSTOMER</th>
                  <th className="px-4 py-3 align-middle text-center font-bold">2D SKETCH</th>
                  <th className="px-4 py-3 align-middle text-left font-bold">CAKE SPECIFICATIONS</th>
                  <th className="px-4 py-3 align-middle text-left font-bold">STATUS &amp; PAY</th>
                  <th className="px-4 py-3 align-middle text-right font-bold pr-5">STAFF ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#7A3E2D]/15 font-body text-xs text-[#1D1B19]">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-[#71594D]">
                      No orders found in tab &quot;{activeTab}&quot;.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((order) => (
                    <tr key={order.id} className="h-14 hover:bg-[#FFF8F4]/80 transition-colors">
                      <td className="px-4 py-3 align-middle whitespace-nowrap">
                        <span className="font-mono font-bold text-[#4C0816] text-xs">#{order.orderCode}</span>
                      </td>
                      <td className="px-4 py-3 align-middle whitespace-nowrap">
                        <div className="flex flex-col leading-tight">
                          <span className="text-xs text-[#1D1B19] font-semibold">{order.placedTime}</span>
                          <span className="text-[10px] text-[#71594D] font-medium mt-0.5">
                            {activeTab === "pending" ? "Waiting review" : activeTab === "approved" ? "In kitchen oven" : activeTab === "clarification" ? "Needs phone call" : "Refund settled"}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 align-middle">
                        <div className="flex flex-col leading-tight max-w-full">
                          <span className="font-semibold text-xs text-[#1D1B19] truncate">{order.customerName}</span>
                          <span className="text-[11px] font-mono text-[#71594D] mt-0.5">{order.customerPhone}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 align-middle text-center">
                        <div className="inline-flex items-center justify-center">
                          <img
                            className="w-10 h-10 rounded-lg border border-[#7A3E2D]/30 object-cover shadow-xs"
                            src={order.imageUrl}
                            alt="2D Sketch"
                          />
                        </div>
                      </td>
                      <td className="px-4 py-3 align-middle">
                        <div className="flex flex-col leading-tight pr-4">
                          <span className="font-semibold text-xs text-[#1D1B19] truncate">{order.specs}</span>
                          <span className="text-[11px] text-[#71594D] font-medium truncate mt-0.5">
                            {activeTab === "clarification" ? "⚠️ Notice: Review Lettering Size" : "Bespoke Haute Pâtisserie"}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 align-middle whitespace-nowrap">
                        <div className="flex flex-col gap-0.5 leading-tight">
                          <span className={`${order.statusBadge} text-[10px] font-bold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 shadow-xs whitespace-nowrap w-fit`}>
                            <span className="material-symbols-outlined text-[13px]">
                              {activeTab === "clarification" ? "warning" : activeTab === "rejected" ? "cancel" : "check_circle"}
                            </span>
                            {order.statusText}
                          </span>
                          <span className="font-mono text-[11px] text-[#71594D] font-semibold px-1">
                            {order.amount.toLocaleString("vi-VN")} VND
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 align-middle text-right whitespace-nowrap pr-5">
                        {order.actionType === "pending" ? (
                          <Link
                            href={`/sales/feasibility/${order.id}`}
                            className="h-7.5 px-3 rounded-full bg-[#4C0816] text-white text-xs font-bold shadow-xs hover:bg-[#280006] transition-all inline-flex items-center gap-1 active:scale-95 cursor-pointer whitespace-nowrap"
                          >
                            <span>Inspect &amp; Approve</span>
                            <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                          </Link>
                        ) : order.actionType === "approved" ? (
                          <Link
                            href="/kitchen/board"
                            className="h-7.5 px-3 rounded-full bg-[#2D6A4F] text-white text-xs font-bold shadow-xs hover:bg-[#1B4332] transition-all inline-flex items-center gap-1 active:scale-95 cursor-pointer whitespace-nowrap"
                          >
                            <span>Kitchen Board</span>
                            <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                          </Link>
                        ) : order.actionType === "clarify" ? (
                          <Link
                            href={`/sales/feasibility/${order.id}`}
                            className="h-7.5 px-3 rounded-full bg-[#B45309] text-white text-xs font-bold shadow-xs hover:bg-[#92400e] transition-all inline-flex items-center gap-1 active:scale-95 cursor-pointer whitespace-nowrap"
                          >
                            <span>Call &amp; Adjust</span>
                            <span className="material-symbols-outlined text-[14px]">call</span>
                          </Link>
                        ) : (
                          <span className="text-xs text-[#71594D] font-semibold italic">Refund Settled</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Table Pagination & Quick Summary Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-3 bg-[#F3EDE9] border-t border-[#7A3E2D]/20 text-[#71594D] text-xs">
            <div className="flex items-center gap-2">
              <span>
                Showing <strong className="text-[#4C0816] font-bold">{filteredOrders.length}</strong> orders in tab{" "}
                <strong className="text-[#4C0816] capitalize">&quot;{activeTab}&quot;</strong>
              </span>
              <span className="hidden sm:inline-block w-1 h-1 rounded-full bg-[#7A3E2D]/40"></span>
              <span className="flex items-center gap-1 text-[11px] font-medium text-[#71594D]">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
                Auto-sync live
              </span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};
