export interface DiameterPricing {
  sizeCm: number;
  servings: string;
  basePrice: number;
  isActive: boolean;
}

export interface TierPricing {
  tiers: number;
  structureFee: number;
  description: string;
  isActive: boolean;
}

export interface AccessoryPricing {
  id: string;
  name: string;
  price: number;
  inStock: boolean;
  category: "Candle" | "Topper" | "Ribbon" | "Box" | "Special";
}

export interface Voucher {
  id: string;
  code: string;
  discountPercent: number; // custom flexible percent set by owner
  validUntil: string;
  timesRedeemed: number;
  maxRedemptions: number; // simple clear terminology
  isActive: boolean;
}
