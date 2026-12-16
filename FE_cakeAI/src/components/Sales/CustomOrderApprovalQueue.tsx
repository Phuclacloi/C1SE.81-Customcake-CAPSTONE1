"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface PendingOrder {
  order_id: string;
  order_code: string;
  created_at: string;
  grand_total: number;
  customer_name: string;
  customer_phone: string;
  ai_prompt: string;
  custom_specs: Record<string, unknown>;
  cake_design_id: string | null;
  image_url?: string;
  concept_img_url?: string;
  pay_method?: string;
  pay_status?: string;
  is_cod?: boolean;
  order_status?: string;
  rejection_reason?: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";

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

function formatTime(isoString: string): string {
  try {
    const d = new Date(isoString);
    return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "—";
  }
}

const AUTO_REFRESH_SECONDS = 15;

function parseIsoUtcSafe(isoString: string): number {
  const raw = String(isoString || "").trim();
  if (!raw) return NaN;
  const hasTz = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw);
  return new Date(hasTz ? raw : `${raw}Z`).getTime();
}

function timeAgo(isoString: string): string {
  try {
    const parsedMs = parseIsoUtcSafe(isoString);
    if (!Number.isFinite(parsedMs)) return "";
    const diffMs = Math.max(0, Date.now() - parsedMs);
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  } catch {
    return "";
  }
}

function formatVND(amount: number): string {
  return new Intl.NumberFormat("vi-VN").format(amount) + " VND";
}

function truncate(text: string, maxLen = 60): string {
  if (!text) return "—";
  return text.length > maxLen ? text.slice(0, maxLen) + "…" : text;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export const CustomOrderApprovalQueue: React.FC = () => {
  const [activeTab, setActiveTab] = useState<
    "pending" | "approved" | "clarification" | "rejected"
  >("pending");
  const [searchTerm, setSearchTerm] = useState("");

  // API state
  const [pendingOrders, setPendingOrders] = useState<PendingOrder[]>([]);
  const [approvedOrders, setApprovedOrders] = useState<PendingOrder[]>([]);
  const [clarificationOrders, setClarificationOrders] = useState<PendingOrder[]>([]);
  const [rejectedOrders, setRejectedOrders] = useState<PendingOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [refreshCountdown, setRefreshCountdown] = useState(AUTO_REFRESH_SECONDS);
  const [error, setError] = useState<string | null>(null);
  const [actioningId, setActioningId] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<PendingOrder | null>(null);
  const [rejectReason, setRejectReason] = useState<string>(
    "Atelier capacity or design constraint. Full refund initiated if prepaid."
  );

  // ---------------------------------------------------------------------------
  // Fetch pending & history orders
  // ---------------------------------------------------------------------------

  const fetchPendingOrders = useCallback(async (silent = false) => {
    if (silent) {
      setIsSyncing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    const headers = {
      Authorization: `Bearer ${getAuthToken()}`,
      "Content-Type": "application/json",
    };
    try {
      const [pendingRes, historyRes] = await Promise.all([
        fetch(`${API_BASE}/sales/approvals/pending`, { headers, cache: "no-store" }),
        fetch(`${API_BASE}/sales/approvals/history`, { headers, cache: "no-store" }).catch(() => null),
      ]);
      if (!pendingRes.ok) {
        throw new Error(`Server returned ${pendingRes.status}`);
      }
      const json = await pendingRes.json();
      const data: PendingOrder[] = Array.isArray(json.data) ? json.data : [];
      setPendingOrders(data);

      if (historyRes && historyRes.ok) {
        const hJson = await historyRes.json().catch(() => ({}));
        const hData = hJson?.data;
        if (Array.isArray(hData)) {
          setApprovedOrders(
            hData.filter((o: PendingOrder) =>
              ["APPROVED_FOR_PRODUCTION", "BAKING", "DECORATING", "COMPLETED_QA", "READY_FOR_HANDOFF", "READY_FOR_PICKUP", "OUT_FOR_DELIVERY", "DELIVERED", "COMPLETED"].includes(
                String(o.order_status || "").toUpperCase()
              )
            )
          );
          setClarificationOrders(
            hData.filter((o: PendingOrder) =>
              String(o.order_status || "").toUpperCase().includes("CLARIFICATION")
            )
          );
          setRejectedOrders(
            hData.filter((o: PendingOrder) =>
              ["CANCELLED", "REJECTED"].includes(String(o.order_status || "").toUpperCase())
            )
          );
        } else if (hData && typeof hData === "object") {
          setApprovedOrders(Array.isArray(hData.approved) ? hData.approved : []);
          setClarificationOrders(Array.isArray(hData.clarification) ? hData.clarification : []);
          setRejectedOrders(Array.isArray(hData.rejected) ? hData.rejected : []);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load orders");
    } finally {
      if (silent) {
        setIsSyncing(false);
      } else {
        setLoading(false);
      }
      setRefreshCountdown(AUTO_REFRESH_SECONDS);
    }
  }, []);

  useEffect(() => {
    fetchPendingOrders(false);
    const onRefresh = () => {
      setRefreshCountdown(AUTO_REFRESH_SECONDS);
      fetchPendingOrders(true);
    };
    window.addEventListener("sales-refresh", onRefresh);
    window.addEventListener("focus", onRefresh);
    const tick = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        return;
      }
      setRefreshCountdown((prev) => {
        if (prev <= 1) {
          void fetchPendingOrders(true);
          return AUTO_REFRESH_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      clearInterval(tick);
      window.removeEventListener("sales-refresh", onRefresh);
      window.removeEventListener("focus", onRefresh);
    };
  }, [fetchPendingOrders]);

  // ---------------------------------------------------------------------------
  // Approve / Reject
  // ---------------------------------------------------------------------------

  const handleApprove = async (orderId: string) => {
    setActioningId(orderId);
    setError(null);
    setBannerMsg(null);
    try {
      const res = await fetch(`${API_BASE}/sales/approvals/action`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${getAuthToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ order_id: orderId, approved: true, note: "Approved" }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.detail || json?.message || `Approve failed: ${res.status}`);
      }
      setBannerMsg(json?.message || "Order approved and dispatched to production.");
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("sales-refresh"));
        window.dispatchEvent(new CustomEvent("admin-refresh"));
      }
      await fetchPendingOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Approve action failed");
    } finally {
      setActioningId(null);
    }
  };

  const openRejectModal = (order: PendingOrder) => {
    setRejectTarget(order);
    setRejectReason("Atelier capacity or design constraint. Full refund initiated if prepaid.");
  };

  const handleConfirmReject = async () => {
    if (!rejectTarget) return;
    const orderId = rejectTarget.order_id;
    const payMethod = String(rejectTarget.pay_method || "").toUpperCase();
    const payStatus = String(rejectTarget.pay_status || "").toUpperCase();
    const isPaidVietQr =
      !rejectTarget.is_cod &&
      payMethod !== "COD" &&
      (payStatus === "PAID" || payStatus === "SUCCESS" || payStatus === "SETTLED");

    setActioningId(orderId);
    setError(null);
    setBannerMsg(null);
    try {
      const res = await fetch(`${API_BASE}/sales/approvals/action`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${getAuthToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          order_id: orderId,
          approved: false,
          rejection_reason: rejectReason.trim() || "No reason provided",
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.detail || json?.message || `Reject failed: ${res.status}`);
      }
      setRejectTarget(null);
      setBannerMsg(
        isPaidVietQr
          ? `Order #${rejectTarget.order_code} rejected. VietQR payment marked REFUNDED and deducted from Sales & Admin Net Revenue.`
          : `Order #${rejectTarget.order_code} rejected and cancelled cleanly.`
      );
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("sales-refresh"));
        window.dispatchEvent(new CustomEvent("admin-refresh"));
      }
      await fetchPendingOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reject action failed");
    } finally {
      setActioningId(null);
    }
  };

  // ---------------------------------------------------------------------------
  // Derived / filtered list
  // ---------------------------------------------------------------------------

  const tabOrders =
    activeTab === "approved"
      ? approvedOrders
      : activeTab === "clarification"
      ? clarificationOrders
      : activeTab === "rejected"
      ? rejectedOrders
      : pendingOrders;

  const filteredOrders = tabOrders.filter((o) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      o.order_code.toLowerCase().includes(q) ||
      o.customer_name.toLowerCase().includes(q) ||
      o.customer_phone.toLowerCase().includes(q)
    );
  });

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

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
              onClick={() => void fetchPendingOrders(false)}
              disabled={loading}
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
              <span className="material-symbols-outlined absolute left-2.5 top-1/2 -translate-y-1/2 text-[#71594D] text-[16px] pointer-events-none">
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
              <span>{new Date().toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</span>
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
                {pendingOrders.length}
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
              <span>Approved ({approvedOrders.length})</span>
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
              <span>Clarification ({clarificationOrders.length})</span>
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
              <span>Rejected &amp; Refunded ({rejectedOrders.length})</span>
            </button>
          </div>
        </div>

        {bannerMsg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[16px] text-emerald-700">check_circle</span>
              <span>{bannerMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setBannerMsg(null)}
              className="text-emerald-700 hover:text-emerald-950 font-bold cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {/* Actionable Order Data Table - Stretched Full Width & Evenly Spaced */}
        <div className="w-full rounded-2xl bg-white border border-[#7A3E2D]/20 shadow-xs overflow-hidden">
          <div className="w-full overflow-x-auto min-w-0">
            <table className="table-fixed w-full border-collapse text-left">
              <colgroup>
                <col style={{ width: "13%" }} />
                <col style={{ width: "10%" }} />
                <col style={{ width: "14%" }} />
                <col style={{ width: "8%" }} />
                <col style={{ width: "29%" }} />
                <col style={{ width: "12%" }} />
                <col style={{ width: "14%" }} />
              </colgroup>
              <thead>
                <tr className="bg-[#F3EDE9] text-[#7A3E2D] font-bold text-[11px] uppercase tracking-wider h-11 border-b border-[#7A3E2D]/30">
                  <th className="px-3.5 py-3 align-middle text-left font-bold">ORDER CODE</th>
                  <th className="px-3 py-3 align-middle text-left font-bold">PLACED TIME</th>
                  <th className="px-3.5 py-3 align-middle text-left font-bold">CUSTOMER</th>
                  <th className="px-2 py-3 align-middle text-center font-bold">SKETCH / ITEM</th>
                  <th className="px-3.5 py-3 align-middle text-left font-bold">CAKE SPECIFICATIONS</th>
                  <th className="px-3 py-3 align-middle text-left font-bold">PAYMENT</th>
                  <th className="px-3.5 py-3 align-middle text-right font-bold pr-4">DECISION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#7A3E2D]/15 font-body text-xs text-[#1D1B19]">
                {/* Loading state */}
                {loading && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-[#71594D] text-xs">
                      <span className="material-symbols-outlined text-[20px] animate-spin inline-block mr-2">
                        progress_activity
                      </span>
                      Loading pending orders…
                    </td>
                  </tr>
                )}

                {/* Error state */}
                {!loading && error && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-red-600 text-xs">
                      <span className="material-symbols-outlined text-[20px] inline-block mr-2">error</span>
                      {error}
                      <button
                        className="ml-3 underline text-[#4C0816] cursor-pointer"
                        onClick={() => void fetchPendingOrders(false)}
                        type="button"
                      >
                        Retry
                      </button>
                    </td>
                  </tr>
                )}

                {/* Empty state */}
                {!loading && !error && filteredOrders.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-[#71594D] text-xs">
                      No orders found in this tab.
                    </td>
                  </tr>
                )}

                {/* Dynamic rows from API */}
                {!loading &&
                  !error &&
                  filteredOrders.map((order) => {
                    const isActioning = actioningId === order.order_id;
                    const payMethodUpper = String(order.pay_method || "").toUpperCase();
                    const payStatusUpper = String(order.pay_status || "").toUpperCase();
                    const isOrderCancelled =
                      ["CANCELLED", "REJECTED"].includes(String(order.order_status || "").toUpperCase()) ||
                      payStatusUpper === "REFUNDED";
                    const isCod = Boolean(
                      order.is_cod || payMethodUpper === "COD" || payMethodUpper === "COD_SALES_CHECKOUT"
                    );
                    const isPaid =
                      payStatusUpper === "PAID" ||
                      payStatusUpper === "SUCCESS" ||
                      payStatusUpper === "SETTLED";
                    const isShowcaseTreat =
                      (order as any).is_ready_to_eat === true ||
                      (order.custom_specs as any)?.Category === "Showcase Ready Pastry";
                    return (
                      <tr
                        key={order.order_id}
                        className="h-14 hover:bg-[#FFF8F4]/80 transition-colors"
                      >
                        {/* Order Code */}
                        <td className="px-3.5 py-3 align-middle whitespace-nowrap">
                          <span className="font-mono font-bold text-[#4C0816] text-xs">
                            {order.order_code}
                          </span>
                        </td>

                        {/* Placed Time */}
                        <td className="px-3 py-3 align-middle whitespace-nowrap">
                          <div className="flex flex-col leading-tight">
                            <span className="text-xs text-[#1D1B19] font-semibold">
                              {formatTime(order.created_at)}
                            </span>
                            <span className="text-[10px] text-[#B45309] font-medium flex items-center gap-1 mt-0.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse" />
                              {timeAgo(order.created_at)}
                            </span>
                          </div>
                        </td>

                        {/* Customer */}
                        <td className="px-3.5 py-3 align-middle">
                          <div className="flex flex-col leading-tight max-w-full">
                            <span className="font-semibold text-xs text-[#1D1B19] truncate">
                              {order.customer_name}
                            </span>
                            <span className="text-[11px] font-mono text-[#71594D] mt-0.5">
                              {order.customer_phone}
                            </span>
                          </div>
                        </td>

                        {/* Sketch / Item Thumbnail */}
                        <td className="px-2 py-3 align-middle text-center">
                          <div className="inline-flex items-center justify-center">
                            {(order.image_url || order.concept_img_url || order.cake_design_id) ? (
                              <img
                                className="w-10 h-10 rounded-lg border border-[#7A3E2D]/30 object-cover shadow-xs"
                                src={order.image_url || order.concept_img_url || `${API_BASE}/cake-designs/${order.cake_design_id}/thumbnail`}
                                alt="Item / Sketch"
                                onError={(e) => {
                                  (e.currentTarget as HTMLImageElement).src =
                                    "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=300";
                                }}
                              />
                            ) : (
                              <span className="w-10 h-10 rounded-lg border border-[#7A3E2D]/30 bg-[#FFF8F4] flex items-center justify-center">
                                <span className="material-symbols-outlined text-[18px] text-[#7A3E2D]/40">
                                  bakery_dining
                                </span>
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Cake Specifications */}
                        <td className="px-3.5 py-3 align-middle">
                          <div className="flex flex-col leading-tight pr-3">
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-xs text-[#1D1B19] truncate max-w-[240px]">
                                {truncate(order.ai_prompt, 45)}
                              </span>
                              {isShowcaseTreat && (
                                <span className="bg-amber-100 text-amber-900 border border-amber-300 text-[9px] font-bold px-1.5 py-0.2 rounded uppercase tracking-wider shrink-0">
                                  Showcase Treat
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-[#71594D] font-medium truncate mt-0.5">
                              {order.custom_specs
                                ? Object.entries(order.custom_specs)
                                    .slice(0, 2)
                                    .map(([k, v]) => `${k}: ${v}`)
                                    .join(" • ")
                                : "—"}
                            </span>
                          </div>
                        </td>

                        {/* Payment */}
                        <td className="px-3 py-3 align-middle whitespace-nowrap">
                          <div className="flex flex-col gap-0.5 leading-tight">
                            {isOrderCancelled && !isCod ? (
                              <span className="bg-red-50 text-red-700 border border-red-200 text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1 shadow-xs whitespace-nowrap w-fit">
                                <span className="material-symbols-outlined text-[12px]">undo</span>
                                Refunded (VietQR)
                              </span>
                            ) : isOrderCancelled ? (
                              <span className="bg-stone-100 text-stone-700 border border-stone-200 text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1 shadow-xs whitespace-nowrap w-fit">
                                <span className="material-symbols-outlined text-[12px]">cancel</span>
                                Cancelled (COD)
                              </span>
                            ) : isCod && !isPaid ? (
                              <span className="bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B]/30 text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1 shadow-xs whitespace-nowrap w-fit">
                                <span className="material-symbols-outlined text-[12px]">payments</span>
                                Cash on Delivery (COD)
                              </span>
                            ) : isCod && isPaid ? (
                              <span className="bg-[#D8F3DC] text-[#2D6A4F] text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1 shadow-xs whitespace-nowrap w-fit">
                                <span className="material-symbols-outlined text-[12px]">payments</span>
                                Cash Settled
                              </span>
                            ) : !isPaid ? (
                              <span className="bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B]/30 text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1 shadow-xs whitespace-nowrap w-fit">
                                <span className="material-symbols-outlined text-[12px]">schedule</span>
                                Awaiting VietQR
                              </span>
                            ) : (
                              <span className="bg-[#D8F3DC] text-[#2D6A4F] text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1 shadow-xs whitespace-nowrap w-fit">
                                <span className="material-symbols-outlined text-[12px]">check_circle</span>
                                Paid (VietQR)
                              </span>
                            )}
                            <span className="font-mono text-[11px] text-[#71594D] font-semibold px-0.5">
                              {formatVND(order.grand_total)}
                            </span>
                          </div>
                        </td>

                        {/* Decision */}
                        <td className="px-3.5 py-3 align-middle text-right whitespace-nowrap pr-4">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              href={`/sales/feasibility/${order.order_id}`}
                              className="h-7 px-3 rounded-full bg-[#4C0816] text-white text-[11px] font-bold shadow-xs hover:bg-[#280006] transition-all inline-flex items-center justify-center active:scale-95 cursor-pointer whitespace-nowrap"
                            >
                              <span>Inspect</span>
                            </Link>
                            {activeTab === "pending" && (
                              <>
                                <button
                                  type="button"
                                  disabled={isActioning}
                                  onClick={() => handleApprove(order.order_id)}
                                  className="h-7 w-7 rounded-full bg-emerald-600 text-white text-xs font-bold shadow-xs hover:bg-emerald-700 transition-all inline-flex items-center justify-center active:scale-95 cursor-pointer whitespace-nowrap disabled:opacity-50"
                                  title="Quick Approve"
                                >
                                  <span className="material-symbols-outlined text-[14px]">check</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={isActioning}
                                  onClick={() => openRejectModal(order)}
                                  className="h-7 w-7 rounded-full bg-red-600 text-white text-xs font-bold shadow-xs hover:bg-red-700 transition-all inline-flex items-center justify-center active:scale-95 cursor-pointer whitespace-nowrap disabled:opacity-50"
                                  title="Reject"
                                >
                                  <span className="material-symbols-outlined text-[14px]">close</span>
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>

          {/* Table Pagination & Quick Summary Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-3 bg-[#F3EDE9] border-t border-[#7A3E2D]/20 text-[#71594D] text-xs">
            <div className="flex items-center gap-2">
              <span>
                Showing{" "}
                <strong className="text-[#4C0816] font-bold">
                  {filteredOrders.length}
                </strong>{" "}
                of <strong>{tabOrders.length}</strong> orders
              </span>
              <span className="hidden sm:inline-block w-1 h-1 rounded-full bg-[#7A3E2D]/40" />
              <button
                type="button"
                onClick={() => void fetchPendingOrders(true)}
                title="Refresh queue now"
                className="flex items-center gap-1 text-[11px] font-medium text-[#71594D] hover:text-[#4C0816] transition-colors cursor-pointer"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                {isSyncing ? (
                  <span className="font-semibold text-[#4C0816]">Refreshing...</span>
                ) : (
                  <>
                    Auto-refresh in{" "}
                    <span className="font-mono font-bold text-[#4C0816]">
                      {refreshCountdown}s
                    </span>
                  </>
                )}
              </button>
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

      {rejectTarget && (
        <div className="fixed inset-0 z-50 bg-[#280006]/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border-[1.5px] border-[#B91C1C] p-6 max-w-lg w-full shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between pb-3 border-b border-red-200">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#B91C1C] text-[22px]">warning</span>
                <h3 className="font-display text-lg font-bold text-[#B91C1C]">
                  Reject Order #{rejectTarget.order_code}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="text-[#71594D] hover:text-[#B91C1C] cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {(() => {
              const pm = String(rejectTarget.pay_method || "").toUpperCase();
              const ps = String(rejectTarget.pay_status || "").toUpperCase();
              const isPaidQr =
                !rejectTarget.is_cod &&
                pm !== "COD" &&
                (ps === "PAID" || ps === "SUCCESS" || ps === "SETTLED");
              return (
                <div
                  className={`p-3 rounded-xl text-xs flex flex-col gap-1 border ${
                    isPaidQr
                      ? "bg-red-50 border-red-200 text-red-950"
                      : "bg-amber-50 border-amber-200 text-amber-950"
                  }`}
                >
                  <span className="font-bold">
                    {isPaidQr
                      ? "Paid VietQR Order — 100% Refund & Revenue Rollback"
                      : "Unpaid Order Cancellation"}
                  </span>
                  <p>
                    {isPaidQr
                      ? `Rejecting this order marks the ${formatVND(rejectTarget.grand_total)} VietQR payment as REFUNDED, notifies the customer, and deducts it from Sales & Admin Net Revenue immediately.`
                      : `Rejecting this order cancels production and releases the workshop slot (0 VND refund required).`}
                  </p>
                </div>
              );
            })()}

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-[#1D1B19]">Rejection Reason:</label>
              <textarea
                rows={2}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="w-full p-3 bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl text-xs text-[#1D1B19] focus:outline-none focus:ring-2 focus:ring-red-600 resize-none"
                placeholder="Enter rejection reason..."
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                disabled={actioningId === rejectTarget.order_id}
                className="px-4 py-2 rounded-lg text-xs font-bold text-[#71594D] hover:bg-[#F3EDE9] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                disabled={actioningId === rejectTarget.order_id}
                className="px-4 py-2.5 rounded-full bg-[#B91C1C] hover:bg-red-800 text-white text-xs font-bold shadow cursor-pointer disabled:opacity-50"
              >
                {actioningId === rejectTarget.order_id ? "Processing..." : "Confirm Reject & Refund"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
