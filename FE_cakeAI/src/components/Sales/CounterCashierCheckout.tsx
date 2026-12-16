"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { getStaffAuthHeaders } from "@/stores/staffAuthStore";
import { subscribeLiveSync } from "@/lib/liveSync";
import {
  MENU_CAKES,
  mapDbCategoryToMainCategory,
} from "@/components/Client/Menu/menuData";

type MenuCategoryTab =
  | "ALL"
  | "Birthday Cakes"
  | "Wedding Cakes"
  | "Anniversary Cakes"
  | "Snacks";

interface CounterProduct {
  key: string;
  itemType: "CAKE";
  cakeId: string;
  name: string;
  menuCategory: Exclude<MenuCategoryTab, "ALL">;
  categoryLabel: string;
  fulfillmentType: "READY_TO_EAT" | "PRE_ORDER";
  basePrice: number;
  dailyStock: number;
  image: string;
}

interface CartItem {
  lineKey: string;
  itemType: "CAKE";
  cakeId: string;
  name: string;
  unitPrice: number;
  qty: number;
  selectedSizeCm: number;
  letteringText: string;
  fulfillmentType: "READY_TO_EAT" | "PRE_ORDER";
  image?: string;
}

interface ActiveVietQRTicket {
  ticketCode: string;
  cleanMemo: string;
  cakeSubtotal: number;
  shippingFee: number;
  amount: number;
  vietqrUrl: string;
  qrDataUrl?: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  orderFlowType: string;
  fulfillmentType: "PICKUP" | "DELIVERY";
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  deliveryAddress: string;
  dueTime: string;
  hasPreOrder: boolean;
}

interface CompletedReceipt {
  receiptCode: string;
  timestamp: string;
  items: CartItem[];
  cakeSubtotal: number;
  shippingFee: number;
  subtotal: number;
  tenderMethod: "cash" | "vietqr";
  cashGiven: number;
  changeDue: number;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  fulfillmentType: "PICKUP" | "DELIVERY";
  deliveryAddress?: string;
  dueTime?: string;
  orderNote?: string;
  orderStatus: string;
  orderFlowType: string;
  hasPreOrder: boolean;
}

const FREE_SHIPPING_THRESHOLD = 500000;
const FREE_DELIVERY_RADIUS_KM = 2.0;
const MAX_DELIVERY_RADIUS_KM = 10.0;
const DELIVERY_FLAT_FEE = 15000;

function getDefaultDateTimeLocal(hoursAhead = 4): string {
  const dt = new Date(Date.now() + hoursAhead * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
}

function formatDueDisplay(isoOrLocal?: string): string {
  if (!isoOrLocal) return "";
  const dt = new Date(isoOrLocal);
  if (Number.isNaN(dt.getTime())) return isoOrLocal;
  return dt.toLocaleString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

const SIZE_TIERS = [
  { cm: 16, label: "Size 16cm (4–6 pax)", extraPrice: 0, badge: "Base Tier" },
  { cm: 20, label: "Size 20cm (8–10 pax)", extraPrice: 20000, badge: "+20,000 VND" },
  { cm: 24, label: "Size 24cm (12–15 pax)", extraPrice: 40000, badge: "+40,000 VND" },
];

const FALLBACK_IMG = "/images/cakes/vanilla_bean_fresh_cream.jpg";

export const CounterCashierCheckout: React.FC = () => {
  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";

  const [products, setProducts] = useState<CounterProduct[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<MenuCategoryTab>("ALL");
  const [fulfillmentFilter, setFulfillmentFilter] = useState<"ALL" | "READY_TO_EAT" | "PRE_ORDER">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [isTicketOpen, setIsTicketOpen] = useState<boolean>(false);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [tenderMethod, setTenderMethod] = useState<"cash" | "vietqr">("cash");
  const [cashGiven, setCashGiven] = useState<number>(0);
  const [cashManuallyEdited, setCashManuallyEdited] = useState<boolean>(false);
  const [customerName, setCustomerName] = useState<string>("Walk-in Guest");
  const [customerPhone, setCustomerPhone] = useState<string>("");
  const [customerEmail, setCustomerEmail] = useState<string>("");
  const [handoffMethod, setHandoffMethod] = useState<"PICKUP" | "DELIVERY">("PICKUP");
  const [deliveryAddress, setDeliveryAddress] = useState<string>("");
  const [deliveryDistanceKm, setDeliveryDistanceKm] = useState<number>(1.5);
  const [dueTimeInput, setDueTimeInput] = useState<string>(() => getDefaultDateTimeLocal(4));
  const [orderNote, setOrderNote] = useState<string>("");

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeQrTicket, setActiveQrTicket] = useState<ActiveVietQRTicket | null>(null);
  const [simulatingQr, setSimulatingQr] = useState<boolean>(false);
  const [receiptData, setReceiptData] = useState<CompletedReceipt | null>(null);

  // Size & Lettering Modal for Counter Cake Selection (matches Menu Options without Frosting Picker)
  const [configCake, setConfigCake] = useState<CounterProduct | null>(null);
  const [configSizeCm, setConfigSizeCm] = useState<number>(16);
  const [configLettering, setConfigLettering] = useState<string>("");
  const [configQty, setConfigQty] = useState<number>(1);
  const [dynamicSizeTiers, setDynamicSizeTiers] = useState(SIZE_TIERS);

  const lastSizesJsonRef = useRef<string>("");
  const lastCakesJsonRef = useRef<string>("");

  const loadCatalog = useCallback(async (silent = false) => {
    if (!silent) {
      setLoadingCatalog(true);
    }
    try {
      const cakesRes = await fetch(`${apiBase}/sales/catalog/cakes`, {
        cache: "no-store",
        headers: getStaffAuthHeaders(),
      });
      const cakesJson = await cakesRes.json();

      try {
        const pricingRes = await fetch(`${apiBase}/client/pricing-config`, { cache: "no-store" });
        const pricingJson = await pricingRes.json();
        if (pricingJson.status === 1 && Array.isArray(pricingJson.data?.sizes)) {
          const activeSizes = pricingJson.data.sizes
            .filter((s: any) => s && s.active !== false && Number(s.diameterCm) > 0)
            .sort((a: any, b: any) => Number(a.diameterCm) - Number(b.diameterCm));
          if (activeSizes.length > 0) {
            const minBase = Math.min(...activeSizes.map((s: any) => Number(s.basePrice || 0)));
            const nextTiers = activeSizes.map((s: any) => {
              const cm = Number(s.diameterCm);
              const extra = Math.max(0, Number(s.basePrice || 0) - minBase);
              return {
                cm,
                label: s.label ? `${s.label} (${cm}cm)` : `Size ${cm}cm`,
                extraPrice: extra,
                badge: extra > 0 ? `+${extra.toLocaleString("vi-VN")} VND` : "Base Tier",
              };
            });
            const serialized = JSON.stringify(nextTiers);
            if (serialized !== lastSizesJsonRef.current) {
              lastSizesJsonRef.current = serialized;
              setDynamicSizeTiers(nextTiers);
              setConfigSizeCm((prev) =>
                nextTiers.some((t: any) => t.cm === prev) ? prev : nextTiers[0].cm
              );
            }
          }
        }
      } catch {}

      const mappedCakes: CounterProduct[] =
        cakesJson.status === 1 && Array.isArray(cakesJson.data)
          ? cakesJson.data
              .filter(
                (c: any) =>
                  Boolean(c.isPublished) &&
                  String(c.name || c.cake_name || "").trim().toUpperCase() !== "PHUC" &&
                  c.name !== "QA Artisanal Pistachio Royale"
              )
              .map((c: any) => {
                const cakeName = String(c.name || c.cake_name || "Artisan Cake");
                const matchedStatic = MENU_CAKES.find(
                  (m) => m.name.toLowerCase() === cakeName.toLowerCase()
                );
                const fType: "READY_TO_EAT" | "PRE_ORDER" =
                  (c.fulfillmentType || c.fulfillment_type) === "READY_TO_EAT"
                    ? "READY_TO_EAT"
                    : "PRE_ORDER";
                const rawCat = String(c.category_name || c.categoryLabel || "");
                const staticCat = matchedStatic?.mainCategory;
                let menuCategory: Exclude<MenuCategoryTab, "ALL">;
                if (staticCat === "Birthday Cakes") {
                  menuCategory = "Birthday Cakes";
                } else if (staticCat === "Wedding Cakes") {
                  menuCategory = "Wedding Cakes";
                } else if (staticCat === "Anniversary Cakes") {
                  menuCategory = "Anniversary Cakes";
                } else if (
                  staticCat === "Snacks" ||
                  staticCat === "Snacks & Beverages"
                ) {
                  menuCategory = "Snacks";
                } else {
                  menuCategory = mapDbCategoryToMainCategory(
                    rawCat,
                    fType === "READY_TO_EAT"
                  );
                }
                return {
                  key: `CAKE:${c.cake_id || c.id}`,
                  itemType: "CAKE" as const,
                  cakeId: String(c.cake_id || c.id),
                  name: cakeName,
                  menuCategory,
                  categoryLabel:
                    menuCategory === "Snacks" ? "Artisan Snacks & Treats" : menuCategory,
                  fulfillmentType: fType,
                  basePrice: Number(c.basePrice ?? c.base_price ?? 0),
                  dailyStock: Number(c.dailyStock ?? c.daily_stock ?? 0),
                  image: String(c.imgUrl || c.image_url || matchedStatic?.img || FALLBACK_IMG),
                };
              })
          : [];

      const serializedCakes = JSON.stringify(mappedCakes);
      if (serializedCakes !== lastCakesJsonRef.current) {
        lastCakesJsonRef.current = serializedCakes;
        setProducts(mappedCakes);
      }
    } catch (err) {
      console.error("Counter POS catalog load failed:", err);
    } finally {
      if (!silent) {
        setLoadingCatalog(false);
      }
    }
  }, [apiBase]);

  useEffect(() => {
    void loadCatalog(false);
    const unsub = subscribeLiveSync(["pricing", "catalog"], () => loadCatalog(true), 3000);
    return () => {
      unsub();
    };
  }, [loadCatalog]);

  const counts = useMemo(() => {
    return {
      ALL: products.length,
      "Birthday Cakes": products.filter((p) => p.menuCategory === "Birthday Cakes").length,
      "Wedding Cakes": products.filter((p) => p.menuCategory === "Wedding Cakes").length,
      "Anniversary Cakes": products.filter((p) => p.menuCategory === "Anniversary Cakes").length,
      Snacks: products.filter((p) => p.menuCategory === "Snacks").length,
    };
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (activeTab !== "ALL" && p.menuCategory !== activeTab) return false;
      if (fulfillmentFilter !== "ALL" && p.fulfillmentType !== fulfillmentFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.categoryLabel.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, activeTab, fulfillmentFilter, searchQuery]);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0),
    [cart]
  );
  const totalItems = useMemo(() => cart.reduce((sum, item) => sum + item.qty, 0), [cart]);
  const hasPreOrder = useMemo(
    () => cart.some((item) => item.fulfillmentType === "PRE_ORDER"),
    [cart]
  );

  const isFreeDelivery = useMemo(() => {
    return subtotal >= FREE_SHIPPING_THRESHOLD || deliveryDistanceKm <= FREE_DELIVERY_RADIUS_KM;
  }, [subtotal, deliveryDistanceKm]);

  const shippingFee = useMemo(() => {
    if (!hasPreOrder || handoffMethod !== "DELIVERY") return 0;
    return isFreeDelivery ? 0 : DELIVERY_FLAT_FEE;
  }, [hasPreOrder, handoffMethod, isFreeDelivery]);

  const grandTotal = subtotal + shippingFee;
  const minPreOrderDueTime = useMemo(() => getDefaultDateTimeLocal(2), [hasPreOrder]);

  // Switch cleanly between quick READY_TO_EAT walk-in and Pre-Order customer capture
  const prevHasPreOrderRef = React.useRef<boolean>(false);
  useEffect(() => {
    if (hasPreOrder && !prevHasPreOrderRef.current) {
      if (customerName.trim() === "Walk-in Guest") {
        setCustomerName("");
      }
      setDueTimeInput(getDefaultDateTimeLocal(4));
      setIsTicketOpen(true);
    } else if (!hasPreOrder && prevHasPreOrderRef.current) {
      if (!customerName.trim()) {
        setCustomerName("Walk-in Guest");
      }
      setHandoffMethod("PICKUP");
    }
    prevHasPreOrderRef.current = hasPreOrder;
  }, [hasPreOrder, customerName]);

  // Keep default Cash Given synced to grandTotal unless cashier edited/picked a bill
  useEffect(() => {
    if (grandTotal === 0) {
      setCashGiven(0);
      setCashManuallyEdited(false);
    } else if (!cashManuallyEdited || cashGiven === 0) {
      setCashGiven(grandTotal);
    }
  }, [grandTotal, cashManuallyEdited, cashGiven]);

  const changeDue = Math.max(0, cashGiven - grandTotal);
  const isCashInsufficient = tenderMethod === "cash" && cashGiven < grandTotal;

  const clearPendingQr = () => {
    if (activeQrTicket) setActiveQrTicket(null);
    if (errorMsg) setErrorMsg(null);
  };

  const baseSizeCm = dynamicSizeTiers[0]?.cm || 16;

  const addItemToCart = (
    product: CounterProduct,
    sizeCm = baseSizeCm,
    lettering = "",
    qtyToAdd = 1
  ) => {
    const isLimitedStock = product.fulfillmentType === "READY_TO_EAT";
    if (isLimitedStock && product.dailyStock <= 0) return;

    clearPendingQr();

    const effectiveSizeCm = isLimitedStock ? baseSizeCm : sizeCm;
    const tierObj = dynamicSizeTiers.find((t) => t.cm === effectiveSizeCm) || dynamicSizeTiers[0];
    const unitPrice = isLimitedStock
      ? product.basePrice
      : product.basePrice + (tierObj?.extraPrice || 0);
    const cleanLettering = lettering.trim();
    const lineKey = `${product.key}|sz:${effectiveSizeCm}|note:${cleanLettering.toLowerCase()}`;

    setCart((prev) => {
      const existing = prev.find((i) => i.lineKey === lineKey);
      const currentTotalForProduct = prev
        .filter((i) => i.cakeId === product.cakeId)
        .reduce((s, i) => s + i.qty, 0);

      if (isLimitedStock && currentTotalForProduct + qtyToAdd > product.dailyStock) {
        setErrorMsg(`Only ${product.dailyStock} unit(s) of "${product.name}" remaining in stock.`);
        return prev;
      }

      if (existing) {
        return prev.map((i) =>
          i.lineKey === lineKey ? { ...i, qty: i.qty + qtyToAdd } : i
        );
      }
      return [
        ...prev,
        {
          lineKey,
          itemType: "CAKE",
          cakeId: product.cakeId,
          name:
            !isLimitedStock && effectiveSizeCm !== baseSizeCm
              ? `${product.name} (${effectiveSizeCm}cm)`
              : product.name,
          unitPrice,
          qty: qtyToAdd,
          selectedSizeCm: effectiveSizeCm,
          letteringText: cleanLettering,
          fulfillmentType: product.fulfillmentType,
          image: product.image,
        },
      ];
    });
  };

  const updateQty = (lineKey: string, delta: number) => {
    clearPendingQr();
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.lineKey !== lineKey) return item;
          const nextQty = Math.max(0, item.qty + delta);
          if (delta > 0 && item.fulfillmentType === "READY_TO_EAT") {
            const prod = products.find((p) => p.cakeId === item.cakeId);
            if (prod && nextQty > prod.dailyStock) {
              setErrorMsg(`Only ${prod.dailyStock} unit(s) of "${prod.name}" available.`);
              return item;
            }
          }
          return { ...item, qty: nextQty };
        })
        .filter((item) => item.qty > 0)
    );
  };

  const removeRow = (lineKey: string) => {
    clearPendingQr();
    setCart((prev) => prev.filter((item) => item.lineKey !== lineKey));
  };

  const openConfigModal = (product: CounterProduct) => {
    setConfigCake(product);
    setConfigSizeCm(baseSizeCm);
    setConfigLettering("");
    setConfigQty(1);
  };

  const handleConfirmConfigModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!configCake) return;
    addItemToCart(configCake, configSizeCm, configLettering, configQty);
    setConfigCake(null);
    setIsTicketOpen(true);
  };

  // Poll live SePay settlement status while activeQrTicket is displayed
  useEffect(() => {
    if (!activeQrTicket) return;
    const timer = setInterval(async () => {
      try {
        const res = await fetch(
          `${apiBase}/sales/counter/status/${encodeURIComponent(activeQrTicket.ticketCode)}`,
          { cache: "no-store", headers: getStaffAuthHeaders() }
        );
        const json = await res.json();
        if (res.ok && json.status === 1 && json.data?.is_paid) {
          clearInterval(timer);
          setReceiptData({
            receiptCode: `#${activeQrTicket.ticketCode}`,
            timestamp: new Date().toLocaleTimeString("en-US", {
              hour: "2-digit",
              minute: "2-digit",
              hour12: true,
            }),
            items: [...cart],
            cakeSubtotal: activeQrTicket.cakeSubtotal,
            shippingFee: activeQrTicket.shippingFee,
            subtotal: activeQrTicket.amount,
            tenderMethod: "vietqr",
            cashGiven: activeQrTicket.amount,
            changeDue: 0,
            customerName: activeQrTicket.customerName,
            customerPhone: activeQrTicket.customerPhone,
            customerEmail: activeQrTicket.customerEmail,
            fulfillmentType: activeQrTicket.fulfillmentType,
            deliveryAddress: activeQrTicket.deliveryAddress,
            dueTime: activeQrTicket.dueTime,
            orderNote: orderNote.trim(),
            orderStatus: json.data.order_status || "COMPLETED",
            orderFlowType: activeQrTicket.orderFlowType,
            hasPreOrder: activeQrTicket.hasPreOrder,
          });
          setActiveQrTicket(null);
          await loadCatalog();
        }
      } catch {}
    }, 2500);
    return () => clearInterval(timer);
  }, [activeQrTicket, apiBase, cart, orderNote, loadCatalog]);

  const handleSubmitCounterTicket = async () => {
    setErrorMsg(null);
    if (cart.length === 0) {
      setErrorMsg("Cannot checkout an empty ticket!");
      return;
    }

    const cleanName = customerName.trim();
    const cleanPhoneDigits = customerPhone.replace(/[^0-9]/g, "");
    const cleanEmail = customerEmail.trim();
    const cleanAddr = deliveryAddress.trim();

    if (hasPreOrder) {
      if (!cleanName || cleanName.toLowerCase() === "walk-in guest") {
        setErrorMsg("Customer full name is required for Pre-Order cakes.");
        return;
      }
      if (cleanPhoneDigits.length < 9) {
        setErrorMsg("Valid customer phone number (at least 9-10 digits) is required for Pre-Order cakes.");
        return;
      }
      if (handoffMethod === "DELIVERY") {
        if (!cleanAddr) {
          setErrorMsg("Delivery address in Da Nang is required when Home Delivery is selected.");
          return;
        }
        if (deliveryDistanceKm > MAX_DELIVERY_RADIUS_KM) {
          setErrorMsg("Delivery distance exceeds maximum 10.0 km cold-chain limit. Please switch to Store Pickup.");
          return;
        }
      }
      if (!dueTimeInput) {
        setErrorMsg("Scheduled pickup or delivery date & time is required for Pre-Order cakes.");
        return;
      }
      const dueMs = new Date(dueTimeInput).getTime();
      if (Number.isNaN(dueMs) || dueMs < Date.now() + 90 * 60 * 1000) {
        setErrorMsg("Scheduled time must be at least 2 hours ahead for kitchen baking & decorating.");
        return;
      }
    }

    if (tenderMethod === "cash" && cashGiven < grandTotal) {
      setErrorMsg(`Insufficient cash tendered! Need at least ${grandTotal.toLocaleString("vi-VN")} VND.`);
      return;
    }

    setSubmitting(true);
    try {
      const effectiveFulfillment = hasPreOrder ? handoffMethod : "PICKUP";
      const dueIso = hasPreOrder && dueTimeInput ? new Date(dueTimeInput).toISOString() : undefined;
      const payload = {
        customer_name: hasPreOrder ? cleanName : cleanName || "Walk-in Guest",
        customer_phone: customerPhone.trim() || undefined,
        customer_email: cleanEmail || undefined,
        fulfillment_type: effectiveFulfillment,
        delivery_address: effectiveFulfillment === "DELIVERY" ? cleanAddr : undefined,
        distance_km: effectiveFulfillment === "DELIVERY" ? deliveryDistanceKm : 0.0,
        due_time: dueIso,
        pay_method: tenderMethod === "cash" ? "CASH" : "VIETQR",
        notes: orderNote.trim(),
        subtotal,
        items: cart.map((c) => ({
          item_type: "CAKE",
          cake_id: c.cakeId,
          name: c.name,
          qty: c.qty,
          selected_size_cm: c.selectedSizeCm,
          lettering_text: c.letteringText || undefined,
          unit_price: c.unitPrice,
        })),
      };

      const res = await fetch(`${apiBase}/sales/counter/ticket`, {
        method: "POST",
        headers: getStaffAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || json.status !== 1 || !json.data) {
        setErrorMsg(json.detail || json.message || "Failed to register counter ticket.");
        return;
      }

      const data = json.data;
      const serverGrandTotal = Number(data.grand_total ?? grandTotal);
      const serverCakeSubtotal = Number(data.cake_revenue ?? subtotal);
      const serverShipping = Number(data.shipping_fee ?? shippingFee);
      const serverFulfillment: "PICKUP" | "DELIVERY" =
        data.fulfillment_type === "DELIVERY" ? "DELIVERY" : "PICKUP";
      const serverCustName = String(data.customer_name || payload.customer_name);

      if (tenderMethod === "cash") {
        setReceiptData({
          receiptCode: `#${data.ticket_code}`,
          timestamp: new Date().toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          }),
          items: [...cart],
          cakeSubtotal: serverCakeSubtotal,
          shippingFee: serverShipping,
          subtotal: serverGrandTotal,
          tenderMethod: "cash",
          cashGiven,
          changeDue: Math.max(0, cashGiven - serverGrandTotal),
          customerName: serverCustName,
          customerPhone: String(data.customer_phone || customerPhone.trim()),
          customerEmail: cleanEmail,
          fulfillmentType: serverFulfillment,
          deliveryAddress: data.delivery_address || (serverFulfillment === "DELIVERY" ? cleanAddr : undefined),
          dueTime: String(data.due_time || dueIso || ""),
          orderNote: orderNote.trim(),
          orderStatus: data.order_status || "COMPLETED",
          orderFlowType: data.order_flow_type || "READY_TO_EAT_ONLY",
          hasPreOrder,
        });
        await loadCatalog();
      } else {
        setActiveQrTicket({
          ticketCode: data.ticket_code,
          cleanMemo: data.clean_memo,
          cakeSubtotal: serverCakeSubtotal,
          shippingFee: serverShipping,
          amount: serverGrandTotal,
          vietqrUrl: data.vietqr_url,
          qrDataUrl: data.qr_data_url,
          bankName: data.bank_info?.bank_name || "VPBank",
          accountNumber: data.bank_info?.account_number || "0909322844",
          accountName: data.bank_info?.account_name || "NGO THI PHUONG UYEN",
          orderFlowType: data.order_flow_type || "READY_TO_EAT_ONLY",
          fulfillmentType: serverFulfillment,
          customerName: serverCustName,
          customerPhone: String(data.customer_phone || customerPhone.trim()),
          customerEmail: cleanEmail,
          deliveryAddress: String(data.delivery_address || (serverFulfillment === "DELIVERY" ? cleanAddr : "")),
          dueTime: String(data.due_time || dueIso || ""),
          hasPreOrder,
        });
      }
    } catch (err) {
      console.error("Counter POS submit error:", err);
      setErrorMsg("Network error connecting to backend Counter POS.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulateQrPaid = async () => {
    if (!activeQrTicket) return;
    setSimulatingQr(true);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `${apiBase}/sales/counter/simulate-payment/${encodeURIComponent(activeQrTicket.ticketCode)}`,
        { method: "POST", headers: getStaffAuthHeaders() }
      );
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.detail || json.message || "Failed to simulate SePay payment.");
      }
      if (res.ok && json.status === 1) {
        const statusRes = await fetch(
          `${apiBase}/sales/counter/status/${encodeURIComponent(activeQrTicket.ticketCode)}`,
          { cache: "no-store" }
        );
        const statusJson = await statusRes.json();
        if (statusJson.status === 1 && statusJson.data?.is_paid) {
          setReceiptData({
            receiptCode: `#${activeQrTicket.ticketCode}`,
            timestamp: new Date().toLocaleTimeString("en-US", {
              hour: "2-digit",
              minute: "2-digit",
              hour12: true,
            }),
            items: [...cart],
            cakeSubtotal: activeQrTicket.cakeSubtotal,
            shippingFee: activeQrTicket.shippingFee,
            subtotal: activeQrTicket.amount,
            tenderMethod: "vietqr",
            cashGiven: activeQrTicket.amount,
            changeDue: 0,
            customerName: activeQrTicket.customerName,
            customerPhone: activeQrTicket.customerPhone,
            customerEmail: activeQrTicket.customerEmail,
            fulfillmentType: activeQrTicket.fulfillmentType,
            deliveryAddress: activeQrTicket.deliveryAddress,
            dueTime: activeQrTicket.dueTime,
            orderNote: orderNote.trim(),
            orderStatus: statusJson.data.order_status || "COMPLETED",
            orderFlowType: activeQrTicket.orderFlowType,
            hasPreOrder: activeQrTicket.hasPreOrder,
          });
          setActiveQrTicket(null);
          await loadCatalog();
        }
      }
    } catch {
      setErrorMsg("Failed to call SePay simulate endpoint.");
    } finally {
      setSimulatingQr(false);
    }
  };

  const handleStartNewOrder = () => {
    setCart([]);
    setCashGiven(0);
    setCashManuallyEdited(false);
    setCustomerName("Walk-in Guest");
    setCustomerPhone("");
    setCustomerEmail("");
    setHandoffMethod("PICKUP");
    setDeliveryAddress("");
    setDueTimeInput(getDefaultDateTimeLocal(4));
    setOrderNote("");
    setActiveQrTicket(null);
    setReceiptData(null);
    setErrorMsg(null);
  };

  return (
    <main className="w-full min-h-screen bg-[#FFF8F4] px-4 sm:px-6 py-4 flex flex-col gap-4 relative">
      {/* Top Banner */}
      <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-white px-4 py-3 rounded-2xl shadow-xs border border-[#7A3E2D]/20">
        <div>
          <h1 className="font-display text-lg sm:text-xl font-bold text-[#4C0816] leading-tight">
            Counter Sales &amp; Checkout (POS)
          </h1>
          <p className="text-[11px] text-[#71594D]">
            Live catalog synchronized with Menu pricing (+0 / +20k / +40k) &amp; instant stock control
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-center flex-shrink-0">
          <button
            type="button"
            onClick={() => void loadCatalog(false)}
            className="h-9 px-3 rounded-full bg-[#FFF8F4] text-[#4C0816] border border-[#7A3E2D]/25 hover:bg-[#F3EDE9] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            title="Refresh live catalog and stock"
          >
            <span className="material-symbols-outlined text-[16px]">refresh</span>
            <span>Sync Stock</span>
          </button>

          <button
            type="button"
            onClick={() => setIsTicketOpen(!isTicketOpen)}
            className={`h-9 px-4 rounded-full text-xs font-bold transition-all flex items-center gap-2 shadow-xs cursor-pointer active:scale-95 ${
              isTicketOpen
                ? "bg-[#F3EDE9] text-[#4C0816] border border-[#7A3E2D]/25 hover:bg-[#ebdcd4]"
                : "bg-[#4C0816] text-[#FFF8F4] hover:bg-[#280006] ring-2 ring-[#4C0816]/20"
            }`}
          >
            <span className="material-symbols-outlined text-[17px]">
              {isTicketOpen ? "dock_to_right" : "shopping_basket"}
            </span>
            <span>{isTicketOpen ? "Hide Ticket" : "Current Order Ticket"}</span>
            <span className="bg-[#E8C176] text-[#280006] text-[10px] font-bold px-1.5 py-0.2 rounded-full">
              {totalItems}
            </span>
            {!isTicketOpen && totalItems > 0 && (
              <span className="font-mono text-[11px] font-semibold pl-1 border-l border-white/20">
                {grandTotal.toLocaleString("vi-VN")} đ
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT PANEL: Live Catalog Grid */}
        <section
          className={`flex flex-col gap-3.5 transition-all duration-300 ${
            isTicketOpen ? "lg:col-span-7 xl:col-span-8" : "lg:col-span-12"
          }`}
        >
          {/* Filter Bar — Synchronized 1:1 with Customer Menu Categories */}
          <div className="bg-white rounded-2xl border border-[#7A3E2D]/20 px-3.5 py-2.5 shadow-xs flex flex-col gap-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              {(
                [
                  { id: "ALL", label: `View All (${counts.ALL})` },
                  { id: "Birthday Cakes", label: `Birthday Cakes (${counts["Birthday Cakes"]})` },
                  { id: "Wedding Cakes", label: `Wedding Cakes (${counts["Wedding Cakes"]})` },
                  { id: "Anniversary Cakes", label: `Anniversary Cakes (${counts["Anniversary Cakes"]})` },
                  { id: "Snacks", label: `Artisan Snacks & Treats (${counts.Snacks})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs transition-all whitespace-nowrap cursor-pointer ${
                    activeTab === tab.id
                      ? "bg-[#4C0816] text-[#FFF8F4] font-bold shadow-xs"
                      : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#FFF8F4] hover:text-[#4C0816]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-2 border-t border-[#7A3E2D]/10">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-bold text-[#71594D] mr-1">Track:</span>
                {(
                  [
                    { id: "ALL", label: "All Tracks" },
                    { id: "READY_TO_EAT", label: "Ready-to-Eat Showcase" },
                    { id: "PRE_ORDER", label: "Pre-Order (Kitchen)" },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFulfillmentFilter(f.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] transition-all whitespace-nowrap cursor-pointer ${
                      fulfillmentFilter === f.id
                        ? "bg-[#FDDCCC] text-[#4C0816] font-bold border border-[#7A3E2D]/30"
                        : "bg-[#FFF8F4] text-[#71594D] border border-[#7A3E2D]/15 hover:text-[#4C0816]"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64 shrink-0">
                <span className="material-symbols-outlined absolute left-2.5 top-1/2 -translate-y-1/2 text-[#71594D] text-[16px] pointer-events-none">
                  search
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search cake or category..."
                  className="w-full pl-8 pr-3 py-1.5 bg-[#FFF8F4] border border-[#7A3E2D]/25 rounded-lg text-xs text-[#1D1B19] placeholder:text-[#71594D]/60 focus:outline-none focus:border-[#4C0816]"
                />
              </div>
            </div>
          </div>

          {loadingCatalog ? (
            <div className="py-16 text-center text-xs text-[#71594D] bg-white rounded-2xl border border-[#7A3E2D]/20">
              Loading live catalog &amp; stock from database...
            </div>
          ) : (
            <div
              className={`grid gap-3.5 ${
                isTicketOpen
                  ? "grid-cols-2 sm:grid-cols-3 xl:grid-cols-3"
                  : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-4 2xl:grid-cols-5"
              }`}
            >
              {filteredProducts.map((product) => {
                const isSoldOut =
                  product.fulfillmentType === "READY_TO_EAT" && product.dailyStock <= 0;

                const qtyInCart = cart
                  .filter((i) => i.cakeId === product.cakeId)
                  .reduce((sum, i) => sum + i.qty, 0);

                return (
                  <div
                    key={product.key}
                    onClick={() => {
                      if (!isSoldOut) {
                        addItemToCart(product, 16, "", 1);
                      }
                    }}
                    className={`p-3 rounded-2xl bg-white border transition-all flex flex-col justify-between group shadow-xs relative ${
                      isSoldOut
                        ? "border-stone-200 opacity-65 cursor-not-allowed"
                        : "border-[#7A3E2D]/20 hover:border-[#4C0816] hover:shadow-md cursor-pointer"
                    }`}
                  >
                    <div className="relative w-full h-32 rounded-xl overflow-hidden bg-stone-100 mb-2.5 border border-[#7A3E2D]/15 shrink-0">
                      <img
                        src={product.image}
                        alt={product.name}
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_IMG;
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span
                        className={`absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-md text-[9px] font-bold tracking-wide ${
                          product.fulfillmentType === "READY_TO_EAT"
                            ? "bg-amber-900/90 text-amber-50"
                            : "bg-[#4C0816]/90 text-[#FFF8F4]"
                        }`}
                      >
                        {product.fulfillmentType === "READY_TO_EAT"
                          ? isSoldOut
                            ? "Sold Out"
                            : `Ready • ${product.dailyStock} left`
                          : "Pre-Order"}
                      </span>

                      {qtyInCart > 0 && (
                        <span className="absolute top-1.5 right-1.5 z-10 w-5 h-5 rounded-full bg-[#4C0816] text-[#FFF8F4] text-[10px] font-bold flex items-center justify-center shadow-xs">
                          {qtyInCart}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col gap-0.5 flex-1 min-h-[38px]">
                      <h4 className="font-bold text-xs text-[#1D1B19] group-hover:text-[#4C0816] transition-colors line-clamp-2 leading-snug">
                        {product.name}
                      </h4>
                      <p className="text-[10px] text-[#71594D] truncate">{product.categoryLabel}</p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-[#7A3E2D]/15 mt-2.5 gap-1">
                      <span className="font-mono text-xs font-bold text-[#4C0816]">
                        {product.basePrice.toLocaleString("vi-VN")} đ
                      </span>
                      <div className="flex items-center gap-1">
                        {product.itemType === "CAKE" && !isSoldOut && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openConfigModal(product);
                            }}
                            className="h-6.5 px-2 rounded-full bg-[#FFF8F4] hover:bg-[#F3EDE9] text-[#4C0816] border border-[#7A3E2D]/30 text-[10px] font-bold cursor-pointer"
                            title="Choose size (16/20/24cm) & board lettering"
                          >
                            Size/Note
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isSoldOut}
                          onClick={(e) => {
                            e.stopPropagation();
                            addItemToCart(product, 16, "", 1);
                          }}
                          className={`h-6.5 px-2.5 rounded-full flex items-center justify-center gap-0.5 text-[10px] font-bold shadow-xs transition-all ${
                            isSoldOut
                              ? "bg-stone-200 text-stone-500 cursor-not-allowed"
                              : "bg-[#4C0816] hover:bg-[#280006] text-white cursor-pointer active:scale-95"
                          }`}
                        >
                          <span>+ Add</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              {filteredProducts.length === 0 && (
                <div className="col-span-full py-16 text-center text-xs text-[#71594D] italic bg-white rounded-2xl border border-[#7A3E2D]/20">
                  No catalog items found matching &quot;{searchQuery}&quot;
                </div>
              )}
            </div>
          )}
        </section>

        {/* RIGHT PANEL: Order Ticket & Checkout */}
        {isTicketOpen && (
          <section className="lg:col-span-5 xl:col-span-4 flex flex-col transition-all duration-300 sticky top-4">
            <div className="bg-white rounded-2xl border border-[#7A3E2D]/20 shadow-xs flex flex-col overflow-hidden">
              <div className="px-3 py-2 bg-[#F3EDE9] flex items-center justify-between border-b border-[#7A3E2D]/15">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[#4C0816] text-[16px]">
                    shopping_basket
                  </span>
                  <span className="font-display text-xs font-bold text-[#1D1B19]">Order Ticket</span>
                  <span className="bg-[#4C0816] text-white text-[9px] font-bold px-1.5 py-0.2 rounded-full">
                    {totalItems}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {!hasPreOrder && (
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Guest name (optional)"
                      className="w-32 bg-white border border-[#7A3E2D]/20 rounded px-1.5 py-0.5 text-[11px] text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => setIsTicketOpen(false)}
                    className="h-6 w-6 rounded-full bg-white hover:bg-[#FFF8F4] text-[#71594D] hover:text-[#4C0816] border border-[#7A3E2D]/20 flex items-center justify-center cursor-pointer"
                    title="Collapse ticket"
                  >
                    <span className="material-symbols-outlined text-[13px]">close</span>
                  </button>
                </div>
              </div>

              {/* Cart Items List */}
              <div className="max-h-48 overflow-y-auto p-2 flex flex-col gap-1.5">
                {cart.map((item) => (
                  <div
                    key={item.lineKey}
                    className="flex items-center justify-between px-2 py-1.5 bg-[#FFF8F4] rounded-lg border border-[#7A3E2D]/10 text-xs gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="font-bold text-[11px] text-[#1D1B19] block truncate">
                        {item.name}
                      </span>
                      <span className="text-[10px] text-[#71594D] block truncate">
                        {item.itemType === "CAKE"
                          ? `${item.selectedSizeCm}cm • ${
                              item.fulfillmentType === "PRE_ORDER" ? "Pre-Order (Kitchen/Decor)" : "Showcase Ready"
                            }`
                          : "Catalog Item"}
                        {item.letteringText ? ` • Note: "${item.letteringText}"` : ""}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="flex items-center bg-[#F3EDE9] rounded p-0.5 border border-[#7A3E2D]/15">
                        <button
                          type="button"
                          onClick={() => updateQty(item.lineKey, -1)}
                          className="w-4 h-4 flex items-center justify-center text-[#1D1B19] font-bold hover:bg-white rounded cursor-pointer text-[10px]"
                        >
                          -
                        </button>
                        <span className="w-4 text-center font-bold text-[10px] text-[#1D1B19]">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.lineKey, 1)}
                          className="w-4 h-4 flex items-center justify-center text-[#1D1B19] font-bold hover:bg-white rounded cursor-pointer text-[10px]"
                        >
                          +
                        </button>
                      </div>
                      <span className="font-mono text-[11px] font-bold text-[#4C0816] w-16 text-right">
                        {(item.unitPrice * item.qty).toLocaleString("vi-VN")} đ
                      </span>
                      <button
                        type="button"
                        onClick={() => removeRow(item.lineKey)}
                        className="text-[#71594D] hover:text-red-700 p-0.5 cursor-pointer"
                        title="Remove item"
                      >
                        <span className="material-symbols-outlined text-[13px]">delete</span>
                      </button>
                    </div>
                  </div>
                ))}

                {cart.length === 0 && (
                  <div className="py-4 text-center text-xs text-[#71594D] italic">
                    Ticket is empty — click any cake to add
                  </div>
                )}
              </div>

              {/* Adaptive Customer & Handoff Details */}
              {cart.length > 0 && !hasPreOrder && (
                <div className="mx-2.5 mb-2 px-2.5 py-1.5 rounded-lg bg-amber-50/70 border border-amber-200/80 flex items-center gap-1.5 text-[10px] text-amber-900">
                  <span className="material-symbols-outlined text-[14px]">takeout_dining</span>
                  <span>Instant Counter Takeaway — No customer contact details required.</span>
                </div>
              )}

              {hasPreOrder && (
                <div className="mx-2.5 mb-2 p-2.5 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/25 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#4C0816] flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px]">assignment_ind</span>
                      <span>Pre-Order Customer &amp; Handoff (Required)</span>
                    </span>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#FDDCCC] text-[#4C0816]">
                      Kitchen &amp; Decor
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <div className="flex flex-col gap-0.5">
                      <label className="text-[10px] font-bold text-[#280006]">
                        Full Name <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="e.g., Phuc Nguyen"
                        className="w-full h-7.5 px-2 bg-white border border-[#7A3E2D]/25 rounded-lg text-[11px] text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                      />
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <label className="text-[10px] font-bold text-[#280006]">
                        Phone Number <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="tel"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="0905123456"
                        className="w-full h-7.5 px-2 bg-white border border-[#7A3E2D]/25 rounded-lg text-[11px] text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-0.5">
                    <label className="text-[10px] font-bold text-[#280006]">
                      Customer Email <span className="font-normal text-[#71594D]">(Optional for progress alerts)</span>
                    </label>
                    <input
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="phuc@example.com"
                      className="w-full h-7.5 px-2 bg-white border border-[#7A3E2D]/25 rounded-lg text-[11px] text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-[#280006]">
                      Handoff Method <span className="text-rose-600">*</span>
                    </label>
                    <div className="grid grid-cols-2 gap-1 p-0.5 bg-[#F3EDE9] rounded-lg">
                      <button
                        type="button"
                        onClick={() => {
                          clearPendingQr();
                          setHandoffMethod("PICKUP");
                        }}
                        className={`py-1 px-1.5 rounded text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-all ${
                          handoffMethod === "PICKUP"
                            ? "bg-[#4C0816] text-white shadow-xs"
                            : "text-[#71594D] hover:text-[#1D1B19]"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[13px]">storefront</span>
                        <span>Store Pickup (Free)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          clearPendingQr();
                          setHandoffMethod("DELIVERY");
                        }}
                        className={`py-1 px-1.5 rounded text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-all ${
                          handoffMethod === "DELIVERY"
                            ? "bg-[#4C0816] text-white shadow-xs"
                            : "text-[#71594D] hover:text-[#1D1B19]"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[13px]">local_shipping</span>
                        <span>
                          Delivery ({isFreeDelivery ? "Free" : "+15k"})
                        </span>
                      </button>
                    </div>
                  </div>

                  {handoffMethod === "DELIVERY" && (
                    <div className="flex flex-col gap-1.5">
                      <div className="flex flex-col gap-0.5">
                        <label className="text-[10px] font-bold text-[#280006]">
                          Delivery Address (Da Nang) <span className="text-rose-600">*</span>
                        </label>
                        <input
                          type="text"
                          value={deliveryAddress}
                          onChange={(e) => setDeliveryAddress(e.target.value)}
                          placeholder="House no., street, ward, district..."
                          className="w-full h-7.5 px-2 bg-white border border-[#7A3E2D]/25 rounded-lg text-[11px] text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-[10px] font-bold text-[#280006] whitespace-nowrap">
                          Delivery Distance:
                        </label>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min="0.1"
                            max="10.0"
                            step="0.1"
                            value={deliveryDistanceKm}
                            onChange={(e) => setDeliveryDistanceKm(Math.max(0, parseFloat(e.target.value) || 0))}
                            className="w-16 h-6 px-1.5 text-right font-mono text-[11px] bg-white border border-[#7A3E2D]/25 rounded text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                          />
                          <span className="text-[10px] text-[#544243]">km</span>
                          <span className="text-[9.5px] font-semibold text-[#2D6A4F]">
                            {isFreeDelivery ? "(Free ≤2km/≥500k)" : "(+15k Flat)"}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col gap-0.5">
                    <label className="text-[10px] font-bold text-[#280006]">
                      Scheduled {handoffMethod === "DELIVERY" ? "Delivery" : "Pickup"} Date &amp; Time{" "}
                      <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="datetime-local"
                      min={minPreOrderDueTime}
                      value={dueTimeInput}
                      onChange={(e) => setDueTimeInput(e.target.value)}
                      className="w-full h-7.5 px-2 bg-white border border-[#7A3E2D]/25 rounded-lg text-[11px] text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                    />
                  </div>
                </div>
              )}

              {/* Order Note */}
              <div className="px-2.5 pb-2">
                <input
                  type="text"
                  value={orderNote}
                  onChange={(e) => setOrderNote(e.target.value)}
                  placeholder="Optional counter note..."
                  className="w-full px-2.5 py-1.5 bg-[#FFF8F4] border border-[#7A3E2D]/20 rounded-lg text-[11px] text-[#1D1B19] placeholder:text-[#71594D]/60 focus:outline-none focus:border-[#4C0816]"
                />
              </div>

              {/* Error Banner */}
              {errorMsg && (
                <div className="mx-2.5 mb-2 px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-[11px] font-semibold">
                  {errorMsg}
                </div>
              )}

              {/* Order Total Breakdown */}
              <div className="bg-[#F9F2EE] px-3 py-2 flex flex-col gap-0.5 border-t border-[#7A3E2D]/15">
                {hasPreOrder && (
                  <>
                    <div className="flex items-center justify-between text-[11px] text-[#71594D]">
                      <span>Cake Subtotal:</span>
                      <span className="font-mono font-semibold text-[#1D1B19]">
                        {subtotal.toLocaleString("vi-VN")} VND
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[#71594D]">
                      <span>
                        {handoffMethod === "DELIVERY"
                          ? isFreeDelivery
                            ? `Home Delivery (Free ${deliveryDistanceKm <= FREE_DELIVERY_RADIUS_KM ? "≤ 2km" : "≥ 500k"}):`
                            : "Home Delivery Fee:"
                          : "Store Pickup (439 Phan Chau Trinh):"}
                      </span>
                      <span className="font-mono font-semibold text-[#1D1B19]">
                        {shippingFee > 0 ? `+${shippingFee.toLocaleString("vi-VN")} VND` : "Free"}
                      </span>
                    </div>
                  </>
                )}
                <div className="flex items-center justify-between text-[11px] text-[#2D6A4F]">
                  <span>10% Confectionery VAT:</span>
                  <span className="font-mono font-semibold">
                    (Included: {Math.round(subtotal - subtotal / 1.1).toLocaleString("vi-VN")} VND)
                  </span>
                </div>
                <div className="flex items-baseline justify-between pt-0.5">
                  <span className="font-bold text-xs text-[#1D1B19]">Grand Total:</span>
                  <span className="font-mono text-base font-bold text-[#4C0816]">
                    {grandTotal.toLocaleString("vi-VN")} VND
                  </span>
                </div>
              </div>

              {/* Tender Section */}
              <div className="p-2.5 border-t border-[#7A3E2D]/15 flex flex-col gap-2 bg-white">
                <div className="grid grid-cols-2 gap-1 p-0.5 bg-[#F3EDE9] rounded-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setTenderMethod("cash");
                      setActiveQrTicket(null);
                    }}
                    className={`py-1.5 rounded text-xs font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                      tenderMethod === "cash"
                        ? "bg-[#4C0816] text-white shadow-xs"
                        : "text-[#71594D] hover:text-[#1D1B19]"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[14px]">payments</span>
                    <span>Cash Tender</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTenderMethod("vietqr")}
                    className={`py-1.5 rounded text-xs font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                      tenderMethod === "vietqr"
                        ? "bg-[#4C0816] text-white shadow-xs"
                        : "text-[#71594D] hover:text-[#1D1B19]"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[14px]">qr_code_2</span>
                    <span>Dynamic VietQR</span>
                  </button>
                </div>

                {tenderMethod === "cash" ? (
                  <div className="flex flex-col gap-1.5">
                    <div className="grid grid-cols-3 gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setCashGiven(grandTotal);
                          setCashManuallyEdited(false);
                        }}
                        className="h-6.5 bg-[#FDDCCC] text-[#4C0816] rounded text-[10px] font-bold hover:bg-[#fed6c2] cursor-pointer"
                      >
                        Exact ({Math.round(grandTotal / 1000)}k)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCashGiven(200000);
                          setCashManuallyEdited(true);
                        }}
                        className="h-6.5 bg-[#FFF8F4] border border-[#7A3E2D]/20 rounded text-[10px] font-bold text-[#1D1B19] hover:bg-white cursor-pointer"
                      >
                        200,000 đ
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCashGiven(500000);
                          setCashManuallyEdited(true);
                        }}
                        className="h-6.5 bg-[#FFF8F4] border border-[#7A3E2D]/20 rounded text-[10px] font-bold text-[#1D1B19] hover:bg-white cursor-pointer"
                      >
                        500,000 đ
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 items-center bg-[#F9F2EE] px-2.5 py-1.5 rounded-lg border border-[#7A3E2D]/15">
                      <div className="flex flex-col">
                        <label className="text-[9px] text-[#71594D] font-bold">Cash Given:</label>
                        <input
                          type="number"
                          value={cashGiven}
                          onChange={(e) => {
                            setCashGiven(Number(e.target.value));
                            setCashManuallyEdited(true);
                          }}
                          className="w-full h-7 px-1.5 bg-white border border-[#7A3E2D]/25 rounded font-mono text-[11px] font-bold text-[#1D1B19] outline-none focus:border-[#4C0816]"
                        />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[9px] text-[#2D6A4F] font-bold">Change Due:</span>
                        <div
                          className={`h-7 rounded px-1.5 flex items-center justify-between font-mono font-bold text-[11px] ${
                            isCashInsufficient
                              ? "bg-red-100 text-red-700 border border-red-200"
                              : "bg-[#D8F3DC] text-[#2D6A4F] border border-[#B7E4C7]"
                          }`}
                        >
                          {isCashInsufficient ? (
                            <span className="text-[9px]">Short {(grandTotal - cashGiven).toLocaleString()} đ</span>
                          ) : (
                            <span>{changeDue.toLocaleString("vi-VN")} đ</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleSubmitCounterTicket}
                      disabled={submitting || cart.length === 0 || isCashInsufficient}
                      className={`w-full h-9 text-white font-bold rounded-lg shadow-xs transition-all flex items-center justify-center gap-1.5 text-xs ${
                        submitting || cart.length === 0 || isCashInsufficient
                          ? "bg-stone-300 text-stone-500 cursor-not-allowed shadow-none"
                          : "bg-[#4C0816] hover:bg-[#280006] cursor-pointer"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[15px]">point_of_sale</span>
                      <span>
                        {submitting
                          ? "Recording Sale..."
                          : hasPreOrder
                          ? "Confirm Pre-Order & Send to Kitchen"
                          : "Finalize Cash Sale & Print Receipt"}
                      </span>
                    </button>
                  </div>
                ) : activeQrTicket ? (
                  <div className="flex flex-col gap-2 bg-[#FFF8F4] p-2.5 rounded-xl border border-[#7A3E2D]/20">
                    <div className="flex items-center gap-3">
                      <div className="w-24 h-24 sm:w-28 sm:h-28 aspect-square bg-white p-1.5 rounded-xl border border-[#7A3E2D]/25 flex items-center justify-center shrink-0 shadow-xs">
                        <img
                          src={activeQrTicket.qrDataUrl || activeQrTicket.vietqrUrl}
                          alt="Dynamic VietQR SePay"
                          className="w-full h-full object-contain"
                        />
                      </div>

                      <div className="flex flex-col flex-1 min-w-0 leading-tight">
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span>
                          <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">
                            Awaiting SePay Transfer
                          </span>
                        </div>
                        <span className="font-mono text-sm sm:text-base font-bold text-[#4C0816]">
                          {activeQrTicket.amount.toLocaleString("vi-VN")} VND
                        </span>
                        <div className="mt-1 pt-1 border-t border-[#7A3E2D]/15 flex flex-col gap-0.5 text-[10px] text-[#544243]">
                          <div className="flex items-center justify-between">
                            <span>Ticket:</span>
                            <strong className="font-mono text-[#1D1B19]">#{activeQrTicket.ticketCode}</strong>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>Account:</span>
                            <strong className="font-mono text-[#1D1B19]">{activeQrTicket.accountNumber}</strong>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>Memo:</span>
                            <span className="font-mono bg-white px-1.5 py-0.2 rounded border border-[#7A3E2D]/20 font-bold text-[#4C0816]">
                              {activeQrTicket.cleanMemo}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={simulatingQr}
                      onClick={handleSimulateQrPaid}
                      className="w-full h-8 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <span className="material-symbols-outlined text-[15px]">verified</span>
                      <span>{simulatingQr ? "Confirming Webhook..." : "Simulate SePay Payment (Demo)"}</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmitCounterTicket}
                    disabled={submitting || cart.length === 0}
                    className={`w-full h-9 text-white font-bold rounded-lg shadow-xs transition-all flex items-center justify-center gap-1.5 text-xs ${
                      submitting || cart.length === 0
                        ? "bg-stone-300 text-stone-500 cursor-not-allowed shadow-none"
                        : "bg-[#4C0816] hover:bg-[#280006] cursor-pointer"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[15px]">qr_code_2</span>
                    <span>{submitting ? "Generating QR..." : "Generate Dynamic VietQR Ticket"}</span>
                  </button>
                )}
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Floating Ticket Trigger */}
      {!isTicketOpen && totalItems > 0 && (
        <button
          type="button"
          onClick={() => setIsTicketOpen(true)}
          className="fixed bottom-6 right-6 z-40 h-13 px-5 rounded-full bg-[#4C0816] text-[#FFF8F4] font-bold text-xs shadow-2xl flex items-center gap-3 hover:bg-[#280006] hover:scale-105 active:scale-95 transition-all border-2 border-[#E8C176] cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px]">shopping_basket</span>
          <span>View Ticket ({totalItems})</span>
          <span className="font-mono font-bold bg-[#E8C176] text-[#280006] px-2 py-0.5 rounded-full text-[11px]">
            {grandTotal.toLocaleString("vi-VN")} đ
          </span>
        </button>
      )}

      {/* COUNTER ITEM OPTIONS MODAL (Size + Board Lettering, Zero Frosting Picker) */}
      {configCake && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmConfigModal}
            className="bg-white w-full max-w-md rounded-2xl p-5 shadow-2xl border border-[#7A3E2D]/25 flex flex-col gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#71594D]">
                  {configCake.fulfillmentType === "PRE_ORDER"
                    ? "Counter Pre-Order (Kitchen & Decor)"
                    : "Showcase Cake Options"}
                </span>
                <h3 className="font-display text-base font-bold text-[#4C0816] leading-snug">
                  {configCake.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setConfigCake(null)}
                className="w-7 h-7 rounded-full bg-[#FFF8F4] text-[#71594D] hover:text-[#4C0816] flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-[#280006] block">
                {configCake.fulfillmentType === "READY_TO_EAT"
                  ? "1. Showcase Takeaway Portion"
                  : "1. Select Cake Size"}
              </label>
              {configCake.fulfillmentType === "READY_TO_EAT" ? (
                <div className="px-3 py-2.5 rounded-xl border border-[#7A3E2D]/30 bg-[#FFF8F4] flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#4C0816]">Fixed Showcase Instant Takeaway</span>
                  <span className="font-mono font-bold text-[#4C0816]">
                    {configCake.basePrice.toLocaleString("vi-VN")} đ
                  </span>
                </div>
              ) : (
                <div className="flex flex-col gap-1.5 max-h-44 overflow-y-auto pr-0.5">
                  {dynamicSizeTiers.map((tier) => {
                    const active = configSizeCm === tier.cm;
                    const tierPrice = configCake.basePrice + tier.extraPrice;
                    return (
                      <button
                        key={tier.cm}
                        type="button"
                        onClick={() => setConfigSizeCm(tier.cm)}
                        className={`px-3 py-2 rounded-xl border text-left flex items-center justify-between text-xs cursor-pointer ${
                          active
                            ? "bg-[#fddccc]/80 border-[#7A3E2D] font-bold text-[#4C0816]"
                            : "bg-[#FFF8F4] border-[#7A3E2D]/20 text-[#1D1B19]"
                        }`}
                      >
                        <span>{tier.label}</span>
                        <span className="font-mono">
                          {tierPrice.toLocaleString("vi-VN")} đ ({tier.badge})
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#280006] block">
                2. Board Lettering (Free)
              </label>
              <input
                type="text"
                maxLength={35}
                value={configLettering}
                onChange={(e) => setConfigLettering(e.target.value)}
                placeholder="e.g., Happy Birthday Minh"
                className="w-full h-9 px-3 rounded-xl border border-[#7A3E2D]/25 text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
              />
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#7A3E2D]/15">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#71594D]">Qty:</span>
                <div className="inline-flex items-center border border-[#7A3E2D]/30 rounded-full bg-[#FFF8F4]">
                  <button
                    type="button"
                    onClick={() => setConfigQty((q) => Math.max(1, q - 1))}
                    className="w-7 h-7 flex items-center justify-center text-[#4C0816] font-bold cursor-pointer"
                  >
                    -
                  </button>
                  <span className="w-6 text-center text-xs font-bold">{configQty}</span>
                  <button
                    type="button"
                    onClick={() => setConfigQty((q) => Math.min(10, q + 1))}
                    className="w-7 h-7 flex items-center justify-center text-[#4C0816] font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="h-9 px-5 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold cursor-pointer"
              >
                Add to Ticket
              </button>
            </div>
          </form>
        </div>
      )}

      {/* REAL DB COUNTER RECEIPT MODAL */}
      {receiptData && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-2xl p-5 shadow-2xl border border-[#7A3E2D]/25 flex flex-col gap-3.5">
            <div className="text-center pb-3 border-b border-dashed border-[#7A3E2D]/30 flex flex-col items-center gap-1">
              <div className="w-9 h-9 rounded-full bg-[#4C0816] text-white flex items-center justify-center mb-1 shadow-xs">
                <span className="material-symbols-outlined text-[18px]">receipt_long</span>
              </div>
              <h3 className="font-display text-base font-bold text-[#4C0816] tracking-tight">
                CUSTOMCAKEAI ATELIER
              </h3>
              <p className="text-[10px] text-[#71594D]">
                Da Nang Flagship Counter • 439 Phan Chau Trinh
              </p>
              <div className="flex items-center justify-center gap-2 text-[10px] font-mono text-[#71594D] mt-1">
                <span className="font-bold text-[#1D1B19]">{receiptData.receiptCode}</span>
                <span>•</span>
                <span>{receiptData.timestamp}</span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold mt-1">
                {receiptData.orderStatus === "APPROVED_FOR_PRODUCTION"
                  ? "Paid • Dispatched to Kitchen & Decor"
                  : "Paid & Settled at Counter"}
              </span>
            </div>

            {receiptData.hasPreOrder && (
              <div className="bg-[#FFF8F4] border border-[#7A3E2D]/20 rounded-xl p-2.5 flex flex-col gap-1 text-[10px] text-[#544243]">
                <div className="flex justify-between gap-2">
                  <span>Customer:</span>
                  <strong className="text-[#1D1B19] text-right">
                    {receiptData.customerName}
                    {receiptData.customerPhone ? ` • ${receiptData.customerPhone}` : ""}
                  </strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Handoff:</span>
                  <strong className="text-[#4C0816] text-right">
                    {receiptData.fulfillmentType === "DELIVERY" ? "Home Delivery" : "Store Pickup Later"}
                  </strong>
                </div>
                {receiptData.fulfillmentType === "DELIVERY" && receiptData.deliveryAddress && (
                  <div className="flex justify-between gap-2">
                    <span>Address:</span>
                    <span className="text-[#1D1B19] text-right font-medium max-w-[200px]">
                      {receiptData.deliveryAddress}
                    </span>
                  </div>
                )}
                {receiptData.dueTime && (
                  <div className="flex justify-between gap-2">
                    <span>Scheduled Time:</span>
                    <strong className="font-mono text-[#1D1B19]">
                      {formatDueDisplay(receiptData.dueTime)}
                    </strong>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col gap-1.5 py-1 text-xs max-h-44 overflow-y-auto">
              {receiptData.items.map((it) => (
                <div key={it.lineKey} className="flex justify-between items-start text-[11px] leading-tight">
                  <div className="flex flex-col max-w-[200px]">
                    <span className="font-bold text-[#1D1B19]">{it.name}</span>
                    <span className="text-[9px] text-[#71594D] font-mono">
                      {it.qty} x {it.unitPrice.toLocaleString("vi-VN")} đ
                      {it.letteringText ? ` • "${it.letteringText}"` : ""}
                    </span>
                  </div>
                  <span className="font-mono font-bold text-[#1D1B19]">
                    {(it.qty * it.unitPrice).toLocaleString("vi-VN")} đ
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-2.5 border-t border-dashed border-[#7A3E2D]/30 flex flex-col gap-1 text-[11px]">
              {receiptData.hasPreOrder && (
                <>
                  <div className="flex justify-between text-[#544243] text-[10px]">
                    <span>Cake Subtotal:</span>
                    <span className="font-mono">{receiptData.cakeSubtotal.toLocaleString("vi-VN")} VND</span>
                  </div>
                  <div className="flex justify-between text-[#544243] text-[10px]">
                    <span>Delivery Fee:</span>
                    <span className="font-mono">
                      {receiptData.shippingFee > 0
                        ? `+${receiptData.shippingFee.toLocaleString("vi-VN")} VND`
                        : "Free"}
                    </span>
                  </div>
                </>
              )}
              <div className="flex justify-between text-[#2D6A4F] text-[10px]">
                <span>10% Confectionery VAT:</span>
                <span className="font-mono">
                  Included ({Math.round((receiptData.cakeSubtotal || receiptData.subtotal) - (receiptData.cakeSubtotal || receiptData.subtotal) / 1.1).toLocaleString("vi-VN")} VND)
                </span>
              </div>
              <div className="flex justify-between text-[#4C0816] font-bold text-xs pt-0.5">
                <span>Grand Total:</span>
                <span className="font-mono text-sm">{receiptData.subtotal.toLocaleString("vi-VN")} VND</span>
              </div>
              <div className="flex justify-between text-[#1D1B19] pt-1 text-[10px]">
                <span>Payment Method:</span>
                <span className="font-bold uppercase">
                  {receiptData.tenderMethod === "cash" ? "Cash Tendered" : "Dynamic VietQR (SePay)"}
                </span>
              </div>
              {receiptData.tenderMethod === "cash" && (
                <>
                  <div className="flex justify-between text-[#544243] text-[10px]">
                    <span>Cash Tendered:</span>
                    <span className="font-mono">{receiptData.cashGiven.toLocaleString("vi-VN")} VND</span>
                  </div>
                  <div className="flex justify-between text-[#2D6A4F] font-bold text-[10px]">
                    <span>Change Returned:</span>
                    <span className="font-mono">{receiptData.changeDue.toLocaleString("vi-VN")} VND</span>
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 h-8.5 rounded-lg border border-[#7A3E2D]/30 bg-[#FFF8F4] hover:bg-[#ebdcd4] text-[#4C0816] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[15px]">print</span>
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={handleStartNewOrder}
                className="flex-1 h-8.5 rounded-lg bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
              >
                <span className="material-symbols-outlined text-[15px]">add_circle</span>
                <span>New Ticket</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default CounterCashierCheckout;
