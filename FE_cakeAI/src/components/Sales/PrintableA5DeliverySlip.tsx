"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useStaffAuthStore, getStaffAuthHeaders } from "@/stores/staffAuthStore";
import { removeVietnameseTones, formatEnglishCakeTitle } from "@/components/Shared/Kanban";

interface DeliverySlipProps {
  orderId: string;
}

function formatDueWindow(iso?: string | null): string {
  if (!iso) return "Scheduled Handover Slot";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export const PrintableA5DeliverySlip: React.FC<DeliverySlipProps> = ({ orderId }) => {
  const currentStaff = useStaffAuthStore((s) => s.currentStaff);
  const [orderData, setOrderData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const apiBase =
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:8000/api/v1";

  useEffect(() => {
    let mounted = true;
    const loadOrder = async () => {
      setLoading(true);
      try {
        const cleanId = (orderId || "").trim();
        let found: any = null;
        if (cleanId) {
          const res = await fetch(`${apiBase}/sales/orders/${encodeURIComponent(cleanId)}`, {
            cache: "no-store",
            headers: getStaffAuthHeaders(),
          });
          if (res.ok) {
            const json = await res.json();
            if (json.status === 1 && json.data) {
              found = json.data;
            }
          }
          if (!found) {
            const qRes = await fetch(`${apiBase}/sales/remittance/queue?filter_type=ALL`, {
              cache: "no-store",
              headers: getStaffAuthHeaders(),
            });
            if (qRes.ok) {
              const qJson = await qRes.json();
              if (qJson.status === 1 && Array.isArray(qJson.data)) {
                const matched = qJson.data.find(
                  (d: any) =>
                    String(d.id).toLowerCase() === cleanId.toLowerCase() ||
                    String(d.orderCode).replace(/^#/, "").toLowerCase() ===
                      cleanId.replace(/^#/, "").toLowerCase()
                );
                if (matched) {
                  found = {
                    order_id: matched.id,
                    order_code: matched.orderCode,
                    customer_name: matched.customerName,
                    customer_phone: matched.customerPhone,
                    delivery_address_snapshot: matched.deliveryAddress,
                    fulfillment_type: matched.deliveryType === "PICKUP" ? "PICKUP" : "DELIVERY",
                    due_time: matched.scheduleTime,
                    cake_name: matched.cakeType,
                    grand_total: matched.grandTotal ?? matched.totalOrderAmount ?? matched.codAmount ?? 0,
                    cake_revenue: matched.grandTotal ?? matched.totalOrderAmount ?? matched.codAmount ?? 0,
                    shipping_fee: 0,
                    discount_amount: 0,
                    payment_status: matched.isPrepaid ? "PAID" : "PENDING",
                    cod_amount: matched.codAmount ?? 0,
                  };
                }
              }
            }
          }
        }
        if (mounted) {
          setOrderData(found);
        }
      } catch {
        if (mounted) setOrderData(null);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadOrder();
    return () => {
      mounted = false;
    };
  }, [apiBase, orderId]);

  if (loading) {
    return (
      <div className="w-full min-h-screen flex items-center justify-center bg-[#FFF8F4] text-[#4C0816] text-xs font-bold">
        Loading A5 Delivery &amp; Box Slip...
      </div>
    );
  }

  if (!orderData) {
    return (
      <div className="w-full min-h-screen flex flex-col items-center justify-center gap-3 bg-[#FFF8F4] p-6">
        <div className="bg-white rounded-2xl border border-[#7A3E2D]/25 p-8 max-w-md w-full text-center space-y-3">
          <h1 className="font-headline text-lg font-bold text-[#4C0816]">
            Delivery Slip Not Found
          </h1>
          <p className="text-xs text-[#71594D]">
            Could not locate order record{" "}
            <span className="font-mono font-bold text-[#280006]">{orderId}</span>.
          </p>
          <Link
            href="/sales/remittance"
            className="inline-flex items-center justify-center px-4 py-2 rounded-full bg-[#4C0816] text-white text-xs font-bold"
          >
            Back to Delivery &amp; COD Queue
          </Link>
        </div>
      </div>
    );
  }

  const orderCode = String(orderData.order_code || orderId).replace(/^#/, "");
  const slipCode = `#SLIP-${orderCode.slice(-4).toUpperCase()}`;
  const customerName = removeVietnameseTones(orderData.customer_name || "Valued Customer");
  const customerPhone = orderData.customer_phone || "0774568612";
  const isPickup = String(orderData.fulfillment_type || "").toUpperCase() === "PICKUP";
  const rawAddress =
    orderData.clean_delivery_address ||
    orderData.delivery_address_snapshot ||
    (isPickup
      ? "439 Phan Chau Trinh, Hai Chau, Da Nang (Atelier Pickup)"
      : "Da Nang Delivery");
  const deliveryAddress = removeVietnameseTones(
    String(rawAddress).replace(/^.* - /, "").replace(/\(Phone:.*$/, "").trim()
  );

  const cakeName = formatEnglishCakeTitle(
    orderData.cake_name ||
      orderData.order_items?.[0]?.cake_name ||
      "Artisanal Celebration Cake"
  );
  const tiers = Number(orderData.tiers || 1);
  const diameterCm = Number(
    orderData.diameter_cm || orderData.order_items?.[0]?.selected_size_cm || 20
  );
  const spongeFlavor = orderData.sponge_flavor || "Artisanal Sponge";
  const frostingColor =
    orderData.frosting_color ||
    orderData.order_items?.[0]?.frosting_color ||
    "Signature Buttercream";
  const letteringText = String(
    orderData.lettering_text || orderData.order_items?.[0]?.lettering_text || ""
  ).trim();
  const orderNote = removeVietnameseTones(
    String(orderData.notes || orderData.customer_note || "").trim()
  );

  const grandTotal = Number(orderData.grand_total ?? 0);
  const shippingFee = Number(orderData.shipping_fee ?? 0);
  const discountAmount = Number(orderData.discount_amount ?? 0);
  const cakeRevenue = Number(
    orderData.cake_revenue ?? Math.max(0, grandTotal - shippingFee + discountAmount)
  );
  const taxableBase = Math.max(0, cakeRevenue - discountAmount);
  const includedVat = Math.round(taxableBase - taxableBase / 1.1);

  const paymentStatus = String(
    orderData.payment_status || orderData.pay_status || ""
  ).toUpperCase();
  const isPrepaid =
    paymentStatus.includes("PAID") ||
    paymentStatus.includes("SUCCESS") ||
    paymentStatus.includes("SETTLED") ||
    orderData.cod_amount === 0;
  const codAmount = isPrepaid ? 0 : Number(orderData.cod_amount ?? grandTotal);
  const activeSalesName = currentStaff?.fullName || "Ta Quoc Thong";
  const activeSalesCode = currentStaff?.roleCode || "NV-BH";

  return (
    <div className="flex flex-col w-full">
      <div className="w-full min-h-screen bg-[#4C0816]/45 flex flex-col justify-start items-center py-8 px-4 sm:px-6">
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
                <span className="font-label-md text-[11px] text-[#544243] font-mono">
                  Order #{orderCode}
                </span>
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

        <div
          className="w-full max-w-[520px] bg-white rounded-xl border-[1.5px] border-[#7A3E2D] shadow-2xl p-4 sm:p-5 text-[#1D1B19] relative overflow-hidden print:border-none print:shadow-none print:p-0"
          id="printable-slip"
        >
          <div className="border-[1.5px] border-[#7A3E2D]/40 rounded-lg p-3 sm:p-4 bg-white relative">
            <section className="flex flex-row justify-between items-start gap-2 border-b-[1.5px] border-[#7A3E2D]/30 pb-3">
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

              <div className="flex flex-col items-end text-right">
                <div className="flex items-baseline gap-1">
                  <span className="font-label-md text-[10px] text-[#71594D] uppercase font-bold">
                    Slip:
                  </span>
                  <span className="font-mono text-sm font-bold text-[#4C0816]">{slipCode}</span>
                </div>
                <div className="font-mono text-[11px] font-bold text-[#71594D]">#{orderCode}</div>
                <div className="mt-1 flex flex-col items-end">
                  <span className="font-mono text-[9px] tracking-wider text-[#544243]">
                    *{orderCode}*
                  </span>
                </div>
              </div>
            </section>

            <section className="bg-[#FFF8F4] border-[1.5px] border-[#7A3E2D] rounded-md p-3 my-3">
              <div className="flex items-center justify-between mb-2">
                <span className="bg-[#F3EDE9] text-[#7A3E2D] border border-[#7A3E2D]/40 text-[9.5px] font-bold uppercase tracking-wider px-2 py-0.5 rounded">
                  DISPATCH LOGISTICS &amp; RECIPIENT
                </span>
                <span className="font-mono text-[10px] text-[#4C0816] font-bold flex items-center gap-1">
                  <span className="material-symbols-outlined text-xs">
                    {isPickup ? "storefront" : "local_shipping"}
                  </span>{" "}
                  {isPickup ? "Atelier Store Pickup" : "Cold Van Dispatch"}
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
                  <span className="w-28 font-bold text-[#71594D] flex-shrink-0">Destination:</span>
                  <span className="text-[#1D1B19] flex-1">{deliveryAddress}</span>
                </div>
                <div className="flex items-start">
                  <span className="w-28 font-bold text-[#71594D] flex-shrink-0">Schedule:</span>
                  <span className="font-bold text-[#4C0816]">
                    {formatDueWindow(orderData.due_time)}
                  </span>
                </div>
                {orderNote ? (
                  <div className="flex items-start bg-[#EEE7E3]/60 p-1.5 rounded mt-0.5 border border-[#7A3E2D]/20">
                    <span className="w-28 font-bold text-[#7A3E2D] flex-shrink-0 text-[11px]">
                      Order Note:
                    </span>
                    <span className="text-[11.5px] text-[#1D1B19] font-semibold">
                      &ldquo;{orderNote}&rdquo;
                    </span>
                  </div>
                ) : null}
              </div>
            </section>

            <section className="mb-3">
              <div className="flex items-center justify-between border-b-[1.5px] border-[#7A3E2D]/20 pb-1 mb-2">
                <span className="font-bold text-xs uppercase tracking-wider text-[#4C0816]">
                  CAKE SPECIFICATIONS &amp; QUALITY SIGN-OFF
                </span>
                <span className="font-mono text-[10px] text-[#71594D] font-bold">
                  {orderData.order_items?.length || 1} ITEM(S)
                </span>
              </div>
              <div className="bg-white border border-[#7A3E2D]/20 rounded-md p-2.5 mb-2">
                <div className="flex justify-between items-baseline gap-2">
                  <span className="font-bold text-[13px] text-[#4C0816]">{cakeName}</span>
                  <span className="font-mono text-[11px] font-bold text-[#71594D] shrink-0">
                    {tiers} Tier • {diameterCm}cm
                  </span>
                </div>
                <div className="text-[11.5px] text-[#544243] mt-0.5">
                  Recipe:{" "}
                  <span className="font-semibold text-[#1D1B19]">
                    {spongeFlavor} • {frostingColor}
                  </span>
                </div>
                <div className="mt-2 bg-[#FFF8F4] border-[1.5px] border-[#7A3E2D] rounded px-3 py-1.5 flex items-center justify-between gap-2">
                  <span className="font-bold text-[10.5px] uppercase tracking-wider text-[#7A3E2D]">
                    Board Inscription:
                  </span>
                  <span className="font-headline-sm italic font-bold text-[13px] text-[#4C0816] tracking-tight">
                    {letteringText ? `“${letteringText}”` : "No custom inscription requested"}
                  </span>
                </div>
              </div>
            </section>

            <section className="border-t-[1.5px] border-[#7A3E2D]/30 pt-2.5">
              <div className="grid grid-cols-12 gap-1 text-[11.5px] mb-2 font-body-md">
                <div className="col-span-8 text-[#544243]">Cake Subtotal:</div>
                <div className="col-span-4 text-right font-mono font-bold text-[#1D1B19]">
                  {cakeRevenue.toLocaleString("vi-VN")} VND
                </div>
                {discountAmount > 0 && (
                  <>
                    <div className="col-span-8 text-[#544243]">Promotional Discount:</div>
                    <div className="col-span-4 text-right font-mono font-bold text-[#BA1A1A]">
                      -{discountAmount.toLocaleString("vi-VN")} VND
                    </div>
                  </>
                )}
                <div className="col-span-8 text-[#544243]">Delivery Logistics Fee:</div>
                <div className="col-span-4 text-right font-mono font-bold text-[#1D1B19]">
                  {shippingFee > 0 ? `+${shippingFee.toLocaleString("vi-VN")} VND` : "Free"}
                </div>
                <div className="col-span-8 text-[#2D6A4F]">10% Confectionery VAT (Included):</div>
                <div className="col-span-4 text-right font-mono font-semibold text-[#2D6A4F]">
                  {includedVat.toLocaleString("vi-VN")} VND
                </div>
                <div className="col-span-12 border-t border-[#7A3E2D]/20 my-1"></div>
                <div className="col-span-7 font-bold text-xs text-[#4C0816] uppercase">
                  Total Order Value:
                </div>
                <div className="col-span-5 text-right font-mono font-bold text-sm text-[#4C0816]">
                  {grandTotal.toLocaleString("vi-VN")} VND
                </div>
              </div>

              <div className="bg-[#EEE7E3]/40 border border-[#7A3E2D]/30 rounded p-2 mb-2 flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex flex-col">
                  <span className="text-[9.5px] font-bold uppercase tracking-wider text-[#71594D]">
                    Settlement Status:
                  </span>
                  <span className="text-[11px] font-semibold text-[#1D1B19]">
                    {isPrepaid
                      ? "Settled via VietQR / Counter"
                      : "Cash on Delivery (Collect at Handoff)"}
                  </span>
                </div>
                <div
                  className={`${
                    codAmount > 0
                      ? "bg-[#FEF3C7] border-[#F59E0B]/40 text-[#92400E]"
                      : "bg-[#D8F3DC] border-[#B7E4C7] text-[#2D6A4F]"
                  } border px-2.5 py-1 rounded flex items-center gap-1`}
                >
                  <span className="font-mono font-bold text-xs tracking-tight">
                    COD AMOUNT: {codAmount.toLocaleString("vi-VN")} VND
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#7A3E2D]/20 text-[10.5px]">
                <div className="flex items-center gap-1 text-[#544243]">
                  <span className="font-bold text-[#71594D]">QA Gate:</span>
                  <span className="text-[9.5px] bg-[#D8F3DC] text-[#2D6A4F] px-1.5 py-0.5 rounded font-bold">
                    Dual-Photo Verified
                  </span>
                </div>
                <div className="flex items-center justify-end gap-1 text-[#544243]">
                  <span className="font-bold text-[#71594D]">Dispatched By:</span>
                  <span className="font-mono text-[#1D1B19] font-semibold">
                    {activeSalesName} [{activeSalesCode}]
                  </span>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
