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
  cashGiftAmount: number; // strictly escrow passthrough
  customConceptImageUrl?: string;
  canvasJson?: any;
}
