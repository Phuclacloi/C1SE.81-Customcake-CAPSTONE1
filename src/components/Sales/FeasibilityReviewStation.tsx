"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOrderStore } from "@/stores/orderStore";

interface FeasibilityReviewProps {
  orderId?: string;
}

export const FeasibilityReviewStation: React.FC<FeasibilityReviewProps> = ({ orderId }) => {
  const router = useRouter();
  const { orders, approveSalesOrder, rejectSalesOrder } = useOrderStore();
  const [approveModal, setApproveModal] = useState(false);
  const [adjustModal, setAdjustModal] = useState(false);
  const [rejectModal, setRejectModal] = useState(false);
  const [copied, setCopied] = useState(false);

  const order = orders.find((o) => o.id === orderId) || orders[0];

  const handleCopy = () => {
    navigator.clipboard?.writeText(order?.blueprint?.inscriptionText || "Happy 5th Birthday An");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleConfirmApprove = () => {
    if (order) {
      approveSalesOrder(order.id, "BH-01 (Ta Quoc Thong)");
    }
    setApproveModal(false);
    alert(`Order #${order?.orderCode || "CC-2609-881"} Approved. Production ticket dispatched to Kitchen Task Board.`);
    router.push("/sales/approvals");
  };

  const handleConfirmReject = () => {
    if (order) {
      rejectSalesOrder(order.id, "Atelier capacity constraint. Full refund issued.");
    }
    setRejectModal(false);
    alert(`Order #${order?.orderCode || "CC-2609-881"} Rejected. Instant 100% VietQR refund triggered.`);
    router.push("/sales/approvals");
  };

  return (
    <main className="w-full min-h-screen bg-[#FFF8F4] p-8 flex flex-col gap-6">
      <div className="flex flex-col w-full">
        {/* WORKSTATION 2-COLUMN SPLIT (65% Order Details / 35% Payment & Handoff Actions) */}
        <div className="w-full max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* ================= LEFT COLUMN: Aggregated Order Details (65% -> col-span-8) ================= */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            {/* Card A [Customer & Delivery Information — from GD-18] */}
            <section className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] shadow-sm p-6 flex flex-col gap-5">
              <div className="flex items-center justify-between pb-3 border-b border-[#7A3E2D]/15">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-[#4C0816]/10 text-[#4C0816] flex items-center justify-center">
                    <span className="material-symbols-outlined text-[18px]">person_pin_circle</span>
                  </div>
                  <h2 className="font-display text-[18px] font-bold text-[#4C0816]">
                    1. Recipient &amp; Delivery Information
                  </h2>
                </div>
                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#F3EDE9] text-[#71594d]">
                  Customer Checkout Submission
                </span>
              </div>
              {/* 2x2 Grid of Customer Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15">
                  <span className="block text-xs font-bold text-secondary uppercase tracking-wider mb-1">
                    Recipient Name
                  </span>
                  <span className="font-body text-sm font-bold text-[#1D1B19]">
                    {order?.customerName || "Thach Hoai Trang"}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15">
                  <span className="block text-xs font-bold text-secondary uppercase tracking-wider mb-1">
                    Phone Number
                  </span>
                  <span className="font-mono text-sm font-semibold text-[#1D1B19]">
                    {order?.customerPhone || "0905 123 456"}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15">
                  <span className="block text-xs font-bold text-secondary uppercase tracking-wider mb-1">
                    Email Address
                  </span>
                  <div className="flex items-center justify-between">
                    <span className="font-body text-sm text-[#1D1B19]">{order?.customerEmail || "trang@gmail.com"}</span>
                    <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                      Invoice Delivered
                    </span>
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15">
                  <span className="block text-xs font-bold text-secondary uppercase tracking-wider mb-1">
                    Fulfillment Method
                  </span>
                  <span className="font-body text-sm font-semibold text-[#1D1B19] flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px] text-secondary">local_shipping</span>
                    Home Delivery (Refrigerated Van)
                  </span>
                </div>
              </div>
              {/* Delivery Destination Box */}
              <div className="p-4 rounded-xl bg-[#F9F2EE] border border-[#7A3E2D]/20 flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-secondary">
                      Delivery Destination Address
                    </span>
                    <p className="font-body text-sm font-bold text-[#1D1B19] mt-0.5">
                      123 Tran Phu Street, Hai Chau District, Da Nang
                    </p>
                    <p className="font-body text-xs text-[#544243] mt-0.5">
                      Distance: 4.5 km from atelier at 439 Phan Chau Trinh
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs font-bold uppercase tracking-wider text-secondary">
                      Scheduled Handover Slot
                    </span>
                    <p className="font-body text-sm font-bold text-[#4C0816] mt-0.5">Tomorrow • 14:00 - 15:00</p>
                  </div>
                </div>
                <div className="pt-2 border-t border-[#7A3E2D]/15 flex items-center gap-2 text-xs text-[#544243]">
                  <span className="material-symbols-outlined text-[16px] text-secondary shrink-0">info</span>
                  <span>
                    <strong>Recipient Notes:</strong> "Please call 15 minutes before arrival. Ring doorbell twice."
                  </span>
                </div>
              </div>
            </section>

            {/* Card B [Custom Cake Specifications & 2D Blueprint] */}
            <section className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] shadow-sm p-6 flex flex-col gap-5">
              <div className="flex items-center justify-between pb-3 border-b border-[#7A3E2D]/15">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-[#4C0816]/10 text-[#4C0816] flex items-center justify-center">
                    <span className="material-symbols-outlined text-[18px]">brush</span>
                  </div>
                  <h2 className="font-display text-[18px] font-bold text-[#4C0816]">
                    2. Cake Specifications &amp; 2D Concept
                  </h2>
                </div>
                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#F3EDE9] text-[#71594d]">
                  Blueprint &amp; Specifications
                </span>
              </div>
              {/* 2D Sketch Preview + Exact Lettering Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
                {/* Visual 2D Sketch Preview */}
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-secondary">
                    Customer 2D Decorating Render
                  </span>
                  <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-[#F9F2EE] border border-[#7A3E2D]/20 group flex items-center justify-center">
                    <img
                      alt="Customer Bespoke Pastel Pink Single Tier Chiffon Cake"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      src="https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=600"
                    />
                    <div className="absolute bottom-2.5 left-2.5 right-2.5 px-3 py-1.5 rounded-lg bg-black/60 backdrop-blur-sm text-white flex items-center justify-between text-xs">
                      <span>Scale: 1:1 Base (20cm)</span>
                      <span className="font-semibold text-[#E8C176]">Zoomable Ref</span>
                    </div>
                  </div>
                </div>
                {/* Exact Cake Board Lettering Box */}
                <div className="flex flex-col gap-2 justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-secondary">
                        Exact Cake Board Lettering
                      </span>
                      <button
                        className="px-2.5 py-1 rounded-md bg-[#F3EDE9] hover:bg-[#E8E1DD] text-xs font-bold text-[#4C0816] transition-colors flex items-center gap-1"
                        onClick={handleCopy}
                        type="button"
                      >
                        <span className="material-symbols-outlined text-[14px]">
                          {copied ? "check" : "content_copy"}
                        </span>
                        <span>{copied ? "Copied!" : "Copy Text"}</span>
                      </button>
                    </div>
                    <div className="p-4 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 text-center flex flex-col items-center justify-center h-32">
                      <p className="font-display text-[20px] font-bold text-[#4C0816] italic leading-tight">
                        "{order?.blueprint?.inscriptionText || "Happy 5th Birthday An"}"
                      </p>
                      <p className="font-body text-xs text-[#544243] mt-2">
                        Piped script on cake board in Warm Gold glaze
                      </p>
                    </div>
                  </div>
                {/* Artisanal Quality & Packaging Box */}
                <div className="p-3.5 rounded-xl bg-[#D8F3DC]/60 border border-[#B7E4C7] flex flex-col gap-1.5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-body text-xs font-bold text-[#2D6A4F] flex items-center gap-1.5 uppercase tracking-wide">
                      <span>🎂</span> Pure Artisanal Pâtisserie
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#B7E4C7] text-[#1B4332] text-[11px] font-bold">
                      100% Cake Revenue
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="font-body text-xs text-[#2D6A4F]">Confectionery Specification:</span>
                    <span className="font-body text-[15px] font-bold text-[#1B4332]">
                      Pure French Buttercream &amp; Chiffon
                    </span>
                  </div>
                  <p className="text-[11px] text-[#2D6A4F] leading-tight">
                    Food-grade edible decor and gold-leaf accents verified. Ready for Kitchen deck oven scheduling.
                  </p>
                </div>
                </div>
              </div>
              {/* Structural Anatomy & Ingredients Breakdown */}
              <div className="pt-3 border-t border-[#7A3E2D]/15 flex flex-col gap-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-secondary">
                  Structural Anatomy &amp; Ingredients
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15 flex flex-col gap-0.5">
                    <span className="text-xs font-semibold text-secondary">Size &amp; Tier</span>
                    <span className="font-body text-sm font-bold text-[#1D1B19]">1 Tier • 20cm (8-10 servings)</span>
                    <span className="text-xs text-[#544243]">Height ~10cm chiffon profile</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15 flex flex-col gap-0.5">
                    <span className="text-xs font-semibold text-secondary">Sponge Flavor</span>
                    <span className="font-body text-sm font-bold text-[#1D1B19]">Madagascar Vanilla Chiffon</span>
                    <span className="text-xs text-[#544243]">3 sponge layers with light airy crumb</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15 flex flex-col gap-0.5">
                    <span className="text-xs font-semibold text-secondary">Buttercream Palette</span>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="w-3.5 h-3.5 rounded-full bg-[#FAD2E1] border border-black/10 inline-block"></span>
                      <span className="font-body text-sm font-bold text-[#1D1B19]">Soft Pastel Blush Pink</span>
                    </div>
                    <span className="text-xs text-[#544243]">Hydrated Swiss meringue piped shell borders</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15 flex flex-col gap-0.5">
                    <span className="text-xs font-semibold text-secondary">Selected Accessories</span>
                    <span className="font-body text-xs font-bold text-[#1D1B19] mt-0.5">
                      • 1x Gold Acrylic 'Happy Birthday' Topper
                    </span>
                    <span className="font-body text-xs font-bold text-[#1D1B19]">• 1x Pastel Number 5 Candle</span>
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#F9F2EE] text-xs text-[#544243] flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-secondary">inventory_2</span>
                  <span>
                    <strong>Presentation Packaging:</strong> Complimentary luxury transparent display box with silk ribbon.
                  </span>
                </div>
              </div>
            </section>
          </div>

          {/* ================= RIGHT COLUMN: Payment & Handoff Actions (35% -> col-span-4) ================= */}
          <div className="lg:col-span-4 flex flex-col gap-6 sticky top-28">
            {/* Card C [Payment & Invoice Ledger] */}
            <section className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] shadow-sm p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#7A3E2D]/15">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-[#4C0816]/10 text-[#4C0816] flex items-center justify-center">
                    <span className="material-symbols-outlined text-[18px]">receipt_long</span>
                  </div>
                  <h2 className="font-display text-[18px] font-bold text-[#4C0816]">3. Payment Audit &amp; Ledger</h2>
                </div>
                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#D8F3DC] text-[#2D6A4F] font-bold">
                  VietQR Verified
                </span>
              </div>
              {/* Status Badge */}
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#D8F3DC] border border-[#2D6A4F]/25 text-[#2D6A4F]">
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <span className="material-symbols-outlined text-[18px]">check_circle</span>
                  <span>Paid in Full via VietQR (VPBank)</span>
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider bg-white/70 px-2 py-0.5 rounded-full">
                  100% Cleared
                </span>
              </div>
              {/* Itemized Financial Breakdown */}
              <div className="space-y-2 text-xs font-body text-[#1D1B19] py-1">
                <div className="flex justify-between items-center">
                  <span className="text-[#544243]">20cm Vanilla Cake &amp; Accents:</span>
                  <span className="font-semibold font-mono">370,000 VND</span>
                </div>
                <div className="flex justify-between items-center text-emerald-800">
                  <span>Promo Voucher ('BANHNGOT10' - 10%):</span>
                  <span className="font-semibold font-mono">-37,000 VND</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#544243]">Da Nang Metro Delivery Fee (4.5 km):</span>
                  <span className="font-semibold font-mono">+25,000 VND</span>
                </div>
                <div className="flex justify-between items-center p-2 rounded-lg bg-[#F3EDE9] text-[#4C0816] font-bold">
                  <span>Atelier Presentation Packaging:</span>
                  <span className="font-mono text-xs">Included (Standard Clear Box)</span>
                </div>
              </div>
              {/* Total Amount Highlight Box */}
              <div className="rounded-xl bg-[#4C0816] text-[#FFF8F4] p-4 flex flex-col gap-1 shadow-md">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#E8C176]">Total Paid</span>
                  <span className="font-body text-[26px] font-bold tracking-tight text-white font-mono">
                    {order?.grandTotalToPay ? `${order.grandTotalToPay.toLocaleString("vi-VN")} VND` : "858,000 VND"}
                  </span>
                </div>
                <p className="text-[11px] text-[#DFC0B1] pt-1 border-t border-white/10 font-mono">
                  SePay Webhook TxID: #SP-881290 at 10:17:42 AM
                </p>
              </div>
            </section>

            {/* Card D [Production Handoff Action Center] */}
            <section className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] shadow-sm p-6 flex flex-col gap-3">
              <h2 className="font-display text-[18px] font-bold text-[#4C0816] pb-2 border-b border-[#7A3E2D]/15">
                Production Handoff Action
              </h2>
              {/* Primary CTA: Approve Order & Send to Kitchen */}
              <button
                className="h-[52px] w-full rounded-full bg-[#4C0816] text-white font-body text-sm font-bold tracking-wide shadow-lg hover:bg-[#5C0D1B] active:translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer"
                onClick={() => setApproveModal(true)}
                type="button"
              >
                <span>Approve Order &amp; Send to Kitchen</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </button>
              <p className="text-[11px] text-center text-[#544243] leading-tight px-1">
                Marks order as APPROVED and automatically transfers ticket to Kitchen Task Board.
              </p>
              {/* Secondary CTA: Request Customer Adjustment */}
              <button
                className="h-11 w-full mt-2 rounded-full bg-[#FEF3C7] text-[#B45309] hover:bg-[#FDE68A] font-body text-xs font-bold transition-colors flex items-center justify-center gap-2"
                onClick={() => setAdjustModal(true)}
                type="button"
              >
                <span className="material-symbols-outlined text-[18px]">edit_note</span>
                <span>Request Customer Adjustment</span>
              </button>
              {/* Danger CTA: Reject Order & Refund 100% */}
              <button
                className="h-11 w-full mt-1 rounded-full border-2 border-[#B91C1C] text-[#B91C1C] hover:bg-red-50 font-body text-xs font-bold transition-colors flex items-center justify-center gap-2"
                onClick={() => setRejectModal(true)}
                type="button"
              >
                <span className="material-symbols-outlined text-[18px]">cancel</span>
                <span>Reject Order &amp; Refund 100%</span>
              </button>
              {/* Staff Signature Stamp */}
              <div className="pt-3 mt-1 border-t border-[#7A3E2D]/15 flex items-center justify-between text-xs text-[#544243]">
                <span className="font-medium">Staff: Tu Hoang Phi Long [NV-BH]</span>
                <span className="font-mono text-[11px] bg-[#F3EDE9] px-2 py-0.5 rounded font-semibold text-[#1D1B19]">
                  POS-DN-01
                </span>
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* ================= MODAL: APPROVE CONFIRMATION ================= */}
      {approveModal && (
        <div className="fixed inset-0 z-50 bg-[#280006]/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-6 max-w-md w-full shadow-2xl flex flex-col gap-4">
            <div className="flex items-center gap-3 pb-3 border-b border-[#7A3E2D]/20">
              <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]">task_alt</span>
              </div>
              <div>
                <h3 className="font-display text-[18px] font-bold text-[#4C0816]">Confirm Kitchen Dispatch</h3>
                <p className="font-body text-xs text-[#544243]">
                  Order #{order?.orderCode || "CC-2609-881"} • Total: {order?.grandTotalToPay ? `${order.grandTotalToPay.toLocaleString("vi-VN")} VND` : "858,000 VND"}
                </p>
              </div>
            </div>
            <div className="text-xs text-[#1D1B19] space-y-2">
              <p>Approve order and immediately dispatch ticket to Kitchen Task Board?</p>
              <div className="p-3 rounded-xl bg-[#F9F2EE] space-y-1 text-[#544243]">
                <p>
                  • Recipient: <strong>{order?.customerName || "Thach Hoai Trang"}</strong> ({order?.customerPhone || "0905 123 456"})
                </p>
                <p>• Handover target: <strong>Tomorrow 14:00 - 15:00</strong></p>
                <p>• Confectionery structural recipe: <strong>Verified Feasible</strong></p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                className="px-4 py-2 rounded-lg font-body text-xs font-bold text-secondary hover:bg-[#F3EDE9]"
                onClick={() => setApproveModal(false)}
                type="button"
              >
                Review Details
              </button>
              <button
                className="px-5 py-2.5 rounded-full bg-[#4C0816] text-white font-body text-xs font-bold hover:bg-[#5C0D1B] shadow"
                onClick={handleConfirmApprove}
                type="button"
              >
                Confirm &amp; Dispatch Ticket
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: REQUEST ADJUSTMENT (EMAIL ONLY) ================= */}
      {adjustModal && (
        <div className="fixed inset-0 z-50 bg-[#280006]/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-6 max-w-lg w-full shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#7A3E2D]/20">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#B45309] text-[22px]">mail</span>
                <h3 className="font-display text-[18px] font-bold text-[#4C0816]">Request Customer Adjustment</h3>
              </div>
              <button
                className="text-secondary hover:text-[#4C0816]"
                onClick={() => setAdjustModal(false)}
                type="button"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <p className="text-xs text-[#544243]">
              Send an official adjustment email to <strong>{order?.customerEmail || "trang@gmail.com"}</strong> with a direct link to update their custom design in Web Studio:
            </p>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-[#1D1B19]">Adjustment Note for Customer:</label>
              <textarea
                className="w-full p-3 bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl text-xs text-[#1D1B19] focus:outline-none focus:ring-2 focus:ring-[#4C0816] resize-none"
                defaultValue="Dear Trang, the requested custom acrylic topper height requires our luxury tall display box adaptation. Please open the studio link to confirm the box upgrade."
                rows={3}
              />
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                className="px-4 py-2 rounded-lg font-body text-xs font-bold text-secondary hover:bg-[#F3EDE9]"
                onClick={() => setAdjustModal(false)}
                type="button"
              >
                Cancel
              </button>
              <button
                className="px-5 py-2.5 rounded-full bg-[#B45309] text-white font-body text-xs font-bold hover:bg-[#92400E] shadow"
                onClick={() => {
                  alert(`Adjustment email successfully sent to ${order?.customerEmail || "trang@gmail.com"}.`);
                  setAdjustModal(false);
                }}
                type="button"
              >
                Send Adjustment Email
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: REJECT & 100% REFUND ================= */}
      {rejectModal && (
        <div className="fixed inset-0 z-50 bg-[#280006]/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border-[1.5px] border-[#B91C1C] p-6 max-w-lg w-full shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between pb-3 border-b border-red-200">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#B91C1C] text-[22px]">warning</span>
                <h3 className="font-display text-[18px] font-bold text-[#B91C1C]">Reject Order &amp; Execute 100% Refund</h3>
              </div>
              <button
                className="text-secondary hover:text-[#B91C1C]"
                onClick={() => setRejectModal(false)}
                type="button"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="p-3 rounded-xl bg-red-50 text-xs text-red-950 flex flex-col gap-1">
              <span className="font-bold text-red-900">Immediate VietQR Gateway Reversal</span>
              <p>
                Rejecting will immediately refund{" "}
                <strong>{order?.grandTotalToPay ? `${order.grandTotalToPay.toLocaleString("vi-VN")} VND` : "858,000 VND"}</strong> to
                customer's source account (VietQR TxID #SP-881290) and notify{" "}
                <strong>{order?.customerEmail || "trang@gmail.com"}</strong>.
              </p>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-[#1D1B19]">Cancellation Reason:</label>
              <textarea
                className="w-full p-3 bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl text-xs text-[#1D1B19] focus:outline-none focus:ring-2 focus:ring-red-600 resize-none"
                defaultValue="Atelier capacity constraint. Full refund issued to your bank account."
                rows={2}
              />
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                className="px-4 py-2 rounded-lg font-body text-xs font-bold text-secondary hover:bg-[#F3EDE9]"
                onClick={() => setRejectModal(false)}
                type="button"
              >
                Cancel
              </button>
              <button
                className="px-5 py-2.5 rounded-full bg-[#B91C1C] text-white font-body text-xs font-bold hover:bg-red-800 shadow"
                onClick={handleConfirmReject}
                type="button"
              >
                Execute 100% Refund Now
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
