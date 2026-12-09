"use client";

import React, { useState, useEffect, useCallback } from "react";
import { getStaffAuthHeaders } from "@/stores/staffAuthStore";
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
  const [timeRange, setTimeRange] = useState<"TODAY" | "WEEK" | "MONTH" | "ALL">("TODAY");
  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000/api/v1";

  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState({
    today_gross: 0,
    vietqr_sum: 0,
    cash_sum: 0,
    settled_orders: 0,
    online_orders: 0,
    counter_orders: 0,
    aov: 0,
    min_amount: 0,
    max_amount: 0,
    matching_rate: "0%",
    paid_attempts: 0,
    pending_attempts: 0,
    peak_label: "No data",
  });

  const [hourlyCurveData, setHourlyCurveData] = useState<{ hour: string; sales: number; orders: number }[]>([]);
  const [channelMetrics, setChannelMetrics] = useState<
    { name: string; revenue: number; percent: number; orders: number; color: string; barColor: string; icon: string }[]
  >([]);
  const [transactions, setTransactions] = useState<SalesTransaction[]>([]);

  const fetchRevenueData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/sales/revenue/overview?time_range=${timeRange}`, {
        cache: "no-store",
        headers: getStaffAuthHeaders(),
      });
      const json = await res.json();
      if (res.ok && json.status === 1 && json.data) {
        setMetrics({
          today_gross: json.data.today_gross ?? 0,
          vietqr_sum: json.data.vietqr_sum ?? 0,
          cash_sum: json.data.cash_sum ?? 0,
          settled_orders: json.data.settled_orders ?? 0,
          online_orders: json.data.online_orders ?? 0,
          counter_orders: json.data.counter_orders ?? 0,
          aov: json.data.aov ?? 0,
          min_amount: json.data.min_amount ?? 0,
          max_amount: json.data.max_amount ?? 0,
          matching_rate: json.data.matching_rate ?? "0%",
          paid_attempts: json.data.paid_attempts ?? 0,
          pending_attempts: json.data.pending_attempts ?? 0,
          peak_label: json.data.peak_label ?? "No settlements in range",
        });
        setHourlyCurveData(Array.isArray(json.data.hourly_curve) ? json.data.hourly_curve : []);
        setChannelMetrics(Array.isArray(json.data.channel_metrics) ? json.data.channel_metrics : []);
        setTransactions(Array.isArray(json.data.transactions) ? json.data.transactions : []);
      }
    } catch (err) {
      console.error("Failed to fetch revenue overview:", err);
    } finally {
      setLoading(false);
    }
  }, [apiBase, timeRange]);

  useEffect(() => {
    fetchRevenueData();
    const timer = setInterval(fetchRevenueData, 15000);
    window.addEventListener("focus", fetchRevenueData);
    window.addEventListener("sales-refresh", fetchRevenueData);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", fetchRevenueData);
      window.removeEventListener("sales-refresh", fetchRevenueData);
    };
  }, [fetchRevenueData]);

  const rangeBadge =
    timeRange === "TODAY" ? "Today" : timeRange === "WEEK" ? "This Week" : timeRange === "MONTH" ? "This Month" : "All Time";

  return (
    <div className="flex flex-col w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 gap-3.5">
      {/* 1. Top Header - Clean & Focused */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white px-4 py-3 rounded-2xl shadow-xs border border-[#7A3E2D]/20">
        <h1 className="font-display text-xl sm:text-2xl font-bold text-[#4C0816] tracking-tight">
          Sales Revenue &amp; Financial Analytics
        </h1>

        {/* Time Filter Pills */}
        <div className="flex items-center gap-1.5 p-1 bg-[#FFF8F4] rounded-xl border border-[#7A3E2D]/20 self-start sm:self-center">
          {(["TODAY", "WEEK", "MONTH", "ALL"] as const).map((r) => (
            <button
              key={r}
              onClick={() => setTimeRange(r)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                timeRange === r
                  ? "bg-[#4C0816] text-[#FFF8F4] shadow-xs"
                  : "text-[#71594D] hover:text-[#4C0816] hover:bg-white"
              }`}
              type="button"
            >
              {r === "TODAY" ? "Today" : r === "WEEK" ? "This Week" : r === "MONTH" ? "This Month" : "All Time"}
            </button>
          ))}
        </div>
      </div>

      {/* 2. Compact 4 KPI Cards - 100% Live DB Numbers */}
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
              {loading ? "..." : Math.round(metrics.today_gross).toLocaleString("vi-VN")} <span className="text-[10px] font-normal text-[#71594D]">VND</span>
            </div>
            <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-[#D8F3DC] text-[#2D6A4F]">
              {rangeBadge}
            </span>
          </div>
          <div className="mt-1.5 text-[9px] text-[#71594D] flex items-center justify-between border-t border-[#7A3E2D]/10 pt-1">
            <span>VietQR: <strong>{Math.round(metrics.vietqr_sum).toLocaleString("vi-VN")} đ</strong></span>
            <span>Cash: <strong>{Math.round(metrics.cash_sum).toLocaleString("vi-VN")} đ</strong></span>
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
            <div className="text-base sm:text-lg font-bold text-[#4C0816]">{loading ? "..." : metrics.settled_orders} Orders</div>
            <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-[#D8F3DC] text-[#2D6A4F]">
              Live DB
            </span>
          </div>
          <div className="mt-1.5 text-[9px] text-[#71594D] flex items-center justify-between border-t border-[#7A3E2D]/10 pt-1">
            <span>Online: <strong>{metrics.online_orders}</strong></span>
            <span>Counter POS: <strong>{metrics.counter_orders}</strong></span>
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
              {loading ? "..." : Math.round(metrics.aov).toLocaleString("vi-VN")} <span className="text-[10px] font-normal text-[#71594D]">VND</span>
            </div>
            <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-[#FEF3C7] text-[#B45309]">
              Mean
            </span>
          </div>
          <div className="mt-1.5 text-[9px] text-[#71594D] flex items-center justify-between border-t border-[#7A3E2D]/10 pt-1">
            <span>Min: <strong>{Math.round(metrics.min_amount).toLocaleString("vi-VN")} đ</strong></span>
            <span>Max: <strong>{Math.round(metrics.max_amount).toLocaleString("vi-VN")} đ</strong></span>
          </div>
        </div>

        {/* Card 4: VietQR SePay Matching */}
        <div className="p-3 rounded-xl bg-white shadow-xs flex flex-col justify-between border border-[#7A3E2D]/20">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider text-[#71594D] font-bold">
              Payment Conversion
            </span>
            <span className="material-symbols-outlined text-[17px] text-[#2D6A4F]">qr_code_2</span>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <div className="text-base sm:text-lg font-bold text-[#2D6A4F]">{loading ? "..." : metrics.matching_rate}</div>
            <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-[#D8F3DC] text-[#2D6A4F]">
              {metrics.paid_attempts} Paid
            </span>
          </div>
          <div className="mt-1.5 text-[9px] text-[#71594D] flex items-center justify-between border-t border-[#7A3E2D]/10 pt-1">
            <span>Settled: <strong>{metrics.paid_attempts}</strong></span>
            <span>Pending: <strong>{metrics.pending_attempts}</strong></span>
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
              <h3 className="font-bold text-xs sm:text-sm text-[#4C0816]">
                {timeRange === "TODAY" ? "Hourly Sales Velocity Curve" : "Daily Sales Velocity Curve"}
              </h3>
            </div>
            <div className="flex items-center gap-1.5 bg-[#FFF8F4] px-2.5 py-1 rounded-lg border border-[#7A3E2D]/15 text-[11px] font-semibold text-[#71594D]">
              <span className="material-symbols-outlined text-[14px] text-[#2D6A4F]">trending_up</span>
              <span>{metrics.peak_label}</span>
            </div>
          </div>

          <div className="w-full h-52 flex items-center justify-center">
            {hourlyCurveData.length === 0 ? (
              <span className="text-xs text-[#71594D]">No settled payment activity recorded for this range.</span>
            ) : (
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
                    tickFormatter={(val) => (val >= 1000000 ? `${(val / 1000000).toFixed(1)}M` : `${Math.round(val / 1000)}k`)}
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
            )}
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
            <span>Data Source:</span>
            <span className="font-bold text-[#2D6A4F]">• PostgreSQL Ledger</span>
          </div>
        </div>
      </div>

      {/* 4. Live Order Settlement Stream Table */}
      <div className="bg-white rounded-2xl p-4 shadow-xs border border-[#7A3E2D]/20 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span>
            <h3 className="font-bold text-xs sm:text-sm text-[#4C0816]">Live Order Settlement Stream</h3>
          </div>
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#F3EDE9] text-[#71594D]">
            Filter: {rangeBadge}
          </span>
        </div>

        <div className="w-full overflow-x-auto rounded-xl border border-[#7A3E2D]/15">
          <table className="table-fixed w-full min-w-[760px] text-left text-xs">
            <colgroup>
              <col style={{ width: "12%" }} />
              <col style={{ width: "18%" }} />
              <col style={{ width: "20%" }} />
              <col style={{ width: "18%" }} />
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
              {transactions.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-center text-xs text-[#71594D]">
                    {loading ? "Loading settlements..." : "No settled payments found in this range."}
                  </td>
                </tr>
              )}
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
                    {tx.amount.toLocaleString("vi-VN")} đ
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Compact Footer */}
        <div className="flex items-center justify-between text-xs text-[#71594D] font-mono pt-1">
          <span className="font-bold text-[#1D1B19]">
            Showing {transactions.length} of {metrics.settled_orders} settlements
          </span>
          <span className="text-[10px] text-emerald-700 font-semibold">• Live PostgreSQL Synchronized</span>
        </div>
      </div>
    </div>
  );
}
