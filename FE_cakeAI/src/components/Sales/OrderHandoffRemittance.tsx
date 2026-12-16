"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useOrderStore } from "@/stores/orderStore";
import { useStaffAuthStore } from "@/stores/staffAuthStore";

interface OrderHandoffItem {
  id: string;
  orderCode: string;
  cakeType: string;
  scheduleTime: string;
  scheduleDue: string;
  customerName: string;
  customerPhone: string;
  deliveryType: "HOME_DELIVERY" | "SELF_PICKUP";
  deliveryAddress: string;
  codAmount: number;
  grandTotal?: number;
  isPrepaid: boolean;
  paymentState?: "PAID_VIETQR" | "PAID_CASH" | "COD_PENDING";
  paymentMethod?: string;
  payStatus?: string;
  isCodDue?: boolean;
  prepaidTxId: string;
  chefName: string;
  letteringText: string;
  accessories: string;
  packagingType: string;
  cakePic?: string;
  boxPic?: string;
  isDispatched?: boolean;
  orderStatus?: string;
}

function normalizeMediaUrl(raw?: string | null): string {
  if (!raw || typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed || trimmed.includes(":9000/") || trimmed.includes("customcakeai-media")) return "";
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
        return `${parsed.pathname}${parsed.search}`;
      }
    } catch {
      // Keep original
    }
    return trimmed;
  }
  if (trimmed.startsWith("data:image/") || trimmed.startsWith("/")) return trimmed;
  return `/${trimmed}`;
}

function normalizeRemittanceItem(raw: any): OrderHandoffItem {
  const payMethod = String(raw.pay_method ?? raw.paymentMethod ?? "").toUpperCase();
  const payStatus = String(raw.pay_status ?? raw.payment_status ?? "").toUpperCase();
  const rawState = String(raw.paymentState ?? "").toUpperCase();
  const isPaidStatus = payStatus === "SUCCESS" || payStatus === "PAID" || payStatus === "SETTLED";
  const isVietQr = payMethod.includes("VIETQR") || rawState === "PAID_VIETQR";
  const isExplicitCashPaid =
    rawState === "PAID_CASH" ||
    ((payMethod === "CASH" || payMethod === "COUNTER_CASH") && isPaidStatus);
  const isExplicitNotCodDue = raw.is_cod_due === false || raw.isCodDue === false;

  const isVietQrPaid =
    rawState === "PAID_VIETQR" ||
    (isVietQr && (isPaidStatus || Boolean(raw.isPrepaid) || isExplicitNotCodDue));

  const paymentState: "PAID_VIETQR" | "PAID_CASH" | "COD_PENDING" = isVietQrPaid
    ? "PAID_VIETQR"
    : isExplicitCashPaid
    ? "PAID_CASH"
    : rawState === "COD_PENDING" || (!isPaidStatus && !Boolean(raw.isPrepaid))
    ? "COD_PENDING"
    : isVietQr
    ? "PAID_VIETQR"
    : "PAID_CASH";

  const isPrepaid = paymentState !== "COD_PENDING";
  const rawCod = Number(raw.cod_due ?? raw.codAmount ?? 0);
  const codAmount = isPrepaid ? 0 : Math.max(0, rawCod);

  return {
    ...raw,
    codAmount,
    grandTotal: Number(raw.grandTotal ?? raw.grand_total ?? rawCod ?? 0),
    isPrepaid,
    paymentState,
    paymentMethod: payMethod || (paymentState === "PAID_VIETQR" ? "VIETQR" : "COD"),
    payStatus,
    isCodDue: !isPrepaid && codAmount > 0,
    cakePic: normalizeMediaUrl(raw.cake_pic ?? raw.cakePic),
    boxPic: normalizeMediaUrl(raw.box_pic ?? raw.boxPic),
  };
}

interface RemittanceMetrics {
  ready_count: number;
  ready_home_count: number;
  ready_pickup_count: number;
  pending_cod_total: number;
  pending_cod_orders_count: number;
  pipeline_cod_total: number;
  pipeline_cod_orders_count: number;
  prepaid_total: number;
  collected_cash_total: number;
  total_settled: number;
  today_prepaid: number;
  today_cash: number;
  today_settled: number;
  dispatched_today: number;
  dispatched_all: number;
}

export const OrderHandoffRemittance: React.FC = () => {
  const currentStaff = useStaffAuthStore((s) => s.currentStaff);
  const salesStationCode = currentStaff?.staffCode || "NV-BH-01";
  const salesStaffName = currentStaff?.fullName || "Sales Staff";
  const { updateOrderStatus } = useOrderStore();
  const [activeFilter, setActiveFilter] = useState<"ALL" | "HOME" | "PICKUP" | "COMPLETED">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [queue, setQueue] = useState<OrderHandoffItem[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<OrderHandoffItem | null>(null);
  const [isInspectOpen, setIsInspectOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [handoffSuccessMsg, setHandoffSuccessMsg] = useState("");
  const [toastMsg, setToastMsg] = useState("");

  const [metrics, setMetrics] = useState<RemittanceMetrics>({
    ready_count: 0,
    ready_home_count: 0,
    ready_pickup_count: 0,
    pending_cod_total: 0,
    pending_cod_orders_count: 0,
    pipeline_cod_total: 0,
    pipeline_cod_orders_count: 0,
    prepaid_total: 0,
    collected_cash_total: 0,
    total_settled: 0,
    today_prepaid: 0,
    today_cash: 0,
    today_settled: 0,
    dispatched_today: 0,
    dispatched_all: 0,
  });

  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000/api/v1";

  const getAuthHeaders = (extra: Record<string, string> = {}): Record<string, string> => {
    const tok =
      typeof window !== "undefined"
        ? localStorage.getItem("staff_access_token") ||
          localStorage.getItem("staff_token") ||
          localStorage.getItem("staffToken") ||
          ""
        : "";
    return {
      ...(tok && !tok.startsWith("mock-") ? { Authorization: `Bearer ${tok}` } : {}),
      ...extra,
    };
  };

  const fetchOverview = useCallback(async () => {
    try {
      const res = await fetch(`${apiBase}/sales/remittance/overview`, {
        cache: "no-store",
        headers: getAuthHeaders(),
      });
      const json = await res.json();
      if (res.ok && json.status === 1 && json.data) {
        setMetrics(json.data);
      }
    } catch (err) {
      console.error("Failed to load remittance overview:", err);
    }
  }, [apiBase]);

  const fetchQueue = useCallback(async () => {
    try {
      const url = `${apiBase}/sales/remittance/queue?filter_type=${activeFilter}&search=${encodeURIComponent(searchQuery)}`;
      const res = await fetch(url, { cache: "no-store", headers: getAuthHeaders() });
      const json = await res.json();
      if (res.ok && json.status === 1 && Array.isArray(json.data)) {
        const normalizedQueue = json.data.map(normalizeRemittanceItem);
        setQueue(normalizedQueue);
        if (normalizedQueue.length > 0) {
          setSelectedOrder((prev) => {
            if (!prev) return normalizedQueue[0];
            const refreshed = normalizedQueue.find((d: OrderHandoffItem) => d.id === prev.id);
            return refreshed || normalizedQueue[0];
          });
        } else {
          setSelectedOrder(null);
        }
      }
    } catch (err) {
      console.error("Failed to load remittance queue:", err);
    } finally {
      setLoading(false);
    }
  }, [activeFilter, searchQuery, apiBase]);

  useEffect(() => {
    fetchOverview();
    fetchQueue();
    const syncAll = () => {
      fetchOverview();
      fetchQueue();
    };
    const timer = setInterval(syncAll, 10000);
    window.addEventListener("focus", syncAll);
    window.addEventListener("sales-refresh", syncAll);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", syncAll);
      window.removeEventListener("sales-refresh", syncAll);
    };
  }, [fetchOverview, fetchQueue]);

  const filteredQueue = queue.filter((item) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        item.orderCode.toLowerCase().includes(q) ||
        item.customerName.toLowerCase().includes(q) ||
        item.customerPhone.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleConfirmHandoff = async () => {
    if (!selectedOrder || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch(`${apiBase}/sales/remittance/confirm-handoff`, {
        method: "POST",
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          order_id: selectedOrder.id,
          cod_collected: selectedOrder.codAmount,
          notes: "Verified at Sales Station #01",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data?.detail || data?.message || "Failed to confirm handoff.");
        return;
      }
      const nextStatus = data?.data?.status || "COMPLETED";
      setSelectedOrder((prev) => (prev ? { ...prev, orderStatus: nextStatus, isDispatched: true } : null));
      updateOrderStatus(selectedOrder.id, nextStatus);
      setHandoffSuccessMsg(`Order #${selectedOrder.orderCode} successfully confirmed and handed over! Receipt email dispatched.`);
      setToastMsg(`✓ Order #${selectedOrder.orderCode} completed & settled.`);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("sales-refresh"));
        window.dispatchEvent(new CustomEvent("admin-refresh"));
      }
      await Promise.all([fetchOverview(), fetchQueue()]);
      setTimeout(() => setToastMsg(""), 6000);
    } catch (err) {
      console.error("Handoff API error:", err);
      alert("Network error confirming handoff. Please check backend connection.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col w-full px-4 sm:px-6 py-4 gap-4 relative">
      {toastMsg && (
        <div className="fixed top-4 right-4 z-50 bg-[#2D6A4F] text-white px-5 py-3 rounded-2xl shadow-xl flex items-center gap-3 border border-white/20 animate-in slide-in-from-top duration-300">
          <span className="material-symbols-outlined text-[20px] text-[#A7F3D0]">check_circle</span>
          <span className="text-xs font-bold">{toastMsg}</span>
          <button
            onClick={() => setToastMsg("")}
            className="text-white/80 hover:text-white ml-2 text-xs font-bold"
          >
            ✕
          </button>
        </div>
      )}
      {/* Top Operational Header - Clean, Zero Bloat */}
      <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-white px-4 py-3 rounded-2xl shadow-xs border border-[#7A3E2D]/20 mb-1">
        <h1 className="font-display text-lg sm:text-xl font-bold text-[#4C0816] leading-tight">
          Order Handoff &amp; Delivery Dispatch
        </h1>
        <div className="flex items-center gap-2 self-start sm:self-center">
          <button
            onClick={() => { fetchOverview(); fetchQueue(); }}
            className="h-8 px-3.5 rounded-full bg-[#4C0816] text-white text-xs font-bold shadow-xs hover:bg-[#280006] transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
            type="button"
          >
            <span className="material-symbols-outlined text-[15px]">refresh</span>
            <span>Sync Queue</span>
          </button>
          <Link
            href={selectedOrder?.id ? `/sales/delivery-note/${selectedOrder.id}` : "#"}
            className={`h-8 px-3.5 rounded-full bg-white border border-[#7A3E2D]/25 text-[#4C0816] text-xs font-bold hover:bg-[#FFF8F4] transition-all flex items-center gap-1.5 shadow-xs ${!selectedOrder?.id ? "pointer-events-none opacity-50" : ""}`}
          >
            <span className="material-symbols-outlined text-[15px]">receipt_long</span>
            <span>Batch Slips</span>
          </Link>
        </div>
      </div>

      {/* Operational KPI Metric Cards (Grid of 4) - 100% Live DB Numbers */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 mb-1">
        {/* Metric 1 */}
        <div className="bg-white rounded-xl p-3 border border-[#7A3E2D]/20 shadow-xs flex flex-col justify-between group">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#71594D] font-bold">
              Ready for Handoff
            </span>
            <span className="px-2 py-0.2 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-[10px] font-bold">
              Live Queue
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-headline text-xl sm:text-2xl font-bold text-[#4C0816] tabular-nums">
              {metrics.ready_count} <span className="text-xs font-normal text-[#71594D]">Cakes</span>
            </span>
            <span className="material-symbols-outlined text-[20px] text-[#4C0816]/70">cake</span>
          </div>
          <div className="text-[10px] text-[#71594D] mt-0.5 font-mono">
            Delivery: {metrics.ready_home_count} • Pickup: {metrics.ready_pickup_count}
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-white rounded-xl p-3 border border-[#7A3E2D]/20 shadow-xs flex flex-col justify-between group">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#71594D] font-bold">
              Pending COD
            </span>
            <span className="px-2 py-0.2 rounded-full bg-[#FEF3C7] text-[#B45309] text-[10px] font-bold">
              Cash Due
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-headline text-base sm:text-lg font-bold text-[#B45309] tabular-nums">
              {Math.round(metrics.pending_cod_total).toLocaleString("vi-VN")} <span className="text-[10px] font-normal text-[#71594D]">VND</span>
            </span>
            <span className="material-symbols-outlined text-[20px] text-[#B45309]/70">point_of_sale</span>
          </div>
          <div className="text-[10px] text-[#71594D] mt-0.5 font-mono">
            {metrics.pending_cod_orders_count} at Handoff • {metrics.pipeline_cod_orders_count} in Kitchen ({Math.round(metrics.pipeline_cod_total).toLocaleString("vi-VN")} đ)
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-white rounded-xl p-3 border border-[#7A3E2D]/20 shadow-xs flex flex-col justify-between group">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#71594D] font-bold">
              Settled Revenue
            </span>
            <span className="px-2 py-0.2 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-[10px] font-bold">
              Today: {Math.round(metrics.today_settled).toLocaleString("vi-VN")} đ
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-headline text-base sm:text-lg font-bold text-[#2D6A4F] tabular-nums">
              {Math.round(metrics.total_settled).toLocaleString("vi-VN")} <span className="text-[10px] font-normal text-[#71594D]">VND</span>
            </span>
            <span className="material-symbols-outlined text-[20px] text-[#2D6A4F]/70">account_balance</span>
          </div>
          <div className="text-[10px] text-[#71594D] mt-0.5 flex items-center justify-between font-mono">
            <span>VietQR: {Math.round(metrics.prepaid_total || 0).toLocaleString("vi-VN")}</span>
            <span>•</span>
            <span className="text-[#B45309] font-bold">Cash: {Math.round(metrics.collected_cash_total || 0).toLocaleString("vi-VN")}</span>
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-white rounded-xl p-3 border border-[#7A3E2D]/20 shadow-xs flex flex-col justify-between group">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#71594D] font-bold">
              Dispatched Today
            </span>
            <span className="px-2 py-0.2 rounded-full bg-[#FFF8F4] text-[#4C0816] text-[10px] font-bold border border-[#7A3E2D]/20">
              Atelier #01
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-headline text-xl sm:text-2xl font-bold text-[#4C0816] tabular-nums">
              {metrics.dispatched_today} <span className="text-xs font-normal text-[#71594D]">Orders</span>
            </span>
            <span className="material-symbols-outlined text-[20px] text-[#4C0816]/70">published_with_changes</span>
          </div>
          <div className="text-[10px] text-[#71594D] mt-0.5 font-mono">
            All-time Dispatched: {metrics.dispatched_all}
          </div>
        </div>
      </div>

      {/* Search and Pill Filter Controls - Real Counts from DB */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5 mb-3 bg-white p-2.5 sm:p-3 rounded-xl border border-[#7A3E2D]/20 shadow-xs">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          <button
            onClick={() => setActiveFilter("ALL")}
            className={`whitespace-nowrap px-4 py-2 rounded-full text-xs transition-all flex-shrink-0 cursor-pointer ${
              activeFilter === "ALL"
                ? "bg-[#4C0816] text-[#FFF8F4] font-bold shadow-sm ring-1 ring-[#4C0816]"
                : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#FFF8F4] hover:text-[#4C0816]"
            }`}
            type="button"
          >
            All Ready ({metrics.ready_count})
          </button>
          <button
            onClick={() => setActiveFilter("HOME")}
            className={`whitespace-nowrap px-4 py-2 rounded-full text-xs transition-all flex-shrink-0 cursor-pointer ${
              activeFilter === "HOME"
                ? "bg-[#4C0816] text-[#FFF8F4] font-bold shadow-sm ring-1 ring-[#4C0816]"
                : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#FFF8F4] hover:text-[#4C0816]"
            }`}
            type="button"
          >
            Home Delivery ({metrics.ready_home_count})
          </button>
          <button
            onClick={() => setActiveFilter("PICKUP")}
            className={`whitespace-nowrap px-4 py-2 rounded-full text-xs transition-all flex-shrink-0 cursor-pointer ${
              activeFilter === "PICKUP"
                ? "bg-[#4C0816] text-[#FFF8F4] font-bold shadow-sm ring-1 ring-[#4C0816]"
                : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#FFF8F4] hover:text-[#4C0816]"
            }`}
            type="button"
          >
            Store Pickup ({metrics.ready_pickup_count})
          </button>
          <button
            onClick={() => setActiveFilter("COMPLETED")}
            className={`whitespace-nowrap px-4 py-2 rounded-full text-xs transition-all flex-shrink-0 cursor-pointer ${
              activeFilter === "COMPLETED"
                ? "bg-[#4C0816] text-[#FFF8F4] font-bold shadow-sm ring-1 ring-[#4C0816]"
                : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#FFF8F4] hover:text-[#4C0816]"
            }`}
            type="button"
          >
            Dispatched / Completed ({metrics.dispatched_all})
          </button>
        </div>
        <div className="relative w-full lg:w-80 flex-shrink-0">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-secondary text-[18px] pointer-events-none">search</span>
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border-[1.5px] border-[#7A3E2D] bg-surface-container-lowest text-on-surface font-body-md text-xs placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-[#C9A45C]"
            placeholder="Search across all active & completed orders..."
            type="text"
          />
          {searchQuery.trim() && (
            <span className="absolute right-3 top-2.5 text-[10px] text-[#2D6A4F] font-mono font-bold bg-[#D8F3DC] px-1.5 py-0.5 rounded">
              Omni-Search
            </span>
          )}
        </div>
      </div>

      {/* Clean Responsive Table Architecture */}
      <div className="w-full overflow-x-auto min-w-0 rounded-2xl border border-[#7A3E2D]/20 bg-white shadow-xs mb-4">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-[#F3EDE9] text-[#7A3E2D] font-bold text-xs uppercase tracking-wider h-12 border-b border-[#7A3E2D]/40">
              <th className="px-4 py-3.5 align-middle whitespace-nowrap">ORDER REF</th>
              <th className="px-4 py-3.5 align-middle whitespace-nowrap">HANDOFF SCHEDULE</th>
              <th className="px-4 py-3.5 align-middle whitespace-nowrap">RECIPIENT</th>
              <th className="px-4 py-3.5 align-middle whitespace-nowrap">FULFILLMENT TYPE</th>
              <th className="px-4 py-3.5 align-middle text-center whitespace-nowrap">PAYMENT / COD</th>
              <th className="px-4 py-3.5 align-middle text-center whitespace-nowrap">ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-xs text-[#71594D]">
                  Loading live handoff queue...
                </td>
              </tr>
            )}
            {!loading && filteredQueue.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-xs text-[#71594D]">
                  No orders in this queue right now.
                </td>
              </tr>
            )}
            {!loading && filteredQueue.map((item) => {
              const isSelected = selectedOrder?.id === item.id;
              return (
                <tr
                  key={item.id}
                  onClick={() => setSelectedOrder(item)}
                  className={`h-13 transition-colors border-b border-[#7A3E2D]/20 cursor-pointer ${
                    isSelected ? "bg-[#FFF8F4]/80 ring-2 ring-inset ring-[#4C0816]/30" : "hover:bg-[#FFF8F4]/60"
                  }`}
                >
                  <td className="px-5 py-3.5 align-middle">
                    <div className="flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${item.isDispatched ? "bg-[#71594D]" : "bg-[#2D6A4F]"}`}></span>
                      <span className="font-mono font-bold text-[#4C0816] text-sm whitespace-nowrap">{item.orderCode}</span>
                    </div>
                    <span className="block text-[11px] text-secondary font-label-md mt-0.5 truncate">{item.cakeType}</span>
                  </td>
                  <td className="px-5 py-3.5 align-middle">
                    <div className="flex items-center gap-1 text-on-surface font-semibold text-xs whitespace-nowrap">
                      <span className="material-symbols-outlined text-[16px] text-[#4C0816]">schedule</span>
                      <span>{item.scheduleTime}</span>
                    </div>
                    {item.orderStatus === "COMPLETED" || item.orderStatus === "DELIVERED" ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2D6A4F] mt-0.5 whitespace-nowrap bg-[#D8F3DC] px-2 py-0.5 rounded-full border border-[#B7E4C7]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#2D6A4F]"></span> COMPLETED
                      </span>
                    ) : item.orderStatus === "OUT_FOR_DELIVERY" ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1565C0] mt-0.5 whitespace-nowrap bg-[#E3F2FD] px-2 py-0.5 rounded-full border border-[#BBDEFB]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#1565C0]"></span> IN TRANSIT
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#B45309] mt-0.5 whitespace-nowrap">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#B45309]"></span> {item.orderStatus || item.scheduleDue}
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 align-middle">
                    <span className="font-semibold text-on-surface text-sm block truncate max-w-full">{item.customerName}</span>
                    <span className="font-mono text-secondary text-xs block truncate max-w-full">{item.customerPhone}</span>
                  </td>
                  <td className="px-5 py-3.5 align-middle">
                    {item.deliveryType === "HOME_DELIVERY" ? (
                      <span className="inline-flex items-center gap-1 bg-[#D8F3DC] text-[#2D6A4F] px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap">
                        <span className="material-symbols-outlined text-[14px]">local_shipping</span> Home Delivery
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 bg-[#F3EDE9] text-[#7A3E2D] px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap border border-[#7A3E2D]/20">
                        <span className="material-symbols-outlined text-[14px]">storefront</span> Self Pickup
                      </span>
                    )}
                    <span className="block text-[11px] text-secondary font-label-md mt-0.5 truncate max-w-full">
                      {item.deliveryAddress}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 align-middle text-center">
                    {item.paymentState === "COD_PENDING" && item.codAmount > 0 ? (
                      <span className="inline-flex items-center gap-1 bg-[#FEF3C7] text-[#B45309] font-bold px-3 py-1 rounded-full text-xs whitespace-nowrap border border-[#FDE68A]">
                        <span className="material-symbols-outlined text-[14px]">pending</span> Collect COD: {Math.round(item.codAmount).toLocaleString("vi-VN")} VND
                      </span>
                    ) : item.paymentState === "PAID_CASH" ? (
                      <span className="inline-flex items-center gap-1 bg-[#D8F3DC] text-[#2D6A4F] font-bold px-3 py-1 rounded-full text-xs whitespace-nowrap">
                        <span className="material-symbols-outlined text-[14px]">payments</span> Cash Settled ({Math.round(item.grandTotal || 0).toLocaleString("vi-VN")} VND)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 bg-[#D8F3DC] text-[#2D6A4F] font-bold px-3 py-1 rounded-full text-xs whitespace-nowrap">
                        <span className="material-symbols-outlined text-[14px]">check_circle</span> Paid (VietQR) • {Math.round(item.grandTotal || 0).toLocaleString("vi-VN")} VND
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 align-middle text-center">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedOrder(item);
                        setIsInspectOpen(true);
                      }}
                      className="inline-flex items-center justify-center bg-[#4C0816] hover:bg-[#58111A] text-white font-bold text-xs px-3.5 py-1.5 rounded-full shadow-xs whitespace-nowrap transition-all cursor-pointer"
                    >
                      <span>Inspect</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* QA Inspection & Handoff Verification Modal Dialog - Wide 2-Column Editorial Layout */}
      {isInspectOpen && selectedOrder && (() => {
        const cleanAddress = (selectedOrder.deliveryAddress || "")
          .replace(/^[^-]+-\s*/, "")
          .replace(/\s*\(Phone:\s*[^)]+\)\s*$/i, "")
          .trim() || selectedOrder.deliveryAddress;
        const isCompleted =
          selectedOrder.orderStatus === "COMPLETED" ||
          selectedOrder.orderStatus === "DELIVERED";
        const isVietQrPaid = selectedOrder.paymentState === "PAID_VIETQR";
        const isCashPaid = selectedOrder.paymentState === "PAID_CASH";
        const isCodPending = selectedOrder.paymentState === "COD_PENDING";
        const cleanTxRef =
          selectedOrder.prepaidTxId &&
          !/awaiting cash/i.test(selectedOrder.prepaidTxId)
            ? selectedOrder.prepaidTxId
            : isVietQrPaid
            ? "VietQR Verified"
            : isCashPaid
            ? "Cash Settled"
            : "Pending at Handover";

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm"
            onClick={() => {
              setIsInspectOpen(false);
              setHandoffSuccessMsg("");
            }}
          >
            <div
              className="relative bg-white rounded-3xl border border-[#7A3E2D]/25 shadow-2xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between px-6 py-4 bg-[#FFF8F4] border-b border-[#7A3E2D]/15 gap-4 shrink-0">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center flex-wrap gap-2">
                    {isCompleted ? (
                      <span className="inline-flex items-center gap-1.5 bg-[#D8F3DC] text-[#2D6A4F] text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-[#B7E4C7]">
                        <span className="material-symbols-outlined text-[13px]">verified</span>
                        Completed &amp; Settled
                      </span>
                    ) : selectedOrder.orderStatus === "OUT_FOR_DELIVERY" ? (
                      <span className="inline-flex items-center gap-1.5 bg-[#E3F2FD] text-[#1565C0] text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-[#BBDEFB]">
                        <span className="material-symbols-outlined text-[13px]">local_shipping</span>
                        Out for Delivery
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 bg-[#FEF3C7] text-[#B45309] text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-[#FDE68A]">
                        <span className="material-symbols-outlined text-[13px]">task_alt</span>
                        Ready for Handoff
                      </span>
                    )}
                    <span className="font-mono text-xs font-bold text-[#4C0816] bg-white px-2.5 py-0.5 rounded-full border border-[#7A3E2D]/20">
                      #{selectedOrder.orderCode}
                    </span>
                  </div>

                  <h2 className="font-headline text-xl sm:text-2xl text-[#4C0816] font-bold tracking-tight">
                    {isCompleted ? "Order Dispatch Record" : "Order Dispatch Verification"}
                  </h2>
                </div>

                <button
                  onClick={() => {
                    setIsInspectOpen(false);
                    setHandoffSuccessMsg("");
                  }}
                  className="w-9 h-9 rounded-full bg-white border border-[#7A3E2D]/20 hover:bg-[#F3EDE9] flex items-center justify-center text-[#4C0816] transition-colors shrink-0 cursor-pointer"
                  title="Close"
                  type="button"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>

              {/* Modal Body — Spacious 2-Column Layout */}
              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
                {handoffSuccessMsg && (
                  <div className="bg-[#D8F3DC] border border-[#52B788] text-[#1B4332] px-4 py-3 rounded-2xl flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="material-symbols-outlined text-[22px] text-[#2D6A4F]">task_alt</span>
                      <div>
                        <p className="text-xs font-bold">{handoffSuccessMsg}</p>
                        <p className="text-[11px] text-[#2D6A4F]/80">Customer order tracking is now updated.</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setHandoffSuccessMsg("")}
                      className="text-xs font-bold text-[#2D6A4F] hover:underline cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  {/* Left Column (7 cols): 2-Photo Quality Verification */}
                  <div className="lg:col-span-7 bg-[#FFF8F4] rounded-2xl p-4 border border-[#7A3E2D]/20 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-[#2D6A4F] text-[18px]">photo_camera</span>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-[#4C0816]">
                          Quality Verification Photos
                        </h3>
                      </div>
                      <span className="text-[11px] text-[#71594D] font-medium">2 required photos</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="bg-white rounded-xl p-2.5 border border-[#7A3E2D]/20 space-y-2">
                        <div className="relative w-full aspect-[4/3] rounded-lg overflow-hidden bg-[#F3EDE9]">
                          {selectedOrder.cakePic ? (
                            <img
                              className="w-full h-full object-cover"
                              alt="Cake"
                              src={selectedOrder.cakePic}
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs text-[#71594D]">
                              No cake photo uploaded
                            </div>
                          )}
                        </div>
                        <div className="px-1 flex items-center justify-between text-xs">
                          <span className="font-bold text-[#1D1B19]">Cake</span>
                          <span className="text-[10px] text-[#2D6A4F] font-semibold">Verified</span>
                        </div>
                      </div>

                      <div className="bg-white rounded-xl p-2.5 border border-[#7A3E2D]/20 space-y-2">
                        <div className="relative w-full aspect-[4/3] rounded-lg overflow-hidden bg-[#F3EDE9]">
                          {selectedOrder.boxPic ? (
                            <img
                              className="w-full h-full object-cover"
                              alt="Box"
                              src={selectedOrder.boxPic}
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs text-[#71594D]">
                              No box photo uploaded
                            </div>
                          )}
                        </div>
                        <div className="px-1 flex items-center justify-between text-xs">
                          <span className="font-bold text-[#1D1B19]">Box</span>
                          <span className="text-[10px] text-[#2D6A4F] font-semibold">Sealed</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Column (5 cols): Structured Order, Customer & Payment Cards */}
                  <div className="lg:col-span-5 flex flex-col gap-3.5">
                    {/* Customer & Delivery Card */}
                    <div className="bg-white rounded-2xl p-4 border border-[#7A3E2D]/20 space-y-3">
                      <div className="flex items-center justify-between pb-2 border-b border-[#7A3E2D]/15">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A3E2D]">
                          Customer &amp; Delivery
                        </span>
                        <span className="inline-flex items-center gap-1 bg-[#F3EDE9] text-[#4C0816] px-2.5 py-0.5 rounded-full text-[11px] font-bold">
                          <span className="material-symbols-outlined text-[13px]">
                            {selectedOrder.deliveryType === "HOME_DELIVERY" ? "local_shipping" : "storefront"}
                          </span>
                          {selectedOrder.deliveryType === "HOME_DELIVERY" ? "Home Delivery" : "Store Pickup"}
                        </span>
                      </div>

                      <div className="space-y-2 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#71594D]">Recipient</span>
                          <span className="font-bold text-[#1D1B19] text-right">{selectedOrder.customerName}</span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#71594D]">Phone</span>
                          <span className="font-mono font-bold text-[#1D1B19]">{selectedOrder.customerPhone}</span>
                        </div>
                        <div className="pt-1 border-t border-[#7A3E2D]/10">
                          <span className="text-[11px] text-[#71594D] block mb-0.5">Address</span>
                          <p className="font-semibold text-[#1D1B19] leading-relaxed">{cleanAddress}</p>
                        </div>
                        {selectedOrder.cakeType && (
                          <div className="pt-1 border-t border-[#7A3E2D]/10">
                            <span className="text-[11px] text-[#71594D] block mb-0.5">Cake Item</span>
                            <p className="font-semibold text-[#4C0816]">{selectedOrder.cakeType}</p>
                          </div>
                        )}
                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#7A3E2D]/10">
                          <span className="text-[#71594D]">Inscription</span>
                          <span className="font-semibold text-[#1D1B19] text-right">
                            {selectedOrder.letteringText || "None"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Payment & Settlement Card */}
                    <div className="bg-[#FFF8F4] rounded-2xl p-4 border border-[#7A3E2D]/20 space-y-3">
                      <div className="flex items-center justify-between pb-2 border-b border-[#7A3E2D]/15">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A3E2D]">
                          Payment Status
                        </span>
                        {isVietQrPaid ? (
                          <span className="inline-flex items-center gap-1 bg-[#D8F3DC] text-[#2D6A4F] px-2.5 py-0.5 rounded-full text-[11px] font-bold border border-[#B7E4C7]">
                            <span className="material-symbols-outlined text-[13px]">check_circle</span>
                            Paid (VietQR)
                          </span>
                        ) : isCashPaid ? (
                          <span className="inline-flex items-center gap-1 bg-[#D8F3DC] text-[#2D6A4F] px-2.5 py-0.5 rounded-full text-[11px] font-bold border border-[#B7E4C7]">
                            <span className="material-symbols-outlined text-[13px]">payments</span>
                            Cash Settled
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-[#FEF3C7] text-[#B45309] px-2.5 py-0.5 rounded-full text-[11px] font-bold border border-[#FDE68A]">
                            <span className="material-symbols-outlined text-[13px]">payments</span>
                            Collect COD
                          </span>
                        )}
                      </div>

                      <div className="space-y-2 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#71594D]">Order Total</span>
                          <span className="font-mono font-bold text-[#1D1B19]">
                            {Math.round(selectedOrder.grandTotal || 0).toLocaleString("vi-VN")} VND
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#71594D]">Reference</span>
                          <span className="font-mono font-semibold text-[#1D1B19]">{cleanTxRef}</span>
                        </div>
                        <div className="pt-2 border-t border-[#7A3E2D]/15 flex items-center justify-between gap-2">
                          <span className="font-bold text-[#4C0816]">COD Due at Handover</span>
                          <span className="font-mono text-base font-bold text-[#4C0816]">
                            {isCodPending ? Math.round(selectedOrder.codAmount).toLocaleString("vi-VN") : "0"} VND
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Clean Single-Line Pinned Footer */}
              <div className="shrink-0 px-6 py-4 border-t border-[#7A3E2D]/15 bg-white flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-[#71594D]">
                  <span className="material-symbols-outlined text-[16px] text-[#4C0816]">badge</span>
                  <span>
                    Handled by <strong className="text-[#1D1B19]">{salesStaffName}</strong> ({salesStationCode})
                  </span>
                </div>
                <div className="flex items-center justify-end gap-2.5 flex-wrap">
                  <Link
                    href={`/sales/delivery-note/${selectedOrder.id}`}
                    className="border border-[#7A3E2D]/40 text-[#4C0816] font-bold h-10 px-4 rounded-full hover:bg-[#FFF8F4] text-xs inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <span className="material-symbols-outlined text-[17px]">print</span>
                    <span>Print Delivery Slip</span>
                  </Link>
                  {isCompleted ? (
                    <span className="bg-[#D8F3DC] text-[#2D6A4F] font-bold h-10 px-5 rounded-full text-xs inline-flex items-center justify-center gap-1.5 border border-[#B7E4C7] whitespace-nowrap">
                      <span className="material-symbols-outlined text-[16px]">task_alt</span>
                      <span>Delivery Completed</span>
                    </span>
                  ) : (
                    <button
                      disabled={submitting}
                      onClick={handleConfirmHandoff}
                      className="bg-[#4C0816] hover:bg-[#280006] disabled:opacity-60 text-white font-bold h-10 px-5 rounded-full shadow-xs text-xs inline-flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
                      type="button"
                    >
                      <span>
                        {submitting
                          ? "Processing..."
                          : isCodPending && selectedOrder.codAmount > 0
                          ? `Collect ${Math.round(selectedOrder.codAmount).toLocaleString("vi-VN")} đ & Complete`
                          : "Confirm Handoff & Complete Order"}
                      </span>
                      <span className="material-symbols-outlined text-[17px]">done_all</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Atelier Protocol Footer Note */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-secondary pb-4 px-2">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[16px]">storefront</span>
          <span>Da Nang Atelier Flagship • Front Desk Station #01</span>
        </div>
        <div className="flex items-center gap-4">
          <span>Order Handoff &amp; Dispatch Management</span>
        </div>
      </div>
    </div>
  );
};
