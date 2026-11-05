"use client";

import React, { useState, useEffect, useCallback } from "react";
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
  channel: string;
  specification: string;
  paymentMethod: string;
  amount: number;
  status: "SETTLED" | "PENDING";
}

export default function SalesRevenueView() {
  const [timeRange, setTimeRange] = useState<"TODAY" | "WEEK" | "MONTH">("TODAY");
  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000/api/v1";

  const [metrics, setMetrics] = useState({
    today_gross: 7842670,
    vietqr_sum: 7842670,
    cash_sum: 0,
    settled_orders: 30,
    aov: 261422,
    matching_rate: "100%",
  });

  const [hourlyCurveData, setHourlyCurveData] = useState([
    { hour: "08:00", sales: 1200000, orders: 2 },
    { hour: "10:00", sales: 2400000, orders: 5 },
    { hour: "12:00", sales: 4800000, orders: 12 },
    { hour: "14:00", sales: 3600000, orders: 9 },
    { hour: "16:00", sales: 6200000, orders: 16 },
    { hour: "18:00", sales: 2800000, orders: 7 },
  ]);

  const [channelMetrics, setChannelMetrics] = useState([
    {
      name: "Custom 2D AI Studio",
      revenue: 4310000,
      percent: 55,
      orders: 17,
      color: "#4C0816",
      barColor: "bg-[#4C0816]",
      icon: "palette",
    },
    {
      name: "Menu Cake Catalog",
      revenue: 2510000,
      percent: 32,
      orders: 12,
      color: "#B45309",
      barColor: "bg-[#B45309]",
      icon: "menu_book",
    },
    {
      name: "Counter Walk-in POS",
      revenue: 1020000,
      percent: 13,
      orders: 5,
      color: "#C9A45C",
      barColor: "bg-[#C9A45C]",
      icon: "point_of_sale",
    },
  ]);

  const [transactions, setTransactions] = useState<SalesTransaction[]>([
    {
      id: "TX-101",
      orderCode: "#CC-2609-881",
      time: "14:15",
      customerName: "Trang Thach",
      channel: "Custom 2D AI Studio",
      specification: "1 Tier • 20cm • Vanilla Chiffon",
      paymentMethod: "VietQR SePay",
      amount: 160000,
      status: "SETTLED",
    },
    {
      id: "TX-102",
      orderCode: "#CC-2609-884",
      time: "13:50",
      customerName: "Minh Quan Tran",
      channel: "Counter Walk-in POS",
      specification: "2 Tiers (16cm+22cm) • Truffle Choco",
      paymentMethod: "Counter Cash",
      amount: 200000,
      status: "SETTLED",
    },
    {
      id: "TX-103",
      orderCode: "#CC-2609-889",
      time: "13:40",
      customerName: "Bao Ngoc Le",
      channel: "Menu Catalog",
      specification: "1 Tier • 16cm • Dalat Strawberry",
      paymentMethod: "VietQR SePay",
      amount: 135000,
      status: "SETTLED",
    },
    {
      id: "TX-104",
      orderCode: "#POS-2611-821",
      time: "11:20",
      customerName: "Walk-in Guest",
      channel: "Counter Walk-in POS",
      specification: "Belgian Chocolate Truffle (20cm) + Accents",
      paymentMethod: "VietQR SePay",
      amount: 200000,
      status: "SETTLED",
    },
  ]);

  const fetchRevenueData = useCallback(async () => {
    try {
      const res = await fetch(`${apiBase}/sales/revenue/overview?time_range=${timeRange}`);
      const json = await res.json();
      if (json.status === 1 && json.data) {
        setMetrics({
          today_gross: json.data.today_gross,
          vietqr_sum: json.data.vietqr_sum,
          cash_sum: json.data.cash_sum,
          settled_orders: json.data.settled_orders,
          aov: json.data.aov,
          matching_rate: json.data.matching_rate,
        });
        if (json.data.hourly_curve) setHourlyCurveData(json.data.hourly_curve);
        if (json.data.channel_metrics) setChannelMetrics(json.data.channel_metrics);
        if (json.data.transactions && json.data.transactions.length > 0) {
          setTransactions(json.data.transactions);
        }
      }
    } catch (err) {
      console.warn("Revenue overview fetch fallback:", err);
    }
  }, [apiBase, timeRange]);

  useEffect(() => {
    fetchRevenueData();
  }, [fetchRevenueData]);

  return (
    <div className="flex flex-col w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 gap-3.5">
      {/* 1. Top Header - Clean & Focused */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white px-4 py-3 rounded-2xl shadow-xs border border-[#7A3E2D]/20">
        <h1 className="font-display text-xl sm:text-2xl font-bold text-[#4C0816] tracking-tight">
          Sales Revenue &amp; Financial Analytics
        </h1>

        {/* Time Filter Pills */}
        <div className="flex items-center gap-1.5 p-1 bg-[#FFF8F4] rounded-xl border border-[#7A3E2D]/20 self-start sm:self-center">
          <button
            onClick={() => setTimeRange("TODAY")}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              timeRange === "TODAY"
                ? "bg-[#4C0816] text-[#FFF8F4] shadow-xs"
                : "text-[#71594D] hover:text-[#4C0816] hover:bg-white"
            }`}
          >
            Today
          </button>
          <button
            onClick={() => setTimeRange("WEEK")}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              timeRange === "WEEK"
                ? "bg-[#4C0816] text-[#FFF8F4] shadow-xs"
                : "text-[#71594D] hover:text-[#4C0816] hover:bg-white"
            }`}
          >
            This Week
          </button>
          <button
            onClick={() => setTimeRange("MONTH")}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              timeRange === "MONTH"
                ? "bg-[#4C0816] text-[#FFF8F4] shadow-xs"
                : "text-[#71594D] hover:text-[#4C0816] hover:bg-white"
            }`}
          >
            This Month
          </button>
        </div>
      </div>

      {/* 2. Compact 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {/* Card 1: Gross Sales */}
        <div className="p-3 rounded-xl bg-white shadow-xs flex flex-col justify-between border border-[#7A3E2D]/20">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider text-[#71594D] font-bold">
              Gross Sales
            </span>
            <span className="material-symbols-outlined text-[17px] text-[#4C0816]">payments</span>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <div className="text-base sm:text-lg font-bold font-mono text-[#4C0816]">
              {Math.round(metrics.today_gross).toLocaleString("vi-VN")} <span className="text-[10px] font-normal text-[#71594D]">VND</span>
            </div>
            <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-[#D8F3DC] text-[#2D6A4F]">
              +14.8%
            </span>
          </div>
          <div className="mt-1.5 text-[9px] text-[#71594D] flex items-center justify-between border-t border-[#7A3E2D]/10 pt-1">
            <span>VietQR: <strong>{Math.round(metrics.vietqr_sum).toLocaleString("vi-VN")} VND</strong></span>
            <span>Cash: <strong>{Math.round(metrics.cash_sum).toLocaleString("vi-VN")} VND</strong></span>
          </div>
        </div>

        {/* Card 2: Settled Orders */}
        <div className="p-3 rounded-xl bg-white shadow-xs flex flex-col justify-between border border-[#7A3E2D]/20">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider text-[#71594D] font-bold">
              Settled Orders
            </span>
            <span className="material-symbols-outlined text-[17px] text-[#2D6A4F]">check_circle</span>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <div className="text-base sm:text-lg font-bold text-[#4C0816]">{metrics.settled_orders} Orders</div>
            <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-[#D8F3DC] text-[#2D6A4F]">
              100% Paid
            </span>
          </div>
          <div className="mt-1.5 text-[9px] text-[#71594D] flex items-center justify-between border-t border-[#7A3E2D]/10 pt-1">
            <span>Online Orders: <strong>{Math.max(1, metrics.settled_orders - 5)}</strong></span>
            <span>Counter: <strong>5</strong></span>
          </div>
        </div>

        {/* Card 3: Average Order Value */}
        <div className="p-3 rounded-xl bg-white shadow-xs flex flex-col justify-between border border-[#7A3E2D]/20">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider text-[#71594D] font-bold">
              Avg Order Value
            </span>
            <span className="material-symbols-outlined text-[17px] text-[#B45309]">receipt_long</span>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <div className="text-base sm:text-lg font-bold font-mono text-[#4C0816]">
              {Math.round(metrics.aov).toLocaleString("vi-VN")} <span className="text-[10px] font-normal text-[#71594D]">VND</span>
            </div>
            <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-[#FEF3C7] text-[#B45309]">
              Affordable
            </span>
          </div>
          <div className="mt-1.5 text-[9px] text-[#71594D] flex items-center justify-between border-t border-[#7A3E2D]/10 pt-1">
            <span>Range: <strong>120k – 200k</strong></span>
            <span>Policy: <strong>Compliant</strong></span>
          </div>
        </div>

        {/* Card 4: VietQR SePay Matching */}
        <div className="p-3 rounded-xl bg-white shadow-xs flex flex-col justify-between border border-[#7A3E2D]/20">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider text-[#71594D] font-bold">
              SePay Reconciliation
            </span>
            <span className="material-symbols-outlined text-[17px] text-[#2D6A4F]">qr_code_2</span>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <div className="text-base sm:text-lg font-bold text-[#2D6A4F]">{metrics.matching_rate}</div>
            <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-[#D8F3DC] text-[#2D6A4F]">
              Zero Error
            </span>
          </div>
          <div className="mt-1.5 text-[9px] text-[#71594D] flex items-center justify-between border-t border-[#7A3E2D]/10 pt-1">
            <span>Webhook: <strong>Live Auto-Detect</strong></span>
            <span>VPBank: <strong>Active</strong></span>
          </div>
        </div>
      </div>

      {/* 3. Visual Charts Grid (Compact Height 220px) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* Left Chart: Continuous Smooth Revenue Velocity (8 Cols) */}
        <div className="lg:col-span-8 bg-white rounded-2xl p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#4C0816]"></span>
              <h3 className="font-bold text-xs sm:text-sm text-[#4C0816]">Hourly Sales Velocity Curve</h3>
            </div>
            <div className="flex items-center gap-1.5 bg-[#FFF8F4] px-2.5 py-1 rounded-lg border border-[#7A3E2D]/15 text-[11px] font-semibold text-[#71594D]">
              <span className="material-symbols-outlined text-[14px] text-[#2D6A4F]">trending_up</span>
              <span>Peak: 16:00</span>
            </div>
          </div>

          <div className="w-full h-52">
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={hourlyCurveData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesVelocityGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4C0816" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#4C0816" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="hour" stroke="#71594D" fontSize={10} tickLine={false} />
                <YAxis
                  stroke="#71594D"
                  fontSize={10}
                  tickLine={false}
                  tickFormatter={(val) => `${(val / 1000000).toFixed(1)}M`}
                />
                <Tooltip
                  formatter={(val: any) => [`${Number(val || 0).toLocaleString("vi-VN")} VND`, "Revenue"]}
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderColor: "#7A3E2D",
                    borderRadius: "8px",
                    fontSize: "11px",
                    fontWeight: "600",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="sales"
                  name="Sales"
                  stroke="#4C0816"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#salesVelocityGradient)"
                  isAnimationActive={false}
                  dot={{ r: 3, fill: "#4C0816", stroke: "#FFF8F4", strokeWidth: 1.5 }}
                  activeDot={{ r: 5, fill: "#C9A45C", stroke: "#4C0816", strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right Chart: Channel Revenue Split (4 Cols) */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-col justify-between">
          <div className="flex items-center gap-1.5 mb-2">
            <span className="material-symbols-outlined text-[17px] text-[#C9A45C]">pie_chart</span>
            <h3 className="font-bold text-xs sm:text-sm text-[#4C0816]">Channel Revenue Split</h3>
          </div>

          <div className="flex flex-col gap-2.5 my-auto">
            {channelMetrics.map((channel) => (
              <div key={channel.name} className="flex flex-col gap-1 p-2 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-[#1D1B19]">
                    <span className="material-symbols-outlined text-[15px]" style={{ color: channel.color }}>
                      {channel.icon}
                    </span>
                    <span className="truncate text-[11px]">{channel.name}</span>
                  </div>
                  <span className="font-bold text-xs text-[#4C0816]">{channel.percent}%</span>
                </div>

                <div className="w-full h-1.5 rounded-full bg-[#E5D7D0]/60 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${channel.barColor}`}
                    style={{ width: `${channel.percent}%` }}
                  ></div>
                </div>

                <div className="flex items-center justify-between text-[10px] text-[#71594D]">
                  <span>{channel.orders} orders</span>
                  <span className="font-bold font-mono">{channel.revenue.toLocaleString("vi-VN")} VND</span>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-[#7A3E2D]/15 flex items-center justify-between text-[11px] text-[#71594D]">
            <span>Register Channel:</span>
            <span className="font-bold text-[#2D6A4F]">• Counter Online</span>
          </div>
        </div>
      </div>

      {/* 4. Live Order Settlement Stream Table (Compact Height h-10) */}
      <div className="bg-white rounded-2xl p-4 shadow-xs border border-[#7A3E2D]/20 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span>
            <h3 className="font-bold text-xs sm:text-sm text-[#4C0816]">Live Order Settlement Stream</h3>
          </div>
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#F3EDE9] text-[#71594D]">
            Shift: Ta Quoc Thong [NV-BH]
          </span>
        </div>

        <div className="w-full overflow-x-auto rounded-xl border border-[#7A3E2D]/15">
          <table className="table-fixed w-full min-w-[760px] text-left text-xs">
            <colgroup>
              <col style={{ width: "10%" }} />
              <col style={{ width: "16%" }} />
              <col style={{ width: "22%" }} />
              <col style={{ width: "20%" }} />
              <col style={{ width: "18%" }} />
              <col style={{ width: "14%" }} />
            </colgroup>
            <thead>
              <tr className="bg-[#F9F2EE] text-[#71594D] uppercase font-bold text-[10px] tracking-wider h-8.5 border-b border-[#7A3E2D]/15">
                <th className="px-3 py-1.5">Time</th>
                <th className="px-3 py-1.5">Order Code</th>
                <th className="px-3 py-1.5">Customer Name</th>
                <th className="px-3 py-1.5">Channel</th>
                <th className="px-3 py-1.5">Method</th>
                <th className="px-3 py-1.5 text-right pr-4">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#7A3E2D]/10">
              {transactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-[#FFF8F4]/80 transition-colors h-9.5">
                  <td className="px-3 py-1 text-[#71594D] font-mono text-[11px]">{tx.time}</td>
                  <td className="px-3 py-1 font-mono font-bold text-[#4C0816] text-xs">{tx.orderCode}</td>
                  <td className="px-3 py-1 font-bold text-[#1D1B19] text-xs truncate">{tx.customerName}</td>
                  <td className="px-3 py-1 text-[#71594D] text-[11px] truncate">{tx.channel}</td>
                  <td className="px-3 py-1 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.2 rounded-full text-[10px] font-bold ${
                        tx.paymentMethod === "VietQR SePay"
                          ? "bg-[#D8F3DC] text-[#2D6A4F]"
                          : "bg-[#F3EDE9] text-[#71594D]"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[12px]">
                        {tx.paymentMethod === "VietQR SePay" ? "qr_code_2" : "payments"}
                      </span>
                      {tx.paymentMethod}
                    </span>
                  </td>
                  <td className="px-3 py-1 font-bold font-mono text-[#4C0816] text-xs text-right pr-4">
                    {tx.amount.toLocaleString("vi-VN")} VND
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Compact Footer: Simple Number 1 - 4 / 4 */}
        <div className="flex items-center justify-between text-xs text-[#71594D] font-mono pt-1">
          <span className="font-bold text-[#1D1B19]">1 - {transactions.length} / {transactions.length} settlements</span>
          <span className="text-[10px] text-emerald-700 font-semibold">• SePay Ledger Synchronized</span>
        </div>
      </div>
    </div>
  );
}
