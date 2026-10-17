"use client";

import React, { useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";

export interface SalesTransaction {
  id: string;
  orderCode: string;
  time: string;
  customerName: string;
  channel: "Custom 2D AI Studio" | "Menu Catalog" | "Counter Walk-in POS";
  specification: string;
  paymentMethod: "VietQR SePay" | "Cash COD" | "Counter Cash";
  amount: number;
  status: "SETTLED" | "PENDING";
}

export default function SalesRevenueView() {
  const [timeRange, setTimeRange] = useState<"TODAY" | "WEEK" | "MONTH">("TODAY");

  // Daily Continuous Hourly Sales Velocity Curve (Spline Area Wave)
  const hourlyCurveData = [
    { hour: "08:00", sales: 1800000, orders: 2 },
    { hour: "10:00", sales: 4200000, orders: 6 },
    { hour: "12:00", sales: 6800000, orders: 15 },
    { hour: "14:00", sales: 5400000, orders: 23 },
    { hour: "16:00", sales: 8300000, orders: 34 },
    { hour: "18:00", sales: 4100000, orders: 11 },
  ];

  // Channel Metrics Breakdown
  const channelMetrics = [
    {
      name: "Custom 2D AI Studio",
      revenue: 14500000,
      percent: 54.7,
      orders: 17,
      color: "#4C0816",
      barColor: "bg-[#4C0816]",
      icon: "palette",
    },
    {
      name: "Menu Cake Catalog",
      revenue: 8800000,
      percent: 33.2,
      orders: 12,
      color: "#B45309",
      barColor: "bg-[#B45309]",
      icon: "menu_book",
    },
    {
      name: "Counter Walk-in POS",
      revenue: 3200000,
      percent: 12.1,
      orders: 5,
      color: "#C9A45C",
      barColor: "bg-[#C9A45C]",
      icon: "point_of_sale",
    },
  ];

  // Recent Transactions
  const [transactions] = useState<SalesTransaction[]>([
    {
      id: "TX-101",
      orderCode: "#CC-2609-881",
      time: "14:15",
      customerName: "Thạch Hoài Trang",
      channel: "Custom 2D AI Studio",
      specification: "2-Tier Valrhona Chocolate & Raspberries (16cm+20cm)",
      paymentMethod: "VietQR SePay",
      amount: 858000,
      status: "SETTLED",
    },
    {
      id: "TX-102",
      orderCode: "#CC-2609-875",
      time: "13:50",
      customerName: "Đặng Thị Mai",
      channel: "Counter Walk-in POS",
      specification: "Classic Strawberry Chiffon 16cm + 2 Candles",
      paymentMethod: "Counter Cash",
      amount: 285000,
      status: "SETTLED",
    },
    {
      id: "TX-103",
      orderCode: "#CC-2609-879",
      time: "13:40",
      customerName: "Lê Minh Trí",
      channel: "Menu Catalog",
      specification: "Single 20cm Kyoto Uji Matcha Opera",
      paymentMethod: "VietQR SePay",
      amount: 320000,
      status: "SETTLED",
    },
    {
      id: "TX-104",
      orderCode: "#CC-2609-872",
      time: "11:20",
      customerName: "Hoàng Gia Bảo",
      channel: "Custom 2D AI Studio",
      specification: "Vintage Chantilly Floral Rose (24cm Custom Lettering)",
      paymentMethod: "VietQR SePay",
      amount: 620000,
      status: "SETTLED",
    },
    {
      id: "TX-105",
      orderCode: "#CC-2609-868",
      time: "10:05",
      customerName: "Phạm Phương Linh",
      channel: "Menu Catalog",
      specification: "Belgian Chocolate Truffle Drip (16cm)",
      paymentMethod: "VietQR SePay",
      amount: 250000,
      status: "SETTLED",
    },
  ]);

  return (
    <div className="flex flex-col w-full px-8 py-6 gap-6">
      {/* Top Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-1">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] uppercase tracking-wider bg-[#D8F3DC] text-[#2D6A4F] font-bold">
              • Live Counter Sync
            </span>
            <span className="text-[#7A3E2D]/40">•</span>
            <span className="text-xs text-[#71594D] font-medium">Da Nang Atelier Sales Workstation</span>
          </div>
          <h1 className="font-display text-3xl font-bold text-[#4C0816] tracking-tight">
            Sales Revenue &amp; Financial Analytics
          </h1>
          <p className="text-sm text-[#71594D] mt-1">
            Monitor atelier sales cash flow, automated VietQR SePay reconciliation, and counter register cash settlements.
          </p>
        </div>

        {/* Time Filter Pills */}
        <div className="flex items-center gap-2 bg-white p-1 rounded-2xl border border-[#7A3E2D]/20 shadow-xs">
          <button
            onClick={() => setTimeRange("TODAY")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              timeRange === "TODAY"
                ? "bg-[#4C0816] text-[#FFF8F4] shadow-sm"
                : "text-[#71594D] hover:text-[#4C0816] hover:bg-[#FFF8F4]"
            }`}
          >
            Today (Oct 11)
          </button>
          <button
            onClick={() => setTimeRange("WEEK")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              timeRange === "WEEK"
                ? "bg-[#4C0816] text-[#FFF8F4] shadow-sm"
                : "text-[#71594D] hover:text-[#4C0816] hover:bg-[#FFF8F4]"
            }`}
          >
            This Week
          </button>
          <button
            onClick={() => setTimeRange("MONTH")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              timeRange === "MONTH"
                ? "bg-[#4C0816] text-[#FFF8F4] shadow-sm"
                : "text-[#71594D] hover:text-[#4C0816] hover:bg-[#FFF8F4]"
            }`}
          >
            October 2026
          </button>
        </div>
      </div>

      {/* KPI Cards (4 Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Today Revenue */}
        <div className="p-5 rounded-2xl bg-white shadow-sm flex flex-col justify-between border border-[#7A3E2D]/20">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-[#71594D] font-bold">
              Today's Gross Sales
            </span>
            <span className="p-2 rounded-xl bg-[#F3EDE9] text-[#4C0816]">
              <span className="material-symbols-outlined text-[20px]">payments</span>
            </span>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <div className="text-2xl font-bold text-[#4C0816]">
              26,500,000 <span className="text-xs font-normal text-[#71594D]">VND</span>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#D8F3DC] text-[#2D6A4F]">
              +14.8% vs yesterday
            </span>
          </div>
          <div className="mt-2 text-[11px] text-[#71594D] flex items-center justify-between border-t border-[#7A3E2D]/10 pt-2">
            <span>VietQR: <strong>21,900,000 đ</strong></span>
            <span>Cash: <strong>4,600,000 đ</strong></span>
          </div>
        </div>

        {/* Card 2: Settled Orders */}
        <div className="p-5 rounded-2xl bg-white shadow-sm flex flex-col justify-between border border-[#7A3E2D]/20">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-[#71594D] font-bold">
              Settled Orders
            </span>
            <span className="p-2 rounded-xl bg-[#F3EDE9] text-[#2D6A4F]">
              <span className="material-symbols-outlined text-[20px]">check_circle</span>
            </span>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <div className="text-2xl font-bold text-[#4C0816]">34 Orders</div>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#D8F3DC] text-[#2D6A4F]">
              100% Fulfilled
            </span>
          </div>
          <div className="mt-2 text-[11px] text-[#71594D] flex items-center justify-between border-t border-[#7A3E2D]/10 pt-2">
            <span>Online: <strong>28</strong></span>
            <span>Walk-in Counter: <strong>6</strong></span>
          </div>
        </div>

        {/* Card 3: Average Order Value */}
        <div className="p-5 rounded-2xl bg-white shadow-sm flex flex-col justify-between border border-[#7A3E2D]/20">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-[#71594D] font-bold">
              Avg Order Value (AOV)
            </span>
            <span className="p-2 rounded-xl bg-[#F3EDE9] text-[#B45309]">
              <span className="material-symbols-outlined text-[20px]">receipt_long</span>
            </span>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <div className="text-2xl font-bold text-[#4C0816]">
              779,400 <span className="text-xs font-normal text-[#71594D]">VND</span>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#FEF3C7] text-[#B45309]">
              Haute Atelier
            </span>
          </div>
          <div className="mt-2 text-[11px] text-[#71594D] flex items-center justify-between border-t border-[#7A3E2D]/10 pt-2">
            <span>2D Studio: <strong>860k đ</strong></span>
            <span>Catalog: <strong>320k đ</strong></span>
          </div>
        </div>

        {/* Card 4: SePay Reconciled Rate */}
        <div className="p-5 rounded-2xl bg-white shadow-sm flex flex-col justify-between border border-[#7A3E2D]/20">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-[#71594D] font-bold">
              VietQR SePay Matching
            </span>
            <span className="p-2 rounded-xl bg-[#F3EDE9] text-[#C9A45C]">
              <span className="material-symbols-outlined text-[20px]">qr_code_2</span>
            </span>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <div className="text-2xl font-bold text-[#2D6A4F]">100%</div>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#D8F3DC] text-[#2D6A4F]">
              Zero Discrepancy
            </span>
          </div>
          <div className="mt-2 text-[11px] text-[#71594D] flex items-center justify-between border-t border-[#7A3E2D]/10 pt-2">
            <span>Webhook: <strong>Instant &lt;1.2s</strong></span>
            <span>Idempotency: <strong>Active</strong></span>
          </div>
        </div>
      </div>

      {/* Visual Analytics Grid: 2 Charts with Fresh Sales Terminal Styling */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Chart: Continuous Smooth Revenue Velocity Area Wave (8 Cols) with Recharts Animation */}
        <div className="lg:col-span-8 bg-white rounded-2xl p-6 shadow-sm border border-[#7A3E2D]/20 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#4C0816]"></span>
                <h3 className="font-bold text-base text-[#4C0816]">Intraday Sales Velocity Curve</h3>
              </div>
              <p className="text-xs text-[#71594D] mt-0.5">Real-time cumulative gross revenue progression throughout shift hours</p>
            </div>
            <div className="flex items-center gap-2 bg-[#F9F2EE] px-3 py-1.5 rounded-xl border border-[#7A3E2D]/15 text-xs font-semibold text-[#71594D]">
              <span className="material-symbols-outlined text-[16px] text-[#2D6A4F]">trending_up</span>
              <span>Peak: 16:00 (8.3M VND)</span>
            </div>
          </div>

          <div className="w-full h-72">
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={hourlyCurveData} margin={{ top: 15, right: 15, left: 10, bottom: 5 }}>
                <defs>
                  <linearGradient id="salesVelocityGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4C0816" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#4C0816" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="hour" stroke="#71594D" fontSize={11} tickLine={false} />
                <YAxis
                  stroke="#71594D"
                  fontSize={11}
                  tickLine={false}
                  tickFormatter={(val) => `${(val / 1000000).toFixed(1)}M`}
                />
                <Tooltip
                  formatter={(val: any) => [`${Number(val || 0).toLocaleString("vi-VN")} VND`, "Shift Sales"]}
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderColor: "#7A3E2D",
                    borderRadius: "12px",
                    boxShadow: "0 10px 25px rgba(76,8,22,0.1)",
                    fontSize: "12px",
                    fontWeight: "600",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="sales"
                  name="Shift Sales"
                  stroke="#4C0816"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#salesVelocityGradient)"
                  isAnimationActive={false}
                  dot={{ r: 4, fill: "#4C0816", stroke: "#FFF8F4", strokeWidth: 2 }}
                  activeDot={{ r: 7, fill: "#C9A45C", stroke: "#4C0816", strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right Chart: Channel Revenue Distribution Matrix (Horizontal Progress Matrix) */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-6 shadow-sm border border-[#7A3E2D]/20 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-[#C9A45C]">pie_chart</span>
              <h3 className="font-bold text-base text-[#4C0816]">Channel Revenue Split</h3>
            </div>
            <p className="text-xs text-[#71594D] mt-0.5">Revenue breakdown across customer touchpoints</p>
          </div>

          <div className="flex flex-col gap-4 my-auto py-2">
            {channelMetrics.map((channel) => (
              <div key={channel.name} className="flex flex-col gap-1.5 p-3 rounded-xl bg-[#FFF8F4]/70 border border-[#7A3E2D]/15">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 font-bold text-[#280006]">
                    <span className="material-symbols-outlined text-[18px]" style={{ color: channel.color }}>
                      {channel.icon}
                    </span>
                    <span className="truncate">{channel.name}</span>
                  </div>
                  <span className="font-bold text-[#4C0816]">{channel.percent}%</span>
                </div>

                {/* Animated Horizontal Progress Bar */}
                <div className="w-full h-2.5 rounded-full bg-[#E5D7D0]/60 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${channel.barColor} transition-all duration-1000 ease-out`}
                    style={{ width: `${channel.percent}%` }}
                  ></div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#71594D]">
                  <span>{channel.orders} orders processed</span>
                  <span className="font-semibold">{channel.revenue.toLocaleString("vi-VN")} VND</span>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-[#7A3E2D]/15 flex items-center justify-between text-xs text-[#71594D]">
            <span>Active Register Channel:</span>
            <span className="font-bold text-[#2D6A4F]">• POS-DN-01 Online</span>
          </div>
        </div>
      </div>

      {/* Transaction Settlement Log Table */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-[#7A3E2D]/20 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-base text-[#4C0816]">Live Order Settlement Stream</h3>
            <p className="text-xs text-[#71594D]">Real-time payment settlements and register ledger reconciliation</p>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#F3EDE9] text-[#71594D]">
            Cashier Shift: Ta Quoc Thong [NV-BH]
          </span>
        </div>

        <div className="w-full overflow-x-auto rounded-xl border border-[#7A3E2D]/15">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#F9F2EE] text-[#71594D] uppercase font-bold tracking-wider h-11 border-b border-[#7A3E2D]/15">
                <th className="px-4 py-2.5">Time</th>
                <th className="px-4 py-2.5">Order Code</th>
                <th className="px-4 py-2.5">Customer Name</th>
                <th className="px-4 py-2.5">Sales Channel</th>
                <th className="px-4 py-2.5">Method</th>
                <th className="px-4 py-2.5">Amount (VND)</th>
                <th className="px-4 py-2.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#7A3E2D]/10">
              {transactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-[#FFF8F4]/70 transition-colors">
                  <td className="px-4 py-3 font-semibold text-[#71594D]">{tx.time}</td>
                  <td className="px-4 py-3 font-mono font-bold text-[#4C0816]">{tx.orderCode}</td>
                  <td className="px-4 py-3 font-bold text-[#280006]">{tx.customerName}</td>
                  <td className="px-4 py-3 text-[#71594D]">{tx.channel}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        tx.paymentMethod === "VietQR SePay"
                          ? "bg-[#D8F3DC] text-[#2D6A4F]"
                          : "bg-[#F3EDE9] text-[#71594D]"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[14px]">
                        {tx.paymentMethod === "VietQR SePay" ? "qr_code_2" : "payments"}
                      </span>
                      {tx.paymentMethod}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-bold text-[#4C0816]">
                    {tx.amount.toLocaleString("vi-VN")} VND
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className="inline-flex items-center gap-1 text-[#2D6A4F] font-bold">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#2D6A4F]"></span>
                      Settled
                    </span>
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
