"use client";

import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import Icon from "@/components/Common/Icon";
import { useAuthStore } from "@/stores/authStore";
import { useCartStore } from "@/stores/cartStore";
import { useClientTranslation } from "@/i18n/useClientTranslation";

interface OrderHistoryItem {
  order_id: string;
  order_code: string;
  order_status: string;
  order_flow_type: "READY_TO_EAT_ONLY" | "BESPOKE_PREORDER" | "MIXED_CONSOLIDATED";
  fulfillment_type: "DELIVERY" | "PICKUP" | string;
  grand_total: number;
  created_at: string;
  due_time: string;
  pay_method: string;
  pay_status: string;
  primary_item_name: string;
  primary_item_image: string;
  total_items_count: number;
  total_units: number;
  items_preview?: Array<{
    cake_name: string;
    quantity: number;
    size_cm?: number | null;
    image_url?: string | null;
  }>;
  current_step: number;
  total_steps: number;
  status_text: string;
  is_active: boolean;
  is_completed: boolean;
  is_cancelled: boolean;
  customer_name: string;
  tracking_phone: string;
}

const RECENT_ORDERS_STORAGE_KEY = "customcakeai_recent_orders";

export const FALLBACK_QA_CAKE = "/images/cakes/cake_001_15789855.jpg";
export const FALLBACK_QA_BOX = "/images/cakes/cake_luxury_gift_packaging_box.jpg";
export const TIER3_FALLBACK_CAKE = "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800&auto=format&fit=crop&q=80";
export const TIER3_FALLBACK_BOX = "https://images.unsplash.com/photo-1558301211-0d8c8ddee6ec?w=800&auto=format&fit=crop&q=80";

export function resolveRealQaPhotoUrl(rawUrl?: string | null): string | null {
  if (!rawUrl || typeof rawUrl !== "string") {
    return null;
  }

  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return null;
  }

  // Filter out dead MinIO or mock storage ports (e.g. :9000)
  if (trimmed.includes(":9000/") || trimmed.includes("customcakeai-media")) {
    return null;
  }

  if (trimmed.startsWith("data:image/")) {
    return trimmed;
  }

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
        return `${parsed.pathname}${parsed.search}`;
      }
    } catch {
      // Keep original URL if URL parser fails
    }
    return trimmed;
  }

  if (trimmed.startsWith("/")) {
    return trimmed;
  }

  return `/${trimmed}`;
}

export function RealQaPhotoImage({
  src,
  alt,
  className = "w-full h-full object-cover",
}: {
  src?: string | null;
  alt: string;
  className?: string;
}) {
  const [hasError, setHasError] = useState(false);
  const resolved = resolveRealQaPhotoUrl(src);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!resolved || hasError) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-[#F9F2EE] text-[#71594D] p-4 text-center">
        <Icon name="broken_image" className="text-[28px] text-[#7A3E2D]/50" />
        <span className="text-[11px] font-semibold">QA photo could not be loaded</span>
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      onError={() => setHasError(true)}
      className={className}
      loading="eager"
    />
  );
}

export function resolveMediaUrl(
  rawUrl?: string | null,
  fallbackType: "cake" | "box" | "generic" = "generic"
): string {
  const fallback =
    fallbackType === "box"
      ? FALLBACK_QA_BOX
      : fallbackType === "cake"
      ? FALLBACK_QA_CAKE
      : "/images/cakes/cake_001_15789855.jpg";

  if (!rawUrl || typeof rawUrl !== "string") {
    return fallback;
  }

  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return fallback;
  }

  // Filter out dead MinIO or mock storage ports (e.g. :9000)
  if (trimmed.includes(":9000/") || trimmed.includes("customcakeai-media")) {
    return fallback;
  }

  if (trimmed.startsWith("data:image/")) {
    return trimmed;
  }

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }

  if (trimmed.startsWith("/")) {
    return trimmed;
  }

  return `/${trimmed}`;
}

export interface ResilientQaImageProps {
  src?: string | null;
  alt: string;
  fallbackType: "cake" | "box";
  className?: string;
}

export function ResilientQaImage({
  src,
  alt,
  fallbackType,
  className = "w-full h-full object-cover",
}: ResilientQaImageProps) {
  const localFallback = fallbackType === "box" ? FALLBACK_QA_BOX : FALLBACK_QA_CAKE;
  const cloudFallback = fallbackType === "box" ? TIER3_FALLBACK_BOX : TIER3_FALLBACK_CAKE;

  const initialUrl = resolveMediaUrl(src, fallbackType);
  const [currentSrc, setCurrentSrc] = useState<string>(initialUrl);
  const [errorLevel, setErrorLevel] = useState<number>(0);

  const prevSrcRef = useRef<string | null | undefined>(src);
  useEffect(() => {
    if (src !== prevSrcRef.current) {
      prevSrcRef.current = src;
      const nextUrl = resolveMediaUrl(src, fallbackType);
      setCurrentSrc(nextUrl);
      setErrorLevel(0);
    }
  }, [src, fallbackType]);

  const handleError = () => {
    if (currentSrc !== localFallback && !currentSrc.endsWith(localFallback)) {
      setErrorLevel(1);
      setCurrentSrc(localFallback);
    } else if (currentSrc !== cloudFallback) {
      setErrorLevel(2);
      setCurrentSrc(cloudFallback);
    }
  };

  return (
    <img
      src={currentSrc}
      alt={alt}
      onError={handleError}
      className={className}
      loading="eager"
    />
  );
}

function getClientAuthToken(): string {
  if (typeof window === "undefined") return "";
  return (
    localStorage.getItem("cakeai_token") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("accessToken") ||
    ""
  );
}

function getStoredRecentOrders(): Array<{ code: string; phone?: string; createdAt?: string }> {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(RECENT_ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistRecentOrder(orderCode: string, phone?: string) {
  if (typeof window === "undefined" || !orderCode) return;
  try {
    const cleanCode = orderCode.replace(/^#/, "").trim().toUpperCase();
    if (!cleanCode) return;
    const existing = getStoredRecentOrders().filter((item) => item && item.code !== cleanCode);
    const next = [
      { code: cleanCode, phone: (phone || "").trim(), createdAt: new Date().toISOString() },
      ...existing,
    ].slice(0, 25);
    localStorage.setItem(RECENT_ORDERS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

function formatDateTimeDisplay(isoString?: string): string {
  if (!isoString) return "Scheduled at Atelier";
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return isoString;
    return date.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return isoString;
  }
}

function getStatusAppearance(status: string, isCompleted: boolean, isCancelled: boolean) {
  if (isCancelled) {
    return {
      label: status.replace(/_/g, " "),
      badgeClass: "bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]",
      dotClass: "bg-[#991B1B]",
    };
  }
  if (isCompleted) {
    return {
      label: "Delivered",
      badgeClass: "bg-[#D8F3DC] text-[#2D6A4F] border-[#B7E4C7]",
      dotClass: "bg-[#2D6A4F]",
    };
  }
  if (status === "READY_FOR_HANDOFF") {
    return {
      label: "Ready for Handoff",
      badgeClass: "bg-[#E0F2FE] text-[#075985] border-[#BAE6FD]",
      dotClass: "bg-[#0284C7]",
    };
  }
  if (status === "PENDING_PAYMENT") {
    return {
      label: "Awaiting Payment",
      badgeClass: "bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]",
      dotClass: "bg-[#D97706]",
    };
  }
  return {
    label: status.replace(/_/g, " "),
    badgeClass: "bg-[#F9EFE9] text-[#4C0816] border-[#7A3E2D]/20",
    dotClass: "bg-[#4C0816]",
  };
}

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
        case 1: return "receipt_long";      // Order Placed
        case 2: return "inventory_2";       // Showcase Packaging Completed
        case 3: return "home";              // Delivered or Handed Over Safely
        default: return "check_circle";
      }
    }
    if (state === "current") {
      switch (step) {
        case 1: return "qr_code_scanner";   // Awaiting Settlement
        case 2: return "inventory_2";       // Showcase Packaging
        case 3: return "local_shipping";    // In Transit or Ready for Pickup
        default: return "local_shipping";
      }
    }
    // Upcoming stages for Ready-To-Eat (NO hearth oven, NO decorator icons!)
    switch (step) {
      case 1: return "receipt_long";
      case 2: return "storefront";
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
  const { locale, t } = useClientTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlCode = searchParams.get("code") || "";
  const urlPhone = searchParams.get("phone") || "";
  const urlTab = searchParams.get("tab") === "history" ? "history" : "tracker";

  const user = useAuthStore((s) => s.user);

  const [activeTab, setActiveTab] = useState<"tracker" | "history">(urlTab);
  const [orderCodeInput, setOrderCodeInput] = useState(urlCode);
  const [phoneInput, setPhoneInput] = useState(urlPhone || user?.phone || "");
  const [isSearching, setIsSearching] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const [copiedHistoryCode, setCopiedHistoryCode] = useState<string | null>(null);

  const [activeOrder, setActiveOrder] = useState<TrackedOrder | null>(null);
  const [isResendingEmail, setIsResendingEmail] = useState(false);
  const [emailSentMsg, setEmailSentMsg] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date>(new Date());

  const [historyOrders, setHistoryOrders] = useState<OrderHistoryItem[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [historyFilter, setHistoryFilter] = useState<"ALL" | "ACTIVE" | "COMPLETED">("ALL");
  const [historySearchQuery, setHistorySearchQuery] = useState("");
  const [historyPhoneInput, setHistoryPhoneInput] = useState(urlPhone || user?.phone || "");
  const [hasFetchedHistory, setHasFetchedHistory] = useState(false);

  const fetchOrderHistory = useCallback(
    async (explicitPhone?: string) => {
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
      const token = getClientAuthToken();
      const storedEntries = getStoredRecentOrders();
      const storedCodes = storedEntries.map((entry) => entry.code).filter(Boolean);
      const fallbackStoredPhone = storedEntries.find((entry) => entry.phone)?.phone || "";
      const rawPhone =
        explicitPhone !== undefined
          ? explicitPhone
          : historyPhoneInput || phoneInput || user?.phone || fallbackStoredPhone;
      const cleanPhone = rawPhone.replace(/\D/g, "");

      if (!token && cleanPhone.length !== 10 && storedCodes.length === 0) {
        setHistoryOrders([]);
        setHasFetchedHistory(true);
        setHistoryError("");
        return;
      }

      setIsLoadingHistory(true);
      setHistoryError("");
      try {
        const params = new URLSearchParams();
        if (cleanPhone.length === 10) params.set("phone", cleanPhone);
        if (storedCodes.length > 0) params.set("codes", storedCodes.slice(0, 25).join(","));

        const headers: Record<string, string> = {};
        if (token) headers["Authorization"] = `Bearer ${token}`;

        const res = await fetch(
          `${apiBase}/client/orders/history${params.toString() ? `?${params.toString()}` : ""}`,
          { headers }
        );
        const json = await res.json();
        if (json.status === 1 && Array.isArray(json.data)) {
          setHistoryOrders(json.data);
        } else {
          setHistoryError(json.message || "Unable to load order history right now.");
        }
      } catch {
        setHistoryError("Unable to connect to the Atelier order server.");
      } finally {
        setIsLoadingHistory(false);
        setHasFetchedHistory(true);
      }
    },
    [historyPhoneInput, phoneInput, user?.phone]
  );

  useEffect(() => {
    setActiveTab(urlTab);
  }, [urlTab]);

  useEffect(() => {
    fetchOrderHistory();
  }, [user?.email, user?.id, fetchOrderHistory]);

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
    const token = getClientAuthToken();

    if (!cleanCode) {
      setErrorMessage("Please enter your Order Reference Code (e.g. CAKE-20261104-0F5A).");
      return;
    }

    if (!token) {
      if (!cleanPhone) {
        setErrorMessage("Please enter your 10-digit Phone Number.");
        return;
      }

      if (cleanPhone.length !== 10) {
        setErrorMessage("Phone number must be exactly 10 digits (e.g. 0774568612).");
        return;
      }
    }

    if (showSpinner) {
      setIsSearching(true);
    }
    setErrorMessage("");

    try {
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
      const query = cleanPhone ? `?phone=${encodeURIComponent(cleanPhone)}` : "";
      const headers: Record<string, string> = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch(`${apiBase}/client/orders/track/${encodeURIComponent(cleanCode)}${query}`, {
        headers,
      });
      const json = await res.json();

      if (json.status === 1 && json.data) {
        const o = json.data;
        const resolvedPhone = (cleanPhone || o.phone || "").replace(/\D/g, "");
        if (resolvedPhone.length === 10 && !phoneInput) {
          setPhoneInput(resolvedPhone);
        }
        persistRecentOrder(o.code || o.order_code || cleanCode, resolvedPhone);
        const flowType = (o.order_flow_type || "BESPOKE_PREORDER") as "READY_TO_EAT_ONLY" | "BESPOKE_PREORDER" | "MIXED_CONSOLIDATED";
        const notice = o.consolidated_delivery_notice ? {
          isConsolidated: Boolean(o.consolidated_delivery_notice.is_consolidated),
          badgeText: o.consolidated_delivery_notice.badge_text || "Consolidated Delivery • 1 Single Trip",
          noticeTitle: o.consolidated_delivery_notice.notice_title || "Consolidated Shared Delivery Notice",
          noticeMessage: o.consolidated_delivery_notice.notice_message,
          chilledItemsStatus: o.consolidated_delivery_notice.chilled_items_status || "Reserved in Atelier Showcase",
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
          vat: o.vat !== undefined ? Number(o.vat) : Math.round((o.cake_subtotal || o.grand_total) - (o.cake_subtotal || o.grand_total) / 1.1),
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
          qaPhotos: (() => {
            const rawCake =
              o.qa_photos?.cake_pic ||
              o.qa_photos?.cakePic ||
              o.qa_photos?.finished_cake_url ||
              o.qa_photos?.finishedCakeUrl ||
              o.cake_pic ||
              null;
            const rawBox =
              o.qa_photos?.box_pic ||
              o.qa_photos?.boxPic ||
              o.qa_photos?.packaged_box_url ||
              o.qa_photos?.packagedBoxUrl ||
              o.box_pic ||
              null;
            const finishedCakeUrl = resolveRealQaPhotoUrl(rawCake);
            const packagedBoxUrl = resolveRealQaPhotoUrl(rawBox);
            if (!finishedCakeUrl && !packagedBoxUrl) {
              return undefined;
            }
            return {
              finishedCakeUrl: finishedCakeUrl || "",
              packagedBoxUrl: packagedBoxUrl || "",
              inspectorName:
                o.qa_photos?.inspector_name ||
                o.qa_photos?.inspectorName ||
                "Atelier Quality Control",
              inspectedAt:
                o.qa_photos?.inspected_at ||
                o.qa_photos?.inspectedAt ||
                "Recently Inspected",
            };
          })(),
        });
        setErrorMessage("");
      } else {
        setActiveOrder(null);
        setErrorMessage(json.message || "Order not found. Please verify your order code and phone number.");
      }
    } catch (err) {
      console.error("Backend tracking error:", err);
      setActiveOrder(null);
      setErrorMessage(
        locale === "vi"
          ? "Không thể kết nối đến hệ thống tra cứu đơn hàng lúc này. Vui lòng thử lại sau giây lát."
          : "Unable to reach the order service right now. Please try again in a moment."
      );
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

  const handleCopyHistoryCode = (code: string) => {
    const clean = code.replace("#", "");
    navigator.clipboard.writeText(clean);
    setCopiedHistoryCode(clean);
    setTimeout(() => setCopiedHistoryCode(null), 2000);
  };

  const handleOpenOrderFromHistory = async (item: OrderHistoryItem) => {
    const cleanCode = item.order_code.replace(/^#/, "");
    const targetPhone = (item.tracking_phone || historyPhoneInput || phoneInput || user?.phone || "").replace(/\D/g, "");
    setOrderCodeInput(cleanCode);
    if (targetPhone.length === 10) {
      setPhoneInput(targetPhone);
    }
    setActiveTab("tracker");
    await handleLookupByCode(cleanCode, targetPhone, true);
  };

  const handleReorderTrackedOrder = (order: TrackedOrder) => {
    const addItem = useCartStore.getState().addItem;
    const isBespoke = order.orderFlowType === "BESPOKE_PREORDER";
    const fType = order.orderFlowType === "READY_TO_EAT_ONLY" ? "READY_TO_EAT" : "PRE_ORDER";
    if (order.items && order.items.length > 0) {
      order.items.forEach((it, idx) => {
        const parsedSize = Number(it.sizeCm) || Number((order.size || "").replace(/\D/g, "")) || 20;
        addItem({
          id: `reorder-${order.code}-${idx}-${Date.now()}`,
          cakeName: it.cakeName || order.cakeName || "Artisanal Custom Cake",
          cakeImage: resolveMediaUrl(it.imageUrl || order.image, "cake"),
          price: Number(it.price || order.cakeSubtotal || order.total || 135000),
          quantity: Math.max(1, Number(it.quantity || 1)),
          fulfillmentType: it.fulfillmentType || fType,
          isCustomCake: isBespoke,
          customization: {
            size: parsedSize,
            tiers: (order.size || "").toLowerCase().includes("2") ? 2 : 1,
            spongeFlavor: order.flavor || "Vanille de Madagascar",
            frostingColor: it.frostingColor || order.colorPalette || "Butter Cream",
            letteringText: it.letteringText ?? order.customMessage ?? "",
            letteringColor: "#4C0816",
            toppers: [],
            accessories: [],
          },
        });
      });
    } else {
      const parsedSize = Number((order.size || "").replace(/\D/g, "")) || 20;
      addItem({
        id: `reorder-${order.code}-${Date.now()}`,
        cakeName: order.cakeName || "Artisanal Custom Cake",
        cakeImage: resolveMediaUrl(order.image, "cake"),
        price: Number(order.cakeSubtotal || order.total || 135000),
        quantity: 1,
        fulfillmentType: fType,
        isCustomCake: isBespoke,
        customization: {
          size: parsedSize,
          tiers: (order.size || "").toLowerCase().includes("2") ? 2 : 1,
          spongeFlavor: order.flavor || "Vanille de Madagascar",
          frostingColor: order.colorPalette || "Butter Cream",
          letteringText: order.customMessage || "",
          letteringColor: "#4C0816",
          toppers: [],
          accessories: [],
        },
      });
    }
    router.push("/cart");
  };

  const handleReorderHistoryItem = (item: OrderHistoryItem) => {
    const addItem = useCartStore.getState().addItem;
    const isBespoke = item.order_flow_type === "BESPOKE_PREORDER";
    const fType = item.order_flow_type === "READY_TO_EAT_ONLY" ? "READY_TO_EAT" : "PRE_ORDER";
    const totalUnits = Math.max(1, Number(item.total_units || 1));
    const unitPrice = Math.max(20000, Math.round(Number(item.grand_total || 135000) / totalUnits));
    if (item.items_preview && item.items_preview.length > 0) {
      item.items_preview.forEach((it, idx) => {
        addItem({
          id: `reorder-${item.order_code}-${idx}-${Date.now()}`,
          cakeName: it.cake_name || item.primary_item_name || "Artisanal Custom Cake",
          cakeImage: resolveMediaUrl(it.image_url || item.primary_item_image, "cake"),
          price: unitPrice,
          quantity: Math.max(1, Number(it.quantity || 1)),
          fulfillmentType: fType,
          isCustomCake: isBespoke,
          customization: {
            size: Number(it.size_cm) || 20,
            tiers: 1,
            spongeFlavor: "Vanille de Madagascar",
            frostingColor: "Butter Cream",
            letteringText: "",
            letteringColor: "#4C0816",
            toppers: [],
            accessories: [],
          },
        });
      });
    } else {
      addItem({
        id: `reorder-${item.order_code}-${Date.now()}`,
        cakeName: item.primary_item_name || "Artisanal Custom Cake",
        cakeImage: resolveMediaUrl(item.primary_item_image, "cake"),
        price: unitPrice,
        quantity: totalUnits,
        fulfillmentType: fType,
        isCustomCake: isBespoke,
      });
    }
    router.push("/cart");
  };

  const historyCounts = useMemo(() => {
    const active = historyOrders.filter((o) => o.is_active).length;
    const completed = historyOrders.filter((o) => o.is_completed || o.is_cancelled).length;
    return {
      all: historyOrders.length,
      active,
      completed,
    };
  }, [historyOrders]);

  const filteredHistoryOrders = useMemo(() => {
    const query = historySearchQuery.trim().toLowerCase();
    return historyOrders.filter((order) => {
      if (historyFilter === "ACTIVE" && !order.is_active) return false;
      if (historyFilter === "COMPLETED" && !(order.is_completed || order.is_cancelled)) return false;
      if (!query) return true;
      const inCode = order.order_code.toLowerCase().includes(query);
      const inName = order.primary_item_name.toLowerCase().includes(query);
      const inItems = (order.items_preview || []).some((it) =>
        it.cake_name.toLowerCase().includes(query)
      );
      return inCode || inName || inItems;
    });
  }, [historyOrders, historyFilter, historySearchQuery]);

  const renderTabSwitcher = () => (
    <div className="inline-flex items-center p-1 rounded-full bg-white border border-[#7A3E2D]/20 shadow-xs">
      <button
        type="button"
        onClick={() => {
          setActiveTab("tracker");
          router.replace("/track", { scroll: false });
        }}
        className={`inline-flex items-center gap-2 min-h-[40px] px-4 sm:px-5 rounded-full text-xs font-bold transition-all cursor-pointer ${
          activeTab === "tracker"
            ? "bg-[#4C0816] text-white shadow-xs"
            : "text-[#544243] hover:text-[#4C0816]"
        }`}
      >
        <Icon name="timeline" className="text-[16px]" />
        <span>{locale === "vi" ? "Theo dõi trực tiếp" : "Live Tracker"}</span>
      </button>
      <button
        type="button"
        onClick={() => {
          setActiveTab("history");
          router.replace("/track?tab=history", { scroll: false });
        }}
        className={`inline-flex items-center gap-2 min-h-[40px] px-4 sm:px-5 rounded-full text-xs font-bold transition-all cursor-pointer ${
          activeTab === "history"
            ? "bg-[#4C0816] text-white shadow-xs"
            : "text-[#544243] hover:text-[#4C0816]"
        }`}
      >
        <Icon name="receipt_long" className="text-[16px]" />
        <span>{locale === "vi" ? "Lịch sử đơn hàng" : "Order History"}</span>
        {historyOrders.length > 0 && (
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
              activeTab === "history"
                ? "bg-white/20 text-white"
                : "bg-[#F3EDE9] text-[#4C0816]"
            }`}
          >
            {historyOrders.length}
          </span>
        )}
      </button>
    </div>
  );

  if (activeTab === "history") {
    return (
      <main className="w-full min-h-[calc(100vh-5rem)] bg-[#FFF8F4] py-8 sm:py-10 px-4 sm:px-6 lg:px-10 pb-16">
        <div key="tab-history" className="max-w-5xl w-full mx-auto flex flex-col gap-6 client-tab-panel">
          {/* Top Breadcrumb + Segmented Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-semibold text-[#71594D]">
              <Link href="/home" className="hover:text-[#4C0816] transition-colors">
                {t.header.navHome}
              </Link>
              <Icon name="chevron_right" className="text-[14px] text-[#71594D]" />
              <span className="text-[#71594D]">{t.header.navTrack}</span>
              <Icon name="chevron_right" className="text-[14px] text-[#71594D]" />
              <span className="text-[#4C0816] font-bold">
                {locale === "vi" ? "Lịch sử đơn hàng" : "Order History"}
              </span>
            </nav>
            {renderTabSwitcher()}
          </div>

          {/* Editorial Header Card */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#7A3E2D]/20 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#71594D]">
                <Icon name="history" className="text-[16px] text-[#4C0816]" />
                <span>{locale === "vi" ? "Lưu trữ đơn bánh" : "Atelier Order Archive"}</span>
              </div>
              <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#4C0816] tracking-tight">
                {t.orders.pageTitle}
              </h1>
              <p className="text-xs sm:text-sm text-[#544243] max-w-2xl">
                {user?.email ? (
                  locale === "vi" ? (
                    <>
                      Đã đồng bộ với tài khoản của bạn (<strong className="text-[#1D1B19]">{user.email}</strong>) và các đơn vừa đặt trên trình duyệt này. Nhấn vào đơn bất kỳ để xem tiến độ làm bánh.
                    </>
                  ) : (
                    <>
                      Automatically synced with your signed-in account (
                      <strong className="text-[#1D1B19]">{user.email}</strong>) and recent orders placed on this browser. Click any order to view live baking &amp; delivery updates.
                    </>
                  )
                ) : locale === "vi" ? (
                  <>
                    Hiển thị các đơn đã đặt trên thiết bị này. Nhập số điện thoại 10 chữ số hoặc{" "}
                    <Link href="/signin" className="font-bold text-[#4C0816] hover:underline">
                      đăng nhập
                    </Link>{" "}
                    để xem toàn bộ lịch sử đơn bánh của bạn.
                  </>
                ) : (
                  <>
                    Showing orders placed on this device. Enter your 10-digit phone number or{" "}
                    <Link href="/signin" className="font-bold text-[#4C0816] hover:underline">
                      sign in
                    </Link>{" "}
                    to retrieve your full Atelier order archive across devices.
                  </>
                )}
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {activeOrder && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("tracker");
                    router.replace("/track", { scroll: false });
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] text-xs font-bold transition-colors cursor-pointer"
                >
                  <Icon name="arrow_back" className="text-[16px]" />
                  <span>
                    {locale === "vi" ? `Quay lại #${activeOrder.code.replace("#", "")}` : `Back to #${activeOrder.code.replace("#", "")}`}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => fetchOrderHistory()}
                disabled={isLoadingHistory}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full border border-[#7A3E2D]/25 bg-white hover:bg-[#FFF8F4] text-[#4C0816] text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
              >
                <Icon
                  name={isLoadingHistory ? "progress_activity" : "refresh"}
                  className={`text-[16px] ${isLoadingHistory ? "animate-spin" : ""}`}
                />
                <span>{locale === "vi" ? "Làm mới" : "Refresh"}</span>
              </button>
            </div>
          </div>

          {/* Controls: Filter Pills, Search & Optional Guest Phone Sync */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#7A3E2D]/15 shadow-xs flex flex-col gap-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              {/* Filter Pills */}
              <div className="flex items-center gap-2 flex-wrap">
                {(
                  [
                    { key: "ALL", label: locale === "vi" ? "Tất cả đơn" : "All Orders", count: historyCounts.all },
                    { key: "ACTIVE", label: locale === "vi" ? "Đang thực hiện" : "In Progress", count: historyCounts.active },
                    { key: "COMPLETED", label: locale === "vi" ? "Đã hoàn thành" : "Completed", count: historyCounts.completed },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setHistoryFilter(tab.key)}
                    className={`min-h-[38px] px-3.5 rounded-full text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                      historyFilter === tab.key
                        ? "bg-[#4C0816] text-white shadow-xs"
                        : "bg-[#F9F2EE] text-[#544243] hover:text-[#4C0816]"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                        historyFilter === tab.key
                          ? "bg-white/20 text-white"
                          : "bg-white text-[#4C0816]"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>

              {/* Search by order code or cake title */}
              <div className="relative w-full md:w-72">
                <Icon
                  name="search"
                  className="text-[18px] text-[#71594D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  type="text"
                  value={historySearchQuery}
                  onChange={(e) => setHistorySearchQuery(e.target.value)}
                  placeholder={locale === "vi" ? "Tìm theo mã đơn hoặc tên bánh..." : "Filter by code or cake name..."}
                  className="w-full h-10 pl-10 pr-4 rounded-full bg-[#FFF8F4] border border-[#7A3E2D]/20 text-xs font-medium text-[#1D1B19] placeholder-[#71594D]/70 focus:outline-none focus:border-[#4C0816]"
                />
              </div>
            </div>

            {/* Guest / Multi-device Phone Lookup Row */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                fetchOrderHistory(historyPhoneInput);
              }}
              className="pt-3 border-t border-[#7A3E2D]/10 flex flex-col sm:flex-row sm:items-center gap-2.5"
            >
              <label className="text-xs font-semibold text-[#71594D] shrink-0 flex items-center gap-1.5">
                <Icon name="phone_iphone" className="text-[16px] text-[#4C0816]" />
                <span>
                  {locale === "vi"
                    ? "Tìm đơn theo số điện thoại (10 số):"
                    : "Load orders by 10-digit phone:"}
                </span>
              </label>
              <div className="flex flex-1 items-center gap-2 max-w-md">
                <input
                  type="tel"
                  maxLength={10}
                  value={historyPhoneInput}
                  onChange={(e) => setHistoryPhoneInput(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  placeholder={locale === "vi" ? "vd: 0774568612" : "e.g. 0774568612"}
                  className="flex-1 h-10 px-3.5 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/25 text-xs font-semibold tracking-wider text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                />
                <button
                  type="submit"
                  disabled={isLoadingHistory || historyPhoneInput.replace(/\D/g, "").length !== 10}
                  className="min-h-[40px] px-4 rounded-xl bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shrink-0"
                >
                  {locale === "vi" ? "Tải lịch sử" : "Load History"}
                </button>
              </div>
            </form>
          </div>

          {/* Error Notice */}
          {historyError && (
            <div className="p-4 rounded-2xl bg-white border border-[#BA1A1A]/30 text-[#BA1A1A] text-xs font-semibold flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Icon name="error" className="text-[18px] shrink-0" />
                <span>{historyError}</span>
              </div>
              <button
                type="button"
                onClick={() => fetchOrderHistory()}
                className="px-3 py-1.5 rounded-full bg-[#FEE2E2] text-[#991B1B] font-bold cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {/* History List / Skeleton / Empty State */}
          {isLoadingHistory && historyOrders.length === 0 ? (
            <div className="space-y-4">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-2xl p-5 border border-[#7A3E2D]/15 animate-pulse flex flex-col sm:flex-row gap-4"
                >
                  <div className="w-20 h-20 rounded-xl bg-[#F3EDE9] shrink-0" />
                  <div className="flex-1 space-y-2.5">
                    <div className="h-4 w-48 bg-[#F3EDE9] rounded" />
                    <div className="h-5 w-72 bg-[#F3EDE9] rounded" />
                    <div className="h-3 w-56 bg-[#F3EDE9] rounded" />
                  </div>
                  <div className="w-32 h-11 rounded-full bg-[#F3EDE9] self-end sm:self-center shrink-0" />
                </div>
              ))}
            </div>
          ) : filteredHistoryOrders.length > 0 ? (
            <div key={historyFilter} className="space-y-4 client-tab-panel">
              {filteredHistoryOrders.map((item, idx) => {
                const statusUi = getStatusAppearance(
                  item.order_status,
                  item.is_completed,
                  item.is_cancelled
                );
                const flowLabel =
                  item.order_flow_type === "READY_TO_EAT_ONLY"
                    ? locale === "vi"
                      ? "Bánh có sẵn"
                      : "Quick Showcase"
                    : item.order_flow_type === "MIXED_CONSOLIDATED"
                    ? locale === "vi"
                      ? "Đơn kết hợp"
                      : "Mixed Order"
                    : locale === "vi"
                    ? "Bánh thiết kế riêng"
                    : "Bespoke Atelier";
                const progressPct = Math.min(
                  100,
                  Math.max(12, Math.round((item.current_step / Math.max(1, item.total_steps)) * 100))
                );
                const cleanCode = item.order_code.replace(/^#/, "");

                return (
                  <article
                    key={item.order_id}
                    style={{ animationDelay: `${Math.min(idx, 6) * 45}ms` }}
                    className="bg-white rounded-2xl p-5 sm:p-6 border border-[#7A3E2D]/20 hover:border-[#4C0816]/40 shadow-xs hover:shadow-md transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-5 client-card-stagger"
                  >
                    <div className="flex items-start gap-4 min-w-0 flex-1">
                      <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden bg-[#F3EDE9] border border-[#7A3E2D]/15 shrink-0">
                        <ResilientQaImage
                          src={item.primary_item_image || "https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?w=400&auto=format&fit=crop&q=80"}
                          alt={item.primary_item_name}
                          fallbackType="cake"
                          className="w-full h-full object-cover"
                        />
                        {item.total_units > 1 && (
                          <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-[#280006]/85 text-white text-[10px] font-bold tabular-nums">
                            {item.total_units} pcs
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-2">
                        {/* Badges row */}
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="inline-flex items-center gap-1 bg-[#F9F2EE] px-2.5 py-0.5 rounded-md text-[#4C0816] font-mono text-xs font-bold">
                            #{cleanCode}
                            <button
                              type="button"
                              onClick={() => handleCopyHistoryCode(cleanCode)}
                              className="text-[#71594D] hover:text-[#4C0816] cursor-pointer"
                              title="Copy order code"
                            >
                              <Icon
                                name={copiedHistoryCode === cleanCode ? "check" : "content_copy"}
                                className="text-[13px]"
                              />
                            </button>
                          </span>

                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${statusUi.badgeClass}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${statusUi.dotClass}`} />
                            <span>{statusUi.label}</span>
                          </span>

                          <span className="px-2 py-0.5 rounded-full bg-[#FFF8F4] border border-[#7A3E2D]/15 text-[11px] font-semibold text-[#71594D]">
                            {flowLabel}
                          </span>
                        </div>

                        {/* Item title */}
                        <div>
                          <h2 className="font-headline font-bold text-base sm:text-lg text-[#1D1B19] leading-snug">
                            {item.primary_item_name}
                            {item.total_items_count > 1 && (
                              <span className="text-xs font-sans font-semibold text-[#71594D] ml-2">
                                +{item.total_items_count - 1} more item
                                {item.total_items_count - 1 > 1 ? "s" : ""}
                              </span>
                            )}
                          </h2>
                          {item.items_preview && item.items_preview.length > 1 && (
                            <p className="text-xs text-[#544243] truncate mt-0.5">
                              {item.items_preview
                                .map((it) => `${it.quantity}x ${it.cake_name}`)
                                .join(" • ")}
                            </p>
                          )}
                        </div>

                        {/* Meta row */}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#71594D]">
                          <span className="inline-flex items-center gap-1">
                            <Icon name="calendar_today" className="text-[14px]" />
                            <span>{locale === "vi" ? "Đặt lúc" : "Placed"} {formatDateTimeDisplay(item.created_at)}</span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Icon
                              name={item.fulfillment_type === "DELIVERY" ? "local_shipping" : "storefront"}
                              className="text-[14px]"
                            />
                            <span>
                              {item.fulfillment_type === "DELIVERY"
                                ? locale === "vi"
                                  ? "Giao tận nơi"
                                  : "Doorstep Delivery"
                                : locale === "vi"
                                ? "Nhận tại tiệm"
                                : "Counter Pickup"}
                            </span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Icon name="schedule" className="text-[14px]" />
                            <span>
                              {locale === "vi" ? "Hẹn nhận:" : "Handover:"} {formatDateTimeDisplay(item.due_time)}
                            </span>
                          </span>
                        </div>

                        {/* Progress Bar */}
                        {!item.is_cancelled && (
                          <div className="pt-1 max-w-md space-y-1">
                            <div className="flex items-center justify-between text-[11px] font-semibold text-[#544243]">
                              <span className="truncate pr-2">{item.status_text}</span>
                              <span className="tabular-nums text-[#4C0816] shrink-0">
                                {locale === "vi" ? "Bước" : "Step"} {item.current_step}/{item.total_steps}
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-[#F3EDE9] overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  item.is_completed ? "bg-[#2D6A4F]" : "bg-[#4C0816]"
                                }`}
                                style={{ width: `${progressPct}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right Price & Track Live CTA */}
                    <div className="flex sm:flex-row lg:flex-col items-center lg:items-end justify-between gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-[#7A3E2D]/10 shrink-0">
                      <div className="text-left lg:text-right">
                        <p className="font-headline font-bold text-lg text-[#4C0816] tabular-nums">
                          {Number(item.grand_total || 0).toLocaleString("vi-VN")} VND
                        </p>
                        <p className="text-[11px] font-semibold text-[#71594D]">
                          {item.pay_method === "CASH"
                            ? t.checkout.codOption
                            : t.checkout.vietqrOption}{" "}
                          •{" "}
                          <span
                            className={
                              item.pay_status === "PAID" ? "text-[#2D6A4F] font-bold" : "text-[#B45309]"
                            }
                          >
                            {item.pay_status === "PAID"
                              ? locale === "vi"
                                ? "Đã thanh toán"
                                : "Settled"
                              : locale === "vi"
                              ? "Chờ thanh toán"
                              : "Pending"}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          data-testid="history-reorder-btn"
                          onClick={() => handleReorderHistoryItem(item)}
                          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-full border border-[#4C0816] bg-white hover:bg-[#FFF8F4] text-[#4C0816] text-xs font-bold shadow-xs transition-all cursor-pointer"
                        >
                          <Icon name="replay" className="text-[15px]" />
                          <span>{locale === "vi" ? "Đặt lại" : "Reorder"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenOrderFromHistory(item)}
                          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
                        >
                          <span>{t.orders.viewDetailsBtn}</span>
                          <Icon name="arrow_forward" className="text-[16px]" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="bg-white rounded-3xl p-8 sm:p-12 border border-[#7A3E2D]/20 text-center space-y-4">
              <div className="mx-auto w-14 h-14 rounded-full bg-[#F3EDE9] flex items-center justify-center text-[#4C0816]">
                <Icon name="receipt_long" className="text-[26px]" />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h2 className="font-headline text-xl font-bold text-[#4C0816]">
                  {hasFetchedHistory && historyOrders.length > 0
                    ? locale === "vi"
                      ? "Không tìm thấy đơn phù hợp"
                      : "No Matching Orders"
                    : t.orders.emptyMsg}
                </h2>
                <p className="text-xs sm:text-sm text-[#544243] leading-relaxed">
                  {hasFetchedHistory && historyOrders.length > 0
                    ? locale === "vi"
                      ? "Thử đổi bộ lọc hoặc xóa từ khóa tìm kiếm."
                      : "Try switching filters or clearing your search query."
                    : locale === "vi"
                    ? "Nhập số điện thoại 10 chữ số ở trên, đăng nhập tài khoản, hoặc xem thực đơn bánh để đặt đơn mới."
                    : "Enter the 10-digit phone number used at checkout above, sign in to your account, or explore our Atelier menu to place an order."}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link
                  href="/menu"
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold transition-colors"
                >
                  <Icon name="bakery_dining" className="text-[16px]" />
                  <span>{t.cart.browseMenuBtn}</span>
                </Link>
                {!user && (
                  <Link
                    href="/signin"
                    className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-full border border-[#7A3E2D]/30 bg-white hover:bg-[#FFF8F4] text-[#4C0816] text-xs font-bold transition-colors"
                  >
                    <Icon name="person" className="text-[16px]" />
                    <span>
                      {locale === "vi" ? "Đăng nhập để đồng bộ đơn" : "Sign In for Account Sync"}
                    </span>
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    );
  }

  if (!activeOrder) {
    return (
      <main className="w-full min-h-[calc(100vh-5rem)] bg-[#FFF8F4] flex flex-col justify-between py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
        <div key="tab-tracker-landing" className="max-w-4xl w-full mx-auto flex flex-col gap-6 client-tab-panel">
          {/* Breadcrumb & Tab Switcher */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-semibold text-[#71594D]">
              <Link href="/home" className="hover:text-[#4C0816] transition-colors">
                {t.header.navHome}
              </Link>
              <Icon name="chevron_right" className="text-[14px] text-[#71594D]" />
              <span className="text-[#4C0816] font-bold">{t.header.navTrack}</span>
            </nav>
            <div className="flex items-center gap-3 flex-wrap justify-center">
              {renderTabSwitcher()}
            </div>
          </div>

          <div
            className={
              historyOrders.length > 0
                ? "w-full max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start my-auto"
                : "w-full max-w-lg mx-auto my-auto"
            }
          >
            {/* Track Your Cake Order Card */}
            <div className={historyOrders.length > 0 ? "lg:col-span-6" : "w-full"}>
              <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_16px_40px_-6px_rgba(76,8,22,0.08)] border border-[#7A3E2D]/20 relative z-10 space-y-5">
                {/* Header */}
                <div className="flex flex-col items-center text-center gap-3">
                  <div className="w-14 h-14 rounded-full bg-[#F3EDE9] flex items-center justify-center relative shadow-inner">
                    <Icon name="cake" className="text-[#4C0816] text-[26px]" />
                    <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#FDDCCC] flex items-center justify-center shadow-xs">
                      <Icon name="search" className="text-[#4C0816] text-[14px] font-bold" />
                    </div>
                  </div>
                  <div>
                    <p className="text-[11px] tracking-widest text-[#71594D] font-bold uppercase mb-1">
                      {locale === "vi" ? "Tra cứu nhanh tại tiệm" : "Haute Pâtisserie Concierge"}
                    </p>
                    <h1 className="font-headline text-2xl sm:text-[26px] leading-tight text-[#4C0816] font-bold">
                      {t.track.pageTitle}
                    </h1>
                  </div>
                </div>

                {/* Lookup Form */}
                <form onSubmit={handleLookup} className="flex flex-col text-left space-y-3.5">
                  <div>
                    <label className="text-xs font-bold tracking-wider text-[#71594D] block mb-1.5 uppercase">
                      {t.track.orderCodeLabel} *
                    </label>
                    <input
                      type="text"
                      required
                      autoComplete="off"
                      spellCheck="false"
                      value={orderCodeInput}
                      onChange={(e) => setOrderCodeInput(e.target.value.toUpperCase())}
                      placeholder={locale === "vi" ? "vd: CAKE-20261104-0F5A" : "e.g. CAKE-20261104-0F5A"}
                      className="w-full h-[50px] px-4 rounded-xl bg-white border-2 border-[#7A3E2D]/25 text-base font-bold tracking-widest text-[#1D1B19] placeholder-[#544243]/50 focus:outline-none focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] transition-all uppercase shadow-inner"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-bold tracking-wider text-[#71594D] uppercase">
                        {t.track.phoneLabel} *
                      </label>
                      <span className="text-[10px] font-bold text-[#71594D]/70 bg-[#F3EDE9] px-2 py-0.5 rounded-full">
                        {phoneInput.replace(/\D/g, "").length}/10 {locale === "vi" ? "số" : "digits"}
                      </span>
                    </div>
                    <input
                      type="tel"
                      required
                      autoComplete="tel"
                      maxLength={10}
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, "").slice(0, 10))}
                      placeholder={locale === "vi" ? "vd: 0774568612" : "e.g. 0774568612"}
                      className="w-full h-[48px] px-4 rounded-xl bg-white border-2 border-[#7A3E2D]/25 text-sm font-semibold text-[#1D1B19] placeholder-[#544243]/50 focus:outline-none focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] transition-all shadow-inner tracking-widest"
                    />
                    <span className="text-[11px] text-[#544243] mt-1.5 block">
                      {locale === "vi"
                        ? "Tìm mã đơn trong email xác nhận hoặc nội dung chuyển khoản VietQR."
                        : "Find this code in your order confirmation email or VietQR transfer memo."}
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
                    className="w-full h-[48px] rounded-full bg-[#4C0816] hover:bg-[#280006] text-white font-bold text-sm tracking-wide shadow-md active:translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75"
                  >
                    {isSearching ? (
                      <>
                        <Icon name="progress_activity" className="text-[18px] animate-spin" />
                        <span>{locale === "vi" ? "Đang tìm đơn bánh..." : "Retrieving Pâtisserie Ticket..."}</span>
                      </>
                    ) : (
                      <>
                        <span>{t.track.lookupBtn}</span>
                        <Icon name="arrow_forward" className="text-[18px]" />
                      </>
                    )}
                  </button>
                </form>

                {/* Footer Guidance */}
                <div className="w-full h-px bg-[#7A3E2D]/15" />
                <div className="flex flex-col gap-2 text-center text-xs text-[#544243]">
                  <p className="leading-relaxed">
                    {locale === "vi" ? (
                      <>
                        Không tìm thấy mã đơn? Kiểm tra hộp thư đến mục{" "}
                        <strong className="text-[#1D1B19]">“CustomCakeAI Confirmation”</strong> hoặc gọi{" "}
                        <a href="tel:0774568612" className="text-[#4C0816] font-bold hover:underline">
                          0774568612
                        </a>
                        .
                      </>
                    ) : (
                      <>
                        Can&apos;t find your order code? Check email inbox for{" "}
                        <strong className="text-[#1D1B19]">“CustomCakeAI Confirmation”</strong> or call{" "}
                        <a href="tel:0774568612" className="text-[#4C0816] font-bold hover:underline">
                          0774568612
                        </a>
                        .
                      </>
                    )}
                  </p>
                  {!user && (
                    <Link
                      href="/signin"
                      className="inline-flex items-center justify-center gap-1 font-bold text-[#4C0816] hover:underline group"
                    >
                      <span>
                        {locale === "vi"
                          ? "Đã có tài khoản? Đăng nhập để xem toàn bộ lịch sử đơn"
                          : "Have an account? Sign In to view full order history"}
                      </span>
                      <Icon name="arrow_forward" className="text-[14px] group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  )}
                </div>
              </div>
            </div>

            {/* Side-by-Side Recent Orders Panel (when available) */}
            {historyOrders.length > 0 && (
              <div className="lg:col-span-6">
                <div className="bg-white rounded-3xl p-6 sm:p-7 border border-[#7A3E2D]/20 shadow-[0_16px_40px_-6px_rgba(76,8,22,0.06)] space-y-4">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#7A3E2D]/15">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-full bg-[#F3EDE9] flex items-center justify-center text-[#4C0816]">
                        <Icon name="history" className="text-[18px]" />
                      </div>
                      <div>
                        <h2 className="text-sm font-bold text-[#4C0816]">
                          {locale === "vi" ? "Đơn hàng gần đây" : "Your Recent Orders"}
                        </h2>
                        <p className="text-[11px] text-[#71594D]">
                          {locale === "vi"
                            ? "Nhấn vào đơn bất kỳ để xem tiến độ ngay"
                            : "Select any order to open live tracking"}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab("history");
                        router.replace("/track?tab=history", { scroll: false });
                      }}
                      className="text-xs font-bold text-[#4C0816] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      {t.common.viewAll} ({historyOrders.length}) →
                    </button>
                  </div>

                  <div className="flex flex-col gap-3">
                    {historyOrders.slice(0, 5).map((item) => {
                      const statusUi = getStatusAppearance(
                        item.order_status,
                        item.is_completed,
                        item.is_cancelled
                      );
                      return (
                        <button
                          key={item.order_id}
                          type="button"
                          onClick={() => handleOpenOrderFromHistory(item)}
                          className="group w-full text-left p-4 rounded-2xl bg-[#FFF8F4] hover:bg-[#F3EDE9] border border-[#7A3E2D]/15 hover:border-[#4C0816]/40 transition-all flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center flex-wrap gap-2">
                              <span className="font-mono text-xs font-bold text-[#4C0816]">
                                #{item.order_code.replace(/^#/, "")}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${statusUi.badgeClass}`}
                              >
                                {statusUi.label}
                              </span>
                            </div>
                            <p className="text-sm font-semibold text-[#1D1B19] truncate mt-1.5">
                              {item.primary_item_name}
                            </p>
                          </div>
                          <div className="w-8 h-8 rounded-full bg-white border border-[#7A3E2D]/15 group-hover:bg-[#4C0816] group-hover:text-white text-[#4C0816] flex items-center justify-center shrink-0 transition-colors">
                            <Icon name="arrow_forward" className="text-[16px]" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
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
      <div key={activeOrder.code} className="max-w-7xl mx-auto flex flex-col gap-6 client-tab-panel">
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
              <span>{locale === "vi" ? "Tra cứu đơn khác" : "Track Another Order"}</span>
            </button>
            <nav className="flex items-center gap-2 text-xs font-semibold text-[#71594D]">
              <Link href="/home" className="hover:text-[#4C0816] transition-colors">
                {t.header.navHome}
              </Link>
              <span className="text-[#7A3E2D]/40">/</span>
              <span className="text-[#71594D]">{t.header.navTrack}</span>
              <span className="text-[#7A3E2D]/40">/</span>
              <span className="text-[#4C0816] font-bold">
                {locale === "vi" ? "Đơn" : "Order"} #{activeOrder.code.replace("#", "")}
              </span>
            </nav>
          </div>
          <div className="flex items-center gap-3 flex-wrap self-start sm:self-auto">
            {renderTabSwitcher()}
            <div className="hidden lg:inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#D8F3DC] text-[#2D6A4F] shadow-xs text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-[#2D6A4F] animate-pulse"></span>
              <span>{locale === "vi" ? "Cập nhật trực tiếp" : "Live Order Updates"}</span>
            </div>
          </div>
        </div>

        {/* Hero Status Header per Stitch GD-20 */}
        <div className="w-full bg-white rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-sm border border-[#7A3E2D]/20">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-xs font-bold uppercase tracking-widest text-[#71594D]">
                {locale === "vi" ? "Theo dõi đơn bánh" : "Atelier Tracking"}
              </span>
              <span className="text-[#7A3E2D]/40">•</span>
              <div className="inline-flex items-center gap-1.5 bg-[#F9F2EE] px-2.5 py-0.5 rounded-md text-[#4C0816] font-mono text-xs font-bold">
                <span>#{activeOrder.code.replace("#", "")}</span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="hover:text-[#4C0816] text-[#71594D] transition-colors cursor-pointer"
                  title={locale === "vi" ? "Sao chép mã đơn" : "Copy Order ID"}
                >
                  <Icon name={copied ? "check" : "content_copy"} className="text-[14px]" />
                </button>
              </div>
              {copied && (
                <span className="text-[11px] font-bold text-[#2D6A4F]">
                  {locale === "vi" ? "Đã sao chép!" : "Copied!"}
                </span>
              )}

              {/* Order Flow Badge */}
              {isReadyToEat && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#E0F2F1] text-[#00695C] text-xs font-bold border border-[#00695C]/30 flex items-center gap-1.5">
                  <Icon name="bolt" className="text-[14px]" />
                  <span>
                    {locale === "vi"
                      ? "Bánh có sẵn tại tủ (3 bước nhanh)"
                      : "Quick Chill Showcase (3-Step Express)"}
                  </span>
                </span>
              )}
              {activeOrder.orderFlowType === "MIXED_CONSOLIDATED" && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#FFF8E1] text-[#B78103] text-xs font-bold border border-[#FFE082] flex items-center gap-1.5">
                  <Icon name="local_shipping" className="text-[14px]" />
                  <span>
                    {locale === "vi"
                      ? "Đơn gộp (Bánh đặt riêng + Bánh có sẵn)"
                      : "Consolidated Order (Bespoke Cake + Showcase Treats)"}
                  </span>
                </span>
              )}
              {(!activeOrder.orderFlowType || activeOrder.orderFlowType === "BESPOKE_PREORDER") && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#F3EDE9] text-[#4C0816] text-xs font-bold border border-[#4C0816]/20 flex items-center gap-1.5">
                  <Icon name="palette" className="text-[14px]" />
                  <span>
                    {locale === "vi"
                      ? "Bánh thiết kế riêng (5 bước)"
                      : "Bespoke Artisan (5-Step Craftsmanship)"}
                  </span>
                </span>
              )}
            </div>
            <h1 className="font-headline text-2xl sm:text-3xl lg:text-4xl font-bold text-[#4C0816] tracking-tight">
              {t.track.statusHeading}
            </h1>
            <p className="text-xs sm:text-sm text-[#71594D]">
              {isReadyToEat
                ? locale === "vi"
                  ? "Đóng hộp nhanh từ tủ bánh và giao ngay đến bạn."
                  : "Streamlined boutique showcase packaging and direct courier fulfillment."
                : locale === "vi"
                ? "Theo dõi từng bước làm bánh thủ công tại tiệm Đà Nẵng."
                : "Real-time handcrafted journey orchestrated by Da Nang Master Pâtissiers."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#4C0816] text-white shadow-sm ring-2 ring-[#4C0816]/20">
              <Icon name={getStageIcon(activeOrder.currentStep, "current", isReadyToEat)} className="text-[18px] text-[#FFDEA4] animate-pulse" />
              <span className="text-xs font-bold whitespace-nowrap">
                {locale === "vi" ? "Bước" : "Stage"} {activeOrder.currentStep} / {totalSteps}: {activeOrder.statusText}
              </span>
            </div>
            {activeOrder.currentStep >= 2 ? (
              <div className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#D8F3DC] text-[#2D6A4F] shadow-sm text-xs font-bold whitespace-nowrap">
                <Icon name="check_circle" className="text-[18px]" />
                <span>
                  {locale === "vi" ? "Đã thanh toán" : "Paid"} (VietQR {activeOrder.total.toLocaleString("vi-VN")} VND)
                </span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#FFF3E0] text-[#E65100] border border-[#E65100]/30 shadow-sm text-xs font-bold whitespace-nowrap">
                <Icon name="schedule" className="text-[18px]" />
                <span>
                  {locale === "vi" ? "Chờ thanh toán" : "Awaiting Payment"} ({activeOrder.total.toLocaleString("vi-VN")} VND)
                </span>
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
                    <span className="text-[11px] font-bold text-[#71594D]">Showcase Items Reserved:</span>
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
              <Icon name="storefront" className="text-[16px]" />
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
                    {locale === "vi" ? "Cập nhật từ bếp bánh" : "Live Bakery Feed"}
                  </span>
                  <h2 className="font-headline text-xl sm:text-2xl font-bold text-[#4C0816]">
                    {locale === "vi" ? "Các bước hoàn thiện bánh" : "Atelier Milestones"}
                  </h2>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={handleManualRefresh}
                    disabled={isRefreshing}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] text-xs font-bold shadow-xs transition-all cursor-pointer disabled:opacity-60 active:scale-95"
                    title={locale === "vi" ? "Kiểm tra trạng thái mới nhất" : "Click to check for live status updates from bakery hearth and decor stations"}
                  >
                    <Icon name="sync" className={`text-[14px] ${isRefreshing ? "animate-spin text-[#E65100]" : ""}`} />
                    <span>
                      {isRefreshing
                        ? locale === "vi"
                          ? "Đang kiểm tra..."
                          : "Checking..."
                        : locale === "vi"
                        ? "Làm mới"
                        : "Refresh Live"}
                    </span>
                  </button>
                  <span className="px-3 py-1.5 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-xs font-semibold flex items-center gap-1.5 shadow-xs">
                    <span className="w-2 h-2 rounded-full bg-[#2D6A4F] animate-ping"></span>
                    <span>{locale === "vi" ? "Đang cập nhật" : "Live Bakery Feed"}</span>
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
                              ✓ {locale === "vi" ? "Hoàn tất" : "Done"} • {stage.time}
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
                              🔥 {locale === "vi" ? "Đang thực hiện" : "In Progress Right Now"}
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm text-[#FFDADB] leading-relaxed relative z-10">
                            {stage.subtitle}
                          </p>
                          <div className="mt-4 pt-3.5 border-t border-white/15 flex flex-wrap items-center justify-between gap-3 text-xs text-[#FFB2B7] relative z-10">
                            <span className="flex items-center gap-1.5 font-semibold">
                              <Icon name={getStageBadgeIcon(stage.step, isReadyToEat)} className="text-[16px] text-[#FFDEA4]" />
                              <span>
                                {stage.detailBadge ||
                                  (isReadyToEat
                                    ? locale === "vi"
                                      ? "Đóng hộp từ tủ bánh"
                                      : "Showcase Packaging"
                                    : locale === "vi"
                                    ? "Thợ bánh đang thực hiện"
                                    : "Artisan Craftsmanship In Progress")}
                              </span>
                            </span>
                            <span className="font-bold text-white bg-white/10 px-2.5 py-1 rounded-md">
                              {locale === "vi" ? "Bước tiếp theo:" : "Next Step:"} {stage.time}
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
                            {stage.step === totalSteps
                              ? locale === "vi"
                                ? "Bước cuối"
                                : "Final Step"
                              : locale === "vi"
                              ? "Bước tiếp theo"
                              : "Upcoming Step"}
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
            {!isReadyToEat &&
              activeOrder.qaPhotos &&
              (activeOrder.qaPhotos.finishedCakeUrl || activeOrder.qaPhotos.packagedBoxUrl) && (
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
                  {activeOrder.qaPhotos.finishedCakeUrl && (
                    <div className="space-y-2 flex flex-col">
                      <span className="text-xs font-bold text-[#280006] flex items-center gap-1.5">
                        <Icon name="cake" className="text-[16px] text-[#7A3E2D]" />
                        <span>Photo 1: Finished Cake Photo</span>
                      </span>
                      <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden border border-[#7A3E2D]/20 shadow-inner group relative bg-[#F9F2EE] flex items-center justify-center">
                        <RealQaPhotoImage
                          src={activeOrder.qaPhotos.finishedCakeUrl}
                          alt="Finished artisan cake"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 block"
                        />
                      </div>
                    </div>
                  )}

                  {/* Photo 2: Packaged Box */}
                  {activeOrder.qaPhotos.packagedBoxUrl && (
                    <div className="space-y-2 flex flex-col">
                      <span className="text-xs font-bold text-[#280006] flex items-center gap-1.5">
                        <Icon name="inventory_2" className="text-[16px] text-[#7A3E2D]" />
                        <span>Photo 2: Packaged in Ribbon Box</span>
                      </span>
                      <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden border border-[#7A3E2D]/20 shadow-inner group relative bg-[#F9F2EE] flex items-center justify-center">
                        <RealQaPhotoImage
                          src={activeOrder.qaPhotos.packagedBoxUrl}
                          alt="Packaged cake in ribbon presentation box"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 block"
                        />
                      </div>
                    </div>
                  )}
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
                      {locale === "vi" ? "Chi tiết đơn hàng" : "Bespoke Dossier"}
                    </span>
                    <span className="font-headline font-bold text-lg text-[#4C0816]">
                      {locale === "vi" ? "Đơn" : "Order"} #{activeOrder.code.replace("#", "")}
                    </span>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-md bg-[#D8F3DC] text-[#2D6A4F] text-xs font-bold">
                  {locale === "vi" ? "Đã xác nhận" : "Verified"}
                </span>
              </div>

              {/* Recipient & Delivery Destination */}
              <div className="flex flex-col gap-3 p-4 rounded-xl bg-[#F9F2EE] border border-[#7A3E2D]/15">
                <div className="flex items-start gap-3">
                  <Icon name="location_on" className="text-[20px] text-[#7A3E2D] mt-0.5 shrink-0" />
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#71594D]">
                      {t.checkout.deliveryAddressLabel}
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
                  <span className="text-[#71594D] font-medium">
                    {locale === "vi" ? "Khung giờ hẹn:" : "Scheduled Window:"}
                  </span>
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
                  <span>
                    {isResendingEmail
                      ? locale === "vi"
                        ? "Đang gửi hóa đơn qua Gmail..."
                        : "Sending Invoice to Gmail..."
                      : locale === "vi"
                      ? "Gửi hóa đơn về Gmail"
                      : "Send Official Invoice to Gmail"}
                  </span>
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
                                <Icon name="storefront" className="text-[12px]" />
                                Ready-to-Eat Showcase Item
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
                  {locale === "vi" ? "Thông số bánh đặt" : "Custom Cake Specifications"}
                </span>
                <ul className="flex flex-col divide-y divide-[#7A3E2D]/10 text-xs">
                  <li className="py-2.5 flex items-center justify-between">
                    <span className="text-[#544243] flex items-center gap-2">
                      <Icon name="cake" className="text-[18px] text-[#7A3E2D]" />{" "}
                      {locale === "vi" ? "Cốt bánh" : "Base Flavor"}
                    </span>
                    <span className="font-bold text-[#1D1B19] text-right">{activeOrder.flavor}</span>
                  </li>
                  {activeOrder.colorPalette && (
                    <li className="py-2.5 flex items-center justify-between">
                      <span className="text-[#544243] flex items-center gap-2">
                        <Icon name="format_color_fill" className="text-[18px] text-[#7A3E2D]" />{" "}
                        {locale === "vi" ? "Tông màu" : "Color Palette"}
                      </span>
                      <span className="font-bold text-[#1D1B19] text-right">{activeOrder.colorPalette}</span>
                    </li>
                  )}
                  {activeOrder.decoration && (
                    <li className="py-2.5 flex items-center justify-between">
                      <span className="text-[#544243] flex items-center gap-2">
                        <Icon name="star" className="text-[18px] text-[#7A3E2D]" />{" "}
                        {locale === "vi" ? "Trang trí" : "Decoration"}
                      </span>
                      <span className="font-bold text-[#1D1B19] text-right max-w-[200px] truncate">{activeOrder.decoration}</span>
                    </li>
                  )}
                  <li className="py-2.5 flex items-center justify-between">
                    <span className="text-[#544243] flex items-center gap-2">
                      <Icon name="payments" className="text-[18px] text-[#7A3E2D]" />{" "}
                      {t.cart.subtotalLabel}
                    </span>
                    <span className="font-bold text-[#1D1B19]">{activeOrder.cakeSubtotal.toLocaleString("vi-VN")} VND</span>
                  </li>
                  <li className="py-2.5 flex items-center justify-between">
                    <span className="text-[#544243] flex items-center gap-2">
                      <Icon name="receipt" className="text-[18px] text-[#7A3E2D]" /> {locale === "vi" ? "Thuế GTGT (10% VAT)" : "10% Confectionery VAT"}
                    </span>
                    <span className="font-semibold text-[#2D6A4F] text-xs bg-[#D8F3DC] px-2.5 py-0.5 rounded-full border border-[#2D6A4F]/25">
                      {locale === "vi"
                        ? `Đã gồm (${(activeOrder.vat > 0 ? activeOrder.vat : Math.round(activeOrder.cakeSubtotal - activeOrder.cakeSubtotal / 1.1)).toLocaleString("vi-VN")} VND)`
                        : `Included (${(activeOrder.vat > 0 ? activeOrder.vat : Math.round(activeOrder.cakeSubtotal - activeOrder.cakeSubtotal / 1.1)).toLocaleString("vi-VN")} VND)`}
                    </span>
                  </li>
                  <li className="py-2.5 flex items-center justify-between">
                    <span className="text-[#544243] flex items-center gap-2">
                      <Icon name="local_shipping" className="text-[18px] text-[#7A3E2D]" />{" "}
                      {t.cart.shippingLabel}
                    </span>
                    <span className="font-bold text-[#1D1B19]">
                      {activeOrder.shippingFee === 0
                        ? t.common.free
                        : `+${activeOrder.shippingFee.toLocaleString("vi-VN")} VND`}
                    </span>
                  </li>
                  <li className="py-3 flex items-center justify-between border-t-2 border-[#7A3E2D]/20 text-sm">
                    <span className="font-bold text-[#4C0816]">{t.cart.totalLabel}</span>
                    <span className="font-bold text-[#4C0816] text-base">{activeOrder.total.toLocaleString("vi-VN")} VND</span>
                  </li>
                </ul>
              </div>

              {/* Concierge & Quick Actions */}
              <div className="pt-2 flex flex-col gap-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#71594D]">Atelier Concierge Hotline:</span>
                  <a href="tel:0774568612" className="font-bold text-[#4C0816] hover:underline font-mono">
                    0774568612
                  </a>
                </div>
                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <a
                    href="tel:0774568612"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 h-11 px-4 rounded-xl bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#1D1B19] text-xs font-bold transition-colors shadow-xs"
                  >
                    <Icon name="call" className="text-[16px]" />
                    <span>{locale === "vi" ? "Gọi tiệm bánh" : "Call Bakery Hotline"}</span>
                  </a>
                  <button
                    type="button"
                    data-testid="track-reorder-btn"
                    onClick={() => handleReorderTrackedOrder(activeOrder)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 h-11 px-4 rounded-xl bg-[#4C0816] text-white hover:bg-[#280006] text-xs font-bold transition-all shadow-xs cursor-pointer"
                  >
                    <Icon name="replay" className="text-[16px]" />
                    <span>{locale === "vi" ? "Đặt lại bánh này" : "Reorder This Cake"}</span>
                  </button>
                </div>
              </div>


            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
