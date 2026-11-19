export type MainCategoryType =
  | "All"
  | "Birthday Cakes"
  | "Wedding Cakes"
  | "Anniversary Cakes"
  | "Snacks"
  | "Snacks & Beverages"
  | (string & {});

export interface DynamicCategoryOption {
  value: string;
  label: string;
  icon: string;
  count?: number;
  categoryId?: string;
}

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
  description?: string;
  flavor?: string;
  mainCategory: MainCategoryType;
  categoryLabel?: string;
  rawCategoryName?: string;
  categoryId?: string;
  categoryIcon?: string;
  subCategory?: string;
  sizes: CakeSizeOption[];
  img: string;
  alt: string;
  isBestseller?: boolean;
  isNew?: boolean;
  dailyStock?: number;
  fulfillmentType?: "READY_TO_EAT" | "PRE_ORDER";
  prepTimeMinutes?: number;
  accessories?: Array<{
    id?: string;
    accessory_id?: string;
    name: string;
    category?: string;
    price?: number;
    stock_qty?: number;
    image_url?: string;
  }>;
}

export interface FilterState {
  mainCategory: MainCategoryType;
  maxPrice: number;
}
