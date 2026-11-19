import { DiameterPricing, TierPricing, AccessoryPricing, Voucher } from "@/types/pricing";

export const mockDiameters: DiameterPricing[] = [
  { sizeCm: 16, servings: "4-6 pax", basePrice: 250000, isActive: true },
  { sizeCm: 18, servings: "6-8 pax", basePrice: 290000, isActive: true },
  { sizeCm: 20, servings: "8-10 pax", basePrice: 350000, isActive: true },
  { sizeCm: 22, servings: "10-12 pax", basePrice: 420000, isActive: true },
  { sizeCm: 24, servings: "12-15 pax", basePrice: 500000, isActive: true }
];

export const mockTiers: TierPricing[] = [
  { tiers: 1, structureFee: 0, description: "Single-tier celebration cake", isActive: true },
  { tiers: 2, structureFee: 80000, description: "2-tier reinforced dowel structure", isActive: true }
];

export const mockAccessories: AccessoryPricing[] = [
  { id: "ACC-01", name: "Gold Acrylic 'Happy Birthday' Topper", price: 35000, inStock: true, category: "Topper" },
  { id: "ACC-02", name: "Artisan Number Candle (Set 0-9)", price: 15000, inStock: true, category: "Candle" },
  { id: "ACC-03", name: "Burgundy Silk Satin Ribbon", price: 20000, inStock: true, category: "Ribbon" },
  { id: "ACC-04", name: "Fresh Strawberry & Blueberries Basket", price: 30000, inStock: true, category: "Special" },
  { id: "ACC-05", name: "Luxury Crystal Clear Acrylic Box", price: 45000, inStock: true, category: "Box" }
];

export const mockVouchers: Voucher[] = [
  { id: "VOUCHER-01", code: "SWEETCAKE10", discountPercent: 10, validUntil: "2026-12-31", timesRedeemed: 42, maxRedemptions: 100, isActive: true },
  { id: "VOUCHER-02", code: "HAPPYBDAY15", discountPercent: 15, validUntil: "2026-11-30", timesRedeemed: 28, maxRedemptions: 50, isActive: true },
  { id: "VOUCHER-03", code: "VIPAUTUMN20", discountPercent: 20, validUntil: "2026-10-31", timesRedeemed: 15, maxRedemptions: 30, isActive: true }
];
