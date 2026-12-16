"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import apiClient from "@/utils/apiClient";

export interface RevenueLineItem {
  name: string;
  type: string;
  qty: number;
  baseSizePrice: number;
  tierSurcharge: number;
  spongeSurcharge: number;
  frostingSurcharge: number;
  accessoriesTotal: number;
  lineTotal: number;
}

export interface SettledOrderRecord {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  settledAt: string;
  channel: "BESPOKE_STUDIO" | "WEB_CATALOG" | "COUNTER_POS";
  paymentMethod: "VIETQR_SEPAY" | "COUNTER_CASH" | "COD";
  sepayRef: string;
  subtotal: number;
  includedVat?: number;
  voucherDiscount: number;
  voucherCode?: string | null;
  shippingFee: number;
  netSettled: number;
  items: RevenueLineItem[];
}

export interface WeeklyBucket {
  week: string;
  bespokeRevenue: number;
  catalogRevenue: number;
  totalOrders: number;
}

export interface CategoryBucket {
  category: string;
  revenueVnd: number;
  ordersCount: number;
  sharePct: number;
  color: string;
}

export interface RevenueAnalyticsPayload {
  gross_revenue: number;
  settled_count: number;
  aov: number;
  gross_margin_pct: number;
  bespoke_revenue: number;
  catalog_revenue: number;
  bespoke_count: number;
  catalog_count: number;
  bespoke_share_pct: number;
  catalog_share_pct: number;
  weekly_revenue: WeeklyBucket[];
  category_revenue: CategoryBucket[];
  settled_orders: SettledOrderRecord[];
}

export default function AdminRevenueView() {
  const [data, setData] = useState<RevenueAnalyticsPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedChannel, setSelectedChannel] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedOrder, setSelectedOrder] = useState<SettledOrderRecord | null>(null);
  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [exportFormat, setExportFormat] = useState<"json" | "csv">("json");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const fetchRevenue = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res: any = await apiClient.get("/admin/revenue");
      const payload = res?.data || res;
      if (payload && typeof payload.gross_revenue === "number") {
        setData(payload);
      }
    } catch (err: any) {
      if (!silent) showToast(err?.message || "Failed to load revenue analytics.");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchRevenue(false);
    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      void fetchRevenue(true);
    }, 15000);
    const onRefresh = () => void fetchRevenue(true);
    window.addEventListener("focus", onRefresh);
    window.addEventListener("admin-refresh", onRefresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", onRefresh);
      window.removeEventListener("admin-refresh", onRefresh);
    };
  }, [fetchRevenue]);

  const settledOrders = data?.settled_orders || [];
  const weeklyData = data?.weekly_revenue || [];
  const categoryData = data?.category_revenue || [];

  const filteredOrders = settledOrders.filter((ord) => {
    const q = searchQuery.trim().toLowerCase();
    const itemSummary = (ord.items || []).map((i) => i.name).join(" ").toLowerCase();
    const matchesSearch =
      !q ||
      ord.orderCode.toLowerCase().includes(q) ||
      ord.customerName.toLowerCase().includes(q) ||
      ord.customerPhone.toLowerCase().includes(q) ||
      ord.sepayRef.toLowerCase().includes(q) ||
      itemSummary.includes(q);

    if (!matchesSearch) return false;
    if (selectedChannel === "ALL") return true;
    return ord.channel === selectedChannel;
  });

  const channelMeta = (ch: SettledOrderRecord["channel"]) => {
    if (ch === "BESPOKE_STUDIO") {
      return {
        label: "Custom Studio",
        bg: "bg-[#4C0816]/10",
        text: "text-[#4C0816]",
      };
    }
    if (ch === "COUNTER_POS") {
      return {
        label: "Counter Checkout",
        bg: "bg-[#2D6A4F]/10",
        text: "text-[#2D6A4F]",
      };
    }
    return {
      label: "Cake Menu",
      bg: "bg-[#B45309]/10",
      text: "text-[#B45309]",
    };
  };

  const paymentMethodLabel = (pm: SettledOrderRecord["paymentMethod"]) => {
    if (pm === "VIETQR_SEPAY") return "VietQR SePay";
    if (pm === "COUNTER_CASH") return "Counter Cash";
    return "Delivery COD";
  };

  const handleDownloadReport = () => {
    if (!data) return;
    if (exportFormat === "json") {
      const content =
        "data:text/json;charset=utf-8," +
        encodeURIComponent(
          JSON.stringify(
            {
              reportTitle: "CustomCakeAI - Real Revenue Ledger",
              exportedAt: new Date().toISOString(),
              grossRevenue: data.gross_revenue,
              settledOrdersCount: data.settled_count,
              averageOrderValue: data.aov,
              bespokeRevenue: data.bespoke_revenue,
              catalogRevenue: data.catalog_revenue,
              orders: filteredOrders,
            },
            null,
            2
          )
        );
      const a = document.createElement("a");
      a.setAttribute("href", content);
      a.setAttribute("download", "customcakeai_revenue_report.json");
      document.body.appendChild(a);
      a.click();
      a.remove();
    } else {
      const headers = [
        "OrderCode",
        "CustomerName",
        "CustomerPhone",
        "SettledAt",
        "Channel",
        "PaymentMethod",
        "Reference",
        "SubtotalVND",
        "VoucherDiscountVND",
        "ShippingFeeVND",
        "NetSettledVND",
      ];
      const rows = filteredOrders.map((o) =>
        [
          o.orderCode,
          `"${o.customerName.replace(/"/g, '""')}"`,
          o.customerPhone,
          o.settledAt,
          o.channel,
          o.paymentMethod,
          o.sepayRef,
          o.subtotal,
          o.voucherDiscount,
          o.shippingFee,
          o.netSettled,
        ].join(",")
      );
      const csvContent =
        "data:text/csv;charset=utf-8," + encodeURIComponent([headers.join(","), ...rows].join("\n"));
      const a = document.createElement("a");
      a.setAttribute("href", csvContent);
      a.setAttribute("download", "customcakeai_revenue_report.csv");
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
    setShowExportModal(false);
    showToast(`Exported ${filteredOrders.length} settled orders (${exportFormat.toUpperCase()}).`);
  };

  const grossRev = data?.gross_revenue || 0;
  const settledCount = data?.settled_count || 0;
  const aov = data?.aov || 0;
  const bespokeRev = data?.bespoke_revenue || 0;
  const catalogRev = data?.catalog_revenue || 0;
  const bespokePct = data?.bespoke_share_pct || 0;
  const catalogPct = data?.catalog_share_pct || 0;

  return (
    <>
      <div className="w-full flex flex-col gap-5 text-[#1D1B19] animate-fade-in">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#7A3E2D]/20">
          <div>
            <h1 className="font-headline text-xl sm:text-2xl text-[#4C0816] font-bold tracking-tight">
              Revenue Analytics &amp; Customer Order Ledger
            </h1>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-center shrink-0">
            <button
              type="button"
              onClick={() => void fetchRevenue(false)}
              className="h-9 px-3.5 rounded-xl bg-white border border-[#7A3E2D]/30 hover:bg-[#FFF8F4] text-[#4C0816] text-xs font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">refresh</span>
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => setShowExportModal(true)}
              className="h-9 px-4 rounded-xl bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px] text-[#FFDEA4]">file_download</span>
              <span>Export Ledger</span>
            </button>
          </div>
        </header>

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <article className="bg-white rounded-xl border border-[#7A3E2D]/40 p-4 flex flex-col justify-between shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] uppercase tracking-wider text-[#71594D] font-bold">
                Total Revenue
              </span>
              <span className="bg-[#D8F3DC] text-[#2D6A4F] text-[10px] font-bold px-2 py-0.5 rounded">
                {settledCount} Orders
              </span>
            </div>
            <div className="mt-2 font-headline text-2xl font-bold text-[#4C0816]">
              {grossRev.toLocaleString("vi-VN")} <span className="text-xs font-sans text-[#71594D]">₫</span>
            </div>
            <div className="pt-2 mt-2 border-t border-[#7A3E2D]/10 text-[11px] text-[#71594D] flex items-center justify-between">
              <span>All paid &amp; active orders</span>
              <span className="font-mono font-bold text-[#2D6A4F]">Live</span>
            </div>
          </article>

          <article className="bg-white rounded-xl border border-[#7A3E2D]/40 p-4 flex flex-col justify-between shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] uppercase tracking-wider text-[#71594D] font-bold">
                Average Order Value
              </span>
              <span className="bg-[#FEF3C7] text-[#92400E] text-[10px] font-bold px-2 py-0.5 rounded">
                Per Order
              </span>
            </div>
            <div className="mt-2 font-headline text-2xl font-bold text-[#4C0816]">
              {aov.toLocaleString("vi-VN")} <span className="text-xs font-sans text-[#71594D]">₫</span>
            </div>
            <div className="pt-2 mt-2 border-t border-[#7A3E2D]/10 text-[11px] text-[#71594D]">
              Average across {settledCount} orders
            </div>
          </article>

          <article className="bg-white rounded-xl border border-[#7A3E2D]/40 p-4 flex flex-col justify-between shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] uppercase tracking-wider text-[#71594D] font-bold">
                Custom Studio
              </span>
              <span className="bg-[#EDCDBE] text-[#4C0816] text-[10px] font-bold px-2 py-0.5 rounded">
                {data?.bespoke_count || 0} Custom
              </span>
            </div>
            <div className="mt-2 font-headline text-2xl font-bold text-[#4C0816]">
              {bespokeRev.toLocaleString("vi-VN")} <span className="text-xs font-sans text-[#71594D]">₫</span>
            </div>
            <div className="pt-2 mt-2 border-t border-[#7A3E2D]/10 text-[11px] text-[#71594D]">
              {bespokePct}% of total revenue
            </div>
          </article>

          <article className="bg-white rounded-xl border border-[#7A3E2D]/40 p-4 flex flex-col justify-between shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] uppercase tracking-wider text-[#71594D] font-bold">
                Cake Menu
              </span>
              <span className="bg-[#FEF3C7] text-[#B45309] text-[10px] font-bold px-2 py-0.5 rounded">
                {data?.catalog_count || 0} Menu
              </span>
            </div>
            <div className="mt-2 font-headline text-2xl font-bold text-[#B45309]">
              {catalogRev.toLocaleString("vi-VN")} <span className="text-xs font-sans text-[#71594D]">₫</span>
            </div>
            <div className="pt-2 mt-2 border-t border-[#7A3E2D]/10 text-[11px] text-[#71594D]">
              {catalogPct}% of total revenue
            </div>
          </article>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <section className="lg:col-span-7 bg-white rounded-xl border border-[#7A3E2D]/40 p-4 shadow-2xs flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between border-b border-[#7A3E2D]/15 pb-2.5">
              <div>
                <h2 className="font-headline text-base font-bold text-[#4C0816]">
                  Weekly Revenue Progression (Million VND)
                </h2>
                <p className="text-[11px] text-[#71594D]">
                  Custom Studio vs Cake Menu orders grouped by week of month.
                </p>
              </div>
              <span className="text-[11px] font-bold text-[#4C0816] font-mono bg-[#FFF8F4] px-2.5 py-1 rounded-lg border border-[#7A3E2D]/20">
                {(grossRev / 1000000).toFixed(2)}M ₫ Total
              </span>
            </div>

            <div className="h-[220px] w-full">
              {weeklyData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-[#71594D] bg-[#FFF8F4]/50 rounded-xl border border-dashed border-[#7A3E2D]/20">
                  No settled revenue recorded yet.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyData} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                    <XAxis dataKey="week" tick={{ fontSize: 11, fill: "#71594D" }} stroke="#DAC1C1" />
                    <YAxis
                      tickFormatter={(val) => `${Number(val).toFixed(1)}M`}
                      tick={{ fontSize: 11, fill: "#71594D" }}
                      stroke="#DAC1C1"
                    />
                    <Tooltip
                      formatter={(value: any) => [`${(Number(value) * 1000000).toLocaleString("vi-VN")} ₫`, "Revenue"]}
                      contentStyle={{
                        backgroundColor: "#FFF8F4",
                        borderColor: "#7A3E2D",
                        borderRadius: "10px",
                        fontSize: "11px",
                        fontWeight: "bold",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "4px" }} />
                    <Bar dataKey="bespokeRevenue" name="Custom Studio (M ₫)" stackId="a" fill="#4C0816" radius={[0, 0, 0, 0]} />
                    <Bar dataKey="catalogRevenue" name="Cake Menu (M ₫)" stackId="a" fill="#B45309" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </section>

          <section className="lg:col-span-5 bg-white rounded-xl border border-[#7A3E2D]/40 p-4 shadow-2xs flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between border-b border-[#7A3E2D]/15 pb-2.5">
              <div>
                <h2 className="font-headline text-base font-bold text-[#4C0816]">
                  Revenue by Product Category
                </h2>
                <p className="text-[11px] text-[#71594D]">
                  Share across custom blueprints and catalog lines.
                </p>
              </div>
              <span className="bg-[#EDCDBE] text-[#4C0816] text-[10px] font-bold px-2 py-0.5 rounded">
                {categoryData.length} Lines
              </span>
            </div>

            <div className="h-[165px] w-full flex items-center justify-center relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={72}
                    paddingAngle={3}
                    dataKey="revenueVnd"
                    nameKey="category"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: any) => [`${Number(value).toLocaleString("vi-VN")} ₫`, "Revenue"]}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="font-headline text-xs font-bold text-[#4C0816]">
                  {(grossRev / 1000000).toFixed(2)}M ₫
                </span>
                <span className="text-[10px] text-[#71594D] font-mono">{settledCount} Orders</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-xs pt-1 border-t border-[#7A3E2D]/15">
              {categoryData.slice(0, 4).map((cat) => (
                <div key={cat.category} className="flex items-center gap-2 p-1.5 rounded-lg bg-[#FFF8F4]">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                  <div className="flex flex-col min-w-0">
                    <span className="font-bold text-[#1D1B19] truncate text-[11px]">{cat.category}</span>
                    <span className="text-[10px] text-[#71594D] font-mono">
                      {cat.sharePct}% • {cat.revenueVnd.toLocaleString("vi-VN")} ₫
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <section className="flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <h2 className="font-headline text-lg text-[#4C0816] font-bold">
                Customer Revenue Ledger
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-[#F3EDE9] text-[#7A3E2D] font-mono text-xs font-bold border border-[#7A3E2D]/20">
                {filteredOrders.length} Orders
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search customer, code, phone..."
                  className="pl-9 pr-3 py-1.5 text-xs bg-white border border-[#7A3E2D]/30 rounded-xl text-[#1D1B19] placeholder:text-gray-400 focus:outline-none focus:border-[#4C0816] w-48 sm:w-56"
                />
                <span className="material-symbols-outlined text-[15px] text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2">
                  search
                </span>
              </div>

              <div className="inline-flex rounded-xl bg-[#F3EDE9] p-0.5 border border-[#7A3E2D]/20 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setSelectedChannel("ALL")}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    selectedChannel === "ALL" ? "bg-white text-[#4C0816] shadow-2xs" : "text-[#71594D]"
                  }`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedChannel("BESPOKE_STUDIO")}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    selectedChannel === "BESPOKE_STUDIO" ? "bg-white text-[#4C0816] shadow-2xs" : "text-[#71594D]"
                  }`}
                >
                  Custom Studio
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedChannel("WEB_CATALOG")}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    selectedChannel === "WEB_CATALOG" ? "bg-white text-[#B45309] shadow-2xs" : "text-[#71594D]"
                  }`}
                >
                  Cake Menu
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedChannel("COUNTER_POS")}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    selectedChannel === "COUNTER_POS" ? "bg-white text-[#2D6A4F] shadow-2xs" : "text-[#71594D]"
                  }`}
                >
                  Counter Checkout
                </button>
              </div>
            </div>
          </div>

          <div className="w-full overflow-x-auto rounded-xl border border-[#7A3E2D]/50 bg-white shadow-2xs">
            <table className="w-full min-w-[880px] table-fixed border-collapse text-left">
              <colgroup>
                <col style={{ width: "16%" }} />
                <col style={{ width: "22%" }} />
                <col style={{ width: "28%" }} />
                <col style={{ width: "13%" }} />
                <col style={{ width: "13%" }} />
                <col style={{ width: "8%" }} />
              </colgroup>
              <thead>
                <tr className="bg-[#F3EDE9] text-[#7A3E2D] font-bold text-[11px] uppercase tracking-wider h-10 border-b border-[#7A3E2D]/30">
                  <th className="px-3.5 py-2.5 align-middle">Order &amp; Date</th>
                  <th className="px-3.5 py-2.5 align-middle">Customer &amp; Channel</th>
                  <th className="px-3.5 py-2.5 align-middle">Items Purchased</th>
                  <th className="px-3.5 py-2.5 align-middle">Payment Ref</th>
                  <th className="px-3.5 py-2.5 align-middle">Net Settled</th>
                  <th className="px-3.5 py-2.5 align-middle text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#7A3E2D]/15 text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[#71594D]">
                      Loading revenue ledger...
                    </td>
                  </tr>
                ) : filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[#71594D] italic">
                      {settledOrders.length === 0
                        ? "No settled orders recorded yet (0 VND net revenue)."
                        : "No settled customer orders match the current filter."}
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((ord) => {
                    const meta = channelMeta(ord.channel);
                    const summaryText = (ord.items || [])
                      .map((it) => `${it.qty}x ${it.name}`)
                      .join(", ");
                    return (
                      <tr key={ord.id} className="hover:bg-[#FFF8F4]/80 transition-colors">
                        <td className="px-3.5 py-2.5 align-middle whitespace-nowrap">
                          <div className="flex flex-col">
                            <span className="font-mono font-bold text-[#4C0816]">{ord.orderCode}</span>
                            <span className="text-[11px] text-gray-500">{ord.settledAt}</span>
                          </div>
                        </td>
                        <td className="px-3.5 py-2.5 align-middle">
                          <div className="flex flex-col">
                            <span className="font-bold text-[#1D1B19] truncate">{ord.customerName}</span>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="text-[10px] text-[#71594D] font-mono">{ord.customerPhone}</span>
                              <span
                                className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${meta.bg} ${meta.text}`}
                              >
                                {meta.label}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-3.5 py-2.5 align-middle">
                          <p className="text-xs text-[#544243] font-medium truncate" title={summaryText}>
                            {summaryText || "Artisanal Cake Order"}
                          </p>
                          {ord.voucherDiscount > 0 && (
                            <span className="text-[10px] text-[#2D6A4F] font-semibold">
                              Voucher {ord.voucherCode ? `(${ord.voucherCode})` : ""}: -{ord.voucherDiscount.toLocaleString("vi-VN")} ₫
                            </span>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 align-middle whitespace-nowrap">
                          <div className="flex flex-col">
                            <span className="font-bold text-[#1D1B19] text-[11px]">
                              {paymentMethodLabel(ord.paymentMethod)}
                            </span>
                            <span className="text-[10px] text-[#71594D] font-mono truncate">
                              {ord.sepayRef}
                            </span>
                          </div>
                        </td>
                        <td className="px-3.5 py-2.5 align-middle whitespace-nowrap">
                          <span className="font-bold font-mono text-sm text-[#4C0816]">
                            {ord.netSettled.toLocaleString("vi-VN")} ₫
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5 align-middle text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(ord)}
                            className="px-2.5 py-1 rounded-lg bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] font-bold text-xs transition-colors cursor-pointer"
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {selectedOrder && (
        <div className="fixed inset-0 z-[10000] overflow-y-auto">
          <div
            onClick={() => setSelectedOrder(null)}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity cursor-pointer"
          />
          <div className="fixed inset-0 flex items-center justify-center p-4 pointer-events-none">
            <div className="bg-white rounded-2xl border border-[#7A3E2D]/40 shadow-2xl w-full max-w-lg overflow-hidden flex flex-col p-5 gap-4 pointer-events-auto max-h-[90vh]">
              <div className="flex items-center justify-between border-b border-[#7A3E2D]/15 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px]">receipt_long</span>
                  </div>
                  <div>
                    <h3 className="font-headline text-base font-bold text-[#4C0816]">
                      Order Revenue Breakdown
                    </h3>
                    <span className="text-xs text-[#71594D] font-mono font-bold">
                      {selectedOrder.orderCode} • {selectedOrder.customerName} ({selectedOrder.customerPhone})
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-500 hover:text-black cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>

              <div className="space-y-2 overflow-y-auto pr-1 text-xs">
                {(selectedOrder.items || []).map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 flex flex-col gap-1.5"
                  >
                    <div className="flex items-center justify-between font-bold text-[#4C0816]">
                      <span>
                        {item.qty}x {item.name}
                      </span>
                      <span className="font-mono">{item.lineTotal.toLocaleString("vi-VN")} ₫</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1 text-[11px] text-[#71594D]">
                      <span>Base Sponge: {item.baseSizePrice.toLocaleString("vi-VN")} ₫</span>
                      {item.tierSurcharge > 0 && (
                        <span>Tier Surcharge: +{item.tierSurcharge.toLocaleString("vi-VN")} ₫</span>
                      )}
                      {item.spongeSurcharge > 0 && (
                        <span>Flavor Surcharge: +{item.spongeSurcharge.toLocaleString("vi-VN")} ₫</span>
                      )}
                      {item.frostingSurcharge > 0 && (
                        <span>Frosting Surcharge: +{item.frostingSurcharge.toLocaleString("vi-VN")} ₫</span>
                      )}
                      {item.accessoriesTotal > 0 && (
                        <span>Accessories: +{item.accessoriesTotal.toLocaleString("vi-VN")} ₫</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5 text-xs pt-2 border-t border-gray-100">
                <div className="flex justify-between text-[#544243]">
                  <span>Cake Subtotal:</span>
                  <span className="font-mono font-semibold">{selectedOrder.subtotal.toLocaleString("vi-VN")} ₫</span>
                </div>
                <div className="flex justify-between text-[#2D6A4F]">
                  <span>10% Confectionery VAT:</span>
                  <span className="font-mono font-semibold">
                    (Included: {(selectedOrder.includedVat ?? Math.round(Math.max(0, selectedOrder.subtotal - selectedOrder.voucherDiscount) * 10 / 110)).toLocaleString("vi-VN")} ₫)
                  </span>
                </div>
                <div className="flex justify-between text-[#544243]">
                  <span>Delivery Fee:</span>
                  <span className="font-mono font-semibold">+{selectedOrder.shippingFee.toLocaleString("vi-VN")} ₫</span>
                </div>
                {selectedOrder.voucherDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Voucher Discount {selectedOrder.voucherCode ? `(${selectedOrder.voucherCode})` : ""}:</span>
                    <span className="font-mono">-{selectedOrder.voucherDiscount.toLocaleString("vi-VN")} ₫</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-[#7A3E2D]/20 text-sm font-bold text-[#4C0816]">
                  <span>Net Settled ({paymentMethodLabel(selectedOrder.paymentMethod)}):</span>
                  <span className="font-mono">{selectedOrder.netSettled.toLocaleString("vi-VN")} ₫</span>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="px-5 py-2 rounded-xl bg-[#4C0816] text-white text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showExportModal && (
        <div className="fixed inset-0 z-[10000] overflow-y-auto">
          <div
            onClick={() => setShowExportModal(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity cursor-pointer"
          />
          <div className="fixed inset-0 flex items-center justify-center p-4 pointer-events-none">
            <div className="bg-white rounded-2xl border border-[#7A3E2D]/40 shadow-2xl w-full max-w-md overflow-hidden flex flex-col p-5 gap-4 pointer-events-auto">
              <div className="flex items-center justify-between border-b border-[#7A3E2D]/15 pb-3">
                <h3 className="font-headline text-base font-bold text-[#4C0816]">
                  Export Revenue Ledger
                </h3>
                <button
                  type="button"
                  onClick={() => setShowExportModal(false)}
                  className="w-7 h-7 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-500 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => setExportFormat("json")}
                  className={`p-3 rounded-xl border flex items-center gap-2 cursor-pointer ${
                    exportFormat === "json"
                      ? "border-[#4C0816] bg-[#FFF8F4] font-bold text-[#4C0816]"
                      : "border-gray-200 text-[#71594D]"
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">data_object</span>
                  <span>JSON Format</span>
                </button>
                <button
                  type="button"
                  onClick={() => setExportFormat("csv")}
                  className={`p-3 rounded-xl border flex items-center gap-2 cursor-pointer ${
                    exportFormat === "csv"
                      ? "border-[#4C0816] bg-[#FFF8F4] font-bold text-[#4C0816]"
                      : "border-gray-200 text-[#71594D]"
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">table_chart</span>
                  <span>CSV Spreadsheet</span>
                </button>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowExportModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#F3EDE9] text-[#4C0816] text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDownloadReport}
                  className="px-5 py-2 rounded-xl bg-[#4C0816] text-white text-xs font-bold cursor-pointer"
                >
                  Download
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-[10001] bg-[#280006] text-white px-4 py-2.5 rounded-xl shadow-xl border border-[#C9A45C]/50 flex items-center gap-2.5 text-xs">
          <span className="material-symbols-outlined text-[16px] text-[#FFDEA4]">check_circle</span>
          <span>{toastMessage}</span>
        </div>
      )}
    </>
  );
}
