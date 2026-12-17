import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { OrderItem } from "@/types/order";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";

export interface Voucher {
  code: string;
  type: "PERCENT" | "FIXED";
  value: number;
  minOrderValue?: number;
  maxDiscountAmount?: number;
  description: string;
}

const AVAILABLE_VOUCHERS: Record<string, Voucher> = {
  ATELIER10: {
    code: "ATELIER10",
    type: "PERCENT",
    value: 10,
    description: "10% off artisan cake subtotal (Atelier Welcome Privilege)",
  },
  SWEETAI: {
    code: "SWEETAI",
    type: "FIXED",
    value: 50000,
    description: "50,000 VND off celebration cake order",
  },
  DANANGVIP: {
    code: "DANANGVIP",
    type: "PERCENT",
    value: 15,
    description: "15% off VIP Da Nang gourmet bakes",
  },
  SUMMER20: {
    code: "SUMMER20",
    type: "PERCENT",
    value: 20,
    description: "20% off seasonal celebration cakes",
  },
};

const syncVouchersFromBackend = async () => {
  if (typeof window === "undefined") return;
  try {
    const res = await fetch(`${API_BASE}/client/vouchers/active`, { cache: "no-store" });
    const json = await res.json();
    if (json.status === 1 && Array.isArray(json.data)) {
      for (const v of json.data) {
        const isActive = !v.status || v.status === "ACTIVE" || v.is_active === true;
        if (isActive && v.code) {
          const clean = String(v.code).trim().toUpperCase();
          const dType = (v.discountType || v.discount_type || "PERCENT").toUpperCase();
          const dVal = Number(v.discountValue ?? v.discount_value ?? 10);
          AVAILABLE_VOUCHERS[clean] = {
            code: clean,
            type: dType === "FIXED" ? "FIXED" : "PERCENT",
            value: dVal,
            minOrderValue: Number(v.minOrderValue ?? v.min_order_value ?? 0),
            maxDiscountAmount: Number(v.maxDiscountAmount ?? v.max_discount_amount ?? 500000),
            description: v.description || `${dVal}% promotional discount`,
          };
        }
      }
    }
  } catch {}
};

if (typeof window !== "undefined") {
  syncVouchersFromBackend();
}

export const isItemSnackOrBeverage = (item: OrderItem): boolean => {
  if (item.category === "Snacks" || item.category === "Snacks & Beverages") return true;
  if (item.cakeId && item.cakeId.startsWith("SB-")) return true;
  const name = (item.cakeName || "").toLowerCase();
  return (
    name.includes("macaron") ||
    name.includes("financier") ||
    name.includes("cookie") ||
    name.includes("sable") ||
    name.includes("snack") ||
    name.includes("bites")
  );
};

export interface SnackBeverageDeliveryStatus {
  hasSnacksOrBeverages: boolean;
  isOnlySnacksOrBeverages: boolean;
  snackTotal: number;
  hasMainCake: boolean;
  isUnderMinimum: boolean;
  minOrderRequired: number;
  remainingToMin: number;
}

export interface DeliveryInfo {
  fulfillmentType: "delivery" | "pickup";
  streetAddress: string;
  district: string;
  distanceKm: number;
  lat: number;
  lng: number;
  placeId: string;
  trafficCondition?: "NORMAL" | "MODERATE" | "HEAVY";
  trafficStatusText?: string;
  trafficSubtext?: string;
}

export const DEFAULT_DELIVERY_INFO: DeliveryInfo = {
  fulfillmentType: "delivery",
  streetAddress: "",
  district: "Hai Chau District",
  distanceKm: 0,
  lat: 16.0396,
  lng: 108.2178,
  placeId: "",
};

const EXPRESS_STORAGE_KEY = "customcakeai_express_checkout_item";

const readSessionExpressItem = (): OrderItem | null => {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(EXPRESS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as OrderItem) : null;
  } catch {
    return null;
  }
};

interface CartState {
  ownerKey: string | null;
  items: OrderItem[];
  expressItem: OrderItem | null;
  appliedVoucher: Voucher | null;
  deliveryInfo: DeliveryInfo;
  setDeliveryInfo: (info: Partial<DeliveryInfo>) => void;
  setFulfillmentType: (type: "delivery" | "pickup") => void;
  resetForAccountSwitch: (nextOwnerKey: string | null) => void;
  syncAccountOwner: (nextOwnerKey: string | null) => void;
  addItem: (item: OrderItem) => void;
  startExpressCheckout: (item: OrderItem) => void;
  clearExpressItem: () => void;
  updateQuantity: (id: string, delta: number) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
  applyVoucher: (code: string) => { success: boolean; message: string };
  applyVoucherAsync: (code: string, subtotalOverride?: number) => Promise<{ success: boolean; message: string }>;
  removeVoucher: () => void;
  getCakeSubtotal: () => number;
  getCakeTotal: () => number;
  getDiscountAmount: () => number;
  getTaxAmount: () => number;
  getShippingFee: () => number;
  getGrandTotal: () => number;
  isFreeShippingEligible: () => boolean;
  getFreeShippingRemaining: () => number;
  getFreeShippingProgress: () => number;
  getSnackBeverageDeliveryStatus: () => SnackBeverageDeliveryStatus;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      ownerKey: null,
      items: [],
  expressItem: readSessionExpressItem(),
  appliedVoucher: null,
  deliveryInfo: { ...DEFAULT_DELIVERY_INFO },

  resetForAccountSwitch: (nextOwnerKey) => {
    if (typeof window !== "undefined") {
      try {
        sessionStorage.removeItem(EXPRESS_STORAGE_KEY);
        localStorage.removeItem("customcakeai_recent_orders");
      } catch {}
    }
    set({
      ownerKey: nextOwnerKey,
      items: [],
      expressItem: null,
      appliedVoucher: null,
      deliveryInfo: { ...DEFAULT_DELIVERY_INFO },
    });
  },

  syncAccountOwner: (nextOwnerKey) => {
    const prevOwner = get().ownerKey;
    const normalizedPrev = prevOwner ? prevOwner.trim().toLowerCase() : null;
    const normalizedNext = nextOwnerKey ? nextOwnerKey.trim().toLowerCase() : null;

    if (normalizedPrev === normalizedNext) {
      return;
    }

    // Switching from one logged-in account to another (or logging out to guest):
    // wipe cart items, express item, voucher, delivery address, and recent order cache
    // so Account A's data can NEVER leak into Account B.
    if (normalizedPrev !== null) {
      get().resetForAccountSwitch(normalizedNext);
      return;
    }

    // Guest -> Logged-in account: claim guest cart for this account,
    // but reset deliveryInfo so any stale address from a previous session cannot bleed in.
    set({
      ownerKey: normalizedNext,
      deliveryInfo: { ...DEFAULT_DELIVERY_INFO },
    });
  },

  startExpressCheckout: (item) => {
    if (typeof window !== "undefined") {
      try {
        sessionStorage.setItem(EXPRESS_STORAGE_KEY, JSON.stringify(item));
      } catch {}
    }
    set({ expressItem: item });
  },

  clearExpressItem: () => {
    if (typeof window !== "undefined") {
      try {
        sessionStorage.removeItem(EXPRESS_STORAGE_KEY);
      } catch {}
    }
    set({ expressItem: null });
  },

  setDeliveryInfo: (info) =>
    set((state) => ({
      deliveryInfo: { ...state.deliveryInfo, ...info },
    })),

  setFulfillmentType: (type) =>
    set((state) => ({
      deliveryInfo: { ...state.deliveryInfo, fulfillmentType: type },
    })),

  addItem: (item) =>
    set((state) => {
      const matchIndex = state.items.findIndex((existing) => {
        const sameCake =
          (item.cakeId && existing.cakeId && item.cakeId === existing.cakeId) ||
          item.cakeName === existing.cakeName;
        const sameBlueprint =
          (item.customization?.blueprintId || "") ===
          (existing.customization?.blueprintId || "");
        const sameSize =
          item.customization?.size === existing.customization?.size;
        const sameFrosting =
          (item.customization?.frostingColor || "").trim().toLowerCase() ===
          (existing.customization?.frostingColor || "").trim().toLowerCase();
        const sameLettering =
          (item.customization?.letteringText || "").trim().toLowerCase() ===
          (existing.customization?.letteringText || "").trim().toLowerCase();

        return sameCake && sameBlueprint && sameSize && sameFrosting && sameLettering;
      });

      if (matchIndex > -1) {
        const updated = [...state.items];
        updated[matchIndex] = {
          ...updated[matchIndex],
          quantity: updated[matchIndex].quantity + item.quantity,
        };
        return { items: updated };
      }

      return { items: [...state.items, item] };
    }),

  updateQuantity: (id, delta) =>
    set((state) => ({
      items: state.items
        .map((i) => {
          if (i.id === id) {
            const nextQty = i.quantity + delta;
            return nextQty > 0 ? { ...i, quantity: nextQty } : null;
          }
          return i;
        })
        .filter(Boolean) as OrderItem[],
    })),

  removeItem: (id) =>
    set((state) => ({
      items: state.items.filter((i) => i.id !== id),
    })),

  clearCart: () => set({ items: [], appliedVoucher: null }),

  applyVoucher: (rawCode) => {
    const cleanCode = rawCode.trim().toUpperCase();
    if (!cleanCode) {
      return { success: false, message: "Please enter a voucher code" };
    }

    const found = AVAILABLE_VOUCHERS[cleanCode];
    if (found) {
      const subtotal = get().getCakeSubtotal();
      if (found.minOrderValue && subtotal > 0 && subtotal < found.minOrderValue) {
        return {
          success: false,
          message: `Minimum order of ${found.minOrderValue.toLocaleString("vi-VN")} VND required for ${cleanCode}`,
        };
      }
      set({ appliedVoucher: found });
      return {
        success: true,
        message: `Voucher applied: ${found.description}`,
      };
    }

    get().applyVoucherAsync(cleanCode);
    return {
      success: false,
      message: "Checking voucher in database... Please click Apply again if newly created.",
    };
  },

  applyVoucherAsync: async (rawCode, subtotalOverride) => {
    const cleanCode = rawCode.trim().toUpperCase();
    if (!cleanCode) {
      return { success: false, message: "Please enter a voucher code" };
    }
    try {
      const subtotal =
        typeof subtotalOverride === "number" && subtotalOverride > 0
          ? subtotalOverride
          : get().getCakeSubtotal() || 200000;
      const res = await fetch(
        `${API_BASE}/client/vouchers/validate?code=${encodeURIComponent(cleanCode)}&subtotal=${subtotal}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (res.ok && json.status === 1 && json.data && json.data.valid !== false) {
        const d = json.data;
        const rawType = String(d.type ?? d.discountType ?? "PERCENT").toUpperCase();
        const rawValue = Number(d.value ?? d.discountValue ?? 0);
        const rawMin = Number(d.min_order_value ?? d.minOrderValue ?? 0);
        const rawMax = Number(d.max_discount_amount ?? d.maxDiscountAmount ?? 0);
        const v: Voucher = {
          code: String(d.code || cleanCode).toUpperCase(),
          type: rawType === "FIXED" ? "FIXED" : "PERCENT",
          value: rawValue,
          minOrderValue: rawMin,
          maxDiscountAmount: rawMax > 0 ? rawMax : undefined,
          description:
            d.description ||
            (rawType === "FIXED"
              ? `${rawValue.toLocaleString("vi-VN")} VND discount`
              : `${rawValue}% discount`),
        };
        AVAILABLE_VOUCHERS[v.code] = v;
        set({ appliedVoucher: v });
        return {
          success: true,
          message:
            typeof json.message === "string" && json.message
              ? json.message
              : `Voucher applied: ${v.description}`,
        };
      }
      const errMsg =
        typeof json.detail === "string"
          ? json.detail
          : (typeof json.message === "string" ? json.message : "Invalid or expired voucher code.");
      return { success: false, message: errMsg };
    } catch {
      return { success: false, message: "Unable to validate voucher code right now." };
    }
  },

  removeVoucher: () => set({ appliedVoucher: null }),

  getCakeSubtotal: () => {
    return get().items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  },

  getCakeTotal: () => {
    return get().getCakeSubtotal();
  },

  getDiscountAmount: () => {
    const subtotal = get().getCakeSubtotal();
    const v = get().appliedVoucher;
    if (!v || subtotal <= 0) return 0;
    if (v.minOrderValue && subtotal < v.minOrderValue) return 0;
    if (v.type === "PERCENT") {
      const raw = Math.round((subtotal * v.value) / 100);
      return v.maxDiscountAmount ? Math.min(raw, v.maxDiscountAmount) : raw;
    }
    return Math.min(v.value, subtotal);
  },

  getTaxAmount: () => {
    const subtotal = get().getCakeSubtotal();
    const discount = get().getDiscountAmount();
    const taxableBase = Math.max(0, subtotal - discount);
    return Math.round(taxableBase - taxableBase / 1.1);
  },

  getShippingFee: () => {
    const { deliveryInfo } = get();
    const subtotal = get().getCakeSubtotal();
    if (subtotal === 0) return 0;
    if (deliveryInfo.fulfillmentType === "pickup") return 0;

    if (subtotal >= 500000 && deliveryInfo.distanceKm <= 10.0) {
      return 0;
    }

    if (deliveryInfo.distanceKm > 10.0) {
      return 0;
    }

    if (deliveryInfo.distanceKm <= 2.0) {
      return 0;
    }
    return 15000;
  },

  getGrandTotal: () => {
    const subtotal = get().getCakeSubtotal();
    const discount = get().getDiscountAmount();
    const taxableBase = Math.max(0, subtotal - discount);
    const shipping = get().getShippingFee();
    return taxableBase + shipping;
  },

  isFreeShippingEligible: () => {
    return get().getCakeSubtotal() >= 500000;
  },

  getFreeShippingRemaining: () => {
    return Math.max(0, 500000 - get().getCakeSubtotal());
  },

  getFreeShippingProgress: () => {
    const subtotal = get().getCakeSubtotal();
    return Math.min(100, Math.round((subtotal / 500000) * 100));
  },

  getSnackBeverageDeliveryStatus: () => {
    const items = get().items;
    if (items.length === 0) {
      return {
        hasSnacksOrBeverages: false,
        isOnlySnacksOrBeverages: false,
        snackTotal: 0,
        hasMainCake: false,
        isUnderMinimum: false,
        minOrderRequired: 100000,
        remainingToMin: 0,
      };
    }

    let snackTotal = 0;
    let mainCakeCount = 0;
    let snackCount = 0;

    for (const item of items) {
      if (isItemSnackOrBeverage(item)) {
        snackTotal += item.price * item.quantity;
        snackCount += 1;
      } else {
        mainCakeCount += 1;
      }
    }

    const hasSnacksOrBeverages = snackCount > 0;
    const isOnlySnacksOrBeverages = snackCount > 0 && mainCakeCount === 0;
    const isUnderMinimum = isOnlySnacksOrBeverages && snackTotal < 100000;
    const remainingToMin = Math.max(0, 100000 - snackTotal);

    return {
      hasSnacksOrBeverages,
      isOnlySnacksOrBeverages,
      snackTotal,
      hasMainCake: mainCakeCount > 0,
      isUnderMinimum,
      minOrderRequired: 100000,
      remainingToMin,
    };
  },
    }),
    {
      name: "customcakeai_cart_v1",
      version: 2,
      storage: createJSONStorage(() => localStorage),
      migrate: (persistedState: any, version: number) => {
        if (!persistedState || version < 2) {
          // Purge legacy unowned deliveryInfo from v1 so stale addresses never leak across accounts
          return {
            ownerKey: null,
            items: Array.isArray(persistedState?.items) ? persistedState.items : [],
            appliedVoucher: null,
            deliveryInfo: { ...DEFAULT_DELIVERY_INFO },
          };
        }
        return persistedState;
      },
      partialize: (state) => ({
        ownerKey: state.ownerKey,
        items: state.items,
        appliedVoucher: state.appliedVoucher,
        deliveryInfo: state.deliveryInfo,
      }),
    }
  )
);
