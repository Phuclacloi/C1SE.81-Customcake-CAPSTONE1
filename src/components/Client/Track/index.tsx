"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Icon from "@/components/Common/Icon";
import { useAuthStore } from "@/stores/authStore";

interface TrackedOrder {
  code: string;
  customerName: string;
  phone: string;
  orderDate: string;
  fulfillmentDate: string;
  timeSlot: string;
  fulfillmentType: "delivery" | "pickup";
  address: string;
  currentStep: number; // 1 to 5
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

const SAMPLE_ORDERS: Record<string, TrackedOrder> = {
  "CC-2609-881": {
    code: "CC-2609-881",
    customerName: "Thạch Hoài Trang",
    phone: "0774568612",
    isGuestOrder: false,
    orderDate: "Friday, Oct 8, 2026 • 10:30 AM",
    fulfillmentDate: "Saturday, Oct 9, 2026",
    timeSlot: "09:30 AM (Morning Slot)",
    fulfillmentType: "delivery",
    address: "Tòa nhà G trường đại học Duy Tân, Hòa Khánh Nam, Liên Chiểu, Đà Nẵng (8.2 km)",
    currentStep: 3,
    statusText: "Baking in Oven",
    statusBadge: "bg-[#FFF3E0] text-[#E65100] border-[#E65100]/30",
    cakeName: "Vintage Buttercream Lambeth Rose",
    size: '1-Tier 20cm (4-6 Servings)',
    flavor: "Madagascar Vanilla Bean & Fresh Da Lat Strawberries",
    colorPalette: "Pastel Blush Pink & Warm Ivory",
    decoration: "Acrylic Crown Topper, Piped Vintage Lambeth Frills, Candle #5",
    customMessage: '"Happy 22nd Birthday Trang!"',
    image: "https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?w=600&auto=format&fit=crop&q=80",
    cakeSubtotal: 750000,
    vat: 75000,
    shippingFee: 33000,
    total: 858000,
    qaPhotos: {
      finishedCakeUrl: "https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?w=600&auto=format&fit=crop&q=80",
      packagedBoxUrl: "https://images.unsplash.com/photo-1558301211-0d8c8ddee6ec?w=600&auto=format&fit=crop&q=80",
      inspectorName: "NV-DECOR Lê Thị Lan Anh",
      inspectedAt: "Today • 11:45 AM",
    },
    timeline: [
      {
        step: 1,
        title: "1. Order Placed",
        subtitle: "VietQR instant payment webhook verified & settled. Order ticket assigned priority queuing in atelier schedule.",
        actor: "System Automation",
        time: "Today 14:15",
        done: true,
        current: false,
        detailBadge: "VietQR Ref: VQR-8810-DNG • Automated Settlement",
      },
      {
        step: 2,
        title: "2. Bakery Approved",
        subtitle: "Custom 2D design schematics, cake diameter, tier stabilization, and ingredients reviewed and confirmed by Sales Team (NV-BH).",
        actor: "Sales Staff (NV-BH)",
        time: "Today 14:35",
        done: true,
        current: false,
        detailBadge: "Approved by Chef Trinh • Da Nang Central Atelier",
      },
      {
        step: 3,
        title: "3. Baking in Oven",
        subtitle: "Fresh vanilla chiffon sponge layers are slowly baking in our artisanal hearth deck oven at calibrated temperature for an airy, cloud-like crumb texture.",
        actor: "Kitchen Staff (NV-BEP)",
        time: "In Progress Right Now",
        done: false,
        current: true,
        detailBadge: "Deck Hearth Oven No. 2 • Batch #881 • Est. Next Step: Today at 16:30",
      },
      {
        step: 4,
        title: "4. Decorating",
        subtitle: "Buttercream swirls, custom hand-piped inscription & gold topper staging according to approved pastel blush theme.",
        actor: "Decorator (NV-DECOR)",
        time: "Upcoming Step",
        done: false,
        current: false,
        detailBadge: "Topping: Pastel Blush buttercream & 18cm Acrylic Crown",
      },
      {
        step: 5,
        title: "5. Order Completed",
        subtitle: "Cake finished, sealed in presentation case, and prepared for courier dispatch direct to Hai Chau District.",
        actor: "Courier Logistics",
        time: "Final Step",
        done: false,
        current: false,
        detailBadge: "Courier Handoff Window: Tomorrow 14:00 – 15:00",
      },
    ],
  },
  "ORD-2026-7734": {
    code: "ORD-2026-7734",
    customerName: "Thạch Hoài Trang",
    phone: "0774568612",
    isGuestOrder: true,
    orderDate: "Tuesday, Sep 28, 2026 • 02:15 PM",
    fulfillmentDate: "Wednesday, Sep 29, 2026",
    timeSlot: "03:00 PM (Afternoon Slot)",
    fulfillmentType: "delivery",
    address: "45 Bạch Đằng, Thạch Thang, Hải Châu, Đà Nẵng (1.8 km)",
    currentStep: 5,
    statusText: "Delivered to Doorstep",
    statusBadge: "bg-[#D8F3DC] text-[#2D6A4F] border-[#2D6A4F]/30",
    cakeName: "Minimalist Korean Bento Cake",
    size: '4" Bento (1-2 Servings)',
    flavor: "Earl Grey Bergamot Chiffon",
    colorPalette: "Sage Green & Cream",
    decoration: "Minimalist cursive lettering & edible daisy blooms",
    customMessage: '"Happy Graduation Day Trang"',
    image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600&auto=format&fit=crop&q=80",
    cakeSubtotal: 220000,
    vat: 22000,
    shippingFee: 0,
    total: 242000,
    qaPhotos: {
      finishedCakeUrl: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600&auto=format&fit=crop&q=80",
      packagedBoxUrl: "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=600&auto=format&fit=crop&q=80",
      inspectorName: "NV-DECOR Tran Van Minh",
      inspectedAt: "Sep 29 • 01:15 PM",
    },
    timeline: [
      {
        step: 1,
        title: "1. Order Placed",
        subtitle: "Instant webhook receipt confirmed via VietQR automated bank transfer.",
        actor: "System Automation",
        time: "Sep 28, 02:15 PM",
        done: true,
        current: false,
        detailBadge: "VietQR Ref: VQR-7734-DNG",
      },
      {
        step: 2,
        title: "2. Bakery Approved",
        subtitle: "Bento specification and minimalist piping plan approved by Sales Staff.",
        actor: "Sales Staff (NV-BH)",
        time: "Sep 28, 02:30 PM",
        done: true,
        current: false,
        detailBadge: "Approved by NV-BH",
      },
      {
        step: 3,
        title: "3. Kitchen Sponge Baked",
        subtitle: "Earl grey chiffon sponge baked in deck oven and naturally cooled.",
        actor: "Kitchen Staff (NV-BEP)",
        time: "Sep 28, 03:45 PM",
        done: true,
        current: false,
        detailBadge: "Batch #773 • Hearth Oven K-01",
      },
      {
        step: 4,
        title: "4. Decorated & QA Verified",
        subtitle: "Smooth cream finish with dual QA photographic inspection photos uploaded.",
        actor: "Decorator (NV-DECOR)",
        time: "Sep 29, 10:00 AM",
        done: true,
        current: false,
        detailBadge: "Inspected & Approved",
      },
      {
        step: 5,
        title: "5. Delivered to Doorstep",
        subtitle: "Handed over safely to recipient at Bạch Đằng riverside.",
        actor: "Courier Logistics",
        time: "Sep 29, 03:00 PM",
        done: true,
        current: false,
        detailBadge: "Signed by Customer Trang",
      },
    ],
  },
};

// Alias mappings
SAMPLE_ORDERS["ORD-2026-8819"] = SAMPLE_ORDERS["CC-2609-881"];
SAMPLE_ORDERS["#CC-2609-881"] = SAMPLE_ORDERS["CC-2609-881"];
SAMPLE_ORDERS["#ORD-2026-8819"] = SAMPLE_ORDERS["CC-2609-881"];
SAMPLE_ORDERS["#ORD-2026-7734"] = SAMPLE_ORDERS["ORD-2026-7734"];
SAMPLE_ORDERS["CC-2609-773"] = SAMPLE_ORDERS["ORD-2026-7734"];

function findOrder(code: string): TrackedOrder | null {
  const clean = code.trim().toUpperCase().replace(/#/g, "");
  if (!clean) return null;

  if (SAMPLE_ORDERS[clean]) return SAMPLE_ORDERS[clean];
  if (SAMPLE_ORDERS[`#${clean}`]) return SAMPLE_ORDERS[`#${clean}`];

  if (clean.includes("881")) return SAMPLE_ORDERS["CC-2609-881"];
  if (clean.includes("773")) return SAMPLE_ORDERS["ORD-2026-7734"];

  return null;
}

export default function TrackOrderView() {
  const searchParams = useSearchParams();
  const urlCode = searchParams.get("code") || "";
  const urlPhone = searchParams.get("phone") || "";

  const user = useAuthStore((s) => s.user);

  const [orderCodeInput, setOrderCodeInput] = useState(urlCode);
  const [phoneInput, setPhoneInput] = useState(urlPhone || user?.phone || "");
  const [isSearching, setIsSearching] = useState(false);
  const [copied, setCopied] = useState(false);

  const [activeOrder, setActiveOrder] = useState<TrackedOrder | null>(null);

  // Auto-lookup on mount if URL provided code
  React.useEffect(() => {
    if (urlCode) {
      handleLookupByCode(urlCode);
    }
  }, [urlCode]);

  const handleLookupByCode = async (codeToLookup: string) => {
    const cleanCode = codeToLookup.trim().toUpperCase().replace(/#/g, "");
    if (!cleanCode) return;

    setIsSearching(true);
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
      const res = await fetch(`${apiBase}/client/orders/track/${encodeURIComponent(cleanCode)}`);
      const json = await res.json();
      if (json.status === 1 && json.data) {
        const o = json.data;
        const status = o.order_status;
        const isPaid = status === "PAID_PENDING_APPROVAL" || status === "APPROVED_FOR_PRODUCTION";
        const isApproved = status === "APPROVED_FOR_PRODUCTION";

        let step = 1;
        let stText = "Waiting for VietQR Payment";
        let stBadge = "bg-[#FFF8F4] text-[#E65100] border-[#E65100]/30";

        if (status === "PAID_PENDING_APPROVAL") {
          step = 2;
          stText = "Paid via SePay • Pending Bakery Review";
          stBadge = "bg-[#E8F5E9] text-[#2E7D32] border-[#2E7D32]/30";
        } else if (status === "APPROVED_FOR_PRODUCTION") {
          step = 3;
          stText = "Bakery Approved • Queued in Kitchen";
          stBadge = "bg-[#E3F2FD] text-[#1565C0] border-[#1565C0]/30";
        }

        setActiveOrder({
          code: o.order_code,
          customerName: user?.name || "Customer",
          phone: phoneInput.trim() || user?.phone || "0774568612",
          isGuestOrder: !user,
          orderDate: new Date(o.created_at || Date.now()).toLocaleDateString("en-US", {
            weekday: "long",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          }),
          fulfillmentDate: "Scheduled Dispatch",
          timeSlot: "Standard Slot",
          fulfillmentType: o.fulfillment_type === "PICKUP" ? "pickup" : "delivery",
          address: "439 Phan Châu Trinh, Hải Châu, Đà Nẵng",
          currentStep: step,
          statusText: stText,
          statusBadge: stBadge,
          cakeName: "Artisanal Custom Celebration Cake",
          size: "Standard Tier",
          flavor: "Madagascar Vanilla Bean & French Buttercream",
          colorPalette: "Ivory & Champagne",
          decoration: "Bespoke handcrafted atelier finish",
          customMessage: "Happy Celebration",
          image: "https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?w=600&auto=format&fit=crop&q=80",
          cakeSubtotal: o.grand_total,
          vat: 0,
          shippingFee: 0,
          total: o.grand_total,
          timeline: [
            {
              step: 1,
              title: "1. Order Placed & Payment Webhook",
              subtitle: isPaid
                ? "VietQR instant bank transfer verified via SePay webhook."
                : "Order ticket created. Waiting for customer bank transfer.",
              actor: "System Automation",
              time: "Real-time",
              done: isPaid,
              current: !isPaid,
              detailBadge: isPaid ? "SePay Webhook Verified" : "Pending Payment",
            },
            {
              step: 2,
              title: "2. Bakery Capacity & Sales Approval",
              subtitle: isApproved
                ? "Reviewed and approved for baking by Sales Staff (NV-BH)."
                : "Sales Staff (NV-BH) reviewing order specs and oven capacity.",
              actor: "Sales Staff (NV-BH)",
              time: isApproved ? "Confirmed" : "In Queue",
              done: isApproved,
              current: status === "PAID_PENDING_APPROVAL",
              detailBadge: isApproved ? "Approved by NV-BH" : "Awaiting Sales Review",
            },
            {
              step: 3,
              title: "3. Kitchen Sponge Baked",
              subtitle: "Artisanal sponge baked in deck oven and naturally cooled.",
              actor: "Kitchen Staff (NV-BEP)",
              time: "Upcoming",
              done: false,
              current: status === "APPROVED_FOR_PRODUCTION",
              detailBadge: "Hearth Deck Oven",
            },
            {
              step: 4,
              title: "4. Decorated & QA Inspection",
              subtitle: "Crafted by decorator and verified with dual QA photo logging.",
              actor: "Decorator (NV-DECOR)",
              time: "Upcoming",
              done: false,
              current: false,
            },
            {
              step: 5,
              title: "5. Handover / Courier Delivery",
              subtitle: "Handed over safely at counter or dispatched via courier.",
              actor: "Logistics",
              time: "Upcoming",
              done: false,
              current: false,
            },
          ],
        });
        setIsSearching(false);
        return;
      }
    } catch (err) {
      console.warn("Backend lookup failed, falling back to local dataset:", err);
    }

    // Fallback to local sample dataset
    const matched = findOrder(cleanCode);
    if (matched) {
      setActiveOrder({
        ...matched,
        phone: phoneInput.trim() || matched.phone,
      });
    } else {
      setActiveOrder({
        code: cleanCode || "CC-2609-CUSTOM",
        customerName: user?.name || "Customer",
        phone: phoneInput.trim() || user?.phone || "0774568612",
        isGuestOrder: !user,
        orderDate: "Today • 2026",
        fulfillmentDate: "Tomorrow",
        timeSlot: "09:30 AM (Morning Slot)",
        fulfillmentType: "delivery",
        address: "439 Phan Châu Trinh, Hải Châu, Đà Nẵng",
        currentStep: 2,
        statusText: "Bakery Review in Progress",
        statusBadge: "bg-[#FFF8F4] text-[#4C0816] border-[#4C0816]/30",
        cakeName: "Bespoke Personalized Cake",
        size: '6" Round (4-6 Servings)',
        flavor: "Madagascar Vanilla Bean",
        colorPalette: "Ivory Cream",
        decoration: "Custom Piped Ribbon Swirls",
        customMessage: "Happy Birthday",
        image: "https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?w=600&auto=format&fit=crop&q=80",
        cakeSubtotal: 450000,
        vat: 45000,
        shippingFee: 0,
        total: 495000,
        timeline: SAMPLE_ORDERS["CC-2609-881"].timeline,
      });
    }
    setIsSearching(false);
  };

  const handleLookup = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    handleLookupByCode(orderCodeInput);
  };

  const handleCopyCode = () => {
    if (!activeOrder) return;
    navigator.clipboard.writeText(activeOrder.code.replace("#", ""));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // =========================================================================
  // VIEW 1: [GD-21] Guest Order Lookup Screen (Screen ID: 21a955a08f694f329c59bb22fb8b915a)
  // Appears when customer navigates / hovers into Track Order before lookup
  // =========================================================================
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
                      placeholder="#CC-2609-881"
                      className="w-full h-[52px] px-4 rounded-xl bg-white border-2 border-[#7A3E2D]/25 text-lg font-bold tracking-widest text-[#1D1B19] text-center placeholder-[#544243]/50 focus:outline-none focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] transition-all uppercase shadow-inner"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold tracking-wider text-[#71594D] block mb-1.5 uppercase text-center">
                    Phone Number *
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      required
                      autoComplete="tel"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder="e.g. 0774568612"
                      className="w-full h-[50px] px-4 rounded-xl bg-white border-2 border-[#7A3E2D]/25 text-sm font-semibold text-[#1D1B19] text-center placeholder-[#544243]/50 focus:outline-none focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] transition-all shadow-inner"
                    />
                  </div>
                  <span className="text-[11px] text-[#544243] text-center mt-1.5 block">
                    Find this code in your order confirmation email or VietQR transfer memo.
                  </span>
                </div>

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

              {/* Quick Demo Pre-filled Chips */}
              <div className="pt-2 flex flex-col items-center gap-2 border-t border-[#7A3E2D]/10">
                <span className="text-[11px] font-bold text-[#71594D]">Quick Demo Cases:</span>
                <div className="flex flex-wrap gap-2 justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      setOrderCodeInput("#CC-2609-881");
                      setPhoneInput("0774568612");
                      setActiveOrder(SAMPLE_ORDERS["CC-2609-881"]);
                    }}
                    className="px-3 py-1 rounded-full bg-[#FFF8F4] hover:bg-[#EDCDBE]/50 border border-[#7A3E2D]/20 text-[11px] font-semibold text-[#4C0816] cursor-pointer transition-colors"
                  >
                    🎂 #CC-2609-881 (Stage 3: Baking in Oven)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOrderCodeInput("#ORD-2026-7734");
                      setPhoneInput("0774568612");
                      setActiveOrder(SAMPLE_ORDERS["ORD-2026-7734"]);
                    }}
                    className="px-3 py-1 rounded-full bg-[#FFF8F4] hover:bg-[#EDCDBE]/50 border border-[#7A3E2D]/20 text-[11px] font-semibold text-[#2D6A4F] cursor-pointer transition-colors"
                  >
                    🧁 #ORD-2026-7734 (Stage 5: Delivered)
                  </button>
                </div>
              </div>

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
            <div className="flex items-center gap-3">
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
            </div>
            <h1 className="font-headline text-2xl sm:text-3xl lg:text-4xl font-bold text-[#4C0816] tracking-tight">
              Order Progress Timeline
            </h1>
            <p className="text-xs sm:text-sm text-[#71594D]">
              Real-time handcrafted journey orchestrated by Da Nang Master Pâtissiers.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#4C0816] text-white shadow-sm ring-2 ring-[#4C0816]/20">
              <Icon name="local_fire_department" className="text-[18px] text-[#FFDEA4] animate-pulse" />
              <span className="text-xs font-bold whitespace-nowrap">
                Stage {activeOrder.currentStep}: {activeOrder.statusText}
              </span>
            </div>
            <div className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#D8F3DC] text-[#2D6A4F] shadow-sm text-xs font-bold whitespace-nowrap">
              <Icon name="check_circle" className="text-[18px]" />
              <span>Paid (VietQR {activeOrder.total.toLocaleString("vi-VN")} VND)</span>
            </div>
          </div>
        </div>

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
                <span className="px-3 py-1 rounded-full bg-[#F3EDE9] text-[#71594D] text-xs font-semibold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#2D6A4F]"></span>
                  <span>Kitchen on Schedule</span>
                </span>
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
                          <Icon name="check" className="text-[22px] font-bold" />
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
                              <Icon name="verified" className="text-[16px]" />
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
                          <Icon name="local_fire_department" className="text-[24px] text-[#FFDEA4]" />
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
                              <Icon name="heat" className="text-[16px]" />
                              <span>{stage.detailBadge || "Artisan Deck Hearth Oven No. 2"}</span>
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
                          name={stage.step === 4 ? "brush" : "inventory_2"}
                          className="text-[20px]"
                        />
                      </div>
                      <div className="flex-1 bg-white rounded-xl p-5 border border-[#7A3E2D]/20">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2">
                          <span className="font-bold text-sm sm:text-base text-[#1D1B19]">
                            {stage.title}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#F3EDE9] text-[#71594D] text-xs font-semibold self-start sm:self-auto">
                            {stage.step === 5 ? "Final Step" : "Upcoming Step"}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[#544243] leading-relaxed">
                          {stage.subtitle}
                        </p>
                        {stage.detailBadge && (
                          <div className="mt-3 pt-3 border-t border-[#7A3E2D]/10 flex items-center gap-2 text-[#71594D] text-xs font-semibold">
                            <Icon name="palette" className="text-[16px]" />
                            <span>{stage.detailBadge}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* QA Photographic Inspection Dual Gallery per Stitch GD-20 */}
            {activeOrder.qaPhotos && (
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
