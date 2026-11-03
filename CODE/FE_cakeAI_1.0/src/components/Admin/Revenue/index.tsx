"use client";

import React, { useState } from "react";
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

// ----------------------------------------------------------------------------
// INTERFACES & REVENUE TYPES (100% PURE BAKERY PRODUCT SALES)
// ----------------------------------------------------------------------------
export interface SettledOrder {
  id: string;
  orderCode: string;
  orderTime: string;
  customerName: string;
  channel: "Bespoke AI Studio" | "Signature Catalog" | "In-Boutique POS";
  specification: string;
  channelBadgeBg: string;
  channelBadgeText: string;
  cogsAmount: number;
  grossMarginPercent: number;
  paymentMethod: "VietQR SePay" | "Storefront POS" | "Counter Cash";
  settledAmount: number;
  itemBreakdown: {
    spongeCost: number;
    tiersCost: number;
    creamCost: number;
    accessoriesCost: number;
    shippingFee: number;
    voucherDiscount: number;
  };
}

export default function AdminRevenueView() {
  // 1. Weekly revenue streams dataset (Stacked Bar Chart)
  const weeklyData = [
    {
      week: "Week 1 (Oct 1-7)",
      bespoke: 12500000,
      catalog: 8000000,
      accessories: 1500000,
      total: 22000000,
    },
    {
      week: "Week 2 (Oct 8-14)",
      bespoke: 14000000,
      catalog: 9200000,
      accessories: 1800000,
      total: 25000000,
    },
    {
      week: "Week 3 (Oct 15-21)",
      bespoke: 13800000,
      catalog: 9400000,
      accessories: 1800000,
      total: 25000000,
    },
    {
      week: "Week 4 (Oct 22-31)",
      bespoke: 15200000,
      catalog: 9500000,
      accessories: 1800000,
      total: 26500000,
    },
  ];

  // 2. Revenue Breakdown by Category (Donut Pie Chart)
  const categoryData = [
    { name: "Bespoke 2D AI Studio", value: 39790000, percent: 46, color: "#4C0816" },
    { name: "Signature Cake Catalog", value: 36330000, percent: 42, color: "#B45309" },
    { name: "Toppers & Gift Boxes", value: 6920000, percent: 8, color: "#C9A45C" },
    { name: "Chilled Metro Delivery", value: 3460000, percent: 4, color: "#2D6A4F" },
  ];

  // 3. Settled Orders Ledger (34 orders MTD)
  const [settledOrders] = useState<SettledOrder[]>([
    {
      id: "ORD-881",
      orderCode: "#CC-2609-881",
      orderTime: "Today • 14:15",
      customerName: "Thạch Hoài Trang",
      channel: "Bespoke AI Studio",
      specification: "2-Tier Valrhona Chocolate & Raspberries (16cm+20cm)",
      channelBadgeBg: "bg-[#4C0816]/10",
      channelBadgeText: "text-[#4C0816]",
      cogsAmount: 220000,
      grossMarginPercent: 74.4,
      paymentMethod: "VietQR SePay",
      settledAmount: 858000,
      itemBreakdown: {
        spongeCost: 350000,
        tiersCost: 290000,
        creamCost: 110000,
        accessoriesCost: 133000,
        shippingFee: 25000,
        voucherDiscount: 50000,
      },
    },
    {
      id: "ORD-879",
      orderCode: "#CC-2609-879",
      orderTime: "Today • 13:40",
      customerName: "Lê Minh Trí",
      channel: "Signature Catalog",
      specification: "Single 20cm Kyoto Uji Matcha Opera",
      channelBadgeBg: "bg-[#B45309]/10",
      channelBadgeText: "text-[#B45309]",
      cogsAmount: 88000,
      grossMarginPercent: 72.5,
      paymentMethod: "VietQR SePay",
      settledAmount: 320000,
      itemBreakdown: {
        spongeCost: 280000,
        tiersCost: 0,
        creamCost: 40000,
        accessoriesCost: 0,
        shippingFee: 0,
        voucherDiscount: 0,
      },
    },
    {
      id: "ORD-875",
      orderCode: "#CC-2609-875",
      orderTime: "Today • 12:20",
      customerName: "Hoàng Yến",
      channel: "In-Boutique POS",
      specification: "Single 20cm Tahitian Vanilla & Fresh Strawberries",
      channelBadgeBg: "bg-[#2D6A4F]/10",
      channelBadgeText: "text-[#2D6A4F]",
      cogsAmount: 92000,
      grossMarginPercent: 71.3,
      paymentMethod: "Storefront POS",
      settledAmount: 320000,
      itemBreakdown: {
        spongeCost: 270000,
        tiersCost: 0,
        creamCost: 50000,
        accessoriesCost: 0,
        shippingFee: 0,
        voucherDiscount: 0,
      },
    },
    {
      id: "ORD-872",
      orderCode: "#CC-2609-872",
      orderTime: "Today • 11:05",
      customerName: "Nguyễn Văn Nam",
      channel: "Signature Catalog",
      specification: "Single 24cm Belgian Dark Ganache Grand Family",
      channelBadgeBg: "bg-[#B45309]/10",
      channelBadgeText: "text-[#B45309]",
      cogsAmount: 115000,
      grossMarginPercent: 74.2,
      paymentMethod: "VietQR SePay",
      settledAmount: 445000,
      itemBreakdown: {
        spongeCost: 380000,
        tiersCost: 0,
        creamCost: 40000,
        accessoriesCost: 0,
        shippingFee: 25000,
        voucherDiscount: 0,
      },
    },
    {
      id: "ORD-868",
      orderCode: "#CC-2609-868",
      orderTime: "Today • 10:15",
      customerName: "Trần Thị Mai",
      channel: "Bespoke AI Studio",
      specification: "Single 16cm Bento Silk Caramel Petite",
      channelBadgeBg: "bg-[#4C0816]/10",
      channelBadgeText: "text-[#4C0816]",
      cogsAmount: 78000,
      grossMarginPercent: 71.1,
      paymentMethod: "VietQR SePay",
      settledAmount: 270000,
      itemBreakdown: {
        spongeCost: 220000,
        tiersCost: 0,
        creamCost: 50000,
        accessoriesCost: 0,
        shippingFee: 0,
        voucherDiscount: 0,
      },
    },
  ]);

  // Filters & State
  const [selectedChannel, setSelectedChannel] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedOrderForBreakdown, setSelectedOrderForBreakdown] = useState<SettledOrder | null>(null);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportFormat, setExportFormat] = useState<"xlsx" | "csv">("xlsx");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Filtered orders
  const filteredOrders = settledOrders.filter((order) => {
    const matchesSearch =
      order.orderCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.specification.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (selectedChannel === "ALL") return true;
    if (selectedChannel === "BESPOKE" && order.channel === "Bespoke AI Studio") return true;
    if (selectedChannel === "CATALOG" && order.channel === "Signature Catalog") return true;
    if (selectedChannel === "BOUTIQUE" && order.channel === "In-Boutique POS") return true;
    return false;
  });

  // Export action
  const handleDownloadReport = () => {
    const dataStr =
      "data:text/json;charset=utf-8," +
      encodeURIComponent(
        JSON.stringify(
          {
            reportTitle: "CustomCakeAI - Atelier Revenue Report",
            period: "October 2026 (Month-to-Date)",
            grossRevenue: 86500000,
            grossMargin: 72.8,
            aov: 486000,
            ordersCount: 34,
            orders: settledOrders,
          },
          null,
          2
        )
      );
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `atelier_revenue_report_oct_2026.${exportFormat === "xlsx" ? "json" : "csv"}`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    setShowExportModal(false);
    showToast(`✓ Revenue report exported successfully (${exportFormat.toUpperCase()}).`);
  };

  return (
    <>
      <div className="w-full flex flex-col gap-6 text-[#1D1B19] animate-fade-in">
        {/* =========================================================================
            1. TOP OPERATIONAL UTILITY & PAGE HEADER BAR
           ========================================================================= */}
        <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-[#7A3E2D]/20">
          <div className="flex flex-col gap-1.5 max-w-3xl">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs uppercase tracking-wider text-[#71594D] font-bold">
                Admin Workbench
              </span>
              <span className="text-gray-300">/</span>
              <span className="text-xs uppercase tracking-wider text-[#71594D] font-bold">
                Financial Intelligence
              </span>
              <span className="text-gray-300">/</span>
              <span className="text-xs uppercase tracking-wider text-[#4C0816] font-bold px-2 py-0.5 rounded bg-[#EDCDBE]">
                Revenue Reports
              </span>
            </div>

            <h1 className="font-headline text-2xl sm:text-3xl lg:text-[32px] text-[#4C0816] font-bold tracking-tight">
              Bakery Revenue Reports &amp; Financial Performance
            </h1>

            <p className="text-xs sm:text-sm text-[#71594D] leading-relaxed">
              Consolidated operating revenue, bespoke AI cake commissions, signature catalog sales, and high-margin product contribution. Real-time sync with Atelier Storefront and SePay VietQR settlement.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start lg:self-center shrink-0">
            {/* Date Range Selector Pill */}
            <div className="h-11 px-4 rounded-xl bg-white border border-[#7A3E2D]/40 text-[#4C0816] text-xs font-bold flex items-center gap-2 shadow-2xs">
              <span className="material-symbols-outlined text-[18px] text-[#71594D]">calendar_today</span>
              <span>October 2026 (Month-to-Date)</span>
            </div>

            {/* Export Report CTA */}
            <button
              type="button"
              onClick={() => setShowExportModal(true)}
              className="h-11 px-5 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px] text-[#FFDEA4]">file_download</span>
              <span>Export Revenue Report</span>
            </button>
          </div>
        </header>

        {/* =========================================================================
            2. TOP KPI SUMMARY CARDS (4 PURE BAKERY FINANCIAL METRICS)
           ========================================================================= */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Gross Bakery Cake Revenue */}
          <article className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-5 sm:p-6 flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow relative overflow-hidden">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs uppercase tracking-wider text-[#71594D] font-bold">
                Gross Bakery Revenue
              </span>
              <span className="bg-[#D8F3DC] text-[#2D6A4F] text-[10px] font-bold px-2 py-0.5 rounded border border-[#B7E4C7]">
                Taxable Sales
              </span>
            </div>

            <div className="mt-2">
              <div className="font-headline text-2xl sm:text-3xl font-bold text-[#4C0816] tracking-tight">
                86,500,000 <span className="text-xs font-sans text-[#71594D]">₫</span>
              </div>
            </div>

            <div className="pt-3 mt-2 border-t border-[#7A3E2D]/15 flex items-center gap-1.5 text-xs text-[#71594D]">
              <span className="material-symbols-outlined text-[16px] text-[#2D6A4F]">trending_up</span>
              <span className="text-[#2D6A4F] font-bold">+14.2%</span>
              <span className="truncate">vs prior month cake turnover</span>
            </div>
          </article>

          {/* Card 2: Gross Profit Margin */}
          <article className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-5 sm:p-6 flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs uppercase tracking-wider text-[#71594D] font-bold">
                Gross Profit Margin
              </span>
              <span className="bg-[#D8F3DC] text-[#2D6A4F] text-[10px] font-bold px-2 py-0.5 rounded border border-[#B7E4C7]">
                Healthy Unit
              </span>
            </div>

            <div className="mt-2">
              <div className="font-headline text-2xl sm:text-3xl font-bold text-[#2D6A4F] tracking-tight">
                72.8% <span className="text-xs font-sans font-semibold text-[#71594D]">Floor</span>
              </div>
            </div>

            <div className="pt-3 mt-2 border-t border-[#7A3E2D]/15 text-xs text-[#71594D] flex items-center gap-1">
              <span className="material-symbols-outlined text-[15px] text-[#2D6A4F]">verified</span>
              <span>Target: &gt;70% • Premium French butter &amp; fruit</span>
            </div>
          </article>

          {/* Card 3: Average Order Value (AOV) */}
          <article className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-5 sm:p-6 flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs uppercase tracking-wider text-[#71594D] font-bold">
                Average Order Value
              </span>
              <span className="bg-[#FEF3C7] text-[#92400E] text-[10px] font-bold px-2 py-0.5 rounded border border-[#FDE68A]">
                Haute AOV
              </span>
            </div>

            <div className="mt-2">
              <div className="font-headline text-2xl sm:text-3xl font-bold text-[#4C0816] tracking-tight">
                486,000 <span className="text-xs font-sans text-[#71594D]">₫</span>
              </div>
            </div>

            <div className="pt-3 mt-2 border-t border-[#7A3E2D]/15 text-xs text-[#71594D] flex items-center gap-1">
              <span className="material-symbols-outlined text-[15px] text-[#2D6A4F]">trending_up</span>
              <span>+8.2% vs target • 2-tier cakes drive uplift</span>
            </div>
          </article>

          {/* Card 4: Bespoke AI Studio Volume */}
          <article className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-5 sm:p-6 flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs uppercase tracking-wider text-[#71594D] font-bold">
                Bespoke Studio Share
              </span>
              <span className="bg-[#EDCDBE] text-[#4C0816] text-[10px] font-bold px-2 py-0.5 rounded">
                Tier 1 Custom
              </span>
            </div>

            <div className="mt-2">
              <div className="font-headline text-2xl sm:text-3xl font-bold text-[#4C0816] tracking-tight">
                48,200,000 <span className="text-xs font-sans text-[#71594D]">₫</span>
              </div>
            </div>

            <div className="pt-3 mt-2 border-t border-[#7A3E2D]/15 text-xs text-[#71594D]">
              <span>55.7% of total revenue • 72h lead time</span>
            </div>
          </article>
        </section>

        {/* =========================================================================
            3. HAUTE PÂTISSERIE OPERATIONAL ASSURANCE BANNER
           ========================================================================= */}
        <section className="w-full bg-[#FFF8F4] border-[1.5px] border-[#7A3E2D] rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center shrink-0 shadow-xs">
              <span className="material-symbols-outlined text-[24px]">verified_user</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <h2 className="font-headline text-base sm:text-lg font-bold text-[#4C0816]">
                  Haute Pâtisserie Revenue Integrity &amp; Pure Product Accounting
                </h2>
                <span className="bg-[#D8F3DC] text-[#2D6A4F] text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Audited
                </span>
              </div>
              <p className="text-xs text-[#71594D] leading-relaxed">
                All metrics reflect 100% genuine bakery cake sales, tiered construction surcharges, and artisanal accessories. Zero non-food novelties.
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-[#7A3E2D]/30 text-xs font-bold text-[#4C0816] shrink-0">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Real-time SePay Webhook Connected</span>
          </div>
        </section>

        {/* =========================================================================
            4. REVENUE VISUALIZATIONS GRID (RECHARTS BAR & DONUT)
           ========================================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 Cols: Weekly Revenue Stream Breakdown */}
          <section className="lg:col-span-7 bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-5 sm:p-6 shadow-xs flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-[#7A3E2D]/15 pb-3">
              <div>
                <h2 className="font-headline text-lg font-bold text-[#4C0816]">
                  Weekly Revenue Stream Breakdown (October 2026)
                </h2>
                <p className="text-xs text-[#71594D]">
                  Turnover progression categorized by bespoke AI creations vs signature catalog.
                </p>
              </div>
              <span className="text-xs font-bold text-[#71594D] font-mono bg-[#FFF8F4] px-2.5 py-1 rounded-lg border border-[#7A3E2D]/20">
                4 Weeks Tracked
              </span>
            </div>

            <div className="h-[280px] w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <XAxis dataKey="week" tick={{ fontSize: 11, fill: "#71594D" }} stroke="#DAC1C1" />
                  <YAxis
                    tickFormatter={(val) => `${(val / 1000000).toFixed(0)}M`}
                    tick={{ fontSize: 11, fill: "#71594D" }}
                    stroke="#DAC1C1"
                  />
                  <Tooltip
                    formatter={(value: any) => [
                      `${Number(value).toLocaleString("vi-VN")} ₫`,
                      "Turnover",
                    ]}
                    contentStyle={{
                      backgroundColor: "#FFF8F4",
                      borderColor: "#7A3E2D",
                      borderRadius: "12px",
                      fontSize: "12px",
                      fontWeight: "bold",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
                  <Bar dataKey="bespoke" name="Bespoke AI Studio" stackId="a" fill="#4C0816" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="catalog" name="Signature Catalog" stackId="a" fill="#B45309" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="accessories" name="Toppers & Packaging" stackId="a" fill="#C9A45C" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="pt-2 border-t border-[#7A3E2D]/15 flex items-center justify-between text-xs text-[#71594D]">
              <span className="flex items-center gap-1 font-semibold text-[#2D6A4F]">
                <span className="material-symbols-outlined text-[15px]">sync</span>
                Real-time SePay webhook sync rate: 99.8%
              </span>
              <span className="font-mono font-bold text-[#4C0816]">Total: 86,500,000 ₫ MTD</span>
            </div>
          </section>

          {/* Right 5 Cols: Revenue by Culinary Category (Donut Chart) */}
          <section className="lg:col-span-5 bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-5 sm:p-6 shadow-xs flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-[#7A3E2D]/15 pb-3">
              <div>
                <h2 className="font-headline text-lg font-bold text-[#4C0816]">
                  Revenue by Category
                </h2>
                <p className="text-xs text-[#71594D]">
                  Operational turnover distribution across atelier offerings.
                </p>
              </div>
              <span className="bg-[#EDCDBE] text-[#4C0816] text-[10px] font-bold px-2 py-0.5 rounded">
                100% Taxable
              </span>
            </div>

            <div className="h-[200px] w-full flex items-center justify-center relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: any) => [
                      `${Number(value).toLocaleString("vi-VN")} ₫`,
                      "Revenue",
                    ]}
                  />
                </PieChart>
              </ResponsiveContainer>

              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="font-headline text-sm font-bold text-[#4C0816]">86.5M ₫</span>
                <span className="text-[10px] text-[#71594D] font-mono">Net Sales</span>
              </div>
            </div>

            {/* Custom Legend */}
            <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-[#7A3E2D]/15">
              {categoryData.map((cat) => (
                <div key={cat.name} className="flex items-center gap-2 p-1.5 rounded-lg bg-[#FFF8F4]">
                  <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                  <div className="flex flex-col min-w-0">
                    <span className="font-bold text-[#1D1B19] truncate text-[11px]">{cat.name}</span>
                    <span className="text-[10px] text-[#71594D] font-mono">
                      {cat.percent}% • {(cat.value / 1000000).toFixed(1)}M ₫
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* =========================================================================
            5. TRANSACTION LEDGER TABLE (Recent Settled Orders)
           ========================================================================= */}
        <section className="flex flex-col gap-3">
          {/* Table Header & Filter Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
            <div className="flex items-center gap-2.5">
              <h2 className="font-headline text-xl text-[#4C0816] font-bold">
                Recent Settled Orders &amp; Margin Allocation
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-[#F3EDE9] text-[#7A3E2D] font-mono text-xs font-bold border border-[#7A3E2D]/20">
                {filteredOrders.length} Settled
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Search */}
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search order or client..."
                  className="pl-8 pr-3 py-1.5 text-xs bg-white border border-[#7A3E2D]/30 rounded-xl text-[#1D1B19] placeholder:text-gray-400 focus:outline-none focus:border-[#4C0816] w-40 sm:w-52 shadow-2xs"
                />
                <span className="material-symbols-outlined text-[16px] text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2">
                  search
                </span>
              </div>

              {/* Filter Tabs */}
              <div className="inline-flex rounded-xl bg-[#F3EDE9] p-0.5 border border-[#7A3E2D]/20 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setSelectedChannel("ALL")}
                  className={`px-3 py-1 rounded-lg transition-all ${
                    selectedChannel === "ALL"
                      ? "bg-white text-[#4C0816] shadow-2xs"
                      : "text-[#71594D] hover:text-[#4C0816]"
                  }`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedChannel("BESPOKE")}
                  className={`px-3 py-1 rounded-lg transition-all ${
                    selectedChannel === "BESPOKE"
                      ? "bg-white text-[#4C0816] shadow-2xs"
                      : "text-[#71594D] hover:text-[#4C0816]"
                  }`}
                >
                  Bespoke Studio
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedChannel("CATALOG")}
                  className={`px-3 py-1 rounded-lg transition-all ${
                    selectedChannel === "CATALOG"
                      ? "bg-white text-[#B45309] shadow-2xs"
                      : "text-[#71594D] hover:text-[#B45309]"
                  }`}
                >
                  Catalog
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedChannel("BOUTIQUE")}
                  className={`px-3 py-1 rounded-lg transition-all ${
                    selectedChannel === "BOUTIQUE"
                      ? "bg-white text-[#2D6A4F] shadow-2xs"
                      : "text-[#71594D] hover:text-[#2D6A4F]"
                  }`}
                >
                  In-Boutique
                </button>
              </div>
            </div>
          </div>

          {/* Table Container with Rigid 1.5px Terracotta Border */}
          <div className="w-full overflow-x-auto min-w-0 rounded-2xl border-[1.5px] border-[#7A3E2D] bg-white shadow-xs">
            <table className="w-full min-w-[900px] table-fixed border-collapse text-left">
              <colgroup>
                <col style={{ width: "16%" }} />
                <col style={{ width: "18%" }} />
                <col style={{ width: "30%" }} />
                <col style={{ width: "14%" }} />
                <col style={{ width: "12%" }} />
                <col style={{ width: "10%" }} />
              </colgroup>
              <thead>
                <tr className="bg-[#F3EDE9] text-[#7A3E2D] font-bold text-xs uppercase tracking-wider h-12 border-b border-[#7A3E2D]/40">
                  <th className="px-4 py-3.5 align-middle whitespace-nowrap" scope="col">
                    ORDER CODE
                  </th>
                  <th className="px-4 py-3.5 align-middle whitespace-nowrap" scope="col">
                    CUSTOMER &amp; CHANNEL
                  </th>
                  <th className="px-4 py-3.5 align-middle whitespace-nowrap" scope="col">
                    CAKE SPECIFICATION
                  </th>
                  <th className="px-4 py-3.5 align-middle whitespace-nowrap" scope="col">
                    CONTRIBUTION MARGIN
                  </th>
                  <th className="px-4 py-3.5 align-middle whitespace-nowrap" scope="col">
                    SETTLED (VND)
                  </th>
                  <th className="px-4 py-3.5 align-middle text-right whitespace-nowrap" scope="col">
                    ACTION
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#7A3E2D]/20 text-xs">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-[#71594D] italic">
                      No settled orders match your search criteria.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-[#FFF8F4]/80 transition-colors">
                      {/* Column 1: Order Code */}
                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="font-mono font-bold text-[#4C0816]">{ord.orderCode}</span>
                          <span className="text-[11px] text-gray-500 font-medium">{ord.orderTime}</span>
                        </div>
                      </td>

                      {/* Column 2: Customer & Channel */}
                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="font-bold text-[#1D1B19]">{ord.customerName}</span>
                          <span
                            className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full w-fit mt-0.5 ${ord.channelBadgeBg} ${ord.channelBadgeText}`}
                          >
                            {ord.channel}
                          </span>
                        </div>
                      </td>

                      {/* Column 3: Specification */}
                      <td className="px-4 py-3.5 align-middle">
                        <p className="text-xs text-[#544243] font-medium leading-relaxed truncate" title={ord.specification}>
                          {ord.specification}
                        </p>
                      </td>

                      {/* Column 4: Margin */}
                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="font-bold text-[#2D6A4F] flex items-center gap-1">
                            <span className="material-symbols-outlined text-[15px]">verified</span>
                            <span>{ord.grossMarginPercent}% Margin</span>
                          </span>
                          <span className="text-[10px] text-gray-400 font-mono">
                            COGS: {ord.cogsAmount.toLocaleString("vi-VN")} ₫
                          </span>
                        </div>
                      </td>

                      {/* Column 5: Settled Amount */}
                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="font-bold font-mono text-sm text-[#4C0816]">
                            {ord.settledAmount.toLocaleString("vi-VN")} ₫
                          </span>
                          <span className="text-[10px] text-[#71594D] font-medium">
                            {ord.paymentMethod}
                          </span>
                        </div>
                      </td>

                      {/* Column 6: Action */}
                      <td className="px-4 py-3.5 align-middle text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedOrderForBreakdown(ord)}
                          className="px-2.5 py-1 rounded-lg bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] font-bold text-xs transition-colors cursor-pointer"
                        >
                          [Breakdown]
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* =========================================================================
          POP-UP MODAL 1: ORDER REVENUE BREAKDOWN MODAL DIALOG
         ========================================================================= */}
      {selectedOrderForBreakdown && (
        <div className="fixed inset-0 z-[10000] overflow-y-auto">
          {/* Backdrop */}
          <div
            onClick={() => setSelectedOrderForBreakdown(null)}
            className="fixed inset-0 bg-black/75 backdrop-blur-xs transition-opacity cursor-pointer"
          />

          {/* Centered Modal Card */}
          <div className="fixed inset-0 flex items-center justify-center p-4 pointer-events-none">
            <div className="bg-white rounded-2xl border border-[#7A3E2D]/40 shadow-2xl w-full max-w-lg overflow-hidden flex flex-col p-6 gap-5 pointer-events-auto max-h-[92vh]">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-[#7A3E2D]/15 pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[22px]">receipt_long</span>
                  </div>
                  <div>
                    <h3 className="font-headline text-lg font-bold text-[#4C0816]">
                      Financial Itemization Breakdown
                    </h3>
                    <span className="text-xs text-[#71594D] font-mono font-bold">
                      Order: {selectedOrderForBreakdown.orderCode} • {selectedOrderForBreakdown.customerName}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedOrderForBreakdown(null)}
                  className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-500 hover:text-black cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>

              {/* Specification Card */}
              <div className="p-3.5 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 text-xs">
                <span className="font-bold text-[#4C0816] block uppercase tracking-wider text-[10px]">
                  Culinary Formulation
                </span>
                <p className="font-medium text-[#1D1B19] mt-0.5">{selectedOrderForBreakdown.specification}</p>
                <div className="flex items-center justify-between mt-2 pt-2 border-t border-[#7A3E2D]/10 text-[#71594D]">
                  <span>Channel: <strong>{selectedOrderForBreakdown.channel}</strong></span>
                  <span>Settlement: <strong>{selectedOrderForBreakdown.paymentMethod}</strong></span>
                </div>
              </div>

              {/* Price Line Items Breakdown */}
              <div className="flex flex-col gap-2 text-xs font-mono">
                <div className="flex justify-between text-[#71594D]">
                  <span>Base Sponge Layer:</span>
                  <span className="font-bold text-[#1D1B19]">
                    {selectedOrderForBreakdown.itemBreakdown.spongeCost.toLocaleString("vi-VN")} ₫
                  </span>
                </div>

                {selectedOrderForBreakdown.itemBreakdown.tiersCost > 0 && (
                  <div className="flex justify-between text-[#71594D]">
                    <span>Tier Hardware &amp; Dowels:</span>
                    <span className="font-bold text-[#1D1B19]">
                      +{selectedOrderForBreakdown.itemBreakdown.tiersCost.toLocaleString("vi-VN")} ₫
                    </span>
                  </div>
                )}

                {selectedOrderForBreakdown.itemBreakdown.creamCost > 0 && (
                  <div className="flex justify-between text-[#71594D]">
                    <span>Cream Formulation:</span>
                    <span className="font-bold text-[#1D1B19]">
                      +{selectedOrderForBreakdown.itemBreakdown.creamCost.toLocaleString("vi-VN")} ₫
                    </span>
                  </div>
                )}

                {selectedOrderForBreakdown.itemBreakdown.accessoriesCost > 0 && (
                  <div className="flex justify-between text-[#71594D]">
                    <span>Artisan Accessories:</span>
                    <span className="font-bold text-[#1D1B19]">
                      +{selectedOrderForBreakdown.itemBreakdown.accessoriesCost.toLocaleString("vi-VN")} ₫
                    </span>
                  </div>
                )}

                {selectedOrderForBreakdown.itemBreakdown.shippingFee > 0 && (
                  <div className="flex justify-between text-[#71594D]">
                    <span>Metro Chilled Courier:</span>
                    <span className="font-bold text-[#1D1B19]">
                      +{selectedOrderForBreakdown.itemBreakdown.shippingFee.toLocaleString("vi-VN")} ₫
                    </span>
                  </div>
                )}

                {selectedOrderForBreakdown.itemBreakdown.voucherDiscount > 0 && (
                  <div className="flex justify-between text-[#2D6A4F] font-bold">
                    <span>Promotion Voucher:</span>
                    <span>-{selectedOrderForBreakdown.itemBreakdown.voucherDiscount.toLocaleString("vi-VN")} ₫</span>
                  </div>
                )}

                <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 flex justify-between items-baseline mt-1">
                  <span className="font-sans font-bold text-xs uppercase text-[#71594D]">Gross Settled Total</span>
                  <span className="font-headline text-xl font-bold text-[#4C0816]">
                    {selectedOrderForBreakdown.settledAmount.toLocaleString("vi-VN")} ₫
                  </span>
                </div>
              </div>

              {/* Margin & COGS Audit Callout */}
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-[#2D6A4F] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px]">pie_chart</span>
                  <span>
                    Gross Margin: <strong>{selectedOrderForBreakdown.grossMarginPercent}%</strong> (COGS:{" "}
                    {selectedOrderForBreakdown.cogsAmount.toLocaleString("vi-VN")} ₫)
                  </span>
                </div>
                <span className="font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px]">
                  AUDITED
                </span>
              </div>

              {/* Close Button */}
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedOrderForBreakdown(null)}
                  className="px-6 py-2 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold cursor-pointer"
                >
                  Close Itemization
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          POP-UP MODAL 2: EXPORT REVENUE REPORT DIALOG
         ========================================================================= */}
      {showExportModal && (
        <div className="fixed inset-0 z-[10000] overflow-y-auto">
          {/* Backdrop */}
          <div
            onClick={() => setShowExportModal(false)}
            className="fixed inset-0 bg-black/75 backdrop-blur-xs transition-opacity cursor-pointer"
          />

          {/* Centered Modal Card */}
          <div className="fixed inset-0 flex items-center justify-center p-4 pointer-events-none">
            <div className="bg-white rounded-2xl border border-[#7A3E2D]/40 shadow-2xl w-full max-w-md overflow-hidden flex flex-col p-6 gap-4 pointer-events-auto">
              <div className="flex items-center justify-between border-b border-[#7A3E2D]/15 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[22px]">download</span>
                  </div>
                  <div>
                    <h3 className="font-headline text-lg font-bold text-[#4C0816]">
                      Export Revenue Report
                    </h3>
                    <span className="text-xs text-[#71594D]">Accounting &amp; Tax Ledger</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowExportModal(false)}
                  className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-500 hover:text-black cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>

              <p className="text-xs text-[#544243] leading-relaxed">
                Export consolidated bakery turnover, category splits, and unit economics for October 2026.
              </p>

              {/* Format Radio */}
              <div className="flex flex-col gap-2 text-xs">
                <label className="font-bold text-[#4C0816]">Choose File Format:</label>
                <div className="grid grid-cols-2 gap-3">
                  <label
                    onClick={() => setExportFormat("xlsx")}
                    className={`p-3 rounded-xl border flex items-center gap-2.5 cursor-pointer transition-all ${
                      exportFormat === "xlsx"
                        ? "border-[#4C0816] bg-[#FFF8F4] ring-2 ring-[#4C0816]/20 font-bold text-[#4C0816]"
                        : "border-gray-200 text-[#71594D]"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[20px]">table_chart</span>
                    <span>Excel (.xlsx)</span>
                  </label>

                  <label
                    onClick={() => setExportFormat("csv")}
                    className={`p-3 rounded-xl border flex items-center gap-2.5 cursor-pointer transition-all ${
                      exportFormat === "csv"
                        ? "border-[#4C0816] bg-[#FFF8F4] ring-2 ring-[#4C0816]/20 font-bold text-[#4C0816]"
                        : "border-gray-200 text-[#71594D]"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[20px]">csv</span>
                    <span>CSV Format (.csv)</span>
                  </label>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowExportModal(false)}
                  className="px-4 py-2 rounded-full bg-[#F3EDE9] text-[#4C0816] text-xs font-bold hover:bg-[#EDCDBE] cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleDownloadReport}
                  className="px-6 py-2 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold cursor-pointer flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px]">file_download</span>
                  <span>Download Report</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TOAST NOTIFICATION POPUP
         ========================================================================= */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-[10001] bg-[#280006] text-white px-5 py-3 rounded-2xl shadow-2xl border border-[#C9A45C]/50 flex items-center gap-3 animate-fade-in text-xs sm:text-sm">
          <span className="material-symbols-outlined text-[18px] text-[#FFDEA4]">info</span>
          <span>{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            type="button"
            className="ml-2 text-gray-300 hover:text-white"
          >
            ✕
          </button>
        </div>
      )}
    </>
  );
}
