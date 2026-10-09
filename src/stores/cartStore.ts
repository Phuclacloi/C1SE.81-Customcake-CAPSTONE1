import { create } from "zustand";
import { OrderItem } from "@/types/order";

export interface Voucher {
  code: string;
  type: "PERCENT" | "FIXED";
  value: number;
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
    name.includes("ăn vặt")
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
  streetAddress: "Tòa nhà G trường đại học Duy Tân, Hoàng Minh Thảo, Hòa Khánh Nam, Liên Chiểu, Đà Nẵng",
  district: "Liên Chiểu District, Da Nang City",
  distanceKm: 9.1,
  lat: 16.0602,
  lng: 108.1565,
  placeId: "dtu-1",
  trafficCondition: "MODERATE",
  trafficStatusText: "Moderate traffic via Tôn Đức Thắng",
  trafficSubtext: "Estimated 10-15 mins transit from 439 Phan Châu Trinh • 9.1 km real road route",
};

interface CartState {
  items: OrderItem[];
  appliedVoucher: Voucher | null;
  deliveryInfo: DeliveryInfo;
  setDeliveryInfo: (info: Partial<DeliveryInfo>) => void;
  setFulfillmentType: (type: "delivery" | "pickup") => void;
  addItem: (item: OrderItem) => void;
  updateQuantity: (id: string, delta: number) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
  applyVoucher: (code: string) => { success: boolean; message: string };
  removeVoucher: () => void;
  getCakeSubtotal: () => number;
  getCakeTotal: () => number; // backward compatibility alias
  getDiscountAmount: () => number;
  getTaxAmount: () => number; // 10% VAT
  getShippingFee: () => number;
  getGrandTotal: () => number;
  isFreeShippingEligible: () => boolean;
  getFreeShippingRemaining: () => number;
  getFreeShippingProgress: () => number;
  getSnackBeverageDeliveryStatus: () => SnackBeverageDeliveryStatus;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  appliedVoucher: null,
  deliveryInfo: DEFAULT_DELIVERY_INFO,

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
      // Find matching item by cake identification and configuration specs
      const matchIndex = state.items.findIndex((existing) => {
        const sameCake =
          (item.cakeId && existing.cakeId && item.cakeId === existing.cakeId) ||
          item.cakeName === existing.cakeName;
        const sameSize =
          item.customization?.size === existing.customization?.size;
        const sameFrosting =
          (item.customization?.frostingColor || "").trim().toLowerCase() ===
          (existing.customization?.frostingColor || "").trim().toLowerCase();
        const sameLettering =
          (item.customization?.letteringText || "").trim().toLowerCase() ===
          (existing.customization?.letteringText || "").trim().toLowerCase();

        return sameCake && sameSize && sameFrosting && sameLettering;
      });

      if (matchIndex > -1) {
        // Stacking quantities for duplicate configuration
        const updated = [...state.items];
        updated[matchIndex] = {
          ...updated[matchIndex],
          quantity: updated[matchIndex].quantity + item.quantity,
        };
        return { items: updated };
      }

      // Non-duplicate item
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
      set({ appliedVoucher: found });
      return {
        success: true,
        message: `Voucher applied: ${found.description}`,
      };
    }

    return {
      success: false,
      message: "Invalid or expired voucher code. Try ATELIER10 or SWEETAI",
    };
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
    if (v.type === "PERCENT") {
      return Math.round((subtotal * v.value) / 100);
    }
    return Math.min(v.value, subtotal);
  },

  getTaxAmount: () => {
    const subtotal = get().getCakeSubtotal();
    const discount = get().getDiscountAmount();
    const taxableBase = Math.max(0, subtotal - discount);
    return Math.round(taxableBase * 0.1); // 10% VAT on taxable bakery operating revenue
  },

  getShippingFee: () => {
    const { deliveryInfo } = get();
    const subtotal = get().getCakeSubtotal();
    if (subtotal === 0) return 0;
    if (deliveryInfo.fulfillmentType === "pickup") return 0;

    // Free shipping on orders >= 500K within 10 km
    if (subtotal >= 500000 && deliveryInfo.distanceKm <= 10.0) {
      return 0;
    }

    // Over 10km courier delivery blocked
    if (deliveryInfo.distanceKm > 10.0) {
      return 0;
    }

    // Standard distance rule: <= 2.0 km is FREE; > 2.0 km: (distance - 2.0) * 10,000 VND
    if (deliveryInfo.distanceKm <= 2.0) {
      return 0;
    }
    return Math.round((deliveryInfo.distanceKm - 2.0) * 10000);
  },

  getGrandTotal: () => {
    const subtotal = get().getCakeSubtotal();
    const discount = get().getDiscountAmount();
    const taxableBase = Math.max(0, subtotal - discount);
    const tax = Math.round(taxableBase * 0.1); // 10% VAT
    const shipping = get().getShippingFee();
    return taxableBase + tax + shipping;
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
}));
