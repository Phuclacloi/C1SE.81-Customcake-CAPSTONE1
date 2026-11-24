export type CakeCategory =
  | "Signature Bestsellers"
  | "Fresh Fruit & Chiffon"
  | "Chocolate Indulgence"
  | "Minimalist & Bento Aesthetic"
  | "Luxury Multitier Wedding"
  | "Artisan Celebration Cakes"
  | "Birthday Cakes"
  | "Gourmet Cheesecakes"
  | "Kids & Fantasy Collection";

export interface CakeItem {
  id: string;
  name: string;
  category: CakeCategory;
  price: number;
  tiers: number;
  size: string;
  flavor: string;
  filename: string;
  url: string;
  description?: string;
  tags?: string[];
  isCustomizable?: boolean;
  dailyStock?: number;
  fulfillmentType?: "READY_TO_EAT" | "PRE_ORDER";
  prepTimeMinutes?: number;
}

export interface CakeCustomizationSpec {
  size: number; // in cm: 16, 18, 20, 22, 24
  tiers: number; // 1 or 2
  spongeFlavor: string;
  frostingColor: string;
  letteringText: string;
  letteringColor: string;
  toppers: string[];
  accessories: string[];
  customConceptImageUrl?: string;
  canvasJson?: any;
  blueprintId?: string;
}

export type CakeShape = "ROUND" | "HEART" | "SQUARE" | "MULTI_TIER";
export type CakeTier = 1 | 2 | 3;
export type SpongeFlavor = "VANILLA" | "CHOCOLATE" | "MATCHA" | "RED_VELVET" | "EARL_GREY";
export type CreamFlavor = "FRESH_CREAM" | "CHEESE_CREAM" | "BUTTERCREAM" | "CHOCO_GANACHE";
export type CakeOccasion = "BIRTHDAY" | "WEDDING" | "ANNIVERSARY" | "BABY_SHOWER" | "CORPORATE" | "OTHER";

export interface CakeAccessory {
  id: string;
  name: string;
  category: "CANDLE" | "TOPPER" | "GIFT_BOX" | "FLOWER" | "FIGURE";
  price: number;
  imageUrl: string;
  inStock: boolean;
}

export interface CakeDesignBlueprint {
  shape: CakeShape;
  sizeDiameterCm: number;
  tiers: CakeTier;
  spongeFlavor: SpongeFlavor;
  creamFlavor: CreamFlavor;
  colorHexCode: string;
  inscriptionText: string;
  inscriptionColorHex: string;
  aiConceptPrompt?: string;
  aiConceptImageUrl?: string;
  custom2DCanvasJson?: string;
  selectedAccessories: {
    accessory: CakeAccessory;
    quantity: number;
  }[];
}

export interface CatalogCakeItem {
  id: string;
  code: string;
  name: string;
  description: string;
  basePrice: number;
  category: CakeOccasion;
  imageUrl: string;
  tags: string[];
  defaultShape: CakeShape;
  defaultDiameterCm: number;
  isPopular?: boolean;
  dailyStock?: number;
  fulfillmentType?: "READY_TO_EAT" | "PRE_ORDER";
  prepTimeMinutes?: number;
}
