"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOrderStore } from "@/stores/orderStore";
import { getStaffAuthToken, getStaffAuthHeaders, useStaffAuthStore } from "@/stores/staffAuthStore";
import { getFrostingHex } from "@/utils/palette";

export { getFrostingHex } from "@/utils/palette";

interface FeasibilityReviewProps {
  orderId?: string;
}

export const FeasibilityReviewStation: React.FC<FeasibilityReviewProps> = ({ orderId }) => {
  const router = useRouter();
  const currentStaff = useStaffAuthStore((s) => s.currentStaff);
  const staffDisplayName = currentStaff?.fullName || "Sales Staff";
  const staffDisplayCode = currentStaff?.staffCode || "NV-BH-01";
  const { orders, approveSalesOrder, rejectSalesOrder } = useOrderStore();
  const [approveModal, setApproveModal] = useState(false);
  const [adjustModal, setAdjustModal] = useState(false);
  const [rejectModal, setRejectModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [cancellationReason, setCancellationReason] = useState("Needs Lettering Shortening");
  const [adjustmentNote, setAdjustmentNote] = useState("Needs Lettering Shortening");

  // Dynamic real database state
  const [orderData, setOrderData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedItemIdx, setSelectedItemIdx] = useState(0);

  useEffect(() => {
    setSelectedItemIdx(0);
  }, [orderId]);

  const apiBase =
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:8000/api/v1";

  // Fallback to store order if API doesn't find it
  const storeFallbackOrder: any = orders.find((o) => o.id === orderId || o.orderCode === orderId) || orders[0];

  useEffect(() => {
    if (!orderId) {
      setIsLoading(false);
      return;
    }
    let isMounted = true;
    setIsLoading(true);

    const staffToken = getStaffAuthToken();

    fetch(`${apiBase}/sales/orders/${orderId}`, {
      headers: getStaffAuthHeaders({
        "Content-Type": "application/json",
      }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP error ${res.status}`);
        return res.json();
      })
      .then((json) => {
        if (isMounted && json.status === 1 && json.data) {
          setOrderData(json.data);
        }
      })
      .catch((err) => {
        console.warn("Could not fetch real order detail from BE:", err);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [apiBase, orderId]);

  // Unified getters prioritizing real database orderData (never leak mock data onto live DB orders)
  const fallback = !orderData ? storeFallbackOrder : null;
  const orderCode = orderData?.order_code || fallback?.orderCode || "CC-2609-881";
  const customerName = orderData?.customer_name || fallback?.customerName || "Customer";
  const customerPhone = orderData?.customer_phone || fallback?.customerPhone || "";
  const customerEmail = orderData?.customer_email || fallback?.customerEmail || "";
  
  const isPickup = orderData ? orderData.fulfillment_type === "PICKUP" : fallback?.fulfillmentType === "pickup";
  const fulfillmentLabel = isPickup ? "Counter Self-Pickup (Desk A)" : "Atelier Metro Delivery";
  
  // Clean delivery address - strip repeated recipient name, phone, or duplicated ward/district
  const deliveryAddress =
    orderData?.clean_delivery_address ||
    (orderData?.delivery_address_snapshot
      ? orderData.delivery_address_snapshot.replace(/^.* - /, "").replace(/\(Phone:.*$/, "").trim()
      : fallback?.deliveryAddress || "439 Phan Chau Trinh, Hai Chau District, Da Nang");
  
  const grandTotal = orderData?.grand_total ?? fallback?.grandTotalToPay ?? 0;
  const cakeRevenue = orderData?.cake_revenue ?? grandTotal;
  const shippingFee = orderData?.shipping_fee ?? 0;
  const discountAmount = orderData?.discount_amount ?? 0;

  const orderItems: any[] = orderData?.order_items || [];
  const isReadyToEat = Boolean(
    orderData?.is_ready_to_eat ??
    (orderData?.order_flow_type === "READY_TO_EAT_ONLY" ||
     (!orderData?.blueprint_id && orderItems.length > 0 && orderItems.every((it) => it.item_fulfillment_type === "READY_TO_EAT")))
  );

  const primaryOrderItem = orderItems[0];
  const activeInspectItem = orderItems[selectedItemIdx] || primaryOrderItem;
  const activeInspectImage = activeInspectItem?.image_url || "";
  const activeInspectDiameter =
    activeInspectItem?.selected_size_cm ??
    orderData?.diameter_cm ??
    fallback?.blueprint?.diameterCm ??
    20;
  const activeInspectName = activeInspectItem?.cake_name || "";
  const activeInspectLetteringRaw =
    activeInspectItem?.lettering_text ||
    (selectedItemIdx === 0 ? orderData?.lettering_text : "") ||
    "";
  const activeInspectLettering =
    activeInspectLetteringRaw &&
    !/^(no custom inscription|none|n\/a|-)$/i.test(String(activeInspectLetteringRaw).trim())
      ? String(activeInspectLetteringRaw).trim()
      : "";
  const baseCakeName =
    orderData?.cake_name ||
    primaryOrderItem?.cake_name ||
    fallback?.blueprint?.cakeTitle ||
    "Artisanal Celebration Cake";
  const cakeName =
    orderItems.length > 1
      ? `${baseCakeName} (+${orderItems.length - 1} more item${orderItems.length > 2 ? "s" : ""})`
      : baseCakeName;

  const tiers = orderData?.tiers ?? fallback?.blueprint?.tiers ?? 1;
  const diameterCm =
    orderData?.diameter_cm ??
    primaryOrderItem?.selected_size_cm ??
    fallback?.blueprint?.diameterCm ??
    20;
  const spongeFlavor =
    orderData?.sponge_flavor ||
    primaryOrderItem?.cake_name ||
    orderData?.cake_name ||
    fallback?.blueprint?.spongeFlavor ||
    "Artisanal Sponge";
  const frostingColor =
    orderData?.frosting_color ||
    primaryOrderItem?.frosting_color ||
    (orderData?.blueprint_id ? fallback?.blueprint?.frostingColor : null) ||
    null;

  const rawInscription = isReadyToEat
    ? ""
    : (
        orderData?.lettering_text ||
        primaryOrderItem?.lettering_text ||
        orderData?.canvas_data?.inscription ||
        orderData?.canvas_data?.lettering ||
        fallback?.blueprint?.inscriptionText ||
        ""
      ).trim();
  const inscriptionText = rawInscription || null;

  const previewImage =
    orderData?.image_url ||
    orderData?.concept_img_url ||
    primaryOrderItem?.image_url ||
    orderData?.canvas_data?.concept_img_url ||
    fallback?.blueprint?.visualPromptUrl ||
    "https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=1000";

  const payMethod = (orderData?.pay_method || "COD").toUpperCase();
  const payStatus = (
    orderData?.pay_status ||
    (payMethod === "COD" ? "PENDING" : "PAID")
  ).toUpperCase();
  const isPaid = payStatus === "PAID" || payStatus === "SUCCESS" || payStatus === "SETTLED";
  const isCod = payMethod === "COD" || payMethod === "COD_SALES_CHECKOUT";

  const payMethodLabel = isCod
    ? isPaid
      ? "Cash Settled at Counter / Handover"
      : "Cash on Delivery (COD) — Collect Upon Handover"
    : isPaid
    ? "Paid in Full via VietQR (VPBank)"
    : "Awaiting VietQR Settlement";

  const txId = orderData?.sepay_tx_id || null;

  const formattedScheduledTime = orderData?.due_time
    ? new Date(orderData.due_time).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
    : "Scheduled Slot";

  const atelierNote = (orderData?.notes || orderData?.customer_note || fallback?.customerNote || "").trim();

  const handleCopy = () => {
    if (inscriptionText) {
      navigator.clipboard?.writeText(inscriptionText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleConfirmApprove = async () => {
    setIsSubmitting(true);
    const targetId = orderData?.order_id || orderId;
    try {
      const res = await fetch(`${apiBase}/sales/orders/${targetId}/approve`, {
        method: "POST",
        headers: getStaffAuthHeaders({
          "Content-Type": "application/json",
        }),
      });
      await res.json();
      if (storeFallbackOrder) {
        approveSalesOrder(storeFallbackOrder.id, "BH-01 (Sales Staff)");
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("sales-refresh"));
        window.dispatchEvent(new CustomEvent("admin-refresh"));
      }
      setApproveModal(false);
      alert(`Order #${orderCode} Approved successfully! ${isReadyToEat ? "Ready for Packaging & Handover." : "Dispatched to Kitchen Task Board."}`);
      router.push("/sales/approvals");
    } catch (err) {
      console.error("Approve API call failed:", err);
      if (storeFallbackOrder) {
        approveSalesOrder(storeFallbackOrder.id, "BH-01 (Sales Staff)");
      }
      setApproveModal(false);
      alert(`Order #${orderCode} Approved. ${isReadyToEat ? "Ready for Packaging & Handover." : "Ticket dispatched to Kitchen Task Board."}`);
      router.push("/sales/approvals");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMoveToClarification = async () => {
    setIsSubmitting(true);
    const targetId = orderData?.order_id || orderId;
    const reasonToSend = cancellationReason || adjustmentNote || "Needs Lettering Shortening";
    try {
      await fetch(`${apiBase}/sales/orders/${targetId}/clarify`, {
        method: "POST",
        headers: getStaffAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ reason: reasonToSend }),
      });
      setRejectModal(false);
      setAdjustModal(false);
      alert(`Order #${orderCode} moved to Clarification Needed (${reasonToSend}).`);
      router.push("/sales/approvals?tab=clarification");
    } catch (err) {
      console.error(err);
      alert("Failed to move order to clarification");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmReject = async () => {
    setIsSubmitting(true);
    const targetId = orderData?.order_id || orderId;
    const reasonToSend = cancellationReason || "Atelier capacity constraint. Full refund issued.";
    try {
      const res = await fetch(`${apiBase}/sales/orders/${targetId}/reject`, {
        method: "POST",
        headers: getStaffAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ reason: reasonToSend }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(json?.detail || json?.message || "Failed to reject order.");
        return;
      }
      if (storeFallbackOrder) {
        rejectSalesOrder(storeFallbackOrder.id, reasonToSend);
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("sales-refresh"));
        window.dispatchEvent(new CustomEvent("admin-refresh"));
      }
      setRejectModal(false);
      alert(
        isPaid && !isCod
          ? `Order #${orderCode} Rejected. Paid VietQR order marked REFUNDED and deducted from Sales & Admin Net Revenue.`
          : `Order #${orderCode} Rejected and cancelled.`
      );
      router.push("/sales/approvals?tab=rejected");
    } catch (err) {
      console.error("Reject API call failed:", err);
      alert("Network error rejecting order. Please check backend connection.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="w-full min-h-screen bg-[#FFF8F4] p-8 flex flex-col gap-6">
      {/* Top Header Breadcrumb */}
      <div className="flex items-center justify-between border-b border-[#7A3E2D]/20 pb-4 max-w-7xl mx-auto w-full">
        <div className="flex items-center gap-3">
          <Link
            href="/sales/approvals"
            className="w-9 h-9 rounded-full bg-white border border-[#7A3E2D]/25 flex items-center justify-center text-[#4C0816] hover:bg-[#F3EDE9] transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">arrow_back</span>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-[22px] font-bold text-[#4C0816]">
                Order Feasibility Inspection #{orderCode}
              </h1>
              {isLoading && (
                <span className="text-[10px] bg-[#FEF3C7] text-[#B45309] font-bold px-2 py-0.5 rounded-full">
                  Syncing live data...
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isPaid ? (
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#D8F3DC] text-[#2D6A4F] flex items-center gap-1.5 font-mono">
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span>
              {isCod ? "CASH SETTLED • READY FOR REVIEW" : "PAID & READY FOR REVIEW"}
            </span>
          ) : isCod ? (
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B]/30 flex items-center gap-1.5 font-mono">
              <span className="w-2 h-2 rounded-full bg-amber-600 animate-pulse"></span>
              COD • AWAITING HANDOVER COLLECTION
            </span>
          ) : (
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B]/30 flex items-center gap-1.5 font-mono">
              <span className="w-2 h-2 rounded-full bg-amber-600 animate-pulse"></span>
              AWAITING VIETQR SETTLEMENT
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col w-full">
        {/* WORKSTATION 2-COLUMN SPLIT (65% Order Details / 35% Payment & Handoff Actions) */}
        <div className="w-full max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* ================= LEFT COLUMN: Aggregated Order Details (65% -> col-span-8) ================= */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            {/* Card A [Customer & Delivery Information] */}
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
                    {customerName}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15">
                  <span className="block text-xs font-bold text-secondary uppercase tracking-wider mb-1">
                    Phone Number
                  </span>
                  <span className="font-mono text-sm font-semibold text-[#1D1B19]">
                    {customerPhone}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15">
                  <span className="block text-xs font-bold text-secondary uppercase tracking-wider mb-1">
                    Email Address
                  </span>
                  <div className="flex items-center justify-between">
                    <span className="font-body text-sm text-[#1D1B19]">{customerEmail}</span>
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
                    <span className="material-symbols-outlined text-[16px] text-secondary">
                      {isPickup ? "storefront" : "local_shipping"}
                    </span>
                    {fulfillmentLabel}
                  </span>
                </div>
              </div>
              {/* Delivery Destination Box */}
              <div className="p-4 rounded-xl bg-[#F9F2EE] border border-[#7A3E2D]/20 flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-secondary">
                      Delivery / Pickup Destination Address
                    </span>
                    <p className="font-body text-sm font-bold text-[#1D1B19] mt-0.5">
                      {deliveryAddress}
                    </p>
                    {isPickup && (
                      <p className="font-body text-xs text-[#544243] mt-0.5">
                        Atelier flagship pickup desk (Desk A)
                      </p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs font-bold uppercase tracking-wider text-secondary">
                      Scheduled Handover Slot
                    </span>
                    <p className="font-body text-sm font-bold text-[#4C0816] mt-0.5">
                      {formattedScheduledTime}
                    </p>
                  </div>
                </div>
                {atelierNote ? (
                  <div className="pt-2 border-t border-[#7A3E2D]/15 flex items-center gap-2 text-xs text-[#544243]">
                    <span className="material-symbols-outlined text-[16px] text-secondary shrink-0">info</span>
                    <span>
                      <strong>Atelier Note:</strong> {atelierNote}
                    </span>
                  </div>
                ) : null}
              </div>
            </section>

            {/* Card B [Ready-to-Eat Atelier Items OR Custom Cake Blueprint] */}
            {isReadyToEat ? (
              <section className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] shadow-sm p-6 flex flex-col gap-5">
                <div className="flex items-center justify-between pb-3 border-b border-[#7A3E2D]/15">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-900 flex items-center justify-center">
                      <span className="material-symbols-outlined text-[18px]">inventory_2</span>
                    </div>
                    <h2 className="font-display text-[18px] font-bold text-[#4C0816]">
                      2. Ready-to-Eat Atelier Pastries ({orderItems.length > 0 ? orderItems.length : 1} {orderItems.length === 1 ? "Item" : "Items"})
                    </h2>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-200">
                    Showcase Ready Items
                  </span>
                </div>

                {/* Items List */}
                <div className="flex flex-col gap-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-secondary">
                    Ordered Treats &amp; Quantities
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {(orderItems.length > 0 ? orderItems : [{
                      cake_name: cakeName,
                      image_url: previewImage,
                      price_at_purchase: grandTotal,
                      quantity: 1
                    }]).map((item, idx) => (
                      <div
                        key={item.item_id || idx}
                        className="p-3.5 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 flex items-center gap-3.5 shadow-sm"
                      >
                        <div className="w-16 h-16 rounded-lg overflow-hidden bg-[#F9F2EE] border border-[#7A3E2D]/15 shrink-0">
                          <img
                            src={item.image_url || previewImage}
                            alt={item.cake_name || "Treat"}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex flex-col justify-between flex-1 min-w-0">
                          <div>
                            <h4 className="font-body text-sm font-bold text-[#1D1B19] truncate" title={item.cake_name}>
                              {item.cake_name || "Ready-to-Eat Pastry"}
                            </h4>
                            <p className="font-mono text-xs font-semibold text-[#4C0816] mt-0.5">
                              {Number(item.price_at_purchase || 0).toLocaleString("vi-VN")} VND
                            </p>
                          </div>
                          <div className="flex items-center justify-between mt-1 pt-1 border-t border-[#7A3E2D]/10">
                            <span className="text-xs text-secondary font-medium">Quantity:</span>
                            <span className="text-xs font-bold font-mono px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                              x{item.quantity || 1}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Packaging & Readiness Protocol Box */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="p-3.5 rounded-xl bg-[#D8F3DC]/60 border border-[#B7E4C7] flex flex-col gap-1">
                    <span className="font-body text-xs font-bold text-[#2D6A4F] flex items-center gap-1.5 uppercase tracking-wide">
                      <span className="material-symbols-outlined text-[16px]">storefront</span>
                      Atelier Showcase Protocol
                    </span>
                    <p className="font-body text-xs font-semibold text-[#1B4332] mt-0.5">
                      Fresh Showcase Boutique Readiness
                    </p>
                    <p className="text-[11px] text-[#2D6A4F] leading-tight">
                      Pre-baked daily in boutique showcase. Zero deck oven baking needed.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 flex flex-col gap-1">
                    <span className="font-body text-xs font-bold text-secondary flex items-center gap-1.5 uppercase tracking-wide">
                      <span className="material-symbols-outlined text-[16px]">draw</span>
                      Custom Board Inscription
                    </span>
                    <p className="font-body text-xs font-semibold text-[#544243] mt-0.5">
                      Not Applicable (Showcase Treat)
                    </p>
                    <p className="text-[11px] text-[#544243] leading-tight">
                      Standard luxury packaging included. No custom lettering required.
                    </p>
                  </div>
                </div>

                {/* Presentation packaging note */}
                <div className="p-2.5 rounded-lg bg-[#F9F2EE] text-xs text-[#544243] flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-secondary">inventory_2</span>
                  <span>
                    <strong>Presentation Packaging:</strong> Luxury atelier treat box with silk ribbon and complimentary napkins.
                  </span>
                </div>
              </section>
            ) : (
              <section className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] shadow-sm p-6 flex flex-col gap-5">
                <div className="flex items-center justify-between pb-3 border-b border-[#7A3E2D]/15">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-[#4C0816]/10 text-[#4C0816] flex items-center justify-center">
                      <span className="material-symbols-outlined text-[18px]">brush</span>
                    </div>
                    <h2 className="font-display text-[18px] font-bold text-[#4C0816]">
                      2. Cake Specifications &amp; Order Items: <span className="text-[#B45309] font-normal">{cakeName}</span>
                    </h2>
                  </div>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#F3EDE9] text-[#71594d]">
                    {orderItems.length > 1 ? `${orderItems.length} Items Breakdown` : "Blueprint & Specifications"}
                  </span>
                </div>
                {/* 2D Sketch Preview + Exact Lettering Row */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
                  {/* Visual 2D Sketch Preview (Supports switching across ALL items in multi-cake orders) */}
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-secondary">
                        {orderItems.length > 1
                          ? `Cake Reference (${selectedItemIdx + 1} of ${orderItems.length})`
                          : "Primary Cake Reference"}
                      </span>
                      {orderItems.length > 1 && (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedItemIdx((prev) => (prev - 1 + orderItems.length) % orderItems.length)
                            }
                            className="w-6 h-6 rounded-md bg-[#F3EDE9] hover:bg-[#E8E1DD] text-[#4C0816] flex items-center justify-center cursor-pointer"
                            title="Previous item photo"
                          >
                            <span className="material-symbols-outlined text-[15px]">chevron_left</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedItemIdx((prev) => (prev + 1) % orderItems.length)
                            }
                            className="w-6 h-6 rounded-md bg-[#F3EDE9] hover:bg-[#E8E1DD] text-[#4C0816] flex items-center justify-center cursor-pointer"
                            title="Next item photo"
                          >
                            <span className="material-symbols-outlined text-[15px]">chevron_right</span>
                          </button>
                        </div>
                      )}
                    </div>
                    <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-[#F9F2EE] border border-[#7A3E2D]/20 group flex items-center justify-center">
                      <img
                        alt={activeInspectName || "Customer Bespoke Cake Concept"}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        src={activeInspectImage || previewImage}
                      />
                      <div className="absolute bottom-2.5 left-2.5 right-2.5 px-3 py-1.5 rounded-lg bg-black/65 backdrop-blur-sm text-white flex items-center justify-between gap-2 text-xs">
                        <span className="truncate">
                          {orderItems.length > 1
                            ? `#${selectedItemIdx + 1}: ${activeInspectName || baseCakeName} (${activeInspectDiameter}cm)`
                            : `Scale: 1:1 Base (${diameterCm}cm)`}
                        </span>
                        <span className="font-semibold text-[#E8C176] shrink-0">Zoomable Ref</span>
                      </div>
                    </div>
                    {orderItems.length > 1 && (
                      <div className="flex items-center gap-2 overflow-x-auto pt-1">
                        {orderItems.map((it: any, idx: number) => {
                          const thumbSrc = it.image_url || previewImage;
                          const isActive = idx === selectedItemIdx;
                          return (
                            <button
                              key={it.order_item_id || idx}
                              type="button"
                              onClick={() => setSelectedItemIdx(idx)}
                              className={`relative flex items-center gap-2 px-2 py-1.5 rounded-lg border text-left transition-all shrink-0 cursor-pointer ${
                                isActive
                                  ? "border-[#4C0816] bg-[#FFF0EC] ring-1 ring-[#4C0816]"
                                  : "border-[#7A3E2D]/20 bg-white hover:bg-[#FFF8F4]"
                              }`}
                            >
                              <img
                                src={thumbSrc}
                                alt={it.cake_name || `Item ${idx + 1}`}
                                className="w-9 h-9 rounded object-cover border border-[#7A3E2D]/15 shrink-0"
                              />
                              <div className="max-w-[130px]">
                                <div className="text-[10px] font-bold text-[#4C0816] truncate">
                                  #{idx + 1} {it.cake_name || "Cake"}
                                </div>
                                <div className="text-[10px] text-[#71594D]">
                                  {it.selected_size_cm ? `${it.selected_size_cm}cm` : `${diameterCm}cm`} • x{it.quantity || 1}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  {/* Exact Cake Board Lettering Box */}
                  <div className="flex flex-col gap-2 justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-secondary">
                          {orderItems.length > 1
                            ? `Cake #${selectedItemIdx + 1} Board Lettering`
                            : "Exact Cake Board Lettering"}
                        </span>
                        {(orderItems.length > 1 ? activeInspectLettering : inscriptionText) && (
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
                        )}
                      </div>
                      <div className="p-4 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 text-center flex flex-col items-center justify-center h-32">
                        {(orderItems.length > 1 ? activeInspectLettering : inscriptionText) ? (
                          <>
                            <p className="font-display text-[18px] font-bold text-[#4C0816] italic leading-tight">
                              &quot;{orderItems.length > 1 ? activeInspectLettering : inscriptionText}&quot;
                            </p>
                            <p className="font-body text-xs text-[#544243] mt-2">
                              Piped script on cake board in Warm Gold glaze
                            </p>
                          </>
                        ) : (
                          <>
                            <p className="font-body text-sm font-semibold text-[#71594D]">
                              No custom plaque lettering requested
                            </p>
                            <p className="font-body text-xs text-[#544243] mt-1">
                              Standard Atelier finish without piped inscription.
                            </p>
                          </>
                        )}
                      </div>
                    </div>
                    {/* Artisanal Quality & Packaging Box */}
                    <div className="p-3.5 rounded-xl bg-[#D8F3DC]/60 border border-[#B7E4C7] flex flex-col gap-1.5 shadow-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-body text-xs font-bold text-[#2D6A4F] flex items-center gap-1.5 uppercase tracking-wide">
                          <span className="material-symbols-outlined text-[15px]">bakery_dining</span> Pure Artisanal Pâtisserie
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-[#B7E4C7] text-[#1B4332] text-[11px] font-bold">
                          {orderItems.length > 1 ? `${orderItems.length} Ordered Items` : "100% Cake Revenue"}
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between">
                        <span className="font-body text-xs text-[#2D6A4F]">Confectionery Specification:</span>
                        <span className="font-body text-[14px] font-bold text-[#1B4332]">
                          {frostingColor
                            ? `${frostingColor} & ${spongeFlavor}`
                            : `${spongeFlavor} (Standard Catalog Recipe)`}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#2D6A4F] leading-tight">
                        Food-grade edible decor verified. Ready for Kitchen deck oven scheduling.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Complete Multi-Item Breakdown inside Feasibility Review */}
                {orderItems.length > 0 && (
                  <div className="pt-3 border-t border-[#7A3E2D]/15 flex flex-col gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-secondary">
                      Ordered Items Breakdown ({orderItems.length} {orderItems.length === 1 ? "Item" : "Items"})
                    </span>
                    <div className="space-y-2">
                      {orderItems.map((it: any, idx: number) => {
                        const isItemRte = (it.item_fulfillment_type || it.fulfillment_type) === "READY_TO_EAT";
                        const hasPerItemCustomFlag = typeof it.is_custom === "boolean";
                        const isBespoke = !isItemRte && (
                          hasPerItemCustomFlag
                            ? Boolean(it.is_custom)
                            : Boolean(
                                orderData?.blueprint_id ||
                                (orderData as any)?.order_flow_type === "CUSTOM" ||
                                it.blueprint_id ||
                                it.item_fulfillment_type === "CUSTOM" ||
                                it.item_fulfillment_type === "BESPOKE"
                              )
                        );
                        const itemName = it.cake_name || baseCakeName || "Artisan Cake";
                        const itemImage = it.image_url || previewImage;
                        return (
                          <div
                            key={it.order_item_id || idx}
                            onClick={() => setSelectedItemIdx(idx)}
                            className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-all ${
                              orderItems.length > 1 ? "cursor-pointer" : ""
                            } ${
                              idx === selectedItemIdx && orderItems.length > 1
                                ? "bg-[#FFF0EC] border-[#4C0816] ring-1 ring-[#4C0816]/40"
                                : "bg-[#FFF8F4] border-[#7A3E2D]/20 hover:border-[#4C0816]/40"
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                alt={itemName}
                                src={itemImage}
                                className="w-12 h-12 rounded-lg object-cover border border-[#7A3E2D]/20 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-body text-xs font-bold text-[#1D1B19] truncate">
                                    #{idx + 1} {itemName}
                                  </span>
                                  <span
                                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                      isItemRte
                                        ? "bg-[#E0F2FE] text-[#0369A1]"
                                        : isBespoke
                                        ? "bg-[#FCE7F3] text-[#9D174D] border border-[#F472B6]/30"
                                        : "bg-[#FEF3C7] text-[#92400E]"
                                    }`}
                                  >
                                    {isItemRte
                                      ? "Ready-to-Eat Showcase"
                                      : isBespoke
                                      ? "Bespoke Custom Cake"
                                      : "Pre-Order Oven Cake"}
                                  </span>
                                  {orderItems.length > 1 && idx === selectedItemIdx && (
                                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#4C0816] text-[#FFDEA4]">
                                      Viewing Photo
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-[#544243] mt-0.5">
                                  {it.selected_size_cm ? `${it.selected_size_cm}cm` : `${diameterCm}cm`}
                                  {it.frosting_color ? ` • ${it.frosting_color}` : ""}
                                  {it.lettering_text && !/^(no custom inscription|none|n\/a|-)$/i.test(String(it.lettering_text).trim())
                                    ? ` • Note: "${it.lettering_text}"`
                                    : ""}
                                </p>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="font-mono text-xs font-bold text-[#4C0816]">x{it.quantity}</div>
                              <div className="font-mono text-[11px] text-[#544243]">
                                {(Number(it.price_at_purchase || 0) * Number(it.quantity || 1)).toLocaleString("vi-VN")} VND
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Structural Anatomy & Ingredients Breakdown */}
                <div className="pt-3 border-t border-[#7A3E2D]/15 flex flex-col gap-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-secondary">
                    Structural Anatomy &amp; Ingredients
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15 flex flex-col gap-0.5">
                      <span className="text-xs font-semibold text-secondary">Size &amp; Tier</span>
                      <span className="font-body text-sm font-bold text-[#1D1B19]">
                        {tiers} Tier(s) • {diameterCm}cm ({tiers > 1 ? "14-18" : "8-10"} servings)
                      </span>
                      <span className="text-xs text-[#544243]">Deck oven baking profile</span>
                    </div>
                    <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15 flex flex-col gap-0.5">
                      <span className="text-xs font-semibold text-secondary">Sponge Flavor</span>
                      <span className="font-body text-sm font-bold text-[#1D1B19]">{spongeFlavor}</span>
                      <span className="text-xs text-[#544243]">Layered artisanal sponge crumb</span>
                    </div>
                    {frostingColor ? (
                      <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15 flex flex-col gap-0.5">
                        <span className="text-xs font-semibold text-secondary">Buttercream Palette</span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/10 inline-block shrink-0 shadow-sm"
                            style={{ backgroundColor: getFrostingHex(frostingColor) }}
                          ></span>
                          <span className="font-body text-sm font-bold text-[#1D1B19]">{frostingColor}</span>
                        </div>
                        <span className="text-xs text-[#544243]">Custom AI Studio frosting specification</span>
                      </div>
                    ) : (
                      <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15 flex flex-col gap-0.5">
                        <span className="text-xs font-semibold text-secondary">Recipe Standard</span>
                        <span className="font-body text-sm font-bold text-[#1D1B19]">Catalog Reference Recipe</span>
                        <span className="text-xs text-[#544243]">Follow catalog reference photo &amp; standard finish</span>
                      </div>
                    )}
                    <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15 flex flex-col gap-0.5">
                      <span className="text-xs font-semibold text-secondary">Presentation Kit</span>
                      <span className="font-body text-xs font-bold text-[#1D1B19] mt-0.5">
                        • Standard luxury display box &amp; silk ribbon
                      </span>
                      <span className="font-body text-xs font-bold text-[#1D1B19]">
                        • Complimentary cake knife &amp; candles
                      </span>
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
            )}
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
                {isPaid ? (
                  <span className="text-xs px-2 py-0.5 rounded bg-[#D8F3DC] text-[#2D6A4F] font-bold">
                    {isCod ? "Cash Settled" : "VietQR Verified"}
                  </span>
                ) : (
                  <span className="text-xs px-2 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] font-bold">
                    {isCod ? "COD Unpaid" : "Awaiting Transfer"}
                  </span>
                )}
              </div>
              {/* Status Badge */}
              <div
                className={`flex items-center justify-between p-2.5 rounded-xl border ${
                  isPaid
                    ? "bg-[#D8F3DC] border-[#2D6A4F]/25 text-[#2D6A4F]"
                    : "bg-[#FEF3C7] border-[#F59E0B]/30 text-[#92400E]"
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <span className="material-symbols-outlined text-[18px]">
                    {isPaid ? "check_circle" : isCod ? "payments" : "schedule"}
                  </span>
                  <span>{payMethodLabel}</span>
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider bg-white/70 px-2 py-0.5 rounded-full shrink-0">
                  {isPaid ? "100% Cleared" : "Due at Handover"}
                </span>
              </div>
              {/* Itemized Financial Breakdown */}
              <div className="space-y-2 text-xs font-body text-[#1D1B19] py-1">
                <div className="flex justify-between items-center">
                  <span className="text-[#544243]">Cake &amp; Artisanal Accents:</span>
                  <span className="font-semibold font-mono">{cakeRevenue.toLocaleString("vi-VN")} VND</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between items-center text-emerald-800">
                    <span>Discount Voucher:</span>
                    <span className="font-semibold font-mono">-{discountAmount.toLocaleString("vi-VN")} VND</span>
                  </div>
                )}
                <div className="flex justify-between items-center">
                  <span className="text-[#544243]">Delivery Logistics Fee:</span>
                  <span className="font-semibold font-mono">
                    {shippingFee > 0 ? `+${shippingFee.toLocaleString("vi-VN")} VND` : "0 VND (Store Pickup / Included)"}
                  </span>
                </div>
                <div className="flex justify-between items-center p-2 rounded-lg bg-[#F3EDE9] text-[#4C0816] font-bold">
                  <span>Atelier Presentation Packaging:</span>
                  <span className="font-mono text-xs">Included (Standard Clear Box)</span>
                </div>
              </div>
              {/* Total Amount Highlight Box */}
              <div className="rounded-xl bg-[#4C0816] text-[#FFF8F4] p-4 flex flex-col gap-1 shadow-md">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#E8C176]">
                    {isPaid ? "Total Paid" : isCod ? "Cash Due (COD)" : "Amount Due"}
                  </span>
                  <span className="font-body text-[26px] font-bold tracking-tight text-white font-mono">
                    {grandTotal.toLocaleString("vi-VN")} VND
                  </span>
                </div>
                <p className="text-[11px] text-[#DFC0B1] pt-1 border-t border-white/10 font-mono">
                  {txId
                    ? `TxID: ${txId}`
                    : isCod
                    ? "Collect payment upon handover (Sales Remittance Desk)"
                    : "Pending VietQR bank webhook confirmation"}
                </p>
              </div>
            </section>

            {/* Card D [Production Handoff Action Center] */}
            <section className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] shadow-sm p-6 flex flex-col gap-3">
              <h2 className="font-display text-[18px] font-bold text-[#4C0816] pb-2 border-b border-[#7A3E2D]/15">
                {isReadyToEat ? "Fulfillment & Packaging Action" : "Production Handoff Action"}
              </h2>
              {/* Primary CTA */}
              <button
                className="h-[52px] w-full rounded-full bg-[#4C0816] text-white font-body text-sm font-bold tracking-wide shadow-lg hover:bg-[#5C0D1B] active:translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                onClick={() => setApproveModal(true)}
                disabled={isSubmitting}
                type="button"
              >
                <span>
                  {isReadyToEat
                    ? isPickup
                      ? "Approve & Ready for Counter Handover"
                      : "Approve & Ready for Courier Dispatch"
                    : "Approve Order & Send to Kitchen"}
                </span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </button>
              <p className="text-[11px] text-center text-[#544243] leading-tight px-1">
                {isReadyToEat
                  ? "Marks order as APPROVED for packaging. Ready-to-eat treats bypass Kitchen & Decor boards."
                  : "Marks order as APPROVED and automatically transfers ticket to Kitchen Task Board."}
              </p>
              {/* Secondary CTA: Request Customer Adjustment (custom cakes only) */}
              {!isReadyToEat && (
                <button
                  className="h-11 w-full mt-2 rounded-full bg-[#FEF3C7] text-[#B45309] hover:bg-[#FDE68A] font-body text-xs font-bold transition-colors flex items-center justify-center gap-2"
                  onClick={() => setAdjustModal(true)}
                  type="button"
                >
                  <span className="material-symbols-outlined text-[18px]">edit_note</span>
                  <span>Request Customer Adjustment</span>
                </button>
              )}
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
                <span className="font-medium">Staff: {staffDisplayName} [NV-BH]</span>
                <span className="font-mono text-[11px] bg-[#F3EDE9] px-2 py-0.5 rounded font-semibold text-[#1D1B19]">
                  {staffDisplayCode}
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
                <h3 className="font-display text-[18px] font-bold text-[#4C0816]">
                  {isReadyToEat ? "Confirm Packaging & Handoff" : "Confirm Kitchen Dispatch"}
                </h3>
                <p className="font-body text-xs text-[#544243]">
                  Order #{orderCode} • Total: {grandTotal.toLocaleString("vi-VN")} VND
                </p>
              </div>
            </div>
            <div className="text-xs text-[#1D1B19] space-y-2">
              <p>
                {isReadyToEat
                  ? "Approve this order and mark ready for immediate confectionery packaging & customer handoff?"
                  : "Approve order and immediately dispatch ticket to Kitchen Task Board?"}
              </p>
              <div className="p-3 rounded-xl bg-[#F9F2EE] space-y-1 text-[#544243]">
                <p>
                  • Recipient: <strong>{customerName}</strong> ({customerPhone})
                </p>
                <p>• Handover target: <strong>{formattedScheduledTime}</strong></p>
                <p>
                  • Preparation:{" "}
                  <strong>
                    {isReadyToEat
                      ? "Retrieve chilled items from vitrine & pack"
                      : "Confectionery structural recipe verified feasible"}
                  </strong>
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                className="px-4 py-2 rounded-lg font-body text-xs font-bold text-secondary hover:bg-[#F3EDE9]"
                onClick={() => setApproveModal(false)}
                type="button"
                disabled={isSubmitting}
              >
                Review Details
              </button>
              <button
                className="px-5 py-2.5 rounded-full bg-[#4C0816] text-white font-body text-xs font-bold hover:bg-[#5C0D1B] shadow disabled:opacity-50"
                onClick={handleConfirmApprove}
                disabled={isSubmitting}
                type="button"
              >
                {isSubmitting
                  ? "Processing..."
                  : isReadyToEat
                  ? "Confirm & Ready for Handoff"
                  : "Confirm & Dispatch Ticket"}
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
              Send an official adjustment email to <strong>{customerEmail}</strong> with a direct link to update their custom design in Web Studio:
            </p>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-[#1D1B19]">Adjustment Note for Customer:</label>
              <textarea
                className="w-full p-3 bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl text-xs text-[#1D1B19] focus:outline-none focus:ring-2 focus:ring-[#4C0816] resize-none"
                value={adjustmentNote}
                onChange={(e) => setAdjustmentNote(e.target.value)}
                placeholder="e.g. Needs Lettering Shortening, Review Lettering Size..."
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
                className="px-5 py-2.5 rounded-full bg-[#B45309] text-white font-body text-xs font-bold hover:bg-[#92400E] shadow disabled:opacity-50"
                onClick={handleMoveToClarification}
                disabled={isSubmitting}
                type="button"
              >
                {isSubmitting ? "Routing..." : "Send Adjustment & Move to Clarification"}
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
              <span className="font-bold text-red-900">
                {isPaid && !isCod
                  ? "Immediate VietQR Refund & Revenue Rollback"
                  : isPaid
                  ? "Immediate Cash Refund & Revenue Rollback"
                  : "Unpaid Order Cancellation (0 VND Refund)"}
              </span>
              <p>
                {isPaid ? (
                  <>
                    Rejecting this paid order will mark the payment{" "}
                    <strong>{grandTotal.toLocaleString("vi-VN")} VND</strong> as{" "}
                    <strong>REFUNDED</strong>
                    {txId ? ` (TxID #${txId})` : ""}, deduct it from Sales &amp; Admin Net
                    Revenue immediately, and notify{" "}
                    <strong>{customerEmail || "the customer"}</strong>.
                  </>
                ) : (
                  <>
                    Rejecting this unpaid order will cancel production, release the
                    workshop slot, and notify{" "}
                    <strong>{customerEmail || "the customer"}</strong>.
                  </>
                )}
              </p>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-[#1D1B19]">Cancellation / Clarification Reason:</label>
              <textarea
                className="w-full p-3 bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl text-xs text-[#1D1B19] focus:outline-none focus:ring-2 focus:ring-red-600 resize-none"
                value={cancellationReason}
                onChange={(e) => setCancellationReason(e.target.value)}
                placeholder="e.g. Needs Lettering Shortening, Review Lettering Size..."
                rows={2}
              />
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2 flex-wrap sm:flex-nowrap">
              <button
                className="px-4 py-2 rounded-lg font-body text-xs font-bold text-secondary hover:bg-[#F3EDE9]"
                onClick={() => setRejectModal(false)}
                type="button"
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                className="px-4 py-2.5 rounded-full bg-[#B45309] text-white font-body text-xs font-bold hover:bg-[#92400e] shadow disabled:opacity-50 flex items-center gap-1.5"
                onClick={handleMoveToClarification}
                disabled={isSubmitting}
                type="button"
              >
                <span className="material-symbols-outlined text-[15px]">warning</span>
                <span>Send to Clarification Needed</span>
              </button>
              <button
                className="px-4 py-2.5 rounded-full bg-[#B91C1C] text-white font-body text-xs font-bold hover:bg-red-800 shadow disabled:opacity-50"
                onClick={handleConfirmReject}
                disabled={isSubmitting}
                type="button"
              >
                {isSubmitting ? "Refunding..." : "Execute 100% Refund Now"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
