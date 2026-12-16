"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";

interface PendingOrder {
  order_id: string;
  order_code: string;
  created_at: string;
  grand_total: number;
  customer_name: string;
  customer_phone: string;
  ai_prompt: string;
  custom_specs?: Record<string, unknown>;
  cake_design_id?: string | null;
  image_url?: string;
  concept_img_url?: string;
  pay_method?: string;
  pay_status?: string;
  is_cod?: boolean;
  order_status?: string;
  fulfillment_type?: string;
  due_time?: string;
}

interface DashboardOverview {
  pending_review_count: number;
  today_deliveries_count: number;
  ready_for_handoff_count?: number;
  dispatched_today_count?: number;
  awaiting_cod_invoices: number;
  awaiting_cod_total: number;
  handoff_cod_invoices?: number;
  handoff_cod_total?: number;
  daily_sales_total: number;
  daily_orders_count?: number;
  all_time_sales_total?: number;
  priority_orders?: PendingOrder[];
}

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";

function getAuthToken(): string {
  if (typeof window === "undefined") return "";
  const staffToken =
    localStorage.getItem("staff_access_token") ||
    localStorage.getItem("staff_token") ||
    localStorage.getItem("staffToken");
  if (staffToken && !staffToken.startsWith("mock-") && !staffToken.startsWith("staff-token-")) {
    return staffToken;
  }
  try {
    const rawStore = localStorage.getItem("customcakeai_staff_auth_v1");
    if (rawStore) {
      const parsed = JSON.parse(rawStore);
      const tok = parsed?.state?.currentStaff?.token;
      if (tok && !tok.startsWith("mock-") && !tok.startsWith("staff-token-")) return tok;
    }
  } catch {}
  return "";
}

function formatVND(amount: number): string {
  return new Intl.NumberFormat("vi-VN").format(Math.round(amount)) + " VND";
}

function timeAgo(dateString?: string): string {
  if (!dateString) return "just now";
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.max(0, Math.floor(diffMs / 60000));
  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${Math.floor(diffHours / 24)}d ago`;
}

function formatSchedule(dueTime?: string, createdTime?: string): { title: string; subtitle: string } {
  if (dueTime) {
    try {
      const d = new Date(dueTime);
      const isToday = new Date().toDateString() === d.toDateString();
      const timeStr = d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false });
      return {
        title: `${isToday ? "Today" : "Scheduled"} • ${timeStr}`,
        subtitle: "Target Delivery",
      };
    } catch {
      // fallback
    }
  }
  return {
    title: "Standard Order SLA",
    subtitle: timeAgo(createdTime),
  };
}

export const SalesStationDashboard: React.FC = () => {
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [pendingOrders, setPendingOrders] = useState<PendingOrder[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [actioningId, setActioningId] = useState<string | null>(null);

  const fetchDashboardData = useCallback(async () => {
    try {
      const token = getAuthToken();
      const headers = { Authorization: `Bearer ${token}` };

      // 1. Fetch Overview Stats
      const overviewPromise = fetch(`${API_BASE}/sales/dashboard/overview`, { headers, cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);

      // 2. Fetch Live Pending Approvals
      const approvalsPromise = fetch(`${API_BASE}/sales/approvals/pending`, { headers, cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);

      const [overviewRes, approvalsRes] = await Promise.all([overviewPromise, approvalsPromise]);

      if (overviewRes && overviewRes.status === 1 && overviewRes.data) {
        setOverview(overviewRes.data);
      }

      if (approvalsRes && approvalsRes.status === 1 && Array.isArray(approvalsRes.data)) {
        setPendingOrders(approvalsRes.data);
      } else if (overviewRes?.data?.priority_orders && Array.isArray(overviewRes.data.priority_orders)) {
        setPendingOrders(overviewRes.data.priority_orders);
      }
    } catch (err) {
      console.warn("Failed to fetch sales dashboard live data:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
    const timer = setInterval(fetchDashboardData, 15000);
    window.addEventListener("focus", fetchDashboardData);
    window.addEventListener("sales-refresh", fetchDashboardData);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", fetchDashboardData);
      window.removeEventListener("sales-refresh", fetchDashboardData);
    };
  }, [fetchDashboardData]);

  const handleQuickApprove = async (orderId: string) => {
    setActioningId(orderId);
    try {
      const token = getAuthToken();
      const res = await fetch(`${API_BASE}/sales/approvals/action`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          order_id: orderId,
          approved: true,
          feasibility_score: 95.0,
          adjustment_notes: "Quick approved via Sales Station Dashboard",
        }),
      });
      if (res.ok) {
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("sales-refresh"));
          window.dispatchEvent(new CustomEvent("admin-refresh"));
        }
        await fetchDashboardData();
      }
    } catch (err) {
      console.error("Quick approve error:", err);
    } finally {
      setActioningId(null);
    }
  };

  const filteredOrders = pendingOrders.filter((o) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      o.order_code?.toLowerCase().includes(q) ||
      o.customer_name?.toLowerCase().includes(q) ||
      o.customer_phone?.includes(q)
    );
  });

  const pendingCount = overview?.pending_review_count ?? pendingOrders.length;
  const deliveriesCount = overview?.today_deliveries_count ?? 0;
  const readyHandoffCount = overview?.ready_for_handoff_count ?? 0;
  const dispatchedTodayCount = overview?.dispatched_today_count ?? 0;
  const codInvoicesCount = overview?.awaiting_cod_invoices ?? 0;
  const codTotal = overview?.awaiting_cod_total ?? 0;
  const handoffCodInvoices = overview?.handoff_cod_invoices ?? 0;
  const handoffCodTotal = overview?.handoff_cod_total ?? 0;
  const dailySales = overview?.daily_sales_total ?? 0;
  const dailyOrdersCount = overview?.daily_orders_count ?? 0;
  const allTimeSales = overview?.all_time_sales_total ?? 0;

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
                <span className="font-display text-xl sm:text-2xl font-bold text-[#4C0816] leading-none">
                  {pendingCount} Orders
                </span>
              </div>
              <p className="text-[11px] text-[#544243] font-medium">🕒 Awaiting artisan approval</p>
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
                <span className="uppercase font-bold text-[10px] text-[#71594D] tracking-wider">TODAY&apos;S DELIVERIES</span>
                <span className="bg-[#D8F3DC] text-[#2D6A4F] font-bold text-[10px] px-2 py-0.5 rounded-full whitespace-nowrap">
                  {readyHandoffCount} Ready Now
                </span>
              </div>
              <div className="mt-0.5">
                <span className="font-display text-xl sm:text-2xl font-bold text-[#280006] leading-none">
                  {deliveriesCount} Scheduled
                </span>
              </div>
              <p className="text-[11px] text-[#544243] font-medium">
                🚚 {readyHandoffCount} Ready • {dispatchedTodayCount} Dispatched today
              </p>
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
                  {codInvoicesCount} Invoices
                </span>
              </div>
              <div className="mt-0.5">
                <span className="font-bold text-lg sm:text-xl text-[#7A3E2D] leading-none font-body">
                  {formatVND(codTotal)}
                </span>
              </div>
              <p className="text-[11px] text-[#544243] font-medium">
                💵 {handoffCodInvoices} at Handoff ({formatVND(handoffCodTotal)})
              </p>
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
                  {dailyOrdersCount} Settled Today
                </span>
              </div>
              <div className="mt-0.5">
                <span className="font-bold text-lg sm:text-xl text-[#4C0816] leading-none font-body">
                  {formatVND(dailySales)}
                </span>
              </div>
              <p className="text-[11px] text-[#544243] font-medium">
                📈 All-time ledger: {formatVND(allTimeSales)}
              </p>
            </div>
            <div>
              <div className="border-t border-[#7A3E2D]/15 my-2"></div>
              <div className="flex items-center justify-between">
                <Link href="/sales/revenue" className="font-bold text-xs text-[#4C0816] inline-flex items-center gap-1">
                  Daily Ledger →
                </Link>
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
                    {filteredOrders.length} Action Required
                  </span>
                </div>
                <p className="text-[11px] text-[#544243]">
                  {filteredOrders.length} bespoke design(s) flagged for prompt artisan approval &amp; kitchen handover within strict 30-minute SLA window.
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
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <button
                className="w-8 h-8 rounded-lg bg-[#FFF8F4] border border-[#71594D]/30 text-[#71594D] hover:text-[#4C0816] hover:bg-[#FDDCCC]/40 transition-colors flex items-center justify-center flex-shrink-0 cursor-pointer"
                title="Refresh Live Queue"
                type="button"
                onClick={fetchDashboardData}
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
                {loading && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[#71594D] text-xs">
                      <span className="material-symbols-outlined text-[18px] animate-spin inline-block mr-2">
                        progress_activity
                      </span>
                      Loading priority custom orders...
                    </td>
                  </tr>
                )}

                {!loading && filteredOrders.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[#71594D] text-xs">
                      No pending custom orders awaiting review.
                    </td>
                  </tr>
                )}

                {!loading &&
                  filteredOrders.map((order) => {
                    const sched = formatSchedule(order.due_time, order.created_at);
                    const pmUpper = String(order.pay_method || "").toUpperCase();
                    const psUpper = String(order.pay_status || "").toUpperCase();
                    const isPaid = psUpper === "PAID" || psUpper === "SUCCESS" || psUpper === "SETTLED";
                    const isCod = Boolean(order.is_cod || pmUpper === "COD" || pmUpper === "COD_SALES_CHECKOUT");
                    const isActioning = actioningId === order.order_id;
                    const previewImg =
                      order.concept_img_url ||
                      order.image_url ||
                      (order.cake_design_id ? `${API_BASE}/cake-designs/${order.cake_design_id}/thumbnail` : null) ||
                      "https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=600";

                    return (
                      <tr
                        key={order.order_id}
                        className="h-13 hover:bg-[#FFF8F4]/60 transition-colors border-b border-[#7A3E2D]/15"
                      >
                        {/* ORDER REF */}
                        <td className="px-3.5 py-2 align-middle">
                          <div className="flex flex-col leading-tight">
                            <span className="font-mono font-bold text-[#4C0816] text-xs">
                              #{order.order_code}
                            </span>
                            <span className="text-[10px] text-[#71594D]">
                              {timeAgo(order.created_at)} • Web Studio
                            </span>
                          </div>
                        </td>

                        {/* CUSTOMER */}
                        <td className="px-3.5 py-2 align-middle">
                          <div className="flex flex-col leading-tight max-w-[180px]">
                            <span className="font-bold text-[#1D1B19] text-xs truncate">
                              {order.customer_name || "Valued Patron"}
                            </span>
                            <span className="text-[11px] text-[#71594D] font-mono">
                              {order.customer_phone || "—"}
                            </span>
                          </div>
                        </td>

                        {/* 2D PREVIEW */}
                        <td className="px-3.5 py-2 align-middle">
                          <div className="relative w-9 h-9 rounded-md overflow-hidden border border-[#7A3E2D]/30 bg-[#F3EDE9] flex-shrink-0 group cursor-pointer shadow-xs">
                            <img
                              alt={order.ai_prompt || "Artisanal Cake Preview"}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                              src={previewImg}
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).src =
                                  "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=300";
                              }}
                            />
                            <div className="absolute inset-0 bg-[#280006]/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                              <span className="material-symbols-outlined text-white text-[14px]">visibility</span>
                            </div>
                          </div>
                        </td>

                        {/* DELIVERY SCHEDULE */}
                        <td className="px-3.5 py-2 align-middle">
                          <div className="flex flex-col leading-tight">
                            <div className="flex items-center gap-1 font-bold text-[#1D1B19] text-xs">
                              <span className="material-symbols-outlined text-[14px] text-[#71594D]">schedule</span>
                              <span>{sched.title}</span>
                            </div>
                            <span className="text-[10px] text-[#71594D] font-medium">{sched.subtitle}</span>
                          </div>
                        </td>

                        {/* PAYMENT STATUS */}
                        <td className="px-3.5 py-2 align-middle">
                          {isCod && !isPaid ? (
                            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] text-[10px] font-bold border border-[#F59E0B]/30 whitespace-nowrap">
                              <span className="material-symbols-outlined text-[13px]">payments</span>
                              <span>Cash on Delivery ({formatVND(order.grand_total)})</span>
                            </div>
                          ) : !isPaid ? (
                            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] text-[10px] font-bold border border-[#F59E0B]/30 whitespace-nowrap">
                              <span className="material-symbols-outlined text-[13px]">schedule</span>
                              <span>Awaiting VietQR ({formatVND(order.grand_total)})</span>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-[10px] font-bold border border-[#B7E4C7] whitespace-nowrap">
                              <span className="material-symbols-outlined text-[13px]">check_circle</span>
                              <span>{isCod ? "Cash Settled" : "Paid (VietQR)"} ({formatVND(order.grand_total)})</span>
                            </div>
                          )}
                        </td>

                        {/* STAFF ACTION */}
                        <td className="px-3.5 py-2 align-middle text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              disabled={isActioning}
                              onClick={() => handleQuickApprove(order.order_id)}
                              className="h-7.5 px-2.5 rounded-full bg-[#2D6A4F] text-white text-xs font-bold shadow-xs hover:bg-[#1B4332] disabled:opacity-50 transition-all inline-flex items-center gap-1 cursor-pointer"
                              title="Quick Approve & Send to Kitchen"
                            >
                              <span className="material-symbols-outlined text-[13px]">check</span>
                              <span>Approve</span>
                            </button>
                            <Link
                              href={`/sales/feasibility/${order.order_id}`}
                              className="h-7.5 px-3 rounded-full bg-[#4C0816] text-white text-xs font-bold shadow-xs hover:bg-[#280006] transition-all inline-flex items-center gap-1"
                            >
                              <span>Review</span>
                              <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>

          {/* Table Footer */}
          <div className="px-4 py-2.5 bg-[#F3EDE9] border-t border-[#7A3E2D]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[#71594D] text-xs">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[15px]">info</span>
              <span>Showing {filteredOrders.length} pending custom design(s) requiring pastry lead verification</span>
            </div>
            <div className="flex items-center gap-3">
              <Link className="font-bold text-[#4C0816] hover:underline inline-flex items-center gap-1" href="/sales/approvals">
                <span>View Full Approval Queue</span>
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
              <strong className="font-bold text-[#4C0816]">Atelier Operating Protocol:</strong> Validate custom 2D cake orders within 30 minutes of payment confirmation or COD submission.
            </span>
          </div>
          <div className="flex items-center gap-2 font-mono text-[#71594D] font-bold text-[11px] whitespace-nowrap bg-[#F9F2EE] px-2.5 py-1 rounded-md border border-[#7A3E2D]/20">
            <span>SLA: &lt; 30m</span>
            <span className="text-[#71594D]/40">•</span>
            <span className="text-[#4C0816] font-bold">Sales Station (Da Nang)</span>
          </div>
        </div>
      </div>
    </main>
  );
};
