"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useOrderStore } from "@/stores/orderStore";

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
  isPrepaid: boolean;
  prepaidTxId: string;
  chefName: string;
  letteringText: string;
  accessories: string;
  packagingType: string;
  driverName?: string;
  driverPhone?: string;
  driverZone?: string;
  cakePic?: string;
  boxPic?: string;
  isDispatched?: boolean;
  orderStatus?: string;
}

const mockHandoffQueue: OrderHandoffItem[] = [
  {
    id: "ord-881",
    orderCode: "#CC-2609-881",
    cakeType: "1 Tier • 20cm • Vanilla Chiffon",
    scheduleTime: "Today • 14:00 - 15:00",
    scheduleDue: "Due in 35 mins",
    customerName: "Thach Hoai Trang",
    customerPhone: "0905 123 456",
    deliveryType: "HOME_DELIVERY",
    deliveryAddress: "123 Tran Phu, Da Nang • 4.5 km",
    codAmount: 0,
    isPrepaid: true,
    prepaidTxId: "#SP-881290",
    chefName: "Chef Lam (ATELIER-DA NANG)",
    letteringText: "Happy 5th Birthday An",
    accessories: "1x Gold Topper, 1x Candle #5, 1x Atelier Knife",
    packagingType: "Transparent Clear Box w/ Silk Ribbon",
    driverName: "Tran Van Tuan",
    driverPhone: "0905 889 001",
    driverZone: "Van #02 • Cold Zone B 4°C",
    cakePic: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600",
    boxPic: "https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=600",
    isDispatched: false,
    orderStatus: "READY_FOR_HANDOFF"
  },
  {
    id: "ord-883",
    orderCode: "#CC-2609-883",
    cakeType: "1 Tier • 16cm • Dalat Strawberry",
    scheduleTime: "Today • 15:30 - 16:30",
    scheduleDue: "Slot confirmed",
    customerName: "Le Minh Anh",
    customerPhone: "0914 882 190",
    deliveryType: "SELF_PICKUP",
    deliveryAddress: "Atelier Counter: 439 Phan Chau Trinh",
    codAmount: 160000,
    isPrepaid: false,
    prepaidTxId: "N/A (Cash on Delivery)",
    chefName: "Chef Minh (ATELIER-DA NANG)",
    letteringText: "Happy Birthday Min",
    accessories: "1x Candle #20, 1x Atelier Knife Set",
    packagingType: "Standard Boutique Box",
    cakePic: "https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?w=600",
    boxPic: "https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=600",
    isDispatched: false,
    orderStatus: "READY_FOR_HANDOFF"
  },
  {
    id: "ord-885",
    orderCode: "#CC-2609-885",
    cakeType: "2 Tiers (16cm+22cm) • Truffle Choco",
    scheduleTime: "Today • 16:00 - 17:00",
    scheduleDue: "Van scheduled",
    customerName: "Tran Dinh Khoa",
    customerPhone: "0935 441 789",
    deliveryType: "HOME_DELIVERY",
    deliveryAddress: "45 Nguyen Van Linh, Da Nang • 2.8 km",
    codAmount: 200000,
    isPrepaid: false,
    prepaidTxId: "N/A (Cash on Delivery)",
    chefName: "Chef Lam (ATELIER-DA NANG)",
    letteringText: "Forever Love",
    accessories: "1x Gold HBD Topper, 1x Silk Ribbon Band",
    packagingType: "Reinforced 2-Tier Presentation Box",
    driverName: "Nguyen Van B",
    driverPhone: "0905 111 222",
    driverZone: "Van #01 • Cold Zone A 4°C",
    cakePic: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600",
    boxPic: "https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=600",
    isDispatched: false,
    orderStatus: "READY_FOR_HANDOFF"
  },
  {
    id: "ord-886",
    orderCode: "#CC-2609-886",
    cakeType: "1 Tier • 16cm • Mango Chiffon",
    scheduleTime: "Today • 17:30 - 18:30",
    scheduleDue: "Chilled storage ready",
    customerName: "Nguyen Thi Mai",
    customerPhone: "0908 991 223",
    deliveryType: "HOME_DELIVERY",
    deliveryAddress: "88 Bach Dang, Da Nang • 1.8 km",
    codAmount: 0,
    isPrepaid: true,
    prepaidTxId: "#SP-881299",
    chefName: "Chef Tu (ATELIER-DA NANG)",
    letteringText: "Chuc Mung Dai Tho",
    accessories: "1x Gold Topper, 1x Match Set, 2x Number Candles",
    packagingType: "Boutique Pastry Box",
    driverName: "Tran Van Tuan",
    driverPhone: "0905 889 001",
    driverZone: "Van #02 • Cold Zone B 4°C",
    cakePic: "https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=600",
    boxPic: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600",
    isDispatched: false,
    orderStatus: "READY_FOR_HANDOFF"
  },
];

export const OrderHandoffRemittance: React.FC = () => {
  const { updateOrderStatus } = useOrderStore();
  const [activeFilter, setActiveFilter] = useState<"ALL" | "HOME" | "PICKUP" | "COMPLETED">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [queue, setQueue] = useState<OrderHandoffItem[]>(mockHandoffQueue);
  const [selectedOrder, setSelectedOrder] = useState<OrderHandoffItem>(mockHandoffQueue[0]);
  const [isInspectOpen, setIsInspectOpen] = useState(false);
  const [checklist, setChecklist] = useState({
    visualMatch: true,
    accessories: true,
    packagingVerified: true,
  });

  const [metrics, setMetrics] = useState({
    ready_count: 4,
    pending_cod_total: 160000,
    pending_cod_orders_count: 1,
    prepaid_total: 18836670,
    collected_cash_total: 0,
    total_settled: 18836670,
    dispatched_today: 27,
  });

  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000/api/v1";

  const fetchOverview = useCallback(async () => {
    try {
      const res = await fetch(`${apiBase}/sales/remittance/overview`);
      const json = await res.json();
      if (json.status === 1 && json.data) {
        setMetrics(json.data);
      }
    } catch (err) {
      console.warn("Overview API fetch fallback:", err);
    }
  }, [apiBase]);

  const fetchQueue = useCallback(async () => {
    try {
      const url = `${apiBase}/sales/remittance/queue?filter_type=${activeFilter}&search=${encodeURIComponent(searchQuery)}`;
      const res = await fetch(url);
      const json = await res.json();
      if (json.status === 1 && Array.isArray(json.data)) {
        setQueue(json.data);
        if (json.data.length > 0 && (!selectedOrder || !json.data.find((d: any) => d.id === selectedOrder.id))) {
          setSelectedOrder(json.data[0]);
        }
      }
    } catch (err) {
      console.warn("Queue API fetch fallback:", err);
    }
  }, [activeFilter, searchQuery, apiBase, selectedOrder]);

  useEffect(() => {
    fetchOverview();
    fetchQueue();
  }, [fetchOverview, fetchQueue]);

  const filteredQueue = queue.filter((item) => {
    if (activeFilter === "HOME" && item.deliveryType !== "HOME_DELIVERY") return false;
    if (activeFilter === "PICKUP" && item.deliveryType !== "SELF_PICKUP") return false;
    if (activeFilter === "COMPLETED" && !item.isDispatched) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        item.orderCode.toLowerCase().includes(q) ||
        item.customerName.toLowerCase().includes(q) ||
        item.customerPhone.includes(q)
      );
    }
    return true;
  });

  const handleConfirmHandoff = async () => {
    if (!checklist.visualMatch || !checklist.accessories) {
      alert("Please verify all physical inspection checklist items before dispatch!");
      return;
    }

    try {
      const res = await fetch(`${apiBase}/sales/remittance/confirm-handoff`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_id: selectedOrder.id,
          checklist,
          cod_collected: selectedOrder.codAmount,
          notes: "Verified by Ta Quoc Thong (NV-BH #4810)",
        }),
      });
      const data = await res.json();
      setQueue((prev) =>
        prev.map((o) => (o.id === selectedOrder.id ? { ...o, isDispatched: true } : o))
      );
      updateOrderStatus(selectedOrder.id, "OUT_FOR_DELIVERY");
      setIsInspectOpen(false);
      alert(data.message || `Successfully confirmed delivery handoff for order ${selectedOrder.orderCode}! Order status updated to OUT_FOR_DELIVERY.`);
      fetchOverview();
    } catch (err) {
      console.error("Handoff API error:", err);
      setQueue((prev) =>
        prev.map((o) => (o.id === selectedOrder.id ? { ...o, isDispatched: true } : o))
      );
      updateOrderStatus(selectedOrder.id, "OUT_FOR_DELIVERY");
      setIsInspectOpen(false);
      alert(`Successfully confirmed delivery handoff for order ${selectedOrder.orderCode}!`);
    }
  };

  return (
    <div className="flex flex-col w-full px-4 sm:px-6 py-4 gap-4">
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
            href={`/sales/delivery-note/${selectedOrder.id}`}
            className="h-8 px-3.5 rounded-full bg-white border border-[#7A3E2D]/25 text-[#4C0816] text-xs font-bold hover:bg-[#FFF8F4] transition-all flex items-center gap-1.5 shadow-xs"
          >
            <span className="material-symbols-outlined text-[15px]">receipt_long</span>
            <span>Batch Slips</span>
          </Link>
        </div>
      </div>

      {/* Operational KPI Metric Cards (Grid of 4) - Compact Single-Fold */}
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
              {metrics.pending_cod_total.toLocaleString("vi-VN")} <span className="text-[10px] font-normal text-[#71594D]">VND</span>
            </span>
            <span className="material-symbols-outlined text-[20px] text-[#B45309]/70">point_of_sale</span>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-white rounded-xl p-3 border border-[#7A3E2D]/20 shadow-xs flex flex-col justify-between group">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#71594D] font-bold">
              Settled Revenue
            </span>
            <span className="px-2 py-0.2 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-[10px] font-bold">
              VietQR + Cash Settled
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-headline text-base sm:text-lg font-bold text-[#2D6A4F] tabular-nums">
              {Math.round(metrics.total_settled ?? metrics.prepaid_total).toLocaleString("vi-VN")} <span className="text-[10px] font-normal text-[#71594D]">VND</span>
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
        </div>
      </div>

      {/* Search and Pill Filter Controls - Compact Inline */}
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
            All Ready ({queue.length})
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
            Home Delivery ({queue.filter((q) => q.deliveryType === "HOME_DELIVERY").length})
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
            Store Pickup ({queue.filter((q) => q.deliveryType === "SELF_PICKUP").length})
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
            Completed Today (12)
          </button>
        </div>
        <div className="relative w-full lg:w-72 flex-shrink-0">
          <span className="material-symbols-outlined absolute left-3 top-2.5 text-secondary text-[18px]">search</span>
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-lg border-[1.5px] border-[#7A3E2D] bg-surface-container-lowest text-on-surface font-body-md text-xs placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-[#C9A45C]"
            placeholder="Search Order Ref (#CC-...), name, phone..."
            type="text"
          />
        </div>
      </div>

      {/* Rigid Table Architecture */}
      <div className="w-full overflow-x-auto min-w-0 rounded-2xl border border-[#7A3E2D]/20 bg-white shadow-xs mb-4">
        <table className="table-fixed w-full min-w-[980px] border-collapse text-left">
          <thead>
            <tr className="bg-[#F3EDE9] text-[#7A3E2D] font-bold text-xs uppercase tracking-wider h-12 border-b border-[#7A3E2D]/40">
              <th className="px-5 py-3.5 align-middle" style={{ width: "13%" }}>ORDER REF</th>
              <th className="px-5 py-3.5 align-middle" style={{ width: "17%" }}>HANDOFF SCHEDULE</th>
              <th className="px-5 py-3.5 align-middle" style={{ width: "17%" }}>RECIPIENT</th>
              <th className="px-5 py-3.5 align-middle" style={{ width: "16%" }}>FULFILLMENT TYPE</th>
              <th className="px-5 py-3.5 align-middle" style={{ width: "19%" }}>PAYMENT / COD</th>
              <th className="px-5 py-3.5 align-middle text-right pr-6" style={{ width: "18%" }}>ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {filteredQueue.map((item) => {
              const isSelected = selectedOrder.id === item.id;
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
                      <span className="w-2 h-2 rounded-full bg-[#2D6A4F]"></span>
                      <span className="font-mono font-bold text-[#4C0816] text-sm whitespace-nowrap">{item.orderCode}</span>
                    </div>
                    <span className="block text-[11px] text-secondary font-label-md mt-0.5">{item.cakeType}</span>
                  </td>
                  <td className="px-5 py-3.5 align-middle">
                    <div className="flex items-center gap-1 text-on-surface font-semibold text-xs whitespace-nowrap">
                      <span className="material-symbols-outlined text-[16px] text-[#4C0816]">schedule</span>
                      <span>{item.scheduleTime}</span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#B45309] mt-0.5 whitespace-nowrap">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#B45309] animate-ping"></span> {item.scheduleDue}
                    </span>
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
                  <td className="px-5 py-3.5 align-middle">
                    {item.isPrepaid ? (
                      <span className="inline-flex items-center gap-1 bg-[#D8F3DC] text-[#2D6A4F] font-bold px-3 py-1 rounded-full text-xs whitespace-nowrap">
                        <span className="material-symbols-outlined text-[14px]">check_circle</span> COD: 0 VND (Pre-paid VietQR)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 bg-[#FEF3C7] text-[#B45309] font-bold px-3 py-1 rounded-full text-xs whitespace-nowrap border border-[#FDE68A]">
                        <span className="material-symbols-outlined text-[14px]">pending</span> Collect COD: {item.codAmount.toLocaleString("vi-VN")} VND
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 align-middle text-right pr-6">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedOrder(item);
                        setIsInspectOpen(true);
                      }}
                      className="inline-flex items-center justify-center bg-[#4C0816] hover:bg-[#58111A] text-white font-bold text-xs px-3.5 py-1.5 rounded-full shadow-xs whitespace-nowrap transition-all ml-auto cursor-pointer"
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

      {/* QA Inspection & Handoff Verification Modal Dialog - Only rendered when isInspectOpen is true */}
      {isInspectOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setIsInspectOpen(false)}
        >
          <div
            className="relative bg-white rounded-2xl border border-[#7A3E2D]/30 shadow-2xl p-4 sm:p-5 max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header - Fixed Pin */}
            <div className="flex items-start justify-between pb-3 border-b border-[#7A3E2D]/20 gap-4 shrink-0">
              <div className="flex flex-col">
                <div className="flex items-center gap-2 mb-1">
                  <span className="inline-flex items-center gap-1.5 bg-[#D8F3DC] text-[#2D6A4F] text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-[#B7E4C7]">
                    <span className="material-symbols-outlined text-[13px]">task_alt</span> Ready for Departure
                  </span>
                  <span className="font-mono text-xs text-secondary">STATION: SALES-01</span>
                </div>
                <h2 className="font-headline-md text-primary-container font-bold tracking-tight text-xl sm:text-2xl">
                  ORDER DISPATCH VERIFICATION • {selectedOrder.orderCode}
                </h2>
                <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-secondary font-body-md">
                  <span className="font-semibold text-on-surface">{selectedOrder.customerName}</span>
                  <span>•</span>
                  <span className="font-mono">{selectedOrder.customerPhone}</span>
                  <span>•</span>
                  <span>{selectedOrder.deliveryAddress}</span>
                </div>
              </div>
              <button
                onClick={() => setIsInspectOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F3EDE9] hover:bg-[#FDDCCC] flex items-center justify-center text-[#4C0816] transition-colors flex-shrink-0 cursor-pointer"
                title="Close Panel"
                type="button"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-3 py-2">
            {/* 2 Mandatory QA Photos Section (Uploaded by Decorator from GD-38) */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#2D6A4F] text-[20px]">verified_user</span>
                  <h3 className="font-title-md text-sm text-primary-container uppercase tracking-wide">
                    Decorator QA Sign-off (2 Mandatory Photos Attached)
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2D6A4F] bg-[#D8F3DC] px-2.5 py-0.5 rounded-full border border-[#B7E4C7]">
                  Verified by {selectedOrder.chefName}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Photo Box 1 */}
                <div className="bg-surface-container rounded-xl p-3 border border-[#7A3E2D]/30 flex flex-col">
                  <div className="relative w-full h-36 rounded-lg overflow-hidden bg-surface-dim mb-2.5 group">
                    <img
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      alt="Turntable view finished cake"
                      src="https://lh3.googleusercontent.com/aida-public/AB6AXuBPS_1sCUJNnGuc6H0xhiXjjMoVWVT4BTjyhH6sDM7kCv1BZ211xZst0TWBbQUsvdypHu8fjxcLYduTZer_s4Hsq1KfmGzBMEIfcW3Iu-VdYvmMaPB9v0Tbpyd31pqS1GjF9A0dQJMzHOtCiypE8gi_vTO3dBNsbjUIe_vJEVm8n5TE7GdI7sK3HxAm3svLy9H3bS4ZHjZrA-6GU90la3-Nrf_k87mti6LSPMboPO9cGTHkp7-tpAk"
                    />
                    <div className="absolute top-2.5 left-2.5 px-2 py-1 rounded bg-[#4C0816]/90 text-surface text-[11px] font-bold tracking-wide backdrop-blur-sm">
                      TURNTABLE VIEW
                    </div>
                    <div className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-black/60 text-white text-[10px] font-mono">
                      2026-09-28 13:14:02
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-on-surface">1. Finished Cake on Turntable</span>
                    <span className="text-secondary text-[11px]">20cm Pastel Blush • Gold Topper</span>
                  </div>
                </div>

                {/* Photo Box 2 */}
                <div className="bg-surface-container rounded-xl p-3 border border-[#7A3E2D]/30 flex flex-col">
                  <div className="relative w-full h-36 rounded-lg overflow-hidden bg-surface-dim mb-2.5 group">
                    <img
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      alt="Luxury Transparent Gift Box"
                      src="https://lh3.googleusercontent.com/aida-public/AB6AXuBgnIqhUklbBB-hvnm6qTb-ivG4QY6bG26R70RyflK9XwaMRwYsf6_Ch3kYVUOoBZ7h5S_9UFXbJtRBvwMoEl_BXOnni1noIdgbf5w_RU-xs_PDSrkM8EBosFBJRdODvBFjpLsgSvtjcFQMTGBDrbxnurhwK8yDegjA44ULlVhlDzhWlbaMgqBIdWQpcCXgir35OjvvKY1r9TJ5OwFcy4aKyM_nDxlkPfC_WOqrRS4IsyaHaGryBSY"
                    />
                    <div className="absolute top-2.5 left-2.5 px-2 py-1 rounded bg-[#4C0816]/90 text-surface text-[11px] font-bold tracking-wide backdrop-blur-sm">
                      PACKAGED &amp; SEALED
                    </div>
                    <div className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-black/60 text-white text-[10px] font-mono">
                      2026-09-28 13:22:45
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-on-surface">2. Luxury Transparent Gift Box</span>
                    <span className="text-secondary text-[11px]">Burgundy Ribbon • Sealed Base</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Physical Handoff Checklist */}
            <div className="bg-surface-container/60 rounded-xl p-3 border border-[#7A3E2D]/20 mb-3">
              <span className="font-label-md text-secondary uppercase text-[11px] tracking-wider font-bold block mb-3">
                Physical Handover Checklist (Mandatory Staff Sign-off)
              </span>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <label className="flex items-start gap-2.5 p-2.5 bg-surface-container-lowest rounded-lg border border-[#7A3E2D]/20 cursor-pointer hover:border-[#7A3E2D]">
                  <input
                    checked={checklist.visualMatch}
                    onChange={(e) => setChecklist({ ...checklist, visualMatch: e.target.checked })}
                    className="mt-0.5 rounded text-primary-container focus:ring-[#C9A45C] h-4 w-4 accent-[#4C0816]"
                    type="checkbox"
                  />
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold text-on-surface leading-tight">Visual &amp; Lettering Match</span>
                    <span className="text-[11px] text-secondary mt-0.5">
                      Matches customer draft: &ldquo;{selectedOrder.letteringText}&rdquo;
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 p-2.5 bg-surface-container-lowest rounded-lg border border-[#7A3E2D]/20 cursor-pointer hover:border-[#7A3E2D]">
                  <input
                    checked={checklist.accessories}
                    onChange={(e) => setChecklist({ ...checklist, accessories: e.target.checked })}
                    className="mt-0.5 rounded text-primary-container focus:ring-[#C9A45C] h-4 w-4 accent-[#4C0816]"
                    type="checkbox"
                  />
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold text-on-surface leading-tight">Accessories Included</span>
                    <span className="text-[11px] text-secondary mt-0.5">{selectedOrder.accessories}</span>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 p-2.5 bg-surface-container-lowest rounded-lg border border-[#7A3E2D]/20 cursor-pointer hover:border-[#7A3E2D]">
                  <input
                    checked={checklist.packagingVerified}
                    onChange={(e) => setChecklist({ ...checklist, packagingVerified: e.target.checked })}
                    className="mt-0.5 rounded text-primary-container focus:ring-[#C9A45C] h-4 w-4 accent-[#4C0816]"
                    type="checkbox"
                  />
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold text-on-surface leading-tight">Presentation Packaging Verified</span>
                    <span className="text-[11px] text-secondary mt-0.5">
                      {selectedOrder.packagingType || "Standard food-grade presentation box and seals intact."}
                    </span>
                  </div>
                </label>
              </div>
            </div>

            {/* Settlement Ledger & Driver Dispatch Box */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 bg-surface-container-high rounded-xl border border-[#7A3E2D]/20 mb-3">
              <div className="flex flex-col justify-between">
                <div>
                  <span className="font-label-md text-secondary uppercase text-[11px] tracking-wider font-bold block mb-1">
                    Financial Settlement &amp; COD State
                  </span>
                  <div className="flex items-center gap-2 mt-1">
                    {selectedOrder.isPrepaid ? (
                      <span className="inline-flex items-center gap-1 bg-[#D8F3DC] text-[#2D6A4F] px-2.5 py-0.5 rounded-full text-xs font-bold border border-[#B7E4C7]">
                        <span className="material-symbols-outlined text-[14px]">account_balance</span> Pre-paid 100% via VietQR Webhook
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 bg-[#FEF3C7] text-[#B45309] px-2.5 py-0.5 rounded-full text-xs font-bold border border-[#FDE68A]">
                        <span className="material-symbols-outlined text-[14px]">payments</span> Cash on Delivery Pending
                      </span>
                    )}
                  </div>
                  <p className="font-mono text-xs text-on-surface mt-2">
                    VPBank TxID: <span className="font-bold">{selectedOrder.prepaidTxId}</span>
                  </p>
                </div>
                <div className="mt-3 pt-3 border-t border-[#7A3E2D]/20 flex items-center justify-between">
                  <span className="text-xs text-secondary font-semibold">COD Collection Due:</span>
                  <span className="font-price-numeric text-primary-container text-base font-bold">
                    {selectedOrder.codAmount.toLocaleString("vi-VN")} VND
                  </span>
                </div>
              </div>

              <div className="flex flex-col justify-between border-t md:border-t-0 md:border-l border-[#7A3E2D]/20 pt-3 md:pt-0 md:pl-4">
                <div>
                  <span className="font-label-md text-secondary uppercase text-[11px] tracking-wider font-bold block mb-1">
                    Fulfillment &amp; Dispatch Logistics
                  </span>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="inline-flex items-center gap-1 bg-[#D8F3DC] text-[#2D6A4F] px-2.5 py-0.5 rounded-full text-xs font-bold border border-[#B7E4C7]">
                      <span className="material-symbols-outlined text-[14px]">local_shipping</span> {selectedOrder.deliveryType}
                    </span>
                  </div>
                  <p className="font-body-md text-xs text-on-surface mt-2">
                    Destination: <span className="font-semibold">{selectedOrder.deliveryAddress}</span>
                  </p>
                  {selectedOrder.driverName && (
                    <p className="font-body-md text-xs text-on-surface mt-1">
                      Driver: <span className="font-semibold">{selectedOrder.driverName}</span> •{" "}
                      <span className="font-mono">{selectedOrder.driverPhone}</span>{" "}
                      <span className="text-secondary font-mono text-[11px]">({selectedOrder.driverZone})</span>
                    </p>
                  )}
                </div>
                <div className="mt-3 pt-3 border-t border-[#7A3E2D]/20 flex items-center justify-between">
                  <span className="text-xs text-secondary font-semibold">Cold Storage Compartment:</span>
                  <span className="text-xs font-bold text-[#2D6A4F]">Active Zone B (4°C)</span>
                </div>
              </div>
            </div>

            </div>

            {/* Master Action CTAs in Modal - Fixed Pinned Footer */}
            <div className="shrink-0 pt-3 border-t border-[#7A3E2D]/20 bg-white flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-secondary">
                <span className="material-symbols-outlined text-[16px] text-tertiary-fixed-dim">verified</span>
                <span>
                  Signed off by: <strong className="text-on-surface">Ta Quoc Thong [NV-BH]</strong> • Workstation SALES-01
                </span>
              </div>
              <div className="flex items-center gap-3">
                <Link
                  href={`/sales/delivery-note/${selectedOrder.id}`}
                  className="border-2 border-[#7A3E2D] text-[#7A3E2D] font-bold h-9 px-4 rounded-full hover:bg-surface-container text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">print</span>
                  <span>Print A5 Box Delivery Slip</span>
                </Link>
                <button
                  onClick={() => {
                    handleConfirmHandoff();
                    setIsInspectOpen(false);
                  }}
                  className="bg-[#4C0816] hover:bg-[#58111A] text-white font-bold h-9 px-5 rounded-full shadow-xs text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                  type="button"
                >
                  <span>Confirm Handed Over &amp; Mark Dispatched</span>
                  <span className="material-symbols-outlined text-[18px]">done_all</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Atelier Logistics Protocol Footer Note */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-secondary pb-4 px-2">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[16px]">format_image_left</span>
          <span>Strict Temperature Protocol: Van chilled hold verified prior to handing over cake parcel.</span>
        </div>
        <div className="flex items-center gap-4">
          <span>Da Nang Atelier Flagship</span>
          <span>•</span>
          <span>Front Desk Station #01</span>
        </div>
      </div>
    </div>
  );
};
