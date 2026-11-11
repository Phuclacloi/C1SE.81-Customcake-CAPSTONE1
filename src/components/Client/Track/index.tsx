"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Icon from "@/components/Common/Icon";
import { useAuthStore } from "@/stores/authStore";

interface TrackedOrder {
  code: string;
  orderFlowType?: "READY_TO_EAT_ONLY" | "BESPOKE_PREORDER" | "MIXED_CONSOLIDATED";
  customerName: string;
  phone: string;
  orderDate: string;
  fulfillmentDate: string;
  timeSlot: string;
  fulfillmentType: "delivery" | "pickup";
  address: string;
  currentStep: number; // 1 to 3 or 1 to 5
  totalSteps?: number;
  statusText: string;
  statusBadge: string;
  cakeName: string;
  size: string;
  flavor: string;
  colorPalette?: string;
  decoration?: string;
  customMessage: string;
  image: string;
  cakeSubtotal: number;
  vat: number;
  shippingFee: number;
  total: number;
  isGuestOrder: boolean;
  items?: Array<{
    cakeName: string;
    quantity: number;
    price: number;
    sizeCm?: number | null;
    frostingColor?: string | null;
    letteringText?: string | null;
    imageUrl?: string | null;
    fulfillmentType?: string;
    isChilled?: boolean;
  }>;
  consolidatedDeliveryNotice?: {
    isConsolidated: boolean;
    badgeText: string;
    noticeTitle: string;
    noticeMessage: string;
    chilledItemsStatus: string;
    chilledItems?: Array<{ cake_name: string; quantity: number }>;
  };
  timeline: Array<{
    step: number;
    title: string;
    subtitle: string;
    actor: string;
    time: string;
    done: boolean;
    current: boolean;
    detailBadge?: string;
  }>;
  qaPhotos?: {
    finishedCakeUrl: string;
    packagedBoxUrl: string;
    inspectorName: string;
    inspectedAt: string;
  };
}

// Contextual Stage Icon & Badge Resolver for Artisanal Pâtisserie Workflow
const getStageIcon = (step: number, state: "done" | "current" | "upcoming", isReadyToEat: boolean = false) => {
  if (isReadyToEat) {
    if (state === "done") {
      switch (step) {
        case 1: return "receipt_long";      // Order Placed & Payment Settled
        case 2: return "inventory_2";       // Showcase Chilled Packaging Completed
        case 3: return "home";              // Delivered or Handed Over Safely
        default: return "check_circle";
      }
    }
    if (state === "current") {
      switch (step) {
        case 1: return "qr_code_scanner";   // Awaiting VietQR Transfer
        case 2: return "kitchen";           // Chilled Packaging & Cold Allocation
        case 3: return "local_shipping";    // In Transit or Ready for Pickup
        default: return "local_shipping";
      }
    }
    // Upcoming stages for Ready-To-Eat (NO hearth oven, NO decorator icons!)
    switch (step) {
      case 1: return "receipt_long";
      case 2: return "ac_unit";
      case 3: return "inventory_2";
      default: return "schedule";
    }
  }

  // Bespoke 5-stage artisan journey
  if (state === "done") {
    switch (step) {
      case 1: return "receipt_long";      // Order Placed & Payment Settled
      case 2: return "fact_check";        // Bakery Feasibility Approved
      case 3: return "bakery_dining";     // Hearth Oven Baked
      case 4: return "photo_camera";      // QA Inspection Verified
      case 5: return "home";              // Safely Delivered to Patron
      default: return "check_circle";
    }
  }
  if (state === "current") {
    switch (step) {
      case 1: return "qr_code_scanner";       // Awaiting VietQR Transfer
      case 2: return "rate_review";           // Sales Staff reviewing feasibility
      case 3: return "local_fire_department"; // Baking in Hearth Deck Oven
      case 4: return "brush";                 // Artisan Decorating & Piping
      case 5: return "local_shipping";        // Courier In Transit / Ready for Pickup
      default: return "local_fire_department";
    }
  }
  // Upcoming stages
  switch (step) {
    case 1: return "receipt_long";
    case 2: return "verified_user";
    case 3: return "bakery_dining";
    case 4: return "brush";
    case 5: return "inventory_2";
    default: return "schedule";
  }
};

const getStageBadgeIcon = (step: number, isReadyToEat: boolean = false) => {
  if (isReadyToEat) {
    switch (step) {
      case 1: return "payments";
      case 2: return "ac_unit";
      case 3: return "local_shipping";
      default: return "info";
    }
  }
  switch (step) {
    case 1: return "payments";
    case 2: return "verified";
    case 3: return "heat";
    case 4: return "palette";
    case 5: return "local_shipping";
    default: return "info";
  }
};

export default function TrackOrderView() {
  const searchParams = useSearchParams();
  const urlCode = searchParams.get("code") || "";
  const urlPhone = searchParams.get("phone") || "";

  const user = useAuthStore((s) => s.user);

  const [orderCodeInput, setOrderCodeInput] = useState(urlCode);
  const [phoneInput, setPhoneInput] = useState(urlPhone || user?.phone || "");
  const [isSearching, setIsSearching] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [copied, setCopied] = useState(false);

  const [activeOrder, setActiveOrder] = useState<TrackedOrder | null>(null);
  const [isResendingEmail, setIsResendingEmail] = useState(false);
  const [emailSentMsg, setEmailSentMsg] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date>(new Date());

  const handleResendEmail = async () => {
    if (!activeOrder) return;
    setIsResendingEmail(true);
    setEmailSentMsg("");
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
      const cleanCode = activeOrder.code.replace("#", "").trim();
      const cleanPhone = phoneInput.replace(/\D/g, "");
      const res = await fetch(`${apiBase}/client/orders/${encodeURIComponent(cleanCode)}/resend-email?phone=${encodeURIComponent(cleanPhone)}`, {
        method: "POST",
      });
      const json = await res.json();
      if (json.status === 1) {
        setEmailSentMsg(json.message || "Official receipt and thank-you email sent directly to your Gmail!");
      } else {
        setEmailSentMsg(json.message || "Failed to send email.");
      }
    } catch {
      setEmailSentMsg("Unable to connect to mail service.");
    } finally {
      setIsResendingEmail(false);
      setTimeout(() => setEmailSentMsg(""), 7000);
    }
  };

  // Auto-lookup on mount if URL provided both code and phone
  React.useEffect(() => {
    if (urlCode && urlPhone) {
      handleLookupByCode(urlCode, urlPhone);
    }
  }, [urlCode, urlPhone]);

  const handleLookupByCode = async (codeToLookup: string, phoneToLookup?: string, showSpinner = true) => {
    const cleanCode = codeToLookup.trim().toUpperCase().replace(/#/g, "");
    const rawPhone = phoneToLookup !== undefined ? phoneToLookup : phoneInput;
    const cleanPhone = rawPhone.replace(/\D/g, "");

    if (!cleanCode) {
      setErrorMessage("Please enter your Order Reference Code (e.g. CAKE-20261104-0F5A).");
      return;
    }

    if (!cleanPhone) {
      setErrorMessage("Please enter your 10-digit Phone Number.");
      return;
    }

    if (cleanPhone.length !== 10) {
      setErrorMessage("Phone number must be exactly 10 digits (e.g. 0774568612).");
      return;
    }

    if (showSpinner) {
      setIsSearching(true);
    }
    setErrorMessage("");

    try {
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
      const res = await fetch(`${apiBase}/client/orders/track/${encodeURIComponent(cleanCode)}?phone=${encodeURIComponent(cleanPhone)}`);
      const json = await res.json();

      if (json.status === 1 && json.data) {
        const o = json.data;
        const flowType = (o.order_flow_type || "BESPOKE_PREORDER") as "READY_TO_EAT_ONLY" | "BESPOKE_PREORDER" | "MIXED_CONSOLIDATED";
        const notice = o.consolidated_delivery_notice ? {
          isConsolidated: Boolean(o.consolidated_delivery_notice.is_consolidated),
          badgeText: o.consolidated_delivery_notice.badge_text || "Consolidated Delivery • 1 Single Trip",
          noticeTitle: o.consolidated_delivery_notice.notice_title || "Consolidated Shared Delivery Notice",
          noticeMessage: o.consolidated_delivery_notice.notice_message,
          chilledItemsStatus: o.consolidated_delivery_notice.chilled_items_status || "Chilled Showcase Stored at 4°C",
          chilledItems: o.consolidated_delivery_notice.chilled_items || [],
        } : undefined;

        setActiveOrder({
          code: o.code || o.order_code,
          orderFlowType: flowType,
          totalSteps: flowType === "READY_TO_EAT_ONLY" ? 3 : 5,
          customerName: o.customer_name || user?.name || "Valued Patron",
          phone: o.phone_masked || o.phone || cleanPhone,
          isGuestOrder: !user,
          orderDate: o.order_date || "Placed",
          fulfillmentDate: o.fulfillment_date || "Scheduled Dispatch",
          timeSlot: o.time_slot || "Standard Delivery Slot",
          fulfillmentType: o.fulfillment_type || "delivery",
          address: o.address || "Atelier Da Nang",
          currentStep: o.current_step || 1,
          statusText: o.status_text || "Processing",
          statusBadge: o.status_badge || "bg-[#FFF8F4] text-[#E65100] border-[#E65100]/30",
          cakeName: o.cake_name || "Artisanal Custom Cake",
          size: o.size || "Standard Size",
          flavor: o.flavor || "Madagascar Vanilla Bean & French Buttercream",
          colorPalette: o.color_palette || "Artisan Ivory",
          decoration: o.decoration || "Bespoke handcrafted finish",
          customMessage: o.custom_message || "",
          image: o.image || "https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?w=600&auto=format&fit=crop&q=80",
          cakeSubtotal: o.cake_subtotal || o.grand_total,
          vat: 0,
          shippingFee: o.shipping_fee || 0,
          total: o.total || o.grand_total,
          items: (o.items || []).map((it: any) => ({
            cakeName: it.cake_name,
            quantity: it.quantity,
            price: it.price,
            sizeCm: it.size_cm,
            frostingColor: it.frosting_color,
            letteringText: it.lettering_text,
            imageUrl: it.image_url,
            fulfillmentType: it.fulfillment_type,
            isChilled: it.is_chilled,
          })),
          consolidatedDeliveryNotice: notice,
          timeline: (o.timeline || []).map((t: any) => ({
            step: t.step,
            title: t.title,
            subtitle: t.subtitle,
            actor: t.actor,
            time: t.time,
            done: t.done,
            current: t.current,
            detailBadge: t.detail_badge || t.detailBadge,
          })),
          qaPhotos: o.qa_photos ? {
            finishedCakeUrl: o.qa_photos.finished_cake_url || o.qa_photos.finishedCakeUrl,
            packagedBoxUrl: o.qa_photos.packaged_box_url || o.qa_photos.packagedBoxUrl,
            inspectorName: o.qa_photos.inspector_name || o.qa_photos.inspectorName,
            inspectedAt: o.qa_photos.inspected_at || o.qa_photos.inspectedAt,
          } : undefined,
        });
        setErrorMessage("");
      } else {
        setActiveOrder(null);
        setErrorMessage(json.message || "Order not found. Please verify your order code and phone number.");
      }
    } catch (err) {
      console.error("Backend tracking error:", err);
      setActiveOrder(null);
      setErrorMessage("Unable to connect to backend server. Please make sure the backend is running.");
    } finally {
      setIsSearching(false);
      setIsRefreshing(false);
      setLastRefreshedAt(new Date());
    }
  };

  const handleLookup = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    handleLookupByCode(orderCodeInput, phoneInput, true);
  };

  const handleManualRefresh = () => {
    if (!activeOrder) return;
    setIsRefreshing(true);
    handleLookupByCode(activeOrder.code, phoneInput, false);
  };

  // Real-time Background Auto-polling every 3.5s while order is actively progressing
  React.useEffect(() => {
    if (!activeOrder) return;
    const isFinished =
      activeOrder.statusText?.toLowerCase().includes("delivered") ||
      activeOrder.statusText?.toLowerCase().includes("cancelled");
    if (isFinished) return;

    // Fast 3.5s polling loop for real-time actor handoff synchronization
    const intervalId = setInterval(() => {
      handleLookupByCode(activeOrder.code, phoneInput, false);
    }, 3500);

    // Immediate refetch when user focuses window or switches back to tab
    const onFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        handleLookupByCode(activeOrder.code, phoneInput, false);
      }
    };

    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
    };
  }, [activeOrder?.code, activeOrder?.statusText, phoneInput]);

  const handleCopyCode = () => {
    if (!activeOrder) return;
    navigator.clipboard.writeText(activeOrder.code.replace("#", ""));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!activeOrder) {
    return (
      <main className="w-full min-h-[calc(100vh-5rem)] bg-[#FFF8F4] flex flex-col justify-between py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl w-full mx-auto flex flex-col gap-6">
          {/* Breadcrumb & SSL Security Badge */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-semibold text-[#71594D]">
              <Link href="/home" className="hover:text-[#4C0816] transition-colors">
                Home
              </Link>
              <Icon name="chevron_right" className="text-[14px] text-[#71594D]" />
              <span className="text-[#4C0816] font-bold">Track Order</span>
            </nav>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-xs font-semibold shadow-xs">
              <Icon name="shield" className="text-[15px]" />
              <span>Encrypted 256-Bit SSL • Instant Order Lookup</span>
            </div>
          </div>

          {/* Centered Haute Pâtisserie Concierge Card per Stitch GD-21 */}
          <div className="max-w-md w-full mx-auto my-auto relative">
            <div className="bg-white rounded-3xl p-7 sm:p-10 text-center shadow-[0_16px_40px_-6px_rgba(76,8,22,0.08)] border border-[#7A3E2D]/20 relative z-10 space-y-6">
              {/* Emblem */}
              <div className="mx-auto w-16 h-16 rounded-full bg-[#F3EDE9] flex items-center justify-center relative shadow-inner">
                <Icon name="cake" className="text-[#4C0816] text-[28px]" />
                <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#FDDCCC] flex items-center justify-center shadow-xs">
                  <Icon name="search" className="text-[#4C0816] text-[16px] font-bold" />
                </div>
              </div>

              {/* Headings */}
              <div>
                <p className="text-[11px] tracking-widest text-[#71594D] font-bold uppercase mb-1">
                  Haute Pâtisserie Concierge
                </p>
                <h1 className="font-headline text-2xl sm:text-[28px] leading-tight text-[#4C0816] font-bold mb-2">
                  Track Your Cake Order
                </h1>
                <p className="text-xs sm:text-sm text-[#544243] leading-relaxed">
                  Enter your unique order reference code to check real-time baking and fulfillment progress.
                </p>
              </div>

              {/* Lookup Form */}
              <form onSubmit={handleLookup} className="flex flex-col text-left space-y-3.5">
                <div>
                  <label className="text-xs font-bold tracking-wider text-[#71594D] block mb-1.5 uppercase text-center">
                    Order Reference Code *
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      autoComplete="off"
                      spellCheck="false"
                      value={orderCodeInput}
                      onChange={(e) => setOrderCodeInput(e.target.value.toUpperCase())}
                      placeholder="e.g. CAKE-20261104-0F5A"
                      className="w-full h-[52px] px-4 rounded-xl bg-white border-2 border-[#7A3E2D]/25 text-lg font-bold tracking-widest text-[#1D1B19] text-center placeholder-[#544243]/50 focus:outline-none focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] transition-all uppercase shadow-inner"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5 px-1">
                    <label className="text-xs font-bold tracking-wider text-[#71594D] uppercase">
                      Phone Number (10 digits) *
                    </label>
                    <span className="text-[10px] font-bold text-[#71594D]/70 bg-[#F3EDE9] px-2 py-0.5 rounded-full">
                      {phoneInput.replace(/\D/g, "").length}/10 digits
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      type="tel"
                      required
                      autoComplete="tel"
                      maxLength={10}
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, "").slice(0, 10))}
                      placeholder="e.g. 0774568612"
                      className="w-full h-[50px] px-4 rounded-xl bg-white border-2 border-[#7A3E2D]/25 text-sm font-semibold text-[#1D1B19] text-center placeholder-[#544243]/50 focus:outline-none focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] transition-all shadow-inner tracking-widest"
                    />
                  </div>
                  <span className="text-[11px] text-[#544243] text-center mt-1.5 block">
                    Find this code in your order confirmation email or VietQR transfer memo.
                  </span>
                </div>

                {errorMessage && (
                  <div className="p-3.5 rounded-xl bg-[#FFF8F4] border border-[#BA1A1A]/30 text-[#BA1A1A] text-xs font-semibold flex items-center gap-2 animate-in fade-in">
                    <Icon name="error" className="text-[18px] shrink-0 text-[#BA1A1A]" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSearching}
                  className="w-full h-[50px] rounded-full bg-[#4C0816] hover:bg-[#280006] text-white font-bold text-sm tracking-wide shadow-md active:translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75"
                >
                  {isSearching ? (
                    <>
                      <Icon name="progress_activity" className="text-[18px] animate-spin" />
                      <span>Retrieving Pâtisserie Ticket...</span>
                    </>
                  ) : (
                    <>
                      <span>Track Order Progress</span>
                      <Icon name="arrow_forward" className="text-[18px]" />
                    </>
                  )}
                </button>
              </form>

              {/* Guest Access Chip */}
              <div>
                <div className="inline-flex items-center gap-1.5 py-1.5 px-3 rounded-full bg-[#F3EDE9] text-[#4C0816] text-xs font-medium">
                  <Icon name="lock" className="text-[14px]" />
                  <span>Direct Guest Access • Zero SMS OTP Required</span>
                </div>
              </div>

              {/* Footer Guidance */}
              <div className="w-full h-px bg-[#7A3E2D]/15"></div>
              <div className="flex flex-col gap-2.5 text-center text-xs text-[#544243]">
                <p className="leading-relaxed">
                  Can&apos;t find your order code? Check email inbox for{" "}
                  <strong className="text-[#1D1B19]">“CustomCakeAI Confirmation”</strong> or call{" "}
                  <a href="tel:+84905123456" className="text-[#4C0816] font-bold hover:underline">
                    (+84) 905 123 456
                  </a>
                  .
                </p>
                <Link
                  href="/signin"
                  className="inline-flex items-center justify-center gap-1 font-bold text-[#4C0816] hover:underline group"
                >
                  <span>Have an account? Sign In to view full order history</span>
                  <Icon name="arrow_forward" className="text-[14px] group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>
            </div>

            {/* Bottom Badges */}
            <div className="mt-6 flex items-center justify-center gap-6 text-[#544243] text-xs font-semibold">
              <span className="flex items-center gap-1.5">
                <Icon name="verified" className="text-[16px] text-[#71594D]" />
                <span>Da Nang Metro Fresh Dispatch</span>
              </span>
              <span className="flex items-center gap-1.5">
                <Icon name="schedule" className="text-[16px] text-[#71594D]" />
                <span>Real-Time Oven Status</span>
              </span>
            </div>
          </div>
        </div>
      </main>
    );
  }

  // =========================================================================
  // VIEW 2: [GD-20] Order Progress Timeline Screen (Screen ID: af82ad4d602744ce88885693c1917251)
  // Appears after customer enters order code and phone number
  // =========================================================================
  const isReadyToEat = activeOrder.orderFlowType === "READY_TO_EAT_ONLY";
  const totalSteps = activeOrder.totalSteps || (isReadyToEat ? 3 : 5);

  return (
    <main className="w-full min-h-[calc(100vh-5rem)] bg-[#FFF8F4] py-6 sm:py-8 px-4 sm:px-6 lg:px-12 pb-16">
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        {/* Breadcrumb + Switch Order Action */}
        <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setActiveOrder(null);
                setOrderCodeInput("");
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white hover:bg-[#FFF8F4] border border-[#7A3E2D]/25 text-xs font-bold text-[#4C0816] shadow-xs transition-colors cursor-pointer"
            >
              <Icon name="arrow_back" className="text-[16px]" />
              <span>Track Another Order</span>
            </button>
            <nav className="flex items-center gap-2 text-xs font-semibold text-[#71594D]">
              <Link href="/home" className="hover:text-[#4C0816] transition-colors">
                Home
              </Link>
              <span className="text-[#7A3E2D]/40">/</span>
              <span className="text-[#71594D]">Track Order</span>
              <span className="text-[#7A3E2D]/40">/</span>
              <span className="text-[#4C0816] font-bold">Order #{activeOrder.code.replace("#", "")}</span>
            </nav>
          </div>
          <div className="inline-flex items-center gap-2 self-start sm:self-auto px-3.5 py-1.5 rounded-full bg-[#D8F3DC] text-[#2D6A4F] shadow-xs text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-[#2D6A4F] animate-pulse"></span>
            <span>Encrypted 256-Bit SSL • Live Order Updates</span>
          </div>
        </div>

        {/* Hero Status Header per Stitch GD-20 */}
        <div className="w-full bg-white rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-sm border border-[#7A3E2D]/20">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-xs font-bold uppercase tracking-widest text-[#71594D]">
                Atelier Tracking
              </span>
              <span className="text-[#7A3E2D]/40">•</span>
              <div className="inline-flex items-center gap-1.5 bg-[#F9F2EE] px-2.5 py-0.5 rounded-md text-[#4C0816] font-mono text-xs font-bold">
                <span>#{activeOrder.code.replace("#", "")}</span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="hover:text-[#4C0816] text-[#71594D] transition-colors cursor-pointer"
                  title="Copy Order ID"
                >
                  <Icon name={copied ? "check" : "content_copy"} className="text-[14px]" />
                </button>
              </div>
              {copied && <span className="text-[11px] font-bold text-[#2D6A4F]">Copied!</span>}

              {/* Order Flow Badge */}
              {isReadyToEat && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#E0F2F1] text-[#00695C] text-xs font-bold border border-[#00695C]/30 flex items-center gap-1.5">
                  <Icon name="bolt" className="text-[14px]" />
                  <span>Quick Chill Showcase (3-Step Express)</span>
                </span>
              )}
              {activeOrder.orderFlowType === "MIXED_CONSOLIDATED" && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#FFF8E1] text-[#B78103] text-xs font-bold border border-[#FFE082] flex items-center gap-1.5">
                  <Icon name="local_shipping" className="text-[14px]" />
                  <span>Consolidated Delivery (Bespoke + Chilled Treats)</span>
                </span>
              )}
              {(!activeOrder.orderFlowType || activeOrder.orderFlowType === "BESPOKE_PREORDER") && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#F3EDE9] text-[#4C0816] text-xs font-bold border border-[#4C0816]/20 flex items-center gap-1.5">
                  <Icon name="palette" className="text-[14px]" />
                  <span>Bespoke Artisan (5-Step Craftsmanship)</span>
                </span>
              )}
            </div>
            <h1 className="font-headline text-2xl sm:text-3xl lg:text-4xl font-bold text-[#4C0816] tracking-tight">
              Order Progress Timeline
            </h1>
            <p className="text-xs sm:text-sm text-[#71594D]">
              {isReadyToEat
                ? "Streamlined chilled showcase packaging and direct courier fulfillment."
                : "Real-time handcrafted journey orchestrated by Da Nang Master Pâtissiers."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#4C0816] text-white shadow-sm ring-2 ring-[#4C0816]/20">
              <Icon name={getStageIcon(activeOrder.currentStep, "current", isReadyToEat)} className="text-[18px] text-[#FFDEA4] animate-pulse" />
              <span className="text-xs font-bold whitespace-nowrap">
                Stage {activeOrder.currentStep} of {totalSteps}: {activeOrder.statusText}
              </span>
            </div>
            {activeOrder.currentStep >= 2 ? (
              <div className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#D8F3DC] text-[#2D6A4F] shadow-sm text-xs font-bold whitespace-nowrap">
                <Icon name="check_circle" className="text-[18px]" />
                <span>Paid (VietQR {activeOrder.total.toLocaleString("vi-VN")} VND)</span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#FFF3E0] text-[#E65100] border border-[#E65100]/30 shadow-sm text-xs font-bold whitespace-nowrap">
                <Icon name="schedule" className="text-[18px]" />
                <span>Awaiting Payment ({activeOrder.total.toLocaleString("vi-VN")} VND)</span>
              </div>
            )}
          </div>
        </div>

        {/* Consolidated Delivery Notice Callout Banner for Mixed Orders */}
        {activeOrder.consolidatedDeliveryNotice && (
          <div className="w-full bg-[#FFFDE7] border-2 border-[#FFE082] rounded-2xl p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-in fade-in">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#FFE082]/70 text-[#7A5200] flex items-center justify-center shrink-0 shadow-xs">
                <Icon name="local_shipping" className="text-[24px]" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="font-headline font-bold text-sm sm:text-base text-[#7A5200]">
                    {activeOrder.consolidatedDeliveryNotice.noticeTitle}
                  </h4>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-[10px] font-bold uppercase tracking-wider">
                    {activeOrder.consolidatedDeliveryNotice.badgeText}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#544243] leading-relaxed">
                  {activeOrder.consolidatedDeliveryNotice.noticeMessage}
                </p>
                {activeOrder.consolidatedDeliveryNotice.chilledItems && activeOrder.consolidatedDeliveryNotice.chilledItems.length > 0 && (
                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    <span className="text-[11px] font-bold text-[#71594D]">Accompaniment Items in Chilled Staging:</span>
                    {activeOrder.consolidatedDeliveryNotice.chilledItems.map((c, i) => (
                      <span key={i} className="px-2 py-0.5 rounded-md bg-white border border-[#FFE082] text-[#7A5200] text-[11px] font-bold">
                        {c.cake_name} × {c.quantity}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="shrink-0 self-start sm:self-auto px-3.5 py-2 rounded-full bg-[#E0F2F1] text-[#00695C] border border-[#00695C]/25 text-xs font-bold flex items-center gap-1.5 shadow-xs whitespace-nowrap">
              <Icon name="ac_unit" className="text-[16px]" />
              <span>{activeOrder.consolidatedDeliveryNotice.chilledItemsStatus}</span>
            </div>
          </div>
        )}

        {/* 2-Column Split Layout per Stitch GD-20 */}
        <div className="w-full flex flex-col lg:flex-row items-start gap-8">
          {/* Left Column (w-7/12): Vertical Stepper Journey */}
          <div className="w-full lg:w-7/12 flex flex-col gap-6">
            <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-[#7A3E2D]/20">
              <div className="flex items-center justify-between pb-6 border-b border-[#7A3E2D]/15 mb-8">
                <div>
                  <span className="text-xs font-bold text-[#71594D] uppercase tracking-widest block">
                    Live Bakery Feed
                  </span>
                  <h2 className="font-headline text-xl sm:text-2xl font-bold text-[#4C0816]">
                    Atelier Milestones
                  </h2>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={handleManualRefresh}
                    disabled={isRefreshing}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] text-xs font-bold shadow-xs transition-all cursor-pointer disabled:opacity-60 active:scale-95"
                    title="Click to check for live status updates from bakery hearth and decor stations"
                  >
                    <Icon name="sync" className={`text-[14px] ${isRefreshing ? "animate-spin text-[#E65100]" : ""}`} />
                    <span>{isRefreshing ? "Checking..." : "Refresh Live"}</span>
                  </button>
                  <span className="px-3 py-1.5 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-xs font-semibold flex items-center gap-1.5 shadow-xs">
                    <span className="w-2 h-2 rounded-full bg-[#2D6A4F] animate-ping"></span>
                    <span>Live Bakery Feed</span>
                  </span>
                </div>
              </div>

              {/* Vertical Timeline Track with Burgundy Spine */}
              <div className="relative pl-6 sm:pl-8 flex flex-col gap-8">
                {/* Continuous Burgundy Spine Line */}
                <div className="absolute left-10 sm:left-12 top-6 bottom-8 w-1 bg-[#4C0816]/25 rounded-full -translate-x-1/2"></div>

                {activeOrder.timeline.map((stage) => {
                  if (stage.done) {
                    return (
                      <div key={stage.step} className="relative flex items-start gap-5 sm:gap-6 group">
                        <div className="relative z-10 w-11 h-11 rounded-full bg-[#D8F3DC] text-[#2D6A4F] flex items-center justify-center shadow-md ring-4 ring-white shrink-0">
                          <Icon name={getStageIcon(stage.step, "done", isReadyToEat)} className="text-[20px] font-bold" />
                        </div>
                        <div className="flex-1 bg-[#F9F2EE] rounded-xl p-5 border border-[#7A3E2D]/15 hover:border-[#7A3E2D]/40 transition-colors">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2">
                            <span className="font-bold text-sm sm:text-base text-[#4C0816]">
                              {stage.title}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-xs font-bold self-start sm:self-auto">
                              ✓ Done • {stage.time}
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm text-[#544243] leading-relaxed">
                            {stage.subtitle}
                          </p>
                          {stage.detailBadge && (
                            <div className="mt-3 pt-3 border-t border-[#7A3E2D]/10 flex items-center gap-2 text-[#71594D] text-xs font-semibold">
                              <Icon name={getStageBadgeIcon(stage.step, isReadyToEat)} className="text-[16px] text-[#2D6A4F]" />
                              <span>{stage.detailBadge}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  }

                  if (stage.current) {
                    return (
                      <div key={stage.step} className="relative flex items-start gap-5 sm:gap-6 group">
                        <div className="relative z-10 w-11 h-11 rounded-full bg-[#4C0816] text-[#FFF8F4] flex items-center justify-center shadow-lg ring-4 ring-[#FFDEA4]/60 shrink-0 animate-pulse">
                          <Icon name={getStageIcon(stage.step, "current", isReadyToEat)} className="text-[22px] text-[#FFDEA4]" />
                        </div>
                        <div className="flex-1 bg-[#4C0816] text-[#FFF8F4] rounded-xl p-5 shadow-lg border border-[#280006] ring-2 ring-[#4C0816]/40 relative overflow-hidden">
                          {/* Warm Ambient Glow */}
                          <div className="absolute -top-12 -right-12 w-36 h-36 bg-[#FFDEA4]/20 rounded-full blur-2xl pointer-events-none"></div>
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2 relative z-10">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm sm:text-base text-white">
                                {stage.title}
                              </span>
                              <span className="flex h-2.5 w-2.5 relative">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FFDEA4] opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#FFDEA4]"></span>
                              </span>
                            </div>
                            <span className="px-3 py-1 rounded-full bg-white/20 text-[#FFDEA4] text-xs font-bold self-start sm:self-auto tracking-wide">
                              🔥 In Progress Right Now
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm text-[#FFDADB] leading-relaxed relative z-10">
                            {stage.subtitle}
                          </p>
                          <div className="mt-4 pt-3.5 border-t border-white/15 flex flex-wrap items-center justify-between gap-3 text-xs text-[#FFB2B7] relative z-10">
                            <span className="flex items-center gap-1.5 font-semibold">
                              <Icon name={getStageBadgeIcon(stage.step, isReadyToEat)} className="text-[16px] text-[#FFDEA4]" />
                              <span>{stage.detailBadge || (isReadyToEat ? "Showcase Packaging" : "Artisan Craftsmanship In Progress")}</span>
                            </span>
                            <span className="font-bold text-white bg-white/10 px-2.5 py-1 rounded-md">
                              Next Step: {stage.time}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  // Upcoming stages
                  return (
                    <div key={stage.step} className="relative flex items-start gap-5 sm:gap-6 group opacity-85">
                      <div className="relative z-10 w-11 h-11 rounded-full bg-[#F3EDE9] text-[#71594D] flex items-center justify-center shadow-xs ring-4 ring-white shrink-0">
                        <Icon
                          name={getStageIcon(stage.step, "upcoming", isReadyToEat)}
                          className="text-[20px]"
                        />
                      </div>
                      <div className="flex-1 bg-white rounded-xl p-5 border border-[#7A3E2D]/20">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2">
                          <span className="font-bold text-sm sm:text-base text-[#1D1B19]">
                            {stage.title}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#F3EDE9] text-[#71594D] text-xs font-semibold self-start sm:self-auto">
                            {stage.step === totalSteps ? "Final Step" : "Upcoming Step"}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[#544243] leading-relaxed">
                          {stage.subtitle}
                        </p>
                        {stage.detailBadge && (
                          <div className="mt-3 pt-3 border-t border-[#7A3E2D]/10 flex items-center gap-2 text-[#71594D] text-xs font-semibold">
                            <Icon name={getStageBadgeIcon(stage.step, isReadyToEat)} className="text-[16px] text-[#71594D]" />
                            <span>{stage.detailBadge}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* QA Photographic Inspection Dual Gallery per Stitch GD-20 (Exempt for Ready-to-Eat) */}
            {!isReadyToEat && activeOrder.qaPhotos && (
              <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#7A3E2D]/20 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#7A3E2D]/15">
                  <div>
                    <h3 className="font-headline text-lg font-bold text-[#4C0816] flex items-center gap-2">
                      <Icon name="photo_camera" className="text-[20px] text-[#C9A45C]" />
                      <span>Finished Cake QA Photographic Inspection</span>
                    </h3>
                    <p className="text-xs text-[#71594D] mt-0.5">
                      Photographic evidence captured by our decorator team before ribbon box packaging.
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-xs font-bold border border-[#2D6A4F]/30 inline-flex items-center gap-1.5 self-start sm:self-auto">
                    <Icon name="verified_user" className="text-[16px]" />
                    <span>Inspected by Atelier Quality Control</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
                  {/* Photo 1: Finished Cake */}
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-[#280006] flex items-center gap-1.5">
                      <Icon name="cake" className="text-[16px] text-[#7A3E2D]" />
                      <span>Photo 1: Finished Cake Photo</span>
                    </span>
                    <div className="aspect-4/3 rounded-2xl overflow-hidden border border-[#7A3E2D]/20 shadow-inner group relative">
                      <img
                        src={activeOrder.qaPhotos.finishedCakeUrl}
                        alt="Finished artisan cake"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                  </div>

                  {/* Photo 2: Packaged Box */}
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-[#280006] flex items-center gap-1.5">
                      <Icon name="inventory_2" className="text-[16px] text-[#7A3E2D]" />
                      <span>Photo 2: Packaged in Ribbon Box</span>
                    </span>
                    <div className="aspect-4/3 rounded-2xl overflow-hidden border border-[#7A3E2D]/20 shadow-inner group relative">
                      <img
                        src={activeOrder.qaPhotos.packagedBoxUrl}
                        alt="Packaged cake in ribbon presentation box"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between text-[11px] text-[#71594D] flex-wrap gap-2">
                  <span>Inspector: <strong>{activeOrder.qaPhotos.inspectorName}</strong></span>
                  <span>Timestamp: <strong>{activeOrder.qaPhotos.inspectedAt}</strong></span>
                </div>
              </div>
            )}
          </div>

          {/* Right Column (w-5/12): Sticky Bespoke Order Summary Dossier Card */}
          <div className="w-full lg:w-5/12 flex flex-col gap-6 lg:sticky lg:top-24">
            <div className="bg-white rounded-2xl p-6 sm:p-7 shadow-sm border border-[#7A3E2D]/20 flex flex-col gap-6">
              {/* Dossier Header */}
              <div className="flex items-center justify-between pb-4 border-b border-[#7A3E2D]/15">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#FDDCCC] text-[#4C0816] flex items-center justify-center font-bold">
                    <Icon name="receipt_long" className="text-[22px]" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs uppercase tracking-wider text-[#71594D] font-bold">
                      Bespoke Dossier
                    </span>
                    <span className="font-headline font-bold text-lg text-[#4C0816]">
                      Order #{activeOrder.code.replace("#", "")}
                    </span>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-md bg-[#D8F3DC] text-[#2D6A4F] text-xs font-bold">
                  Verified
                </span>
              </div>

              {/* Recipient & Delivery Destination */}
              <div className="flex flex-col gap-3 p-4 rounded-xl bg-[#F9F2EE] border border-[#7A3E2D]/15">
                <div className="flex items-start gap-3">
                  <Icon name="location_on" className="text-[20px] text-[#7A3E2D] mt-0.5 shrink-0" />
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#71594D]">
                      Delivery Destination
                    </span>
                    <span className="font-bold text-sm text-[#1D1B19]">
                      {activeOrder.customerName}
                    </span>
                    <span className="text-xs text-[#544243] font-medium">
                      {activeOrder.phone}
                    </span>
                    <span className="text-xs text-[#544243] mt-1 leading-snug">
                      {activeOrder.address}
                    </span>
                  </div>
                </div>
                <div className="pt-3 border-t border-[#7A3E2D]/10 flex items-center justify-between text-xs">
                  <span className="text-[#71594D] font-medium">Scheduled Window:</span>
                  <span className="font-bold text-[#4C0816]">{activeOrder.fulfillmentDate} • {activeOrder.timeSlot}</span>
                </div>
              </div>

              {/* Instant Gmail Receipt Dispatch Button */}
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleResendEmail}
                  disabled={isResendingEmail}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#4C0816] hover:bg-[#3D0611] text-[#FFF8F4] text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm hover:shadow disabled:opacity-60"
                >
                  <Icon
                    name={isResendingEmail ? "progress_activity" : "mail"}
                    className={`text-[16px] text-[#C9A45C] ${isResendingEmail ? "animate-spin" : ""}`}
                  />
                  <span>{isResendingEmail ? "Sending Invoice to Gmail..." : "Send Official Invoice to Gmail"}</span>
                </button>
                {emailSentMsg && (
                  <div className="p-2.5 rounded-xl bg-[#D8F3DC] border border-[#2D6A4F]/30 text-[#2D6A4F] text-xs font-semibold flex items-center gap-2 animate-in fade-in">
                    <Icon name="check_circle" className="text-[16px] shrink-0 text-[#2D6A4F]" />
                    <span>{emailSentMsg}</span>
                  </div>
                )}
              </div>

              {/* Ordered Items Breakdown if Multiple/Showcase Items */}
              {activeOrder.items && activeOrder.items.length > 0 && (
                <div className="flex flex-col gap-2.5">
                  <span className="text-xs uppercase tracking-wider text-[#71594D] font-bold">
                    Order Selection Breakdown ({activeOrder.items.length})
                  </span>
                  <div className="flex flex-col gap-2">
                    {activeOrder.items.map((it, idx) => (
                      <div key={idx} className="flex items-center justify-between text-xs bg-[#F9F2EE] p-3 rounded-xl border border-[#7A3E2D]/12">
                        <div className="flex flex-col">
                          <span className="font-bold text-[#1D1B19]">{it.cakeName} × {it.quantity}</span>
                          <div className="flex items-center gap-1.5 mt-1">
                            {it.isChilled ? (
                              <span className="px-2 py-0.5 rounded-full bg-[#E0F2F1] text-[#00695C] text-[10px] font-bold flex items-center gap-1">
                                <Icon name="ac_unit" className="text-[12px]" />
                                Chilled Showcase Reserved
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-[#F3EDE9] text-[#71594D] text-[10px] font-bold flex items-center gap-1">
                                <Icon name="cake" className="text-[12px]" />
                                Hearth Baked Pre-Order
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="font-bold text-[#4C0816]">{(it.price * it.quantity).toLocaleString("vi-VN")} VND</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Cake Bespoke Specifications */}
              <div className="flex flex-col gap-3">
                <span className="text-xs uppercase tracking-wider text-[#71594D] font-bold">
                  Custom Cake Specifications
                </span>
                <ul className="flex flex-col divide-y divide-[#7A3E2D]/10 text-xs">
                  <li className="py-2.5 flex items-center justify-between">
                    <span className="text-[#544243] flex items-center gap-2">
                      <Icon name="cake" className="text-[18px] text-[#7A3E2D]" /> Base Flavor
                    </span>
                    <span className="font-bold text-[#1D1B19] text-right">{activeOrder.flavor}</span>
                  </li>
                  {activeOrder.colorPalette && (
                    <li className="py-2.5 flex items-center justify-between">
                      <span className="text-[#544243] flex items-center gap-2">
                        <Icon name="format_color_fill" className="text-[18px] text-[#7A3E2D]" /> Color Palette
                      </span>
                      <span className="font-bold text-[#1D1B19] text-right">{activeOrder.colorPalette}</span>
                    </li>
                  )}
                  {activeOrder.decoration && (
                    <li className="py-2.5 flex items-center justify-between">
                      <span className="text-[#544243] flex items-center gap-2">
                        <Icon name="star" className="text-[18px] text-[#7A3E2D]" /> Decoration
                      </span>
                      <span className="font-bold text-[#1D1B19] text-right max-w-[200px] truncate">{activeOrder.decoration}</span>
                    </li>
                  )}
                  <li className="py-2.5 flex items-center justify-between">
                    <span className="text-[#544243] flex items-center gap-2">
                      <Icon name="payments" className="text-[18px] text-[#7A3E2D]" /> Cake Subtotal
                    </span>
                    <span className="font-bold text-[#1D1B19]">{activeOrder.cakeSubtotal.toLocaleString("vi-VN")} VND</span>
                  </li>
                  <li className="py-2.5 flex items-center justify-between">
                    <span className="text-[#544243] flex items-center gap-2">
                      <Icon name="receipt" className="text-[18px] text-[#7A3E2D]" /> 10% VAT
                    </span>
                    <span className="font-bold text-[#1D1B19]">+{activeOrder.vat.toLocaleString("vi-VN")} VND</span>
                  </li>
                  <li className="py-2.5 flex items-center justify-between">
                    <span className="text-[#544243] flex items-center gap-2">
                      <Icon name="local_shipping" className="text-[18px] text-[#7A3E2D]" /> Shipping Fee
                    </span>
                    <span className="font-bold text-[#1D1B19]">
                      {activeOrder.shippingFee === 0 ? "FREE" : `+${activeOrder.shippingFee.toLocaleString("vi-VN")} VND`}
                    </span>
                  </li>
                  <li className="py-3 flex items-center justify-between border-t-2 border-[#7A3E2D]/20 text-sm">
                    <span className="font-bold text-[#4C0816]">Total Paid (VietQR)</span>
                    <span className="font-bold text-[#4C0816] text-base">{activeOrder.total.toLocaleString("vi-VN")} VND</span>
                  </li>
                </ul>
              </div>

              {/* Clarification Alert Banner per Stitch GD-20 */}
              <div className="p-4 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] flex flex-col gap-2.5 text-[#92400E]">
                <div className="flex items-center gap-2">
                  <Icon name="warning" className="text-[20px] text-[#B45309]" />
                  <span className="text-xs uppercase tracking-wider font-bold">
                    Bakery Clarification Note
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[#92400E]">
                  Your chosen gold acrylic crown stands 18cm tall, exceeding the standard box height. Atelier has packaged with Tall Showcase Box (+15,000 VND waived as Atelier Gift) with insulated ribbon seal.
                </p>
              </div>

              {/* 100% Immediate Refund Guarantee Box per Stitch GD-20 */}
              <div className="p-4 rounded-xl bg-[#FEE2E2] border border-[#FECACA] flex items-start gap-3 text-[#991B1B]">
                <Icon name="verified_user" className="text-[20px] text-[#B91C1C] shrink-0 mt-0.5" />
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-bold uppercase tracking-wider">
                    100% Immediate Refund Guarantee
                  </span>
                  <p className="text-[11px] text-[#991B1B]/90 leading-relaxed">
                    If daily oven capacity cannot fulfill your bespoke bake, 100% of your {activeOrder.total.toLocaleString("vi-VN")} VND payment is reversed directly to your bank account within 24 hours.
                  </p>
                </div>
              </div>

              {/* Concierge & Quick Actions */}
              <div className="pt-2 flex flex-col gap-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#71594D]">Atelier Concierge Hotline:</span>
                  <a href="tel:+84905123456" className="font-bold text-[#4C0816] hover:underline">
                    (+84) 905 123 456
                  </a>
                </div>
                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <a
                    href="tel:+84905123456"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 h-11 px-4 rounded-xl bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#1D1B19] text-xs font-bold transition-colors shadow-xs"
                  >
                    <Icon name="call" className="text-[16px]" />
                    <span>Call Bakery Hotline</span>
                  </a>
                  <Link
                    href="/studio"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 h-11 px-4 rounded-xl bg-[#4C0816] text-white hover:bg-[#280006] text-xs font-bold transition-all shadow-xs"
                  >
                    <Icon name="replay" className="text-[16px]" />
                    <span>Reorder This Cake</span>
                  </Link>
                </div>
              </div>


            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
