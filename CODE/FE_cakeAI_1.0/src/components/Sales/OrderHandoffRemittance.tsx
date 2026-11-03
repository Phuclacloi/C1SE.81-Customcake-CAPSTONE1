"use client";

import React, { useState } from "react";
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
  isDispatched?: boolean;
}

const mockHandoffQueue: OrderHandoffItem[] = [
  {
    id: "ord-881",
    orderCode: "#CC-2609-881",
    cakeType: "Custom Cake 20cm",
    scheduleTime: "Today • 14:00 - 15:00",
    scheduleDue: "Due in 35 mins",
    customerName: "Thach Hoai Trang",
    customerPhone: "0905 123 456",
    deliveryType: "HOME_DELIVERY",
    deliveryAddress: "123 Tran Phu • 4.5 km",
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
  },
  {
    id: "ord-883",
    orderCode: "#CC-2609-883",
    cakeType: "Classic Atelier 16cm",
    scheduleTime: "Today • 15:30 - 16:30",
    scheduleDue: "Slot confirmed",
    customerName: "Le Minh Anh",
    customerPhone: "0914 882 190",
    deliveryType: "SELF_PICKUP",
    deliveryAddress: "Atelier: 439 Phan Chau Trinh",
    codAmount: 420000,
    isPrepaid: false,
    prepaidTxId: "N/A (Cash on Delivery)",
    chefName: "Chef Minh (ATELIER-DA NANG)",
    letteringText: "Happy Birthday Min",
    accessories: "1x Candle #20, 1x Atelier Knife Set",
    packagingType: "Standard Pastry Box",
  },
  {
    id: "ord-885",
    orderCode: "#CC-2609-885",
    cakeType: "Velvet Heart 20cm",
    scheduleTime: "Today • 16:00 - 17:00",
    scheduleDue: "Van scheduled",
    customerName: "Tran Dinh Khoa",
    customerPhone: "0935 441 789",
    deliveryType: "HOME_DELIVERY",
    deliveryAddress: "45 Nguyen Van Linh • 2.8 km",
    codAmount: 330000,
    isPrepaid: false,
    prepaidTxId: "N/A (Cash on Delivery)",
    chefName: "Chef Lam (ATELIER-DA NANG)",
    letteringText: "Forever Love",
    accessories: "1x Heart Candle, 1x Silk Ribbon Set",
    packagingType: "Heart-Shaped Presentation Box",
    driverName: "Nguyen Van B",
    driverPhone: "0905 111 222",
    driverZone: "Van #01 • Cold Zone A 4°C",
  },
  {
    id: "ord-886",
    orderCode: "#CC-2609-886",
    cakeType: "Tiered Blossom 24cm",
    scheduleTime: "Today • 17:30 - 18:30",
    scheduleDue: "Chilled storage ready",
    customerName: "Nguyen Thi Mai",
    customerPhone: "0908 991 223",
    deliveryType: "HOME_DELIVERY",
    deliveryAddress: "88 Bach Dang • 1.8 km",
    codAmount: 0,
    isPrepaid: true,
    prepaidTxId: "#SP-881299",
    chefName: "Chef Tu (ATELIER-DA NANG)",
    letteringText: "Chuc Mung Dai Tho",
    accessories: "1x Gold Topper, 1x Match Set, 2x Number Candles",
    packagingType: "2-Tier Reinforced Presentation Box",
    driverName: "Tran Van Tuan",
    driverPhone: "0905 889 001",
    driverZone: "Van #02 • Cold Zone B 4°C",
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

  const handleConfirmHandoff = () => {
    if (!checklist.visualMatch || !checklist.accessories) {
      alert("Vui lòng tích xác nhận đầy đủ danh mục kiểm tra vật lý trước khi xuất kho!");
      return;
    }
    setQueue((prev) =>
      prev.map((o) => (o.id === selectedOrder.id ? { ...o, isDispatched: true } : o))
    );
    updateOrderStatus(selectedOrder.id, "OUT_FOR_DELIVERY");
    alert(`Đã xác nhận bàn giao đơn hàng ${selectedOrder.orderCode} thành công! Đơn chuyển sang trạng thái xuất kho vận chuyển.`);
  };

  return (
    <div className="flex flex-col w-full px-8 py-6">
      {/* Top Operational Header & Context */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div className="flex flex-col">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#2D6A4F] animate-pulse"></span>
            <span className="font-label-md text-secondary tracking-widest uppercase text-[11px] font-bold">
              Front-of-House Dispatch Console
            </span>
          </div>
          <h1 className="font-headline-lg text-primary-container font-bold leading-tight">
            Order Handoff &amp; Delivery Dispatch
          </h1>
          <p className="font-body-md text-secondary text-sm mt-1">
            Verify finished cake quality photos and collect COD payments upon customer pickup or driver dispatch.
          </p>
        </div>
        <div className="flex items-center gap-3 self-start md:self-auto ml-auto">
          <button
            onClick={() => setQueue([...mockHandoffQueue])}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface-container border border-[#7A3E2D]/40 text-primary-container font-label-lg text-xs hover:bg-secondary-container transition-colors shadow-sm"
            type="button"
          >
            <span className="material-symbols-outlined text-[18px]">cached</span>
            <span>Refresh Handoff Queue</span>
          </button>
          <Link
            href={`/sales/delivery-note/${selectedOrder.id}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary-container text-surface font-label-lg text-xs shadow hover:bg-[#58111A] transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">receipt_long</span>
            <span>Batch Slips</span>
          </Link>
        </div>
      </div>

      {/* Operational KPI Metric Cards (Grid of 4) - Refined Haute Pâtisserie Styling */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {/* Metric 1: Ready for Handoff */}
        <div className="bg-white rounded-2xl p-5 sm:p-6 border-[1.5px] border-[#7A3E2D]/20 shadow-sm hover:shadow-md hover:border-[#7A3E2D]/40 transition-all flex flex-col justify-between group">
          <div className="flex items-center justify-between mb-3">
            <span className="font-mono text-xs uppercase tracking-wider text-[#71594D] font-bold">
              Ready for Handoff
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-[11px] font-bold border border-[#B7E4C7] shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-[#2D6A4F] animate-pulse"></span>
              <span>Live Queue</span>
            </span>
          </div>
          <div className="my-1 flex items-baseline justify-between">
            <span className="font-headline text-3xl sm:text-4xl font-bold text-[#4C0816] tabular-nums">
              {queue.filter((q) => !q.isDispatched).length} <span className="text-base font-normal text-[#71594D]">Cakes</span>
            </span>
            <div className="w-10 h-10 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15 flex items-center justify-center text-[#4C0816] group-hover:scale-105 transition-transform">
              <span className="material-symbols-outlined text-[22px]">cake</span>
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-[#7A3E2D]/10 flex items-center gap-1.5 text-xs text-[#544243]">
            <span className="material-symbols-outlined text-[15px] text-[#2D6A4F]">local_shipping</span>
            <span>3 Home Delivery • 1 Counter Pickup</span>
          </div>
        </div>

        {/* Metric 2: Pending COD Collection */}
        <div className="bg-white rounded-2xl p-5 sm:p-6 border-[1.5px] border-[#7A3E2D]/20 shadow-sm hover:shadow-md hover:border-[#7A3E2D]/40 transition-all flex flex-col justify-between group">
          <div className="flex items-center justify-between mb-3">
            <span className="font-mono text-xs uppercase tracking-wider text-[#71594D] font-bold">
              Pending COD Collection
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FEF3C7] text-[#B45309] text-[11px] font-bold border border-[#FDE68A] shadow-2xs">
              <span className="material-symbols-outlined text-[14px]">payments</span>
              <span>Cash Due</span>
            </span>
          </div>
          <div className="my-1 flex items-baseline justify-between">
            <span className="font-headline text-2xl sm:text-3xl font-bold text-[#B45309] tabular-nums">
              750,000 <span className="text-sm font-normal text-[#71594D]">VND</span>
            </span>
            <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] flex items-center justify-center text-[#B45309] group-hover:scale-105 transition-transform">
              <span className="material-symbols-outlined text-[22px]">point_of_sale</span>
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-[#7A3E2D]/10 flex items-center gap-1.5 text-xs text-[#544243]">
            <span className="material-symbols-outlined text-[15px] text-[#B45309]">receipt</span>
            <span>2 orders cash on delivery remittance</span>
          </div>
        </div>

        {/* Metric 3: Pre-Paid Orders */}
        <div className="bg-white rounded-2xl p-5 sm:p-6 border-[1.5px] border-[#7A3E2D]/20 shadow-sm hover:shadow-md hover:border-[#7A3E2D]/40 transition-all flex flex-col justify-between group">
          <div className="flex items-center justify-between mb-3">
            <span className="font-mono text-xs uppercase tracking-wider text-[#71594D] font-bold">
              Prepaid Orders
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-[11px] font-bold border border-[#B7E4C7] shadow-2xs">
              <span className="material-symbols-outlined text-[14px]">verified</span>
              <span>VietQR Settled</span>
            </span>
          </div>
          <div className="my-1 flex items-baseline justify-between">
            <span className="font-headline text-2xl sm:text-3xl font-bold text-[#2D6A4F] tabular-nums">
              3,420,000 <span className="text-sm font-normal text-[#71594D]">VND</span>
            </span>
            <div className="w-10 h-10 rounded-xl bg-[#D8F3DC] border border-[#B7E4C7] flex items-center justify-center text-[#2D6A4F] group-hover:scale-105 transition-transform">
              <span className="material-symbols-outlined text-[22px]">account_balance</span>
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-[#7A3E2D]/10 flex items-center gap-1.5 text-xs text-[#544243]">
            <span className="material-symbols-outlined text-[15px] text-[#2D6A4F]">qr_code_2</span>
            <span>VietQR 100% verified via SePay webhook</span>
          </div>
        </div>

        {/* Metric 4: Today Dispatched */}
        <div className="bg-white rounded-2xl p-5 sm:p-6 border-[1.5px] border-[#7A3E2D]/20 shadow-sm hover:shadow-md hover:border-[#7A3E2D]/40 transition-all flex flex-col justify-between group">
          <div className="flex items-center justify-between mb-3">
            <span className="font-mono text-xs uppercase tracking-wider text-[#71594D] font-bold">
              Dispatched Today
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF8F4] text-[#4C0816] text-[11px] font-bold border border-[#7A3E2D]/20 shadow-2xs">
              <span className="material-symbols-outlined text-[13px] text-[#2D6A4F]">task_alt</span>
              <span>Atelier #01</span>
            </span>
          </div>
          <div className="my-1 flex items-baseline justify-between">
            <span className="font-headline text-3xl sm:text-4xl font-bold text-[#4C0816] tabular-nums">
              12 <span className="text-base font-normal text-[#71594D]">Orders</span>
            </span>
            <div className="w-10 h-10 rounded-xl bg-[#FDDCCC] border border-[#7A3E2D]/20 flex items-center justify-center text-[#4C0816] group-hover:scale-105 transition-transform">
              <span className="material-symbols-outlined text-[22px]">published_with_changes</span>
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-[#7A3E2D]/10 flex items-center gap-1.5 text-xs text-[#2D6A4F] font-semibold">
            <span className="material-symbols-outlined text-[15px]">verified</span>
            <span>100% on-time refrigerated courier rate</span>
          </div>
        </div>
      </div>

      {/* Search and Pill Filter Controls */}
      <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-4 mb-4">
        <div className="flex flex-wrap items-center gap-2 overflow-x-auto pb-1">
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
        <div className="relative w-full xl:w-80 flex-shrink-0 xl:ml-auto">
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
      <div className="w-full overflow-x-auto min-w-0 rounded-2xl border-[1.5px] border-[#7A3E2D] bg-white shadow-sm mb-10">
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
                  className={`h-16 transition-colors border-b border-[#7A3E2D]/20 cursor-pointer ${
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
                      className="inline-flex items-center gap-1.5 bg-[#4C0816] hover:bg-[#58111A] text-white font-bold text-xs px-4 py-2 rounded-full shadow-sm whitespace-nowrap transition-all ml-auto"
                    >
                      <span>Inspect &amp; Handoff</span>
                      <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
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
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto"
          onClick={() => setIsInspectOpen(false)}
        >
          <div
            className="relative bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] shadow-2xl p-6 sm:p-8 max-w-5xl w-full my-8 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-5 border-b border-[#7A3E2D]/20 gap-4">
              <div className="flex flex-col">
                <div className="flex items-center gap-2 mb-1">
                  <span className="inline-flex items-center gap-1.5 bg-[#D8F3DC] text-[#2D6A4F] text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-[#B7E4C7]">
                    <span className="material-symbols-outlined text-[13px]">task_alt</span> Ready for Departure
                  </span>
                  <span className="font-mono text-xs text-secondary">STATION: POS-DN-01</span>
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

            {/* 2 Mandatory QA Photos Section (Uploaded by Decorator from GD-38) */}
            <div className="my-6">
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
                  <div className="relative w-full h-56 rounded-lg overflow-hidden bg-surface-dim mb-2.5 group">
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
                  <div className="relative w-full h-56 rounded-lg overflow-hidden bg-surface-dim mb-2.5 group">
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
            <div className="bg-surface-container/60 rounded-xl p-4.5 border border-[#7A3E2D]/30 mb-6">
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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4.5 bg-surface-container-high rounded-xl border border-[#7A3E2D]/30 mb-6">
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

            {/* Master Action CTAs in Modal */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-2">
              <div className="flex items-center gap-2 text-xs text-secondary">
                <span className="material-symbols-outlined text-[16px] text-tertiary-fixed-dim">verified</span>
                <span>
                  Signed off by: <strong className="text-on-surface">Ta Quoc Thong [NV-BH]</strong> • Workstation POS-DN-01
                </span>
              </div>
              <div className="flex items-center gap-3">
                <Link
                  href={`/sales/delivery-note/${selectedOrder.id}`}
                  className="border-2 border-[#7A3E2D] text-[#7A3E2D] font-bold h-12 px-6 rounded-full hover:bg-surface-container text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">print</span>
                  <span>Print A5 Box Delivery Slip</span>
                </Link>
                <button
                  onClick={() => {
                    handleConfirmHandoff();
                    setIsInspectOpen(false);
                  }}
                  className="bg-[#4C0816] hover:bg-[#58111A] text-white font-bold h-12 px-8 rounded-full shadow-md text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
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
