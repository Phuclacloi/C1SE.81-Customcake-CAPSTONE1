export type MainCategoryType =
  | "All"
  | "Birthday Cakes"
  | "Wedding Cakes"
  | "Anniversary Cakes"
  | "Snacks"
  | "Snacks & Beverages";

export type CakeSizeOption =
  | "16cm / 4–6 pax"
  | "20cm / 8–10 pax"
  | "24cm / 12–15 pax"
  | "2 Tiers Special"
  | "3 Tiers Grand";

export type SortOption =
  | "bestsellers"
  | "price-asc"
  | "price-desc"
  | "newest";

export interface MenuCakeItem {
  id: string;
  name: string;
  price: number;
  priceFormatted: string;
  size: string;
  desc: string;
  mainCategory: MainCategoryType;
  subCategory?: string;
  sizes: CakeSizeOption[];
  img: string;
  alt: string;
  isBestseller?: boolean;
  isNew?: boolean;
  dailyStock?: number;
  fulfillmentType?: "READY_TO_EAT" | "PRE_ORDER";
  prepTimeMinutes?: number;
}

export interface FilterState {
  mainCategory: MainCategoryType;
  maxPrice: number;
}
