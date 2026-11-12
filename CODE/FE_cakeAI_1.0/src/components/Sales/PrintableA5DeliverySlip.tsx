"use client";

import React from "react";
import Link from "next/link";
import { useOrderStore } from "@/stores/orderStore";
import { removeVietnameseTones } from "@/components/Shared/Kanban";

interface DeliverySlipProps {
  orderId: string;
}

export const PrintableA5DeliverySlip: React.FC<DeliverySlipProps> = ({ orderId }) => {
  const { orders } = useOrderStore();
  const matchedOrder = orders.find((o) => o.id === orderId) || orders[0];

  const orderCode = matchedOrder?.orderCode || "CC-2609-881";
  const customerName = removeVietnameseTones(matchedOrder?.customerName || "Thach Hoai Trang");
  const customerPhone = matchedOrder?.customerPhone || "0905 123 456";

  return (
    <div className="flex flex-col w-full">
      {/* Print Preview Overlay Canvas */}
      <div className="w-full min-h-screen bg-[#4C0816]/45 flex flex-col justify-start items-center py-8 px-4 sm:px-6">
        {/* Top Action Bar / Preview Toolbar */}
        <header className="w-full max-w-[560px] mb-5 bg-white border-[1.5px] border-[#7A3E2D] rounded-xl shadow-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2">
            <span
              className="material-symbols-outlined text-primary text-xl"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              description
            </span>
            <div className="flex flex-col">
              <span className="font-label-md text-secondary uppercase tracking-wider font-bold text-xs">
                Preview: A5 Box Slip (148 × 210 mm)
              </span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold tracking-tight bg-[#D8F3DC] text-[#2D6A4F] whitespace-nowrap">
                  Print Ready (300 DPI)
                </span>
                <span className="text-secondary text-xs">•</span>
                <span className="font-label-md text-[11px] text-[#544243] font-mono">Affixed Exterior</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              href="/sales/remittance"
              className="bg-white text-[#7A3E2D] border-[1.5px] border-[#7A3E2D] px-4 py-1.5 rounded-full font-label-md text-xs font-semibold hover:bg-[#F3EDE9] transition-colors"
            >
              Close Preview
            </Link>
            <button
              onClick={() => window.print()}
              className="bg-[#4C0816] hover:bg-[#58111A] text-white px-5 py-2 rounded-full font-label-md text-xs font-bold shadow-md flex items-center gap-1.5 transition-all"
              type="button"
            >
              <span className="material-symbols-outlined text-sm">print</span>
              <span>Print Slip (A5)</span>
            </button>
          </div>
        </header>

        {/* A5 Printable Sheet Document */}
        <div
          className="w-full max-w-[520px] bg-white rounded-xl border-[1.5px] border-[#7A3E2D] shadow-2xl p-4 sm:p-5 text-[#1D1B19] relative overflow-hidden print:border-none print:shadow-none print:p-0"
          id="printable-slip"
        >
          {/* Inner Ornamental Guilloche Framing */}
          <div className="border-[1.5px] border-[#7A3E2D]/40 rounded-lg p-3 sm:p-4 bg-white relative">
            {/* Subtle Corner Flourishes */}
            <div className="absolute top-1 left-1 w-3 h-3 border-t-2 border-l-2 border-[#7A3E2D]/60 rounded-tl-sm pointer-events-none"></div>
            <div className="absolute top-1 right-1 w-3 h-3 border-t-2 border-r-2 border-[#7A3E2D]/60 rounded-tr-sm pointer-events-none"></div>
            <div className="absolute bottom-1 left-1 w-3 h-3 border-b-2 border-l-2 border-[#7A3E2D]/60 rounded-bl-sm pointer-events-none"></div>
            <div className="absolute bottom-1 right-1 w-3 h-3 border-b-2 border-r-2 border-[#7A3E2D]/60 rounded-br-sm pointer-events-none"></div>

            {/* 1. Header Flex Row: Atelier Identity + Tracking Barcode */}
            <section className="flex flex-row justify-between items-start gap-2 border-b-[1.5px] border-[#7A3E2D]/30 pb-3">
              {/* Left: Brand Crest & Details */}
              <div className="flex flex-col max-w-[62%]">
                <div className="flex items-center gap-1.5">
                  <span
                    className="material-symbols-outlined text-[#7A3E2D] text-lg"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    cake
                  </span>
                  <span className="font-headline-sm text-lg text-[#4C0816] tracking-tight uppercase leading-tight font-bold">
                    CUSTOMCAKEAI
                  </span>
                </div>
                <span className="font-label-md text-[10px] uppercase tracking-widest text-[#7A3E2D] font-bold -mt-0.5">
                  Artisan Bakery Atelier
                </span>
                <p className="font-body-md text-[11px] text-[#544243] leading-tight mt-1.5">
                  Da Nang Flagship Atelier • 439 Phan Chau Trinh, Da Nang
                </p>
                <p className="font-body-md text-[10.5px] text-[#71594D] leading-tight mt-0.5 font-mono">
                  Hotline: 0774568612 • Web: customcake.ai
                </p>
              </div>

              {/* Right: Barcode & Dispatch Metadata */}
              <div className="flex flex-col items-end text-right">
                <div className="flex items-baseline gap-1">
                  <span className="font-label-md text-[10px] text-[#71594D] uppercase font-bold">Slip:</span>
                  <span className="font-mono text-sm font-bold text-[#4C0816]">#DEL-881</span>
                </div>
                <div className="font-mono text-[11px] font-bold text-[#71594D]">#{orderCode}</div>
                {/* High-Density Code-128 SVG Representation */}
                <div className="mt-1 flex flex-col items-end">
                  <svg className="w-32 h-7" fill="currentColor" viewBox="0 0 160 36">
                    <rect height="30" width="3" x="0" y="0"></rect>
                    <rect height="30" width="2" x="5" y="0"></rect>
                    <rect height="30" width="4" x="9" y="0"></rect>
                    <rect height="30" width="2" x="15" y="0"></rect>
                    <rect height="30" width="6" x="19" y="0"></rect>
                    <rect height="30" width="2" x="27" y="0"></rect>
                    <rect height="30" width="4" x="31" y="0"></rect>
                    <rect height="30" width="1" x="37" y="0"></rect>
                    <rect height="30" width="5" x="40" y="0"></rect>
                    <rect height="30" width="3" x="47" y="0"></rect>
                    <rect height="30" width="2" x="52" y="0"></rect>
                    <rect height="30" width="5" x="56" y="0"></rect>
                    <rect height="30" width="2" x="63" y="0"></rect>
                    <rect height="30" width="4" x="67" y="0"></rect>
                    <rect height="30" width="6" x="73" y="0"></rect>
                    <rect height="30" width="1" x="81" y="0"></rect>
                    <rect height="30" width="4" x="84" y="0"></rect>
                    <rect height="30" width="3" x="90" y="0"></rect>
                    <rect height="30" width="6" x="95" y="0"></rect>
                    <rect height="30" width="2" x="103" y="0"></rect>
                    <rect height="30" width="4" x="107" y="0"></rect>
                    <rect height="30" width="2" x="113" y="0"></rect>
                    <rect height="30" width="5" x="117" y="0"></rect>
                    <rect height="30" width="2" x="124" y="0"></rect>
                    <rect height="30" width="4" x="128" y="0"></rect>
                    <rect height="30" width="5" x="134" y="0"></rect>
                    <rect height="30" width="3" x="141" y="0"></rect>
                    <rect height="30" width="4" x="146" y="0"></rect>
                    <rect height="30" width="2" x="152" y="0"></rect>
                    <rect height="30" width="4" x="156" y="0"></rect>
                  </svg>
                  <span className="font-mono text-[9px] tracking-wider text-[#544243]">*{orderCode}*</span>
                </div>
                <span className="font-label-md text-[9.5px] text-[#877273] mt-0.5">Printed: Today, 13:45 • Shift: POS-01</span>
              </div>
            </section>

            {/* 2. Recipient & Delivery Logistics Block */}
            <section className="bg-[#FFF8F4] border-[1.5px] border-[#7A3E2D] rounded-md p-3 my-3">
              <div className="flex items-center justify-between mb-2">
                <span className="bg-[#F3EDE9] text-[#7A3E2D] border border-[#7A3E2D]/40 text-[9.5px] font-bold uppercase tracking-wider px-2 py-0.5 rounded">
                  DISPATCH LOGISTICS &amp; RECIPIENT
                </span>
                <span className="font-mono text-[10px] text-[#4C0816] font-bold flex items-center gap-1">
                  <span className="material-symbols-outlined text-xs">local_shipping</span> Cold Van Dispatch
                </span>
              </div>
              <div className="grid grid-cols-1 gap-1.5 font-body-md text-[12px] leading-tight">
                <div className="flex items-start">
                  <span className="w-28 font-bold text-[#71594D] flex-shrink-0">Recipient:</span>
                  <span className="font-bold text-[#1D1B19]">{customerName}</span>
                  <span className="mx-1.5 text-[#877273]">•</span>
                  <span className="font-mono font-bold text-[#4C0816]">{customerPhone}</span>
                </div>
                <div className="flex items-start">
                  <span className="w-28 font-bold text-[#71594D] flex-shrink-0">Delivery Address:</span>
                  <span className="text-[#1D1B19] flex-1">
                    123 Tran Phu Street, Hai Chau District, Da Nang{" "}
                    <span className="font-mono text-[11px] text-[#71594D]">(4.5 km transit)</span>
                  </span>
                </div>
                <div className="flex items-start">
                  <span className="w-28 font-bold text-[#71594D] flex-shrink-0">Delivery Window:</span>
                  <span className="font-bold text-[#4C0816]">Today • 14:00 - 15:00</span>
                  <span className="ml-1 text-[11px] text-[#71594D] font-normal">(Guaranteed Chilled Slot)</span>
                </div>
                <div className="flex items-start bg-[#EEE7E3]/60 p-1.5 rounded mt-0.5 border border-[#7A3E2D]/20">
                  <span className="w-28 font-bold text-[#7A3E2D] flex-shrink-0 text-[11px]">Instructions:</span>
                  <span className="text-[11.5px] text-[#1D1B19] font-semibold">
                    &ldquo;Please call 15 minutes before arrival. Ring doorbell twice.&rdquo;
                  </span>
                </div>
              </div>
            </section>

            {/* 3. Cake Specifications & Included Items Ledger */}
            <section className="mb-3">
              <div className="flex items-center justify-between border-b-[1.5px] border-[#7A3E2D]/20 pb-1 mb-2">
                <span className="font-bold text-xs uppercase tracking-wider text-[#4C0816]">
                  CAKE SPECIFICATIONS &amp; QUALITY SIGN-OFF
                </span>
                <span className="font-mono text-[10px] text-[#71594D] font-bold">1x FRESH GATEAU ITEM</span>
              </div>
              {/* Cake Model & Aesthetics Description */}
              <div className="bg-white border border-[#7A3E2D]/20 rounded-md p-2.5 mb-2">
                <div className="flex justify-between items-baseline">
                  <span className="font-bold text-[13px] text-[#4C0816]">
                    1 Tier 20cm Madagascar Vanilla Chiffon Cake
                  </span>
                  <span className="font-mono text-[11px] font-bold text-[#71594D]">Ø 200mm × H 120mm</span>
                </div>
                <div className="text-[11.5px] text-[#544243] mt-0.5">
                  Aesthetics: <span className="font-semibold text-[#1D1B19]">Soft Pastel Blush Pink Buttercream • Piped Shell Borders</span>
                </div>
                {/* Lettering Board Callout */}
                <div className="mt-2 bg-[#FFF8F4] border-[1.5px] border-[#7A3E2D] rounded px-3 py-1.5 flex items-center justify-between">
                  <span className="font-bold text-[10.5px] uppercase tracking-wider text-[#7A3E2D]">
                    Exact Lettering on Cake Board:
                  </span>
                  <span className="font-headline-sm italic font-bold text-[15px] text-[#4C0816] tracking-tight">
                    &ldquo;Happy 5th Birthday An&rdquo;
                  </span>
                </div>
              </div>
              {/* Included Accessories Checklist */}
              <div className="bg-[#F9F2EE] border border-[#7A3E2D]/20 rounded-md p-2">
                <div className="font-bold text-[10px] uppercase tracking-wider text-[#71594D] mb-1">
                  Affixed Box Pack Accessories (QA Verified):
                </div>
                <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] text-[#1D1B19]">
                  <div className="flex items-center gap-1">
                    <span className="text-[#2D6A4F] font-bold text-xs">✔</span>
                    <span>1x Gold Acrylic &apos;Happy Birthday&apos; Topper <span className="text-[9.5px] text-[#71594D]">(Sanitized)</span></span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-[#2D6A4F] font-bold text-xs">✔</span>
                    <span>1x Pastel Number 5 Candle <span className="text-[9.5px] text-[#71594D]">(Sealed)</span></span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-[#2D6A4F] font-bold text-xs">✔</span>
                    <span>1x Atelier Cake Knife &amp; Match Set</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-[#2D6A4F] font-bold text-xs">✔</span>
                    <span>Luxury Clear Box + Velvet Burgundy Ribbon</span>
                  </div>
                </div>
              </div>
            </section>

            {/* 4. Payment Summary & Critical Security Seal */}
            <section className="border-t-[1.5px] border-[#7A3E2D]/30 pt-2.5">
              {/* Financial Ledger Table */}
              <div className="grid grid-cols-12 gap-1 text-[11.5px] mb-2 font-body-md">
                <div className="col-span-8 text-[#544243]">Cake &amp; Custom Accents:</div>
                <div className="col-span-4 text-right font-mono font-bold text-[#1D1B19]">370,000 VND</div>
                <div className="col-span-8 text-[#544243] flex items-center gap-1">
                  <span>Atelier Promotional Voucher:</span>
                  <span className="font-mono text-[10px] bg-[#F3EDE9] px-1 rounded text-[#71594D] font-bold">
                    &apos;BANHNGOT10&apos;
                  </span>
                </div>
                <div className="col-span-4 text-right font-mono font-bold text-[#BA1A1A]">-37,000 VND</div>
                <div className="col-span-8 text-[#544243]">Da Nang Inner-City Delivery Fee:</div>
                <div className="col-span-4 text-right font-mono font-bold text-[#1D1B19]">+25,000 VND</div>
                <div className="col-span-12 border-t border-[#7A3E2D]/20 my-1"></div>
                <div className="col-span-7 font-bold text-xs text-[#4C0816] uppercase">Total Order Value:</div>
                <div className="col-span-5 text-right font-mono font-bold text-sm text-[#4C0816]">358,000 VND</div>
              </div>

              {/* Settlement Status Callout */}
              <div className="bg-[#EEE7E3]/40 border border-[#7A3E2D]/30 rounded p-2 mb-2 flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex flex-col">
                  <span className="text-[9.5px] font-bold uppercase tracking-wider text-[#71594D]">
                    Pre-Payment Verification:
                  </span>
                  <span className="text-[11px] font-semibold text-[#1D1B19]">
                    Paid 100% via VietQR Webhook{" "}
                    <span className="font-mono text-[10px] text-[#71594D]">(VPBank TxID: #SP-881290)</span>
                  </span>
                </div>
                <div className="bg-[#D8F3DC] border border-[#B7E4C7] px-2.5 py-1 rounded flex items-center gap-1 text-[#2D6A4F]">
                  <span className="font-mono font-bold text-xs tracking-tight">COD AMOUNT: 0 VND</span>
                  <span className="text-[10px] font-bold uppercase">(DO NOT COLLECT)</span>
                </div>
              </div>

              {/* CRITICAL INVARIANT: ARTISANAL CONFECTIONERY TEMPERATURE PROTOCOL */}
              <div className="bg-[#F3EDE9] border-[1.5px] border-[#7A3E2D] rounded-md p-2.5 mb-2 relative overflow-hidden">
                <div className="flex items-start gap-2">
                  <span
                    className="material-symbols-outlined text-[#7A3E2D] text-lg mt-0.5 flex-shrink-0"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    warning
                  </span>
                  <div className="flex flex-col">
                    <div className="font-bold text-[11px] uppercase tracking-wide text-[#4C0816]">
                      [!] FRAGILE HIGH-VALUE CONFECTIONERY — KEEP LEVEL &amp; COOL
                    </div>
                    <div className="text-[10.5px] leading-tight text-[#544243] mt-0.5">
                      <span className="font-bold text-[#7A3E2D]">Quality &amp; Safety Protocol:</span> 100% Artisanal verification completed. Keep refrigerated at 4-8°C until celebration. Transport strictly flat and avoid direct sunlight.
                    </div>
                  </div>
                </div>
              </div>

              {/* QA Verification & Handover Signatures */}
              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#7A3E2D]/20 text-[10.5px]">
                <div className="flex items-center gap-1 text-[#544243]">
                  <span className="font-bold text-[#71594D]">Decorator QA:</span>
                  <span className="font-mono text-[#280006] font-bold">Chef Lam</span>
                  <span className="text-[9.5px] bg-[#D8F3DC] text-[#2D6A4F] px-1 rounded font-bold">Verified</span>
                </div>
                <div className="flex items-center justify-end gap-1 text-[#544243]">
                  <span className="font-bold text-[#71594D]">Front Handoff:</span>
                  <span className="font-mono text-[#1D1B19] font-semibold">Tu Hoang Phi Long [NV-BH]</span>
                </div>
              </div>
            </section>

            {/* Document Footer Stamp */}
            <footer className="mt-2.5 text-center border-t border-[#7A3E2D]/20 pt-1.5 text-[9px] text-[#877273] flex items-center justify-between">
              <span>ATELIER SYSTEM VERIFICATION ID: CC-AI-DN-8812</span>
              <span>ATTACH FIRMLY ON EXTERIOR HEAT-SEALED CELLOPHANE SLEEVE</span>
            </footer>
          </div>
        </div>

        {/* Bottom Secondary Info Hint */}
        <div className="mt-4 text-center print:hidden">
          <p className="font-label-md text-xs text-[#7A2C36]">
            This document adheres to strict transit security compliance. External carriers are dispatched under chilled guidelines.
          </p>
        </div>
      </div>
    </div>
  );
};
