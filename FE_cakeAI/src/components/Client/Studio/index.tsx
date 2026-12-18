"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import Icon from "@/components/Common/Icon";
import { useCakeStudioStore } from "@/stores/cakeStudioStore";
import { useCartStore } from "@/stores/cartStore";
import { useAuthStore } from "@/stores/authStore";
import { VoiceRecordingManager, uploadAndTranscribeAudio } from "@/services/voiceService";
import { useClientTranslation } from "@/i18n/useClientTranslation";
import CakeRecommendation from "@/components/Client/Menu/CakeRecommendation";
import type { MenuCakeItem } from "@/components/Client/Menu/types";
import { useStudioImageRecommendation } from "@/hooks/useCakeRecommendation";
import { subscribeLiveSync } from "@/lib/liveSync";
import type { SketchGeneratePayload } from "./sketch/SketchCanvas";

const SketchCanvas = dynamic(() => import("./sketch/SketchCanvas"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[520px] rounded-2xl border border-[#E8D8C3] bg-[#FFFDF9] flex items-center justify-center text-xs font-semibold text-[#7A6363]">
      Loading interactive 2D Canvas Studio...
    </div>
  ),
});


type StudioStep =
  | "QUICK_FORM_VOICE_TEXT" // Screen 1: GD-10 [27784d9678bc42b0b1bf91b349aa31d8]
  | "CONFIRM_SPECS"         // Screen 2: GD-11 [c76e3d98ea094c1fa4c4e39abea0abd1]
  | "GENERATING_CONCEPTS"   // Screen 3: GD-12 [058c9736aa3d4eb2912bc4abea6b934e]
  | "CHOOSE_CONCEPT"        // Screen 4: GD-13 [a1e3eb3aa3d142649dab11c959d9242a]
  | "SIZE_CHECK_PRICING"    // Screen 6: GD-16 [a89f3ad0df204cba94cd143b0c46e994]
  | "DELIVERY_ORDER_CONFIRM"// Screen 7: GD-18 [77296c7d4d084c30b3fe69ae09a593a1]
  | "VIETQR_PAYMENT"        // Dynamic VietQR Screen [f218bd48f44e43bba0f1a06cbab806ef]
  | "PAYMENT_SUCCESS";      // Order Success Screen [fe0a4bd569bb4fe39de9ede0e54beef1]

interface OccasionOption {
  id: string;
  name: string;
}

const OCCASIONS: OccasionOption[] = [
  { id: "birthday", name: "Birthday" },
  { id: "wedding", name: "Wedding Banquet" },
  { id: "anniversary", name: "Anniversary" },
  { id: "teachers_day", name: "Teachers' Day Celebration" },
  { id: "party", name: "Celebration & Party" },
];

interface SizeOption {
  id?: string;
  cm: number;
  label?: string;
  servings: string;
  basePrice: number;
  paxLabel: string;
}

function deriveServingsForCm(cm: number): string {
  if (cm <= 16) return "4–6 servings";
  if (cm <= 20) return "8–10 servings";
  if (cm <= 24) return "12–15 servings";
  if (cm <= 28) return "16–20 servings";
  return `${Math.max(4, Math.round(cm * 0.5))}–${Math.max(6, Math.round(cm * 0.7))} servings`;
}

const SIZE_OPTIONS: SizeOption[] = [
  { id: "size-16", cm: 16, label: "Size 16cm", servings: "4–6 servings", basePrice: 100000, paxLabel: "4–6 people" },
  { id: "size-20", cm: 20, label: "Size 20cm", servings: "8–10 servings", basePrice: 120000, paxLabel: "8–10 people (Standard)" },
  { id: "size-24", cm: 24, label: "Size 24cm", servings: "12–15 servings", basePrice: 140000, paxLabel: "12–15 people" },
  { id: "size-28", cm: 28, label: "Size 28cm", servings: "16–20 servings", basePrice: 160000, paxLabel: "16–20 people" },
];

interface TierOption {
  id: string;
  tiers: number;
  label: string;
  surchargePrice: number;
}

function formatConciseTierLabel(rawLabel: string | undefined, tiersCount: number): string {
  const stripped = String(rawLabel || "").replace(/\s*\([^)]*\)\s*/g, "").trim();
  const lower = stripped.toLowerCase();
  if (!stripped || lower === "single tier" || lower === "1 tier cake" || lower === "1-tier") {
    return "1 Tier";
  }
  if (lower === "two tiers" || lower === "2 tiers cake" || lower === "2-tier stacked" || lower === "2-tier") {
    return "2 Tiers";
  }
  return stripped || `${tiersCount} ${tiersCount === 1 ? "Tier" : "Tiers"}`;
}

const DEFAULT_TIER_OPTIONS: TierOption[] = [
  { id: "tier-1", tiers: 1, label: "1 Tier", surchargePrice: 0 },
  { id: "tier-2", tiers: 2, label: "2 Tiers", surchargePrice: 20000 },
];

interface ColorSwatch {
  id?: string;
  name: string;
  hex: string;
  dotColor: string;
  textColor?: string;
  border?: string;
  surcharge?: number;
}

const PASTEL_PALETTE: ColorSwatch[] = [
  { name: "Blush Pink", hex: "#F8BBD0", dotColor: "#F8BBD0" },
  { name: "Pastel Rose", hex: "#F4C2C2", dotColor: "#F4C2C2" },
  { name: "Ruby Red", hex: "#D32F2F", dotColor: "#D32F2F", textColor: "#ffffff" },
  { name: "Peach Apricot", hex: "#FFCCBC", dotColor: "#FFCCBC" },
  { name: "Butter Cream", hex: "#FFF8E7", dotColor: "#FFF8E7" },
  { name: "Pastel Lemon", hex: "#FFF9C4", dotColor: "#FFF9C4" },
  { name: "Fresh Mint", hex: "#C8E6C9", dotColor: "#C8E6C9" },
  { name: "Sage Green", hex: "#D7E3D3", dotColor: "#D7E3D3" },
  { name: "Sky Blue", hex: "#BBDEFB", dotColor: "#BBDEFB" },
  { name: "Baby Lavender", hex: "#E1BEE7", dotColor: "#E1BEE7" },
  { name: "Dusty Lilac", hex: "#D1C4E9", dotColor: "#D1C4E9" },
  { name: "Pure White", hex: "#FFFFFF", dotColor: "#FFFFFF", border: "#E0E0E0" },
  { name: "Soft Ganache", hex: "#8D6E63", dotColor: "#8D6E63", textColor: "#ffffff" },
];

function normalizeHexColor(rawHex?: string | null, fallbackName?: string): string {
  const raw = String(rawHex || "").trim();
  if (/^#?[0-9a-fA-F]{6}$/.test(raw)) {
    return raw.startsWith("#") ? raw.toUpperCase() : `#${raw.toUpperCase()}`;
  }
  if (/^#?[0-9a-fA-F]{3}$/.test(raw)) {
    const clean = raw.replace("#", "");
    const expanded = clean
      .split("")
      .map((ch) => ch + ch)
      .join("")
      .toUpperCase();
    return `#${expanded}`;
  }
  const cleanName = String(fallbackName || "").toLowerCase().trim();
  const known = PASTEL_PALETTE.find((c) => c.name.toLowerCase() === cleanName);
  if (known) return known.hex;
  if (cleanName.includes("burgundy")) return "#4C0816";
  if (cleanName.includes("gold")) return "#C9A45C";
  if (cleanName.includes("yellow") || cleanName.includes("lemon")) return "#FFF59D";
  return "#F8BBD0";
}

function getHexLuminance(hex: string): number {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  if ([r, g, b].some(Number.isNaN)) return 0.85;
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

const DRAWING_PASTEL_PALETTE: ColorSwatch[] = [
  ...PASTEL_PALETTE,
  { name: "Royal Burgundy", hex: "#4C0816", dotColor: "#4C0816", textColor: "#ffffff" },
  { name: "Gold Leaf Dust", hex: "#C9A45C", dotColor: "#C9A45C", textColor: "#ffffff" },
];


const INSPIRATION_TAGS = [
  "+ Princess Crown",
  "+ Classic Lambeth Frills",
  "+ Handcrafted Satin Bows",
  "+ 24K Edible Gold Leaf",
  "+ Fresh Strawberries & Macarons",
  "+ Batman Gotham Crest",
  "+ Cyberpunk Aesthetic",
];

export interface SpongeFlavorOption {
  id: string;
  name: string;
  surcharge: number;
}

export const SPONGE_FLAVORS: SpongeFlavorOption[] = [
  {
    id: "sp-choc",
    name: "Valrhona Chocolate 70%",
    surcharge: 10000,
  },
  {
    id: "sp-vani",
    name: "Vanille de Madagascar",
    surcharge: 0,
  },
  {
    id: "sp-redvelvet",
    name: "Red Velvet & Cream Cheese",
    surcharge: 10000,
  },
  {
    id: "sp-matcha",
    name: "Kyoto Uji Matcha Organic",
    surcharge: 10000,
  },
  {
    id: "sp-earlgrey",
    name: "Earl Grey Lavender Infusion",
    surcharge: 10000,
  },
];

interface AiConceptDraft {
  id: number;
  title: string;
  structure: string;
  frostingStyle: string;
  topper: string;
  imgUrl: string;
  cakePrice: number;
  tag: string;
}

const EMPTY_CONCEPT: AiConceptDraft = {
  id: 1,
  title: "Bespoke Celebration Cake",
  structure: "1 Tier 20cm (8–10 servings)",
  frostingStyle: "Smooth Artisan Buttercream",
  topper: "Custom Confectionery Detailing",
  imgUrl: "",
  cakePrice: 200000,
  tag: "Bespoke Concept",
};

export type AccessoryCategory =
  | "All"
  | "Jams & Raisins"
  | "Fresh Fruits"
  | "Candies & Sweets"
  | "Stickers"
  | "Ribbons"
  | "Candles"
  | "Toppers";

export interface RibbonColorChoice {
  name: string;
  hex: string;
}

export const RIBBON_COLOR_OPTIONS: RibbonColorChoice[] = [
  { name: "Blush Pink", hex: "#F8BBD0" },
  { name: "Champagne Gold", hex: "#C9A45C" },
  { name: "Bordeaux Burgundy", hex: "#4C0816" },
  { name: "Sky Baby Blue", hex: "#BBDEFB" },
  { name: "Ivory Cream", hex: "#FFF8E7" },
  { name: "Emerald Green", hex: "#2D6A4F" },
  { name: "Lilac Lavender", hex: "#E1BEE7" },
];

interface AccessoryItem {
  id: string;
  name: string;
  price: number;
  category: Exclude<AccessoryCategory, "All">;
  stockText: string;
  imgUrl: string;
  iconVisual?: string;
  description?: string;
}

const ACCESSORY_CATALOG: AccessoryItem[] = [
  {
    id: "acc-golden-raisins",
    name: "Golden Sun-Dried Raisins",
    price: 15000,
    category: "Jams & Raisins",
    stockText: "45 in stock",
    iconVisual: "🍇",
    description: "Sun-ripened raisins tossed with artisanal cinnamon glaze.",
    imgUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuB5KQGuIiA84W-ihmVBnCtVQMDRAQMikKw4hqyjqYMaF0OJekZQqHSz8trXXMNfeh3pcdnNJCSct2athCmOYRhPGbsuZL2xxmzfSgqbIlmda41ZwwGiJpBUqLAdd8GqWvhxSOpFTXBbPBZVY_XhAXwlAKyMHWR_0ZqxdIV1eOcAy35gRNWR4ovKs_vLenFkARM7tkv7SpfKx514iRgx7W1h7F9qdvpGV-c5UlQjp14jyqPjCVXdHHg",
  },
  {
    id: "acc-wild-berry-jam",
    name: "Wild Mountain Berry Compote",
    price: 20000,
    category: "Jams & Raisins",
    stockText: "32 jars in stock",
    iconVisual: "🫐",
    description: "Artisanal slow-cooked raspberry & blackberry preserve.",
    imgUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuB5KQGuIiA84W-ihmVBnCtVQMDRAQMikKw4hqyjqYMaF0OJekZQqHSz8trXXMNfeh3pcdnNJCSct2athCmOYRhPGbsuZL2xxmzfSgqbIlmda41ZwwGiJpBUqLAdd8GqWvhxSOpFTXBbPBZVY_XhAXwlAKyMHWR_0ZqxdIV1eOcAy35gRNWR4ovKs_vLenFkARM7tkv7SpfKx514iRgx7W1h7F9qdvpGV-c5UlQjp14jyqPjCVXdHHg",
  },
  {
    id: "acc-candied-citrus",
    name: "French Candied Orange Peel",
    price: 18000,
    category: "Jams & Raisins",
    stockText: "24 in stock",
    iconVisual: "🍊",
    description: "Candied organic citrus peel imported from Provence.",
    imgUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuB5KQGuIiA84W-ihmVBnCtVQMDRAQMikKw4hqyjqYMaF0OJekZQqHSz8trXXMNfeh3pcdnNJCSct2athCmOYRhPGbsuZL2xxmzfSgqbIlmda41ZwwGiJpBUqLAdd8GqWvhxSOpFTXBbPBZVY_XhAXwlAKyMHWR_0ZqxdIV1eOcAy35gRNWR4ovKs_vLenFkARM7tkv7SpfKx514iRgx7W1h7F9qdvpGV-c5UlQjp14jyqPjCVXdHHg",
  },

  {
    id: "acc-strawberries",
    name: "Da Lat Fresh Strawberries",
    price: 25000,
    category: "Fresh Fruits",
    stockText: "Fresh morning harvest",
    iconVisual: "🍓",
    description: "Hand-picked plump Da Lat highland strawberries.",
    imgUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuB5KQGuIiA84W-ihmVBnCtVQMDRAQMikKw4hqyjqYMaF0OJekZQqHSz8trXXMNfeh3pcdnNJCSct2athCmOYRhPGbsuZL2xxmzfSgqbIlmda41ZwwGiJpBUqLAdd8GqWvhxSOpFTXBbPBZVY_XhAXwlAKyMHWR_0ZqxdIV1eOcAy35gRNWR4ovKs_vLenFkARM7tkv7SpfKx514iRgx7W1h7F9qdvpGV-c5UlQjp14jyqPjCVXdHHg",
  },
  {
    id: "acc-blueberries",
    name: "Sweet Organic Blueberries",
    price: 30000,
    category: "Fresh Fruits",
    stockText: "28 packs in stock",
    iconVisual: "🫐",
    description: "Plump, antioxidant-rich dark blueberries garnish.",
    imgUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuB5KQGuIiA84W-ihmVBnCtVQMDRAQMikKw4hqyjqYMaF0OJekZQqHSz8trXXMNfeh3pcdnNJCSct2athCmOYRhPGbsuZL2xxmzfSgqbIlmda41ZwwGiJpBUqLAdd8GqWvhxSOpFTXBbPBZVY_XhAXwlAKyMHWR_0ZqxdIV1eOcAy35gRNWR4ovKs_vLenFkARM7tkv7SpfKx514iRgx7W1h7F9qdvpGV-c5UlQjp14jyqPjCVXdHHg",
  },
  {
    id: "acc-kiwi-slices",
    name: "Golden Kiwi Fruit Rosettes",
    price: 22000,
    category: "Fresh Fruits",
    stockText: "16 portions in stock",
    iconVisual: "🥝",
    description: "Artfully carved fresh golden kiwi slices.",
    imgUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuB5KQGuIiA84W-ihmVBnCtVQMDRAQMikKw4hqyjqYMaF0OJekZQqHSz8trXXMNfeh3pcdnNJCSct2athCmOYRhPGbsuZL2xxmzfSgqbIlmda41ZwwGiJpBUqLAdd8GqWvhxSOpFTXBbPBZVY_XhAXwlAKyMHWR_0ZqxdIV1eOcAy35gRNWR4ovKs_vLenFkARM7tkv7SpfKx514iRgx7W1h7F9qdvpGV-c5UlQjp14jyqPjCVXdHHg",
  },

  {
    id: "acc-macarons",
    name: "Pastel Macaron Trio",
    price: 35000,
    category: "Candies & Sweets",
    stockText: "22 sets in stock",
    iconVisual: "🧁",
    description: "French almond macarons in vanilla, pistachio & rose.",
    imgUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBG5yhOLuRBSljChzeek7qurLZHNlU581R51iBZ_4nWUMZTic-PmWAk-MG5rVSIM2yjcVk07LHdsQSwJPklZGjMtZdBdag7_Qro4GBp9yqNcr-k3rFUollHSn2d2ttb2-mUK3nXyWYNMysnS6IJxgtvrrMIYsYo0FVjBr0_5tIV1ke4Whf07A40emJQ3KVWWgYxQWh9nEYpG7wKWAST3ZRYuOmELwOBsJ6djFs3CCM80pH5xtE2GOw",
  },
  {
    id: "acc-gold-chocolate",
    name: "Gold Leaf Rocher Chocolates",
    price: 30000,
    category: "Candies & Sweets",
    stockText: "35 in stock",
    iconVisual: "🍫",
    description: "Crispy hazelnut chocolate truffles dusted in 24k gold leaf.",
    imgUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBG5yhOLuRBSljChzeek7qurLZHNlU581R51iBZ_4nWUMZTic-PmWAk-MG5rVSIM2yjcVk07LHdsQSwJPklZGjMtZdBdag7_Qro4GBp9yqNcr-k3rFUollHSn2d2ttb2-mUK3nXyWYNMysnS6IJxgtvrrMIYsYo0FVjBr0_5tIV1ke4Whf07A40emJQ3KVWWgYxQWh9nEYpG7wKWAST3ZRYuOmELwOBsJ6djFs3CCM80pH5xtE2GOw",
  },
  {
    id: "acc-marshmallows",
    name: "Pastel Fluffy Marshmallows",
    price: 15000,
    category: "Candies & Sweets",
    stockText: "50 in stock",
    iconVisual: "🍬",
    description: "Pillowy vanilla & strawberry sugar cubes.",
    imgUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBG5yhOLuRBSljChzeek7qurLZHNlU581R51iBZ_4nWUMZTic-PmWAk-MG5rVSIM2yjcVk07LHdsQSwJPklZGjMtZdBdag7_Qro4GBp9yqNcr-k3rFUollHSn2d2ttb2-mUK3nXyWYNMysnS6IJxgtvrrMIYsYo0FVjBr0_5tIV1ke4Whf07A40emJQ3KVWWgYxQWh9nEYpG7wKWAST3ZRYuOmELwOBsJ6djFs3CCM80pH5xtE2GOw",
  },

  {
    id: "acc-wafer-butterflies",
    name: "Edible Wafer Paper Butterflies",
    price: 18000,
    category: "Stickers",
    stockText: "48 sheets in stock",
    iconVisual: "🦋",
    description: "Delicate 3D fluttering rice-wafer butterflies garnish.",
    imgUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDlwD6iijEi4bqrDUVIFiTtykJQ_GMfliWYsD6E34jFv5EuejWp3qX_ll2zSJaQXTUHBqOf3JiwMKSQn2QF32b_ZP0Uc4nbI6j4-566DRuI8Dy5CFDON8HgxhLccG1A4bwsEE1sl8mZm950eUW-wLOBQeBQr6alcVRvfoYSOA1dQjvsymAUET74keEwvnchwlmQDAGcqBI2kFZkqeADM-gGsH6CTdxEf-y3kCqs5D6STJOZxrSmN5M",
  },
  {
    id: "acc-gold-decals",
    name: "Metallic Gold Birthday Decals",
    price: 20000,
    category: "Stickers",
    stockText: "36 in stock",
    iconVisual: "⭐",
    description: "Shimmering food-grade metallic stars & celebratory decals.",
    imgUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDlwD6iijEi4bqrDUVIFiTtykJQ_GMfliWYsD6E34jFv5EuejWp3qX_ll2zSJaQXTUHBqOf3JiwMKSQn2QF32b_ZP0Uc4nbI6j4-566DRuI8Dy5CFDON8HgxhLccG1A4bwsEE1sl8mZm950eUW-wLOBQeBQr6alcVRvfoYSOA1dQjvsymAUET74keEwvnchwlmQDAGcqBI2kFZkqeADM-gGsH6CTdxEf-y3kCqs5D6STJOZxrSmN5M",
  },
  {
    id: "acc-kawaii-stickers",
    name: "Cute Heart & Smile Decal Set",
    price: 15000,
    category: "Stickers",
    stockText: "42 in stock",
    iconVisual: "💖",
    description: "Whimsical edible sugar paper hearts and festive smiles.",
    imgUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDlwD6iijEi4bqrDUVIFiTtykJQ_GMfliWYsD6E34jFv5EuejWp3qX_ll2zSJaQXTUHBqOf3JiwMKSQn2QF32b_ZP0Uc4nbI6j4-566DRuI8Dy5CFDON8HgxhLccG1A4bwsEE1sl8mZm950eUW-wLOBQeBQr6alcVRvfoYSOA1dQjvsymAUET74keEwvnchwlmQDAGcqBI2kFZkqeADM-gGsH6CTdxEf-y3kCqs5D6STJOZxrSmN5M",
  },

  {
    id: "acc-silk-bow",
    name: "Double Satin Silk Ribbon",
    price: 20000,
    category: "Ribbons",
    stockText: "7 custom shades available",
    iconVisual: "🎀",
    description: "Lustrous double-faced French satin ribbon with tailored knot.",
    imgUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBG5yhOLuRBSljChzeek7qurLZHNlU581R51iBZ_4nWUMZTic-PmWAk-MG5rVSIM2yjcVk07LHdsQSwJPklZGjMtZdBdag7_Qro4GBp9yqNcr-k3rFUollHSn2d2ttb2-mUK3nXyWYNMysnS6IJxgtvrrMIYsYo0FVjBr0_5tIV1ke4Whf07A40emJQ3KVWWgYxQWh9nEYpG7wKWAST3ZRYuOmELwOBsJ6djFs3CCM80pH5xtE2GOw",
  },

  {
    id: "acc-candle-5",
    name: "Sculpted Number 5 Candle",
    price: 15000,
    category: "Candles",
    stockText: "42 in stock",
    iconVisual: "🕯️",
    description: "Hand-poured beeswax number candle with gold leaf wick.",
    imgUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBzsQEmcGYTCT0kJWNFPXIJe3Bp7SGRxyk7PyNZ9Onbn-x3JdWLCGl-gIH2lqXw4ABXCKr1qRXZ7qC9CqOAQvTwd3F6c5ub2v6sOchIUU9G9Eh2TbVi5Lz8vgvuowPIpcJ1hmYLkCXVz2AxK3RLMpqokY2uT-yMcqLAK-G9k83M6uNttcpOVWYDQHQbb4N4hcaYI8f4wSsNGTsOITzNI_Vwndef-aRRjJEqDr_TYqjG2mzBFJmkwHM",
  },
  {
    id: "acc-sparkler",
    name: "Mini Celebration Sparkler (x2)",
    price: 10000,
    category: "Candles",
    stockText: "55 in stock",
    iconVisual: "🕯️",
    description: "Smokeless gold indoor sparklers for photo moments.",
    imgUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuD5bYUKymG_LASlODUCV2-BtyJ0pxdNlHIzJERSa73GWI_bdYnHanOBE-2C5eiv84cA34HF778Ud3sppDE_JYTEfYIJy-9Gx0oD36wnx0_WKS9aa1D1s7aYjmGmZmPRlqHl5d5nFy9AwZEmlU5SS8FPna70VVCUUEhvcVKob237NN4f1KUEUeqsqJeDlyLwNcAaNdf5SvNowKoMQD7QiZFiqOQ4KE7fMQ0k3v_6zzjGISydKkAq0eE",
  },
  {
    id: "acc-spiral-candles",
    name: "Tall Spiral Pastel Candles (x6)",
    price: 22000,
    category: "Candles",
    stockText: "30 sets in stock",
    iconVisual: "🕯️",
    description: "Slender twisted beeswax tapers in assorted pastel hues.",
    imgUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBzsQEmcGYTCT0kJWNFPXIJe3Bp7SGRxyk7PyNZ9Onbn-x3JdWLCGl-gIH2lqXw4ABXCKr1qRXZ7qC9CqOAQvTwd3F6c5ub2v6sOchIUU9G9Eh2TbVi5Lz8vgvuowPIpcJ1hmYLkCXVz2AxK3RLMpqokY2uT-yMcqLAK-G9k83M6uNttcpOVWYDQHQbb4N4hcaYI8f4wSsNGTsOITzNI_Vwndef-aRRjJEqDr_TYqjG2mzBFJmkwHM",
  },

  {
    id: "acc-gold-script",
    name: "Gold Acrylic “Happy Birthday” Script",
    price: 35000,
    category: "Toppers",
    stockText: "18 in stock",
    iconVisual: "👑",
    description: "Mirror-polished gold laser-cut calligraphy topper.",
    imgUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDlwD6iijEi4bqrDUVIFiTtykJQ_GMfliWYsD6E34jFv5EuejWp3qX_ll2zSJaQXTUHBqOf3JiwMKSQn2QF32b_ZP0Uc4nbI6j4-566DRuI8Dy5CFDON8HgxhLccG1A4bwsEE1sl8mZm950eUW-wLOBQeBQr6alcVRvfoYSOA1dQjvsymAUET74keEwvnchwlmQDAGcqBI2kFZkqeADM-gGsH6CTdxEf-y3kCqs5D6STJOZxrSmN5M",
  },
  {
    id: "acc-tiara-crown",
    name: "Royal Princess Tiara Crown",
    price: 45000,
    category: "Toppers",
    stockText: "14 in stock",
    iconVisual: "👑",
    description: "Rhinestone-studded miniature royal crown topper.",
    imgUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDlwD6iijEi4bqrDUVIFiTtykJQ_GMfliWYsD6E34jFv5EuejWp3qX_ll2zSJaQXTUHBqOf3JiwMKSQn2QF32b_ZP0Uc4nbI6j4-566DRuI8Dy5CFDON8HgxhLccG1A4bwsEE1sl8mZm950eUW-wLOBQeBQr6alcVRvfoYSOA1dQjvsymAUET74keEwvnchwlmQDAGcqBI2kFZkqeADM-gGsH6CTdxEf-y3kCqs5D6STJOZxrSmN5M",
  },
  {
    id: "acc-laser-plaque",
    name: "Custom Laser-Cut Monogram Plaque",
    price: 40000,
    category: "Toppers",
    stockText: "Made to order (24h)",
    iconVisual: "🏷️",
    description: "Personalized engraved acrylic badge with recipient name.",
    imgUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDlwD6iijEi4bqrDUVIFiTtykJQ_GMfliWYsD6E34jFv5EuejWp3qX_ll2zSJaQXTUHBqOf3JiwMKSQn2QF32b_ZP0Uc4nbI6j4-566DRuI8Dy5CFDON8HgxhLccG1A4bwsEE1sl8mZm950eUW-wLOBQeBQr6alcVRvfoYSOA1dQjvsymAUET74keEwvnchwlmQDAGcqBI2kFZkqeADM-gGsH6CTdxEf-y3kCqs5D6STJOZxrSmN5M",
  },
];

const OCCASION_VI: Record<string, string> = {
  Birthday: "Sinh nhật",
  "Wedding Banquet": "Tiệc cưới",
  Anniversary: "Kỷ niệm",
  "Teachers' Day Celebration": "Tri ân thầy cô",
  "Celebration & Party": "Tiệc mừng",
};

const COLOR_VI: Record<string, string> = {
  "Blush Pink": "Hồng phấn",
  "Pastel Rose": "Hồng cánh sen",
  "Ruby Red": "Đỏ ruby",
  "Peach Apricot": "Cam đào",
  "Butter Cream": "Kem bơ vàng nhạt",
  "Pastel Lemon": "Vàng chanh pastel",
  "Fresh Mint": "Xanh bạc hà",
  "Sage Green": "Xanh lá dịu",
  "Sky Blue": "Xanh da trời",
  "Baby Lavender": "Tím oải hương",
  "Dusty Lilac": "Tím khói nhạt",
  "Pure White": "Trắng tinh khôi",
  "Soft Ganache": "Sô-cô-la sữa",
  "Royal Burgundy": "Đỏ rượu vang",
  "Gold Leaf Dust": "Ánh vàng kim",
  "Custom Pastel": "Màu tự chọn",
  "Champagne Gold": "Vàng champagne",
  "Bordeaux Burgundy": "Đỏ rượu vang",
  "Sky Baby Blue": "Xanh da trời",
  "Ivory Cream": "Trắng kem ngà",
  "Emerald Green": "Xanh ngọc lục bảo",
  "Lilac Lavender": "Tím oải hương",
};

const SPONGE_VI: Record<string, { name: string; subtext: string; densityClass: string }> = {
  "sp-choc": {
    name: "Sô-cô-la Bỉ Valrhona 70%",
    subtext: "Cốt sô-cô-la đậm vị 70%, kết cấu chắc chắn phù hợp cho cả bánh nhiều tầng",
    densityClass: "Độ chắc cao (Hợp bánh nhiều tầng)",
  },
  "sp-vani": {
    name: "Vani Madagascar truyền thống",
    subtext: "Cốt bông lan vani thơm dịu, mềm mịn và nhẹ xốp dễ ăn cho cả nhà",
    densityClass: "Độ mềm chuẩn",
  },
  "sp-redvelvet": {
    name: "Red Velvet & Kem phô mai",
    subtext: "Cốt cacao đỏ nhung quyện cùng lớp kem phô mai béo nhẹ hài hòa",
    densityClass: "Độ chắc cao (Hợp bánh nhiều tầng)",
  },
  "sp-matcha": {
    name: "Matcha Uji Nhật Bản",
    subtext: "Trà xanh Uji thanh mát, ít ngọt, kết hợp kem sữa tươi dịu nhẹ",
    densityClass: "Mềm nhẹ & xốp mịn",
  },
  "sp-earlgrey": {
    name: "Trà bá tước & Hoa oải hương",
    subtext: "Hương trà đen cam bergamot thơm dịu quyện chút oải hương thư giãn",
    densityClass: "Độ mềm chuẩn",
  },
};

const ACCESSORY_CAT_VI: Record<AccessoryCategory, string> = {
  All: "Tất cả",
  "Jams & Raisins": "Mứt & Nho khô",
  "Fresh Fruits": "Trái cây tươi",
  "Candies & Sweets": "Kẹo & Bánh ngọt",
  Stickers: "Hình dán ăn được",
  Ribbons: "Ruy băng lụa",
  Candles: "Nến sinh nhật",
  Toppers: "Phụ kiện cắm bánh",
};

const ACCESSORY_VI: Record<string, { name: string; stockText: string; description: string }> = {
  "acc-golden-raisins": {
    name: "Nho khô vàng dẻo thơm",
    stockText: "Còn 45 phần",
    description: "Nho khô chín nắng phủ nhẹ hương quế dịu.",
  },
  "acc-wild-berry-jam": {
    name: "Mứt quả mọng rừng",
    stockText: "Còn 32 hũ",
    description: "Mứt phúc bồn tử và việt quất nấu chậm thủ công.",
  },
  "acc-candied-citrus": {
    name: "Vỏ cam dẻo kiểu Pháp",
    stockText: "Còn 24 phần",
    description: "Vỏ cam hữu cơ sên đường thơm dịu.",
  },
  "acc-strawberries": {
    name: "Dâu tây tươi Đà Lạt",
    stockText: "Hái tươi mỗi sáng",
    description: "Dâu tây Đà Lạt chín mọng, tuyển chọn từng trái.",
  },
  "acc-blueberries": {
    name: "Việt quất tươi hữu cơ",
    stockText: "Còn 28 hộp",
    description: "Những trái việt quất căng mọng trang trí mặt bánh.",
  },
  "acc-kiwi-slices": {
    name: "Kiwi vàng cắt hoa",
    stockText: "Còn 16 phần",
    description: "Lát kiwi vàng tươi mát, vị chua ngọt dịu.",
  },
  "acc-macarons": {
    name: "Bộ 3 bánh Macaron pastel",
    stockText: "Còn 22 bộ",
    description: "Bánh hạnh nhân Pháp vị vani, hạt dẻ cười & hoa hồng.",
  },
  "acc-gold-chocolate": {
    name: "Sô-cô-la hạt dẻ phủ ánh vàng",
    stockText: "Còn 35 viên",
    description: "Viên sô-cô-la hạt dẻ giòn rụm điểm vàng ăn được.",
  },
  "acc-marshmallows": {
    name: "Kẹo dẻo Marshmallow pastel",
    stockText: "Còn 50 gói",
    description: "Kẹo dẻo mềm xốp vị vani và dâu tây.",
  },
  "acc-wafer-butterflies": {
    name: "Bướm giấy gạo ăn được",
    stockText: "Còn 48 tờ",
    description: "Cánh bướm 3D bằng giấy gạo ăn được, nhẹ nhàng bay bổng.",
  },
  "acc-gold-decals": {
    name: "Ngôi sao ánh vàng ăn được",
    stockText: "Còn 36 bộ",
    description: "Họa tiết ngôi sao ánh kim an toàn thực phẩm.",
  },
  "acc-kawaii-stickers": {
    name: "Bộ hình dán trái tim & mặt cười",
    stockText: "Còn 42 bộ",
    description: "Hình dán giấy đường đáng yêu cho bé và gia đình.",
  },
  "acc-silk-bow": {
    name: "Nơ ruy băng lụa hai mặt",
    stockText: "Có 7 màu để chọn",
    description: "Ruy băng lụa mềm mại thắt nơ thủ công quanh bánh.",
  },
  "acc-candle-5": {
    name: "Nến số tạo hình (Số 5)",
    stockText: "Còn 42 cây",
    description: "Nến sáp ong thủ công trang nhã.",
  },
  "acc-sparkler": {
    name: "Nến pháo hoa mini (2 cây)",
    stockText: "Còn 55 bộ",
    description: "Pháo sáng ít khói an toàn cho khoảnh khắc chụp ảnh.",
  },
  "acc-spiral-candles": {
    name: "Nến xoắn pastel (6 cây)",
    stockText: "Còn 30 bộ",
    description: "Nến xoắn dáng mảnh nhiều màu pastel dịu mắt.",
  },
  "acc-gold-script": {
    name: "Chữ mica vàng “Happy Birthday”",
    stockText: "Còn 18 cái",
    description: "Chữ nổi ánh vàng gương cắt sắc nét.",
  },
  "acc-tiara-crown": {
    name: "Vương miện công chúa nhỏ",
    stockText: "Còn 14 cái",
    description: "Vương miện mini đính đá trang trí đỉnh bánh.",
  },
  "acc-laser-plaque": {
    name: "Bảng tên khắc riêng theo yêu cầu",
    stockText: "Làm riêng (đặt trước 24h)",
    description: "Bảng mica khắc tên người nhận theo yêu cầu.",
  },
};

function getServingsText(servings: string, locale: "en" | "vi"): string {
  if (locale !== "vi") return servings;
  return servings.replace("servings", "phần").replace("serving", "phần");
}

function getPaxText(paxLabel: string, locale: "en" | "vi"): string {
  if (locale !== "vi") return paxLabel;
  return paxLabel.replace("people", "người").replace("(Standard)", "(Tiêu chuẩn)");
}

interface PromptSpecsSnapshot {
  occasion: string;
  frostingColorName: string;
  spongeId: string;
  tiers: number;
  diameterCm: number;
  letteringText: string;
  explanations: {
    lettering?: string;
    frosting?: string;
    sponge?: string;
    architecture?: string;
    occasion?: string;
  };
  sources: Record<string, string>;
  explicitExtracted: Record<string, unknown>;
  themeRaw?: string;
  themeEn?: string;
  themeSlug?: string;
}

function resolveOccasionName(raw?: string | null): string {
  const val = String(raw || "").trim();
  if (!val) return "Birthday";
  const matched = OCCASIONS.find(
    (o) => o.name.toLowerCase() === val.toLowerCase() || o.id.toLowerCase() === val.toLowerCase()
  );
  return matched ? matched.name : "Birthday";
}

function resolveFrostingColor(raw?: string | null, palette: ColorSwatch[] = PASTEL_PALETTE): ColorSwatch {
  const val = String(raw || "").trim().toLowerCase();
  const fallback = palette.find((c) => c.name.toLowerCase() === "butter cream") || palette[0] || PASTEL_PALETTE[4];
  if (!val) return fallback;
  const matched = palette.find((c) => c.name.toLowerCase() === val);
  return matched || fallback;
}

function resolveSpongeFlavor(raw?: string | null, sponges: SpongeFlavorOption[] = SPONGE_FLAVORS): SpongeFlavorOption {
  const val = String(raw || "").trim().toLowerCase();
  const fallback =
    sponges.find((s) => s.name.toLowerCase().includes("vanilla") || s.name.toLowerCase().includes("vanille")) ||
    sponges[0] ||
    SPONGE_FLAVORS[1];
  if (!val) return fallback;
  const exact = sponges.find(
    (sp) => sp.name.toLowerCase() === val || sp.id.toLowerCase() === val
  );
  if (exact) return exact;
  const partial = sponges.find(
    (sp) => sp.name.toLowerCase().includes(val) || val.includes(sp.name.toLowerCase())
  );
  if (partial) return partial;
  if (val.includes("chocolate") || val.includes("valrhona") || val.includes("cocoa") || val.includes("socola")) {
    return sponges.find((s) => s.name.toLowerCase().includes("choc")) || fallback;
  }
  if (val.includes("red velvet")) {
    return sponges.find((s) => s.name.toLowerCase().includes("red velvet")) || fallback;
  }
  if (val.includes("matcha") || val.includes("green tea") || val.includes("tra xanh")) {
    return sponges.find((s) => s.name.toLowerCase().includes("matcha")) || fallback;
  }
  if (val.includes("earl grey") || val.includes("lavender") || val.includes("ba tuoc")) {
    return sponges.find((s) => s.name.toLowerCase().includes("earl grey")) || fallback;
  }
  return fallback;
}

function resolveArchitecture(
  rawTiers?: unknown,
  rawDiameter?: unknown,
  availableSizes: SizeOption[] = SIZE_OPTIONS,
  availableTiers: TierOption[] = DEFAULT_TIER_OPTIONS
): { tiers: number; diameterCm: number } {
  const parsedTier = Number(rawTiers);
  const tierNums = availableTiers.map((t) => t.tiers);
  const tiers =
    Number.isFinite(parsedTier) && tierNums.includes(parsedTier)
      ? parsedTier
      : parsedTier >= 2 && tierNums.length > 0
      ? tierNums[Math.min(tierNums.length - 1, 1)]
      : tierNums[0] || 1;
  const parsed = Number(rawDiameter);
  const validSizes = availableSizes.length > 0 ? availableSizes.map((s) => s.cm) : [16, 20, 24, 28];
  let diameterCm = validSizes.includes(parsed)
    ? parsed
    : Number.isFinite(parsed) && parsed > 0
    ? validSizes.reduce((prev, curr) => (Math.abs(curr - parsed) < Math.abs(prev - parsed) ? curr : prev), validSizes[0])
    : validSizes.includes(20)
    ? 20
    : validSizes[0];
  if (tiers >= 2 && diameterCm < 20) {
    const larger = validSizes.find((cm) => cm >= 20);
    if (larger) diameterCm = larger;
  }
  return { tiers, diameterCm };
}

export default function StudioView() {
  const { locale, t, formatCategoryLabel } = useClientTranslation();
  const router = useRouter();
  const addItem = useCartStore((s) => s.addItem);
  const startExpressCheckout = useCartStore((s) => s.startExpressCheckout);
  const [isAddedToCart, setIsAddedToCart] = useState(false);
  const { spec, setSize, setTiers, setFrostingColor, setLettering } = useCakeStudioStore();
  const { isAuthenticated, user, loginAsMember, hasHydrated } = useAuthStore();
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  const [stage, setStage] = useState<StudioStep>("QUICK_FORM_VOICE_TEXT");

  const [selectedTiers, setSelectedTiers] = useState<number>(1);
  const [selectedSizeCm, setSelectedSizeCm] = useState(20);
  const [selectedSponge, setSelectedSponge] = useState<SpongeFlavorOption>(SPONGE_FLAVORS[1]); // Standard Vanille de Madagascar (0 VND surcharge)
  const [selectedColor, setSelectedColor] = useState<ColorSwatch>(PASTEL_PALETTE[4]); // Neutral Gourmet Butter Cream
  const [letteringText, setLetteringTextInput] = useState("");

  const [selectedOccasion, setSelectedOccasion] = useState("Birthday");
  const [customOccasionNote, setCustomOccasionNote] = useState("");
  const [isCustomOccasionActive, setIsCustomOccasionActive] = useState(false);
  const [specExplanations, setSpecExplanations] = useState<{
    lettering?: string;
    frosting?: string;
    sponge?: string;
    architecture?: string;
    occasion?: string;
  }>({});
  const [promptSpecs, setPromptSpecs] = useState<PromptSpecsSnapshot | null>(null);
  const [specSources, setSpecSources] = useState<Record<string, string>>({});
  const [extractErrorBanner, setExtractErrorBanner] = useState(false);

  const effectiveOccasion =
    isCustomOccasionActive && customOccasionNote.trim()
      ? customOccasionNote.trim()
      : selectedOccasion;

  const [promptText, setPromptText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState<string | null>(null);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const voiceManagerRef = useRef<VoiceRecordingManager | null>(null);

  const [loadingProgress, setLoadingProgress] = useState(25);
  const [loadingStatusText, setLoadingStatusText] = useState("Shaping cake sponge & measuring tiers...");

  const [concepts, setConcepts] = useState<AiConceptDraft[]>([EMPTY_CONCEPT]);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [toastNotification, setToastNotification] = useState<{ title: string; detail: string } | null>(null);
  const [policeChiefAlert, setPoliceChiefAlert] = useState<{ title: string; message: string } | null>(null);

  const [chosenConcept, setChosenConcept] = useState<AiConceptDraft>(EMPTY_CONCEPT);
  const [ribbonColor, setRibbonColor] = useState<string>("#F8BBD0");
  const [ribbonColorName, setRibbonColorName] = useState<string>("Blush Pink");
  const [attachedAccessories, setAttachedAccessories] = useState<string[]>([]);
  const [zoomLevel, setZoomLevel] = useState(100);

  const [creationMode, setCreationMode] = useState<"FORM_SPECS" | "PROMPT_VOICE" | "SKETCH_CANVAS">("FORM_SPECS");
  const isPostImageStage =
    stage === "CHOOSE_CONCEPT" ||
    stage === "SIZE_CHECK_PRICING" ||
    stage === "DELIVERY_ORDER_CONFIRM";
  const studioRecQuery = [chosenConcept?.title, promptText, chosenConcept?.topper]
    .filter((v) => Boolean(v && String(v).trim() && !String(v).includes("Custom Cake Concept")))
    .join(" ")
    .slice(0, 280);
  const {
    recommendations: studioRecommendations,
    loading: recLoading,
    error: recError,
    activeReason: recReason,
  } = useStudioImageRecommendation(
    chosenConcept?.imgUrl,
    studioRecQuery,
    isPostImageStage && Boolean(chosenConcept?.imgUrl)
  );
  const [isOptionExpanded, setIsOptionExpanded] = useState<boolean>(false);
  const [studioAvailability, setStudioAvailability] = useState<
    Record<
      "form" | "voice" | "sketch",
      {
        enabled: boolean;
        daily_limit: number;
        used_today: number;
        remaining_today: number;
        message?: string;
      }
    > | null
  >(null);

  const refreshStudioAvailability = useCallback(async () => {
    try {
      const apiBase =
        process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
      const res = await fetch(`${apiBase}/client/studio/availability`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const json = await res.json();
      if (json?.status === 1 && json.data) {
        setStudioAvailability(json.data);
      }
    } catch (err) {
      console.warn("Studio availability check warning:", err);
    }
  }, []);

  useEffect(() => {
    refreshStudioAvailability();
    window.addEventListener("focus", refreshStudioAvailability);
    return () => window.removeEventListener("focus", refreshStudioAvailability);
  }, [refreshStudioAvailability]);

  const resolveStudioGateMessage = (code?: string, rawMessage?: string) => {
    const FIXED_LIMIT_VI = "BẠN ĐÃ HẾT LƯỢT DÙNG HÔM NAY HẸN BẠN NGÀY MAI, MỜI QUA XEM QUA MENU CỦA QUÁN!";
    const FIXED_LIMIT_EN = "YOU HAVE REACHED TODAY'S USAGE LIMIT. SEE YOU TOMORROW, PLEASE EXPLORE OUR BAKERY MENU!";
    const rawMsg = (rawMessage || "").trim();
    const isDefaultOrFixed =
      !rawMsg ||
      code === "STUDIO_DAILY_LIMIT" ||
      rawMsg === FIXED_LIMIT_VI ||
      rawMsg === FIXED_LIMIT_EN ||
      rawMsg.startsWith("Daily limit (") ||
      rawMsg.startsWith("YOU HAVE REACHED TODAY");
    if (isDefaultOrFixed) {
      return locale === "vi" ? FIXED_LIMIT_VI : FIXED_LIMIT_EN;
    }
    return rawMsg;
  };

  const getOptionLockState = (key: "form" | "voice" | "sketch") => {
    const info = studioAvailability?.[key];
    if (!info) return { locked: false, isMaintenance: false, badge: "", reason: "" };
    const isDisabled = info.enabled === false;
    const isLimitReached = info.remaining_today <= 0;
    if (!isDisabled && !isLimitReached) {
      return { locked: false, isMaintenance: false, badge: "", reason: "" };
    }
    return {
      locked: true,
      isMaintenance: isDisabled,
      badge: isDisabled ? t.studio.maintenanceBadge : t.studio.dailyLimitBadge,
      reason: resolveStudioGateMessage(
        isLimitReached && !isDisabled ? "STUDIO_DAILY_LIMIT" : "STUDIO_OPTION_DISABLED",
        info.message
      ),
    };
  };
  const [savedBlueprintId, setSavedBlueprintId] = useState<string | null>(null);
  const [sketchShape, setSketchShape] = useState<"round" | "heart" | "square">("round");
  const [sketchTiers, setSketchTiers] = useState<1 | 2>(1);
  const [sketchBottomSize, setSketchBottomSize] = useState<number>(24);
  const [sketchTopSize, setSketchTopSize] = useState<number>(18);
  const [sketchFrostingColor, setSketchFrostingColor] = useState<ColorSwatch>(PASTEL_PALETTE[0]);
  const [sketchLettering, setSketchLettering] = useState<string>("");
  const [sketchSnapshotUrl, setSketchSnapshotUrl] = useState<string | null>(null);
  const [sketchVariation, setSketchVariation] = useState<number>(1);
  const [lastSketchPayload, setLastSketchPayload] = useState<SketchGeneratePayload | null>(null);
  const generationAbortRef = useRef<AbortController | null>(null);
  const activeJobIdRef = useRef<string | null>(null);

  const STUDIO_ACTIVE_JOB_KEY = "cakeai_studio_active_job_v1";
  const STUDIO_STATE_KEY = "cakeai_studio_state_v1";
  const STUDIO_LAST_ORDERED_KEY = "cakeai_studio_last_ordered_at";
  const STUDIO_ORDERED_BLUEPRINTS_KEY = "cakeai_studio_ordered_blueprints_v1";
  const suppressPersistRef = useRef<boolean>(false);

  const clearPersistedStudioState = useCallback(() => {
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.removeItem(STUDIO_STATE_KEY);
      } catch {
        // ignore storage errors
      }
    }
  }, []);

  const clearPersistedActiveJob = useCallback(() => {
    activeJobIdRef.current = null;
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.removeItem(STUDIO_ACTIVE_JOB_KEY);
      } catch {
        // ignore storage errors
      }
    }
  }, []);

  const resetStudioForNewCake = useCallback(() => {
    if (generationAbortRef.current) {
      generationAbortRef.current.abort();
      generationAbortRef.current = null;
    }
    clearPersistedActiveJob();
    clearPersistedStudioState();
    suppressPersistRef.current = false;
    setConcepts([EMPTY_CONCEPT]);
    setChosenConcept(EMPTY_CONCEPT);
    setSavedBlueprintId(null);
    setPromptText("");
    setVoiceTranscript(null);
    setLetteringTextInput("");
    setIsRecording(false);
    setRecordingSeconds(0);
    setIsAddedToCart(false);
    setPoliceChiefAlert(null);
    setStage("QUICK_FORM_VOICE_TEXT");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [clearPersistedActiveJob, clearPersistedStudioState]);

  const pollStudioJob = useCallback(
    async (
      jobId: string,
      signal: AbortSignal
    ): Promise<{ ok: boolean; status: number; json: any; aborted?: boolean; expired?: boolean }> => {
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
      const started = Date.now();
      let firstDelay = true;

      while (Date.now() - started < 120000) {
        if (signal.aborted) {
          return { ok: false, status: 499, json: null, aborted: true };
        }
        await new Promise<void>((resolve) => {
          const timer = window.setTimeout(resolve, firstDelay ? 600 : 1500);
          firstDelay = false;
          const onAbort = () => {
            window.clearTimeout(timer);
            resolve();
          };
          signal.addEventListener("abort", onAbort, { once: true });
        });
        if (signal.aborted) {
          return { ok: false, status: 499, json: null, aborted: true };
        }

        const pollResp = await fetch(`${apiBase}/client/studio/jobs/${jobId}`, {
          method: "GET",
          cache: "no-store",
          signal,
        });

        if (pollResp.status === 404) {
          return { ok: false, status: 404, json: null, expired: true };
        }

        const pollData = await pollResp.json().catch(() => null);
        const jobInfo = pollData?.data;
        if (!jobInfo) continue;

        if (jobInfo.job_status === "CANCELLED") {
          return { ok: false, status: 499, json: null, aborted: true };
        }
        if (jobInfo.job_status === "DONE") {
          const httpStatus = Number(jobInfo.http_status) || 200;
          return {
            ok: httpStatus >= 200 && httpStatus < 300,
            status: httpStatus,
            json: jobInfo.result ?? { status: 0, message: "Invalid server response." },
          };
        }
      }

      return {
        ok: false,
        status: 504,
        json: {
          status: 0,
          message:
            locale === "vi"
              ? "Quá thời gian chờ tạo mẫu bánh. Bạn vui lòng thử lại nhé."
              : "Cake concept generation timed out. Please try again.",
        },
      };
    },
    [locale]
  );

  const handleCancelGeneration = () => {
    const jobIdToCancel = activeJobIdRef.current;
    clearPersistedActiveJob();
    if (jobIdToCancel) {
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
      fetch(`${apiBase}/client/studio/jobs/${jobIdToCancel}`, { method: "DELETE" }).catch(() => {});
    }
    if (generationAbortRef.current) {
      generationAbortRef.current.abort();
      generationAbortRef.current = null;
    }
    setStage(creationMode === "SKETCH_CANVAS" ? "QUICK_FORM_VOICE_TEXT" : "CONFIRM_SPECS");
  };

  useEffect(() => {
    const onPopState = () => {
      if (generationAbortRef.current) {
        generationAbortRef.current.abort();
        generationAbortRef.current = null;
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
      // Abort only the client polling loop on unmount/F5; keep server job alive so F5 resumes!
      if (generationAbortRef.current) {
        generationAbortRef.current.abort();
        generationAbortRef.current = null;
      }
    };
  }, []);

  // Persist completed Studio concept & pricing state across F5 page reloads
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      if (stage === "PAYMENT_SUCCESS" || stage === "QUICK_FORM_VOICE_TEXT") {
        window.sessionStorage.removeItem(STUDIO_STATE_KEY);
        return;
      }
      if (suppressPersistRef.current) {
        return;
      }
      if (
        (stage === "CHOOSE_CONCEPT" || stage === "SIZE_CHECK_PRICING") &&
        chosenConcept?.imgUrl
      ) {
        window.sessionStorage.setItem(
          STUDIO_STATE_KEY,
          JSON.stringify({
            stage,
            creationMode,
            concepts,
            chosenConcept,
            savedBlueprintId,
            selectedTiers,
            selectedSizeCm,
            spongeId: selectedSponge.id,
            frostingColorName: selectedColor.name,
            letteringText,
            promptText,
            selectedOccasion,
            savedAt: Date.now(),
          })
        );
      }
    } catch {
      // ignore storage quota errors
    }
  }, [
    stage,
    creationMode,
    concepts,
    chosenConcept,
    savedBlueprintId,
    selectedTiers,
    selectedSizeCm,
    selectedSponge.id,
    selectedColor.name,
    letteringText,
    promptText,
    selectedOccasion,
  ]);

  // Recover in-flight AI generation job OR completed concept state seamlessly after F5 / reload
  useEffect(() => {
    if (typeof window === "undefined") return;

    let activeJob: any = null;
    try {
      const rawJob = window.sessionStorage.getItem(STUDIO_ACTIVE_JOB_KEY);
      if (rawJob) activeJob = JSON.parse(rawJob);
    } catch {
      activeJob = null;
    }

    if (activeJob?.jobId && Date.now() - Number(activeJob.startedAt || 0) < 5 * 60 * 1000) {
      activeJobIdRef.current = activeJob.jobId;
      if (activeJob.creationMode) setCreationMode(activeJob.creationMode);
      if (activeJob.tiers === 1 || activeJob.tiers === 2) setSelectedTiers(activeJob.tiers);
      if (typeof activeJob.sizeCm === "number") setSelectedSizeCm(activeJob.sizeCm);
      if (activeJob.frostingColorName) setSelectedColor(resolveFrostingColor(activeJob.frostingColorName));
      if (activeJob.spongeFlavorName) setSelectedSponge(resolveSpongeFlavor(activeJob.spongeFlavorName));
      if (typeof activeJob.letteringText === "string") setLetteringTextInput(activeJob.letteringText);
      if (typeof activeJob.promptText === "string") setPromptText(activeJob.promptText);
      if (typeof activeJob.occasion === "string") setSelectedOccasion(activeJob.occasion);

      const elapsedSec = Math.max(0, Math.round((Date.now() - Number(activeJob.startedAt || Date.now())) / 1000));
      setStage("GENERATING_CONCEPTS");
      setLoadingProgress(Math.min(82, 25 + elapsedSec * 3));
      setLoadingStatusText(
        locale === "vi"
          ? "Đang tiếp tục tiến trình tạo mẫu bánh của bạn..."
          : "Resuming your cake concept generation in progress..."
      );

      const abortController = new AbortController();
      generationAbortRef.current = abortController;

      const progressInterval = setInterval(() => {
        setLoadingProgress((prev) => (prev < 86 ? prev + 2 : prev));
      }, 1800);

      pollStudioJob(activeJob.jobId, abortController.signal)
        .then((res) => {
          clearInterval(progressInterval);
          if (res.aborted || abortController.signal.aborted) return;
          clearPersistedActiveJob();

          if (res.expired) {
            setStage("QUICK_FORM_VOICE_TEXT");
            return;
          }

          const json = res.json || { status: 0, message: "Invalid server response." };
          if (!res.ok || json.status === 0) {
            setStage(activeJob.kind === "sketch" ? "QUICK_FORM_VOICE_TEXT" : "CONFIRM_SPECS");
            setPoliceChiefAlert({
              title: locale === "vi" ? "Thông báo dịch vụ tạo mẫu" : "Atelier Generation System Notice",
              message:
                json.message ||
                (locale === "vi"
                  ? "Hiện chưa hoàn tất được mẫu bánh này. Bạn vui lòng thử lại nhé."
                  : "Unable to complete this cake concept right now. Please try again."),
            });
            return;
          }

          const rawConcepts = json.data?.concepts;
          if (Array.isArray(rawConcepts) && rawConcepts.length > 0 && rawConcepts[0]?.concept_img_url) {
            const mappedConcepts: AiConceptDraft[] = rawConcepts.map((c: any, i: number) => ({
              id: c.id ?? i + 1,
              title: c.title,
              structure: c.structure,
              frostingStyle: c.frosting_style,
              topper: c.topper,
              imgUrl: c.concept_img_url,
              cakePrice: c.cake_price_estimate,
              tag: c.tag || (activeJob.kind === "sketch" ? "2D Canvas Sketch" : "Bespoke Concept"),
            }));
            setConcepts(mappedConcepts);
            setChosenConcept(mappedConcepts[0]);
            if (json.data?.blueprint_id) setSavedBlueprintId(json.data.blueprint_id);
            setLoadingProgress(100);
            setStage("CHOOSE_CONCEPT");
          } else {
            setStage(activeJob.kind === "sketch" ? "QUICK_FORM_VOICE_TEXT" : "CONFIRM_SPECS");
          }
        })
        .catch(() => {
          clearInterval(progressInterval);
        });

      return () => {
        clearInterval(progressInterval);
        abortController.abort();
      };
    }

    // No in-flight job -> restore last completed Studio result if within 30 minutes
    // AND not already ordered in Checkout (including across tabs)
    try {
      const rawState = window.sessionStorage.getItem(STUDIO_STATE_KEY);
      if (!rawState) return;
      const saved = JSON.parse(rawState);
      const lastOrderedAt = Number(window.localStorage.getItem(STUDIO_LAST_ORDERED_KEY) || "0");
      let orderedBlueprints: string[] = [];
      try {
        const rawOrdered = window.localStorage.getItem(STUDIO_ORDERED_BLUEPRINTS_KEY);
        const parsedOrdered = rawOrdered ? JSON.parse(rawOrdered) : [];
        if (Array.isArray(parsedOrdered)) orderedBlueprints = parsedOrdered;
      } catch {
        orderedBlueprints = [];
      }

      const isAlreadyOrdered =
        (lastOrderedAt > 0 && lastOrderedAt >= Number(saved?.savedAt || 0)) ||
        (saved?.savedBlueprintId && orderedBlueprints.includes(String(saved.savedBlueprintId)));

      if (isAlreadyOrdered) {
        window.sessionStorage.removeItem(STUDIO_STATE_KEY);
        return;
      }

      if (
        saved &&
        Date.now() - Number(saved.savedAt || 0) < 30 * 60 * 1000 &&
        saved.chosenConcept?.imgUrl &&
        (saved.stage === "CHOOSE_CONCEPT" || saved.stage === "SIZE_CHECK_PRICING")
      ) {
        if (saved.creationMode) setCreationMode(saved.creationMode);
        if (Array.isArray(saved.concepts) && saved.concepts.length > 0) setConcepts(saved.concepts);
        setChosenConcept(saved.chosenConcept);
        if (saved.savedBlueprintId) setSavedBlueprintId(saved.savedBlueprintId);
        if (typeof saved.selectedTiers === "number" && saved.selectedTiers >= 1) setSelectedTiers(saved.selectedTiers);
        if (typeof saved.selectedSizeCm === "number") setSelectedSizeCm(saved.selectedSizeCm);
        if (saved.spongeId) setSelectedSponge(resolveSpongeFlavor(saved.spongeId, activeSponges));
        if (saved.frostingColorName) setSelectedColor(resolveFrostingColor(saved.frostingColorName, activeFrostings));
        if (typeof saved.letteringText === "string") setLetteringTextInput(saved.letteringText);
        if (typeof saved.promptText === "string") setPromptText(saved.promptText);
        if (typeof saved.selectedOccasion === "string") setSelectedOccasion(saved.selectedOccasion);
        setStage(saved.stage);
      }
    } catch {
      // ignore corrupted sessionStorage
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-reset Studio immediately when an order completes in another tab or user clicks Custom Studio nav
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onStorage = (e: StorageEvent) => {
      if (e.key === STUDIO_LAST_ORDERED_KEY && e.newValue) {
        resetStudioForNewCake();
      }
    };
    const onStudioReset = () => {
      resetStudioForNewCake();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("cakeai:studio-reset", onStudioReset);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("cakeai:studio-reset", onStudioReset);
    };
  }, [resetStudioForNewCake]);

  const handleGenerateFromSketch = async (
    payload: SketchGeneratePayload,
    overrideVariation?: number
  ) => {
    suppressPersistRef.current = false;
    const activeVariation = overrideVariation ?? 1;
    setLastSketchPayload(payload);
    setSketchSnapshotUrl(payload.sketchImageB64);

    if (generationAbortRef.current) {
      generationAbortRef.current.abort();
    }
    const abortController = new AbortController();
    generationAbortRef.current = abortController;

    setStage("GENERATING_CONCEPTS");
    window.scrollTo({ top: 0, behavior: "smooth" });

    setLoadingProgress(20);
    setLoadingStatusText(
      locale === "vi"
        ? "Đang kiểm tra kích thước & kết cấu bánh phù hợp..."
        : "Validating bakery confectionery scope & structural physics..."
    );

    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";

    const progressInterval = setInterval(() => {
      setLoadingProgress((prev) => {
        if (prev < 52) {
          setLoadingStatusText(
            locale === "vi"
              ? "Đang xem bản vẽ phác thảo của bạn..."
              : "Inspecting 2D sketch motifs via 9router Vision & OKF policy gate..."
          );
          return prev + 6;
        } else if (prev < 82) {
          setLoadingStatusText(
            locale === "vi"
              ? "Đang hoàn thiện mẫu bánh từ nét vẽ của bạn..."
              : "Applying pastry design guidance & rendering single cake concept..."
          );
          return prev + 3;
        }
        return prev;
      });
    }, 1800);

    try {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("cakeai_token") ||
            localStorage.getItem("access_token") ||
            document.cookie
              .split("; ")
              .find((row) => row.startsWith("cakeai_token="))
              ?.split("=")[1]
          : null;

      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const startResp = await fetch(`${apiBase}/client/studio/jobs/sketch-concept`, {
        method: "POST",
        headers,
        signal: abortController.signal,
        body: JSON.stringify({
          tiers: payload.tiers,
          shape: payload.shape,
          bottom_diameter_cm: payload.bottomDiameterCm,
          top_diameter_cm: payload.tiers === 2 ? payload.topDiameterCm ?? null : null,
          sponge_flavor: payload.spongeFlavor,
          frosting_color: payload.frostingColor,
          lettering_text: payload.letteringText?.trim() || "",
          sketch_image_b64: payload.sketchImageB64,
          sketch_prompt: "",
          view_mode: payload.viewMode,
          variation: activeVariation,
        }),
      });

      const startJson = await startResp.json().catch(() => ({ status: 0, message: "Invalid server response." }));
      let respOk = startResp.ok;
      let json = startJson;

      if (startResp.ok && startJson?.data?.job_id) {
        const jobId = String(startJson.data.job_id);
        activeJobIdRef.current = jobId;
        try {
          window.sessionStorage.setItem(
            STUDIO_ACTIVE_JOB_KEY,
            JSON.stringify({
              jobId,
              kind: "sketch",
              startedAt: Date.now(),
              creationMode: "SKETCH_CANVAS",
              tiers: payload.tiers,
              sizeCm: payload.bottomDiameterCm,
              spongeFlavorName: payload.spongeFlavor,
              frostingColorName: payload.frostingColor,
              letteringText: payload.letteringText || "",
            })
          );
        } catch {
          // ignore storage errors
        }

        const polled = await pollStudioJob(jobId, abortController.signal);
        clearInterval(progressInterval);
        if (polled.aborted || abortController.signal.aborted) {
          return;
        }
        clearPersistedActiveJob();
        respOk = polled.ok;
        json = polled.json || { status: 0, message: "Invalid server response." };
      } else {
        clearInterval(progressInterval);
        if (abortController.signal.aborted) {
          return;
        }
      }

      if (!respOk || json.status === 0) {
        setStage("QUICK_FORM_VOICE_TEXT");
        const isStudioGate =
          json.code === "STUDIO_OPTION_DISABLED" ||
          json.code === "STUDIO_DAILY_LIMIT";
        if (isStudioGate) {
          refreshStudioAvailability();
          setPoliceChiefAlert({
            title: t.studio.optionUnavailableTitle,
            message: resolveStudioGateMessage(json.code, json.message),
          });
          return;
        }
        const tipsList: string[] = Array.isArray(json.tips) ? json.tips : [];
        const formattedTips =
          tipsList.length > 0
            ? `\n\n${locale === "vi" ? "Gợi ý" : "Tips"}:\n• ${tipsList.join("\n• ")}`
            : "";
        const isUnrecognizable = json.code === "SKETCH_UNRECOGNIZABLE";
        const isPolicy = json.code?.includes("OKF") || json.code?.includes("POLICY");
        setPoliceChiefAlert({
          title: isUnrecognizable
            ? locale === "vi"
              ? "Kiểm tra độ rõ nét vẽ"
              : "Sketch Clarity Check"
            : isPolicy
            ? locale === "vi"
              ? "Lưu ý tiêu chuẩn làm bánh"
              : "Bakery Policy Gate Notice"
            : locale === "vi"
            ? "Thông báo dịch vụ tạo mẫu"
            : "Image Synthesis Service Notice",
          message: `${
            json.message ||
            (locale === "vi"
              ? "Hiện chưa xử lý được bản vẽ này, bạn thử lại nhé."
              : "Unable to process this sketch right now.")
          }${formattedTips}`,
        });
        return;
      }

      const rawConcepts = json.data?.concepts;
      if (!Array.isArray(rawConcepts) || rawConcepts.length === 0 || !rawConcepts[0]?.concept_img_url) {
        setStage("QUICK_FORM_VOICE_TEXT");
        setPoliceChiefAlert({
          title: locale === "vi" ? "Thông báo dịch vụ tạo mẫu" : "Image Synthesis Service Notice",
          message:
            locale === "vi"
              ? "Chưa nhận được hình mẫu bánh. Bạn vui lòng nhấn Chụp & Tạo mẫu bánh để thử lại nhé."
              : "No concept image was returned from 9router. Please click Capture & Generate Cake to retry.",
        });
        return;
      }

      const mappedConcept: AiConceptDraft = {
        id: rawConcepts[0].id ?? 1,
        title: rawConcepts[0].title,
        structure: rawConcepts[0].structure,
        frostingStyle: rawConcepts[0].frosting_style,
        topper: rawConcepts[0].topper,
        imgUrl: rawConcepts[0].concept_img_url,
        cakePrice: rawConcepts[0].cake_price_estimate,
        tag: rawConcepts[0].tag || "2D Canvas Sketch",
      };

      // Sync shared spec state so Stage 4 / Decorating / Checkout reflect exact canvas selections
      setSelectedTiers(payload.tiers);
      setSelectedSizeCm(payload.bottomDiameterCm);
      setLetteringTextInput(payload.letteringText || "");
      const matchedSwatch = activeFrostings.find(
        (c) => c.name.toLowerCase() === payload.frostingColor.toLowerCase()
      );
      if (matchedSwatch) setSelectedColor(matchedSwatch);
      const matchedSponge = activeSponges.find(
        (s) => s.name.toLowerCase() === payload.spongeFlavor.toLowerCase()
      );
      if (matchedSponge) setSelectedSponge(matchedSponge);
      if (json.data?.blueprint_id) setSavedBlueprintId(json.data.blueprint_id);

      setConcepts([mappedConcept]);
      setChosenConcept(mappedConcept);
      setLoadingProgress(100);
      setStage("CHOOSE_CONCEPT");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: any) {
      clearInterval(progressInterval);
      if (err?.name === "AbortError" || abortController.signal.aborted) {
        return;
      }
      console.warn("Sketch AI generation network error:", err);
      setStage("QUICK_FORM_VOICE_TEXT");
      setPoliceChiefAlert({
        title: locale === "vi" ? "Lỗi kết nối" : "Atelier Connection Notice",
        message:
          locale === "vi"
            ? "Hiện không kết nối được với hệ thống tạo mẫu. Vui lòng kiểm tra mạng và thử lại nhé."
            : "Unable to reach the AI Gateway right now. Please check your connection and try generating again.",
      });
    }
  };

  const [isDrawMode, setIsDrawMode] = useState<boolean>(true);
  const [drawTool, setDrawTool] = useState<"pencil" | "eraser">("pencil");
  const [drawColor, setDrawColor] = useState<string>("#F8BBD0");
  const [drawSize, setDrawSize] = useState<number>(5);
  const [hasDrawings, setHasDrawings] = useState<boolean>(false);

  const drawingCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef<boolean>(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const historyStackRef = useRef<ImageData[]>([]);
  const redoStackRef = useRef<ImageData[]>([]);

  const [livePricingMatrix, setLivePricingMatrix] = useState<{
    sizes?: Array<{ id?: string; label?: string; diameterCm: number; basePrice: number; servings?: string; active?: boolean | string }>;
    tiers?: Array<{ id?: string; label?: string; tiers: number; surchargePrice: number; active?: boolean | string }>;
    sponges?: Array<{ id?: string; name: string; surchargePrice: number; active?: boolean | string }>;
    frostings?: Array<{ id?: string; name: string; surchargePrice: number; hex?: string; active?: boolean | string }>;
    accessories?: Array<{ id: string; name: string; category?: string; unitPrice?: number; price?: number; stockQty?: number; image_url?: string }>;
  } | null>(null);
  const lastMatrixJsonRef = useRef<string>("");

  useEffect(() => {
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
    const loadMatrix = async () => {
      try {
        let res = await fetch(`${apiBase}/client/pricing-config`, { cache: "no-store" });
        if (!res.ok) {
          res = await fetch(`${apiBase}/pricing`, { cache: "no-store" });
        }
        const json = await res.json();
        if (json.status === 1 && json.data) {
          const serialized = JSON.stringify(json.data);
          if (serialized !== lastMatrixJsonRef.current) {
            lastMatrixJsonRef.current = serialized;
            setLivePricingMatrix(json.data);
          }
        }
      } catch {}
    };
    void loadMatrix();
    return subscribeLiveSync(["pricing", "catalog"], () => {
      void loadMatrix();
    }, 3000);
  }, []);

  const isRowActive = (flag: unknown): boolean => flag !== false && flag !== "false";

  const activeSizes: SizeOption[] = useMemo(() => {
    const raw = livePricingMatrix?.sizes;
    if (Array.isArray(raw)) {
      const filtered = raw
        .filter(
          (s) =>
            s &&
            isRowActive(s.active) &&
            Number(s.diameterCm) > 0 &&
            Number.isFinite(Number(s.basePrice))
        )
        .sort((a, b) => Number(a.diameterCm) - Number(b.diameterCm))
        .map((s) => {
          const cm = Number(s.diameterCm);
          const servings = s.servings || deriveServingsForCm(cm);
          return {
            id: s.id || `size-${cm}`,
            cm,
            label: s.label || `Size ${cm}cm`,
            servings,
            basePrice: Number(s.basePrice),
            paxLabel: servings.replace("servings", "people"),
          };
        });
      return filtered;
    }
    return SIZE_OPTIONS;
  }, [livePricingMatrix]);

  const activeTiers: TierOption[] = useMemo(() => {
    const raw = livePricingMatrix?.tiers;
    if (Array.isArray(raw)) {
      const filtered = raw
        .filter(
          (t) =>
            t &&
            isRowActive(t.active) &&
            Number(t.tiers) >= 1 &&
            Number.isFinite(Number(t.surchargePrice))
        )
        .sort((a, b) => Number(a.tiers) - Number(b.tiers))
        .map((t) => {
          const count = Number(t.tiers);
          return {
            id: t.id || `tier-${count}`,
            tiers: count,
            label: formatConciseTierLabel(t.label, count),
            surchargePrice: Number(t.surchargePrice),
          };
        });
      return filtered;
    }
    return DEFAULT_TIER_OPTIONS;
  }, [livePricingMatrix]);

  const activeSponges: SpongeFlavorOption[] = useMemo(() => {
    const raw = livePricingMatrix?.sponges;
    if (Array.isArray(raw)) {
      const filtered = raw
        .filter((sp) => sp && isRowActive(sp.active) && String(sp.name || "").trim().length > 0)
        .map((sp, idx) => ({
          id: String(sp.id || `sponge-${idx}-${sp.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`),
          name: String(sp.name).trim(),
          surcharge: Number(sp.surchargePrice ?? 0),
        }));
      return filtered;
    }
    return SPONGE_FLAVORS;
  }, [livePricingMatrix]);

  const activeFrostings: ColorSwatch[] = useMemo(() => {
    const raw = livePricingMatrix?.frostings;
    if (Array.isArray(raw)) {
      const filtered = raw
        .filter((fr) => fr && isRowActive(fr.active) && String(fr.name || "").trim().length > 0)
        .map((fr, idx) => {
          const name = String(fr.name).trim();
          const hex = normalizeHexColor(fr.hex, name);
          const lum = getHexLuminance(hex);
          return {
            id: String(fr.id || `frosting-${idx}`),
            name,
            hex,
            dotColor: hex,
            textColor: lum < 0.52 ? "#ffffff" : undefined,
            border: lum > 0.88 ? "#D8C6B8" : undefined,
            surcharge: Number(fr.surchargePrice ?? 0),
          };
        });
      return filtered;
    }
    return PASTEL_PALETTE;
  }, [livePricingMatrix]);

  // Keep selections valid & synced whenever Admin updates pricing matrix
  useEffect(() => {
    if (!livePricingMatrix) return;

    if (activeSizes.length > 0) {
      if (!activeSizes.some((s) => s.cm === selectedSizeCm)) {
        setSelectedSizeCm(activeSizes[0].cm);
      }
      if (!activeSizes.some((s) => s.cm === sketchBottomSize)) {
        const preferredSketchSize =
          sketchTiers === 2
            ? activeSizes.find((s) => s.cm >= 20)?.cm ?? activeSizes[0].cm
            : activeSizes[0].cm;
        setSketchBottomSize(preferredSketchSize);
      }
    }

    if (activeTiers.length > 0) {
      if (!activeTiers.some((t) => t.tiers === selectedTiers)) {
        setSelectedTiers(activeTiers[0].tiers);
      }
      const sketchAllowedTiers = activeTiers.filter((t) => t.tiers === 1 || t.tiers === 2);
      if (
        sketchAllowedTiers.length > 0 &&
        !sketchAllowedTiers.some((t) => t.tiers === sketchTiers)
      ) {
        setSketchTiers(sketchAllowedTiers[0].tiers as 1 | 2);
      }
    }

    if (activeSponges.length > 0) {
      const matchedSponge =
        activeSponges.find(
          (sp) =>
            sp.id === selectedSponge.id ||
            sp.name.toLowerCase() === selectedSponge.name.toLowerCase()
        ) || activeSponges[0];
      if (
        matchedSponge.id !== selectedSponge.id ||
        matchedSponge.name !== selectedSponge.name ||
        matchedSponge.surcharge !== selectedSponge.surcharge
      ) {
        setSelectedSponge(matchedSponge);
      }
    }

    if (activeFrostings.length > 0) {
      if (selectedColor.name !== "Custom Pastel") {
        const matchedColor =
          activeFrostings.find(
            (fr) => fr.name.toLowerCase() === selectedColor.name.toLowerCase()
          ) || activeFrostings[0];
        if (
          matchedColor.name !== selectedColor.name ||
          matchedColor.hex.toLowerCase() !== selectedColor.hex.toLowerCase() ||
          matchedColor.surcharge !== selectedColor.surcharge
        ) {
          setSelectedColor(matchedColor);
        }
      }
      const matchedSketchColor =
        activeFrostings.find(
          (fr) => fr.name.toLowerCase() === sketchFrostingColor.name.toLowerCase()
        ) || activeFrostings[0];
      if (
        matchedSketchColor.name !== sketchFrostingColor.name ||
        matchedSketchColor.hex.toLowerCase() !== sketchFrostingColor.hex.toLowerCase()
      ) {
        setSketchFrostingColor(matchedSketchColor);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [livePricingMatrix, activeSizes, activeTiers, activeSponges, activeFrostings]);

  const currentSizeObj =
    activeSizes.find((s) => s.cm === selectedSizeCm) || activeSizes[0] || SIZE_OPTIONS[1];
  const selectedTierObj =
    activeTiers.find((t) => Number(t.tiers) === Number(selectedTiers)) || activeTiers[0];
  const liveSpongeMatch = activeSponges.find(
    (sp) => sp.id === selectedSponge.id || sp.name.toLowerCase() === selectedSponge.name.toLowerCase()
  );
  const liveFrostingMatch = activeFrostings.find(
    (fr) => fr.name.toLowerCase() === selectedColor.name.toLowerCase()
  );

  const effectiveSizeBasePrice = Number(currentSizeObj.basePrice);
  const tierExtraFee = selectedTierObj ? Number(selectedTierObj.surchargePrice) : 0;
  const twoTierSurcharge = Number(
    activeTiers.find((t) => Number(t.tiers) === 2)?.surchargePrice ?? 20000
  );
  const spongeSurcharge = liveSpongeMatch
    ? Number(liveSpongeMatch.surcharge)
    : Number(selectedSponge.surcharge || 0);
  const getFrostingPrice = (colorName: string): number => {
    const clean = (colorName || "").toLowerCase().trim();
    const liveHit = activeFrostings.find(
      (fr) => fr.name.toLowerCase().trim() === clean
    );
    if (liveHit && liveHit.surcharge !== undefined) {
      return Number(liveHit.surcharge);
    }
    if (clean === "butter cream" || clean === "pure white" || clean === "standard") return 0;
    if (clean === "soft ganache" || clean === "royal burgundy") return 10000;
    if (clean === "gold leaf dust") return 15000;
    return 5000;
  };

  const frostingPriceMap: Record<string, number> = Object.fromEntries(
    activeFrostings.map((c) => [c.name, c.surcharge !== undefined ? Number(c.surcharge) : getFrostingPrice(c.name)])
  );

  const frostingSurcharge = liveFrostingMatch && liveFrostingMatch.surcharge !== undefined
    ? Number(liveFrostingMatch.surcharge)
    : getFrostingPrice(selectedColor.name);
  const baseCakeTotal =
    effectiveSizeBasePrice + tierExtraFee + spongeSurcharge + frostingSurcharge;
  const grandTotalEstimate = baseCakeTotal;

  const attachedItemsList: AccessoryItem[] = [];
  const decorationsTotal = 0;
  const effectiveCakeBase = baseCakeTotal > 0 ? baseCakeTotal : (chosenConcept.cakePrice || 200000);
  const canvasBakeryTotal = effectiveCakeBase;

  const [fulfillmentType, setFulfillmentType] = useState<"delivery" | "pickup">("delivery");
  const [recipientName, setRecipientName] = useState("Thach Hoai Trang");
  const [recipientPhone, setRecipientPhone] = useState("0905 123 456");
  const [recipientEmail, setRecipientEmail] = useState("thach.hoaitrang@gmail.com");
  const [deliveryStreet, setDeliveryStreet] = useState("123 Tran Phu Street, Hai Chau Ward, Da Nang");
  const [deliveryDistrict, setDeliveryDistrict] = useState("Hai Chau District, Da Nang City");
  const [deliveryDate, setDeliveryDate] = useState("Tomorrow (Oct 10, 2026)");
  const [deliveryTimeSlot, setDeliveryTimeSlot] = useState("14:00 - 15:00 (Afternoon Celebration)");
  const [deliveryNotes, setDeliveryNotes] = useState("Please call 15 minutes before arrival. Ring doorbell twice.");
  const [isPackagingChecked, setIsPackagingChecked] = useState(true);
  const [isEmailUpdatesChecked, setIsEmailUpdatesChecked] = useState(true);
  const [voucherCode, setVoucherCode] = useState("BANHNGOT10");
  const [isVoucherApplied, setIsVoucherApplied] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<"VIETQR" | "COD">("VIETQR");
  const [copiedSpecId, setCopiedSpecId] = useState(false);
  const [vietQrCountdown, setVietQrCountdown] = useState(15 * 60);
  const [isDemo2kMode, setIsDemo2kMode] = useState(false); // 100% Real Money (Zero 2k Demo)
  const [createdOrderCode, setCreatedOrderCode] = useState<string>("");
  const [createdOrderId, setCreatedOrderId] = useState<string>("");
  const [vietQrInfo, setVietQrInfo] = useState<{
    qr_data_url?: string;
    vietqr_url: string;
    sepay_qr_url: string;
    bank_name: string;
    account_number: string;
    account_name: string;
    transfer_content: string;
    clean_memo?: string;
    amount: number;
  } | null>(null);
  const [isWebhookVerified, setIsWebhookVerified] = useState(false);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);

  const deliveryFee = fulfillmentType === "delivery" && canvasBakeryTotal < 500000 ? 15000 : 0;
  const voucherDiscount = isVoucherApplied ? Math.round(canvasBakeryTotal * 0.1) : 0;
  const studioTaxableBase = Math.max(0, canvasBakeryTotal - voucherDiscount);
  const studioTaxAmount = Math.round(studioTaxableBase - studioTaxableBase / 1.1);
  const rawFinalDue = studioTaxableBase + deliveryFee;
  const finalDue = rawFinalDue;
  const gd16PreviewVat = Math.round(canvasBakeryTotal - canvasBakeryTotal / 1.1);
  const gd16PreviewTotal = canvasBakeryTotal + deliveryFee;

  useEffect(() => {
    if (stage !== "VIETQR_PAYMENT") return;
    const timer = setInterval(() => {
      setVietQrCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [stage]);

  useEffect(() => {
    const targetCode = (createdOrderCode || "").replace("#", "");
    if (stage !== "VIETQR_PAYMENT" || !targetCode || isWebhookVerified) return;
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";

    const pollTimer = setInterval(async () => {
      try {
        const resp = await fetch(`${apiBase}/client/orders/track/${encodeURIComponent(targetCode)}`);
        const json = await resp.json();
        if (json.status === 1 && json.data) {
          const st = json.data.order_status;
          if (st === "PAID_PENDING_APPROVAL" || st === "APPROVED_FOR_PRODUCTION") {
            setIsWebhookVerified(true);
            setStage("PAYMENT_SUCCESS");
            if (typeof window !== "undefined") {
              window.scrollTo({ top: 0, behavior: "smooth" });
            }
          }
        }
      } catch (e) {
      }
    }, 1500);

    return () => clearInterval(pollTimer);
  }, [stage, createdOrderCode, isWebhookVerified]);

  const [isSimulatingPayment, setIsSimulatingPayment] = useState(false);

  const handleSimulateWebhook = async () => {
    setIsSimulatingPayment(true);
    setIsWebhookVerified(true);
    const targetCode = (createdOrderCode || "").replace("#", "");
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";

    try {
      if (targetCode) {
        await fetch(`${apiBase}/client/orders/${encodeURIComponent(targetCode)}/simulate-payment`, {
          method: "POST",
          headers: { "Content-Type": "application/json" }
        });
      }
    } catch (e) {
      console.warn("Simulate payment error (fallback local):", e);
    }

    setTimeout(() => {
      setStage("PAYMENT_SUCCESS");
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      setIsSimulatingPayment(false);
    }, 1200);
  };

  const [lightboxImage, setLightboxImage] = useState<{ url: string; title: string } | null>(null);
  const [modalZoomScale, setModalZoomScale] = useState<number>(1);
  const [isModalPanning, setIsModalPanning] = useState(false);
  const [modalPanOffset, setModalPanOffset] = useState({ x: 0, y: 0 });
  const [modalDragStart, setModalDragStart] = useState({ x: 0, y: 0 });
  const lightboxStageRef = useRef<HTMLDivElement>(null);

  const openLightbox = (url: string, title: string) => {
    setLightboxImage({ url, title });
    setModalZoomScale(1);
    setModalPanOffset({ x: 0, y: 0 });
  };

  const closeLightbox = () => {
    setLightboxImage(null);
    setModalZoomScale(1);
    setModalPanOffset({ x: 0, y: 0 });
  };

  const handleModalZoomIn = () => setModalZoomScale((z) => Math.min(3.5, Math.round((z + 0.25) * 100) / 100));
  const handleModalZoomOut = () => setModalZoomScale((z) => Math.max(0.5, Math.round((z - 0.25) * 100) / 100));
  const handleModalZoomReset = () => {
    setModalZoomScale(1);
    setModalPanOffset({ x: 0, y: 0 });
  };

  const handleModalMouseDown = (e: React.MouseEvent) => {
    if (modalZoomScale > 1) {
      e.preventDefault();
      setIsModalPanning(true);
      setModalDragStart({ x: e.clientX - modalPanOffset.x, y: e.clientY - modalPanOffset.y });
    }
  };

  const handleModalMouseMove = (e: React.MouseEvent) => {
    if (isModalPanning && modalZoomScale > 1) {
      setModalPanOffset({
        x: e.clientX - modalDragStart.x,
        y: e.clientY - modalDragStart.y,
      });
    }
  };

  const handleModalMouseUp = () => {
    setIsModalPanning(false);
  };

  useEffect(() => {
    if (!lightboxImage) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const stageEl = lightboxStageRef.current;
    const handleNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.deltaY < 0) {
        handleModalZoomIn();
      } else {
        handleModalZoomOut();
      }
    };

    if (stageEl) {
      stageEl.addEventListener("wheel", handleNativeWheel, { passive: false });
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "+" || e.key === "=") handleModalZoomIn();
      if (e.key === "-") handleModalZoomOut();
      if (e.key === "0") handleModalZoomReset();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      if (stageEl) {
        stageEl.removeEventListener("wheel", handleNativeWheel);
      }
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [lightboxImage]);

  const formatCountdown = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins.toString().padStart(2, "0")}:${remainingSecs.toString().padStart(2, "0")}`;
  };

  const handleCopySpecId = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText("#DA-89241");
    }
    setCopiedSpecId(true);
    setToastNotification({
      title: "Spec ID Copied",
      detail: "#DA-89241 copied to clipboard.",
    });
    setTimeout(() => {
      setCopiedSpecId(false);
      setToastNotification(null);
    }, 2000);
  };

  const handleCopyClipboardText = (text: string, label: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
    }
    setToastNotification({
      title: locale === "vi" ? "Đã sao chép" : "Copied to Clipboard",
      detail: label,
    });
    setTimeout(() => setToastNotification(null), 2000);
  };


  useEffect(() => {
    setSize(selectedSizeCm);
    setTiers(selectedTiers);
    setFrostingColor(selectedColor.hex);
    setLettering(letteringText);
  }, [selectedSizeCm, selectedTiers, selectedColor, letteringText, setSize, setTiers, setFrostingColor, setLettering]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isRecording) {
      interval = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  const handleToggleVoice = async () => {
    if (isRecording) {
      setIsRecording(false);
      setIsTranscribing(true);
      try {
        const manager = voiceManagerRef.current;
        const audioBlob = manager ? await manager.stopRecording() : null;
        const liveText = manager ? manager.getLiveTranscript() : "";
        if (audioBlob) {
          const result = await uploadAndTranscribeAudio(audioBlob, undefined, liveText);
          const finalSpeech = result?.transcript || liveText;
          if (finalSpeech) {
            setVoiceTranscript(finalSpeech);
            setPromptText(finalSpeech);
            void fetchAndApplyExtractedSpecs(finalSpeech);
          }
        } else if (liveText) {
          setVoiceTranscript(liveText);
          setPromptText(liveText);
          void fetchAndApplyExtractedSpecs(liveText);
        }
      } catch (err) {
        console.warn("Voice transcribe network warning:", err);
      } finally {
        setIsTranscribing(false);
        setRecordingSeconds(0);
      }
    } else {
      setRecordingSeconds(0);
      setVoiceTranscript(null);
      if (typeof window !== "undefined" && VoiceRecordingManager.isSupported()) {
        try {
          const manager = new VoiceRecordingManager();
          voiceManagerRef.current = manager;
          await manager.startRecording({
            onLivePreview: (interim) => {
              setVoiceTranscript(interim);
              setPromptText(interim);
            },
            onSilenceAutoStop: () => {
              handleToggleVoice();
            },
          });
          setIsRecording(true);
        } catch (e) {
          console.warn("Microphone start failed:", e);
          setIsRecording(false);
        }
      } else {
        setToastNotification({
          title: locale === "vi" ? "Không hỗ trợ Micro" : "Microphone Not Supported",
          detail:
            locale === "vi"
              ? "Trình duyệt chưa hỗ trợ ghi âm hoặc bạn chưa cấp quyền micro."
              : "Your browser does not support audio recording or permissions were denied.",
        });
        setTimeout(() => setToastNotification(null), 4000);
      }
    }
  };

  const handleAddInspirationTag = (tag: string) => {
    const clean = tag.replace("+ ", "");
    if (!promptText.includes(clean)) {
      setPromptText((prev) => (prev ? `${prev}, ${clean}` : clean));
    }
  };

  const resetToNeutralSpecs = () => {
    setSelectedOccasion("Birthday");
    setIsCustomOccasionActive(false);
    setCustomOccasionNote("");
    setSelectedTiers(activeTiers[0]?.tiers ?? 1);
    setSelectedSizeCm(
      activeSizes.find((s) => s.cm === 20)?.cm ?? activeSizes[0]?.cm ?? 20
    );
    setSelectedSponge(resolveSpongeFlavor("vanilla", activeSponges));
    setSelectedColor(resolveFrostingColor("butter cream", activeFrostings));
    setLetteringTextInput("");
    setSpecExplanations({});
  };

  const applyExtractedSpecs = (data: Record<string, any>) => {
    const rawSpecs = (data?.specs && typeof data.specs === "object" ? data.specs : data) || {};
    const rawSources = (data?.sources && typeof data.sources === "object" ? data.sources : {}) as Record<string, string>;
    const rawHints = (data?.prompt_hints && typeof data.prompt_hints === "object" ? data.prompt_hints : {}) as Record<string, any>;
    const explicitExtracted =
      rawHints.explicit_extracted && typeof rawHints.explicit_extracted === "object"
        ? (rawHints.explicit_extracted as Record<string, unknown>)
        : {};
    const themeRaw =
      typeof rawHints.theme_raw === "string" && rawHints.theme_raw.trim()
        ? rawHints.theme_raw.trim()
        : undefined;
    const themeEn =
      typeof rawHints.theme_en === "string" && rawHints.theme_en.trim()
        ? rawHints.theme_en.trim()
        : undefined;
    const themeSlug =
      typeof rawHints.theme_slug === "string" && rawHints.theme_slug.trim()
        ? rawHints.theme_slug.trim()
        : undefined;

    const resolvedOccasion = resolveOccasionName(rawSpecs.occasion);
    const resolvedColor = resolveFrostingColor(rawSpecs.frosting_color, activeFrostings);
    const resolvedSponge = resolveSpongeFlavor(rawSpecs.sponge_flavor, activeSponges);
    const { tiers: resolvedTiers, diameterCm: resolvedDiameter } = resolveArchitecture(
      rawSpecs.tiers,
      rawSpecs.diameter_cm,
      activeSizes,
      activeTiers
    );
    const resolvedLettering =
      typeof rawSpecs.lettering_text === "string" ? rawSpecs.lettering_text.trim() : "";

    const explanations = {
      lettering: rawSpecs.lettering_explanation || undefined,
      frosting: rawSpecs.frosting_explanation || undefined,
      sponge: rawSpecs.sponge_explanation || undefined,
      architecture: rawSpecs.architecture_explanation || undefined,
      occasion: rawSpecs.occasion_explanation || undefined,
    };

    setSelectedOccasion(resolvedOccasion);
    setIsCustomOccasionActive(false);
    setCustomOccasionNote("");
    setLetteringTextInput(resolvedLettering);
    setSelectedColor(resolvedColor);
    setSelectedSponge(resolvedSponge);
    setSelectedTiers(resolvedTiers);
    setSelectedSizeCm(resolvedDiameter);
    setSpecExplanations(explanations);
    setSpecSources(rawSources);
    setExtractErrorBanner(false);
    setPromptSpecs({
      occasion: resolvedOccasion,
      frostingColorName: resolvedColor.name,
      spongeId: resolvedSponge.id,
      tiers: resolvedTiers,
      diameterCm: resolvedDiameter,
      letteringText: resolvedLettering,
      explanations,
      sources: rawSources,
      explicitExtracted,
      themeRaw,
      themeEn,
      themeSlug,
    });
  };

  const fetchAndApplyExtractedSpecs = async (
    textToExtract: string,
    options?: { alertOnDisabled?: boolean }
  ): Promise<{ blocked?: boolean; ok: boolean }> => {
    const trimmed = textToExtract.trim();
    if (!trimmed) {
      resetToNeutralSpecs();
      setPromptSpecs(null);
      setSpecSources({});
      setExtractErrorBanner(false);
      return { ok: true };
    }
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
    try {
      const extractResp = await fetch(`${apiBase}/client/studio/extract-specs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt_text: trimmed }),
      });
      const extractJson = await extractResp.json().catch(() => null);
      if (
        extractJson &&
        extractJson.status === 0 &&
        (extractJson.code === "STUDIO_OPTION_DISABLED" ||
          extractJson.code === "STUDIO_DAILY_LIMIT")
      ) {
        refreshStudioAvailability();
        if (options?.alertOnDisabled) {
          setPoliceChiefAlert({
            title: t.studio.optionUnavailableTitle,
            message: resolveStudioGateMessage(extractJson.code, extractJson.message),
          });
        }
        return { blocked: true, ok: false };
      }
      if (!extractResp.ok || !extractJson) {
        throw new Error(`extract-specs HTTP ${extractResp.status}`);
      }
      if (extractJson.status === 1 && extractJson.data) {
        applyExtractedSpecs(extractJson.data);
        return { ok: true };
      }
      throw new Error(extractJson.message || "extract-specs returned non-success status");
    } catch (err) {
      console.warn("extract-specs API warning:", err);
      resetToNeutralSpecs();
      setPromptSpecs(null);
      setSpecSources({});
      setExtractErrorBanner(true);
      return { ok: false };
    }
  };

  const handleRestorePromptSpecs = () => {
    if (!promptSpecs) return;
    setSelectedOccasion(promptSpecs.occasion);
    setIsCustomOccasionActive(false);
    setCustomOccasionNote("");
    setSelectedTiers(promptSpecs.tiers);
    setSelectedSizeCm(promptSpecs.diameterCm);
    const sp = activeSponges.find((item) => item.id === promptSpecs.spongeId) || activeSponges[0];
    setSelectedSponge(sp);
    const clr = activeFrostings.find((item) => item.name === promptSpecs.frostingColorName) || activeFrostings[0];
    setSelectedColor(clr);
    setLetteringTextInput(promptSpecs.letteringText);
    setSpecExplanations(promptSpecs.explanations);
    setSpecSources(promptSpecs.sources);
  };

  const [isValidatingPrompt, setIsValidatingPrompt] = useState(false);

  const handleProceedToConfirmSpecs = async () => {
    if (creationMode === "FORM_SPECS") {
      setPromptSpecs(null);
      setSpecSources({});
      setExtractErrorBanner(false);
    }
    if (creationMode === "PROMPT_VOICE") {
      if (!promptText.trim()) {
        setPoliceChiefAlert({
          title: "Missing Cake Design Concept",
          message: "Please speak or enter your cake design ideas before proceeding!",
        });
        return;
      }
      setIsValidatingPrompt(true);
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";

      try {
        const resp = await fetch(`${apiBase}/client/studio/intercept-scope`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: promptText, creation_mode: creationMode }),
        });
        const json = await resp.json();
        if (json.status === 0) {
          const localizedMsg =
            locale === "vi"
              ? json.errors?.message_vi || json.message
              : json.errors?.message_en || json.message;
          setPoliceChiefAlert({
            title:
              locale === "vi"
                ? json.errors?.policy_title || "Thông Báo Kiểm Duyệt Tiêu Chuẩn Xưởng Bánh"
                : "Bakery Standards Policy Gate Notice",
            message: localizedMsg || "Request declined due to bakery confectionery standards.",
          });
          setIsValidatingPrompt(false);
          return;
        }

        const extractResult = await fetchAndApplyExtractedSpecs(promptText, {
          alertOnDisabled: true,
        });
        if (extractResult.blocked) {
          setIsValidatingPrompt(false);
          return;
        }
      } catch (err) {
        console.warn("Scope pre-check / extract-specs network warning:", err);
        resetToNeutralSpecs();
        setPromptSpecs(null);
        setSpecSources({});
        setExtractErrorBanner(true);
      } finally {
        setIsValidatingPrompt(false);
      }
    }
    setStage("CONFIRM_SPECS");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleGenerateDrafts = async () => {
    suppressPersistRef.current = false;
    if (generationAbortRef.current) {
      generationAbortRef.current.abort();
    }
    const abortController = new AbortController();
    generationAbortRef.current = abortController;
    if (typeof window !== "undefined") {
      window.history.pushState({ studioGenerating: true }, "");
    }

    setStage("GENERATING_CONCEPTS");
    window.scrollTo({ top: 0, behavior: "smooth" });

    setLoadingProgress(25);
    setLoadingStatusText(
      locale === "vi"
        ? "Đang kiểm tra tiêu chuẩn bánh phù hợp..."
        : "Connecting to Bakery Standards Policy Gate for validation..."
    );

    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";

    const progressInterval = setInterval(() => {
      setLoadingProgress((prev) => {
        if (prev < 60) {
          setLoadingStatusText(
            locale === "vi"
              ? "Đang lên ý tưởng mẫu bánh theo yêu cầu của bạn..."
              : "Synthesizing concept via Gemini 3.8 Flash High..."
          );
          return prev + 5;
        } else if (prev < 82) {
          setLoadingStatusText(
            locale === "vi"
              ? "Đang hoàn thiện hình ảnh kem phủ & họa tiết bánh..."
              : "Rendering photorealistic confectionery textures via Atelier AI..."
          );
          return prev + 2;
        }
        return prev;
      });
    }, 2000);

    try {
      setLoadingProgress(50);
      setLoadingStatusText(
        locale === "vi"
          ? "Đang kiểm tra kết cấu bánh & vẽ mẫu thiết kế..."
          : "Validating structural physics & rendering bespoke concept..."
      );

      const effectivePrompt =
        creationMode === "FORM_SPECS"
          ? `Artisan bespoke cake, ${selectedTiers} tier(s), ${selectedSizeCm}cm diameter, ${selectedSponge.name} sponge, ${selectedColor.name} frosting${letteringText ? `, inscribed "${letteringText}"` : ""}`
          : promptText;

      const payload = {
        occasion: effectiveOccasion,
        tiers: selectedTiers,
        diameter_cm: selectedSizeCm,
        sponge_flavor: selectedSponge.name,
        frosting_color: selectedColor.name,
        lettering_text: letteringText,
        prompt_text: effectivePrompt,
        creation_mode: creationMode,
      };

      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("cakeai_token") ||
            localStorage.getItem("access_token") ||
            document.cookie
              .split("; ")
              .find((row) => row.startsWith("cakeai_token="))
              ?.split("=")[1]
          : null;

      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const startResp = await fetch(`${apiBase}/client/studio/jobs/form-concept`, {
        method: "POST",
        headers,
        signal: abortController.signal,
        body: JSON.stringify(payload),
      });

      const startJson = await startResp
        .json()
        .catch(() => ({ status: 0, message: "Invalid server response." }));
      let respOk = startResp.ok;
      let json = startJson;

      if (startResp.ok && startJson?.data?.job_id) {
        const jobId = String(startJson.data.job_id);
        activeJobIdRef.current = jobId;
        try {
          window.sessionStorage.setItem(
            STUDIO_ACTIVE_JOB_KEY,
            JSON.stringify({
              jobId,
              kind: "form",
              startedAt: Date.now(),
              creationMode,
              tiers: selectedTiers,
              sizeCm: selectedSizeCm,
              spongeFlavorName: selectedSponge.name,
              frostingColorName: selectedColor.name,
              letteringText,
              promptText,
              occasion: effectiveOccasion,
            })
          );
        } catch {
          // ignore storage errors
        }

        const polled = await pollStudioJob(jobId, abortController.signal);
        clearInterval(progressInterval);
        if (polled.aborted || abortController.signal.aborted) {
          return;
        }
        clearPersistedActiveJob();
        respOk = polled.ok;
        json = polled.json || { status: 0, message: "Invalid server response." };
      } else {
        clearInterval(progressInterval);
        if (abortController.signal.aborted) {
          return;
        }
      }

      if (!respOk || json.status === 0) {
        setStage("QUICK_FORM_VOICE_TEXT");
        const isStudioGate =
          json.code === "STUDIO_OPTION_DISABLED" ||
          json.code === "STUDIO_DAILY_LIMIT";
        if (isStudioGate) {
          refreshStudioAvailability();
        }
        const msg = isStudioGate
          ? resolveStudioGateMessage(json.code, json.message)
          : json.message ||
            (locale === "vi"
              ? "Yêu cầu chưa phù hợp với tiêu chuẩn làm bánh của tiệm."
              : "Request declined due to bakery confectionery standards.");
        const isPolicyViolation = msg.includes("CẢNH BÁO") || msg.includes("TỪ CHỐI") || msg.includes("OKF") || msg.includes("quy chuẩn") || msg.includes("vật lý") || msg.includes("Policy") || msg.includes("Declined");
        setPoliceChiefAlert({
          title: isStudioGate
            ? t.studio.optionUnavailableTitle
            : isPolicyViolation
              ? locale === "vi"
                ? "Lưu ý tiêu chuẩn làm bánh"
                : "Bakery Standards Policy Gate Notice"
              : locale === "vi"
              ? "Thông báo hệ thống tạo mẫu"
              : "Atelier Generation System Notice",
          message: msg,
        });
        return;
      }

      setLoadingProgress(85);
      setLoadingStatusText(
        locale === "vi"
          ? "Đang lưu bản thiết kế & tính bảng giá chi tiết..."
          : "Saving architectural blueprint & computing itemized ledger..."
      );

      if (json.data && json.data.concepts && json.data.concepts.length > 0) {
        const mappedConcepts = json.data.concepts.map((c: any) => ({
          id: c.id,
          title: c.title,
          structure: c.structure,
          frostingStyle: c.frosting_style,
          topper: c.topper,
          imgUrl: c.concept_img_url,
          cakePrice: c.cake_price_estimate,
          tag: c.tag,
        }));
        setConcepts(mappedConcepts);
        setChosenConcept(mappedConcepts[0]);
        if (json.data && json.data.blueprint_id) {
          setSavedBlueprintId(json.data.blueprint_id);
        }
      }

      setLoadingProgress(100);
      setStage("CHOOSE_CONCEPT");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: any) {
      clearInterval(progressInterval);
      if (err?.name === "AbortError" || abortController.signal.aborted) {
        return;
      }
      console.warn("AI generation network error:", err);
      setStage("CONFIRM_SPECS");
      setPoliceChiefAlert({
        title: locale === "vi" ? "Lỗi kết nối" : "Atelier Connection Notice",
        message:
          locale === "vi"
            ? "Chưa thể hoàn tất tạo mẫu bánh do mạng tạm thời gián đoạn. Bạn vui lòng bấm Tạo mẫu bánh lại nhé."
            : "Unable to complete AI concept synthesis due to a temporary network timeout or server latency. Please click generate again to retry.",
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleRegenerateVariations = async () => {
    if (isRegenerating) return;
    setIsRegenerating(true);
    try {
      if (creationMode === "SKETCH_CANVAS" && lastSketchPayload) {
        const nextVar = sketchVariation + 1;
        setSketchVariation(nextVar);
        await handleGenerateFromSketch(lastSketchPayload, nextVar);
      } else {
        await handleGenerateDrafts();
      }
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleSelectAndDecorate = (concept: AiConceptDraft) => {
    setChosenConcept(concept);
    setToastNotification({
      title: locale === "vi" ? "Đã chọn mẫu bánh" : "Concept Selected",
      detail:
        locale === "vi"
          ? `Đang chuyển sang bước kiểm tra kích thước & báo giá cho ${concept.title}...`
          : `Proceeding to Size Verification & Dynamic Pricing for ${concept.title}...`,
    });

    setTimeout(() => {
      setToastNotification(null);
      setStage("SIZE_CHECK_PRICING");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 400);
  };

  const handleToggleAccessory = (accId: string) => {
    setAttachedAccessories((prev) =>
      prev.includes(accId) ? prev.filter((id) => id !== accId) : [...prev, accId]
    );
  };

  const handleClearAccessories = () => {
    setAttachedAccessories([]);
    setToastNotification({
      title: locale === "vi" ? "Đã bỏ hết phụ kiện" : "Toppers Cleared",
      detail:
        locale === "vi"
          ? "Tất cả phụ kiện trang trí đã được gỡ khỏi bàn bánh."
          : "All attached accessories have been removed from the canvas table.",
    });
    setTimeout(() => setToastNotification(null), 2000);
  };

  const handleSaveBlueprintDraft = () => {
    setToastNotification({
      title: locale === "vi" ? "Đã lưu bản nháp" : "Draft Blueprint Saved",
      detail:
        locale === "vi"
          ? `Đã lưu mẫu ${chosenConcept.title} cùng các phụ kiện bạn chọn.`
          : `Saved ${chosenConcept.title} with custom accessories to your Atelier Blueprints.`,
    });
    setTimeout(() => setToastNotification(null), 3000);
  };

  const saveCanvasHistory = () => {
    const canvas = drawingCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const currentImg = ctx.getImageData(0, 0, canvas.width, canvas.height);
    historyStackRef.current.push(currentImg);
    if (historyStackRef.current.length > 25) {
      historyStackRef.current.shift();
    }
    redoStackRef.current = [];
  };

  const getCanvasCoordinates = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = drawingCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handleStartDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawMode) return;
    const canvas = drawingCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    saveCanvasHistory();
    isDrawingRef.current = true;
    const coords = getCanvasCoordinates(e);
    lastPointRef.current = coords;

    ctx.beginPath();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (drawTool === "eraser") {
      ctx.globalCompositeOperation = "destination-out";
      ctx.lineWidth = drawSize * 3;
    } else {
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = drawColor;
      ctx.lineWidth = drawSize;
    }

    ctx.moveTo(coords.x, coords.y);
    ctx.lineTo(coords.x, coords.y);
    ctx.stroke();

    setHasDrawings(true);
    try {
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
    }
  };

  const handleDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !isDrawMode) return;
    const canvas = drawingCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const coords = getCanvasCoordinates(e);
    if (!lastPointRef.current) {
      lastPointRef.current = coords;
      return;
    }

    ctx.beginPath();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (drawTool === "eraser") {
      ctx.globalCompositeOperation = "destination-out";
      ctx.lineWidth = drawSize * 3;
    } else {
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = drawColor;
      ctx.lineWidth = drawSize;
    }

    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    ctx.lineTo(coords.x, coords.y);
    ctx.stroke();

    lastPointRef.current = coords;
  };

  const handleEndDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isDrawingRef.current) {
      isDrawingRef.current = false;
      lastPointRef.current = null;
      try {
        (e.target as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {
      }
    }
  };

  const handleUndoDraw = () => {
    const canvas = drawingCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (historyStackRef.current.length > 0) {
      const currentState = ctx.getImageData(0, 0, canvas.width, canvas.height);
      redoStackRef.current.push(currentState);
      const prevState = historyStackRef.current.pop()!;
      ctx.putImageData(prevState, 0, 0);
      setToastNotification({
        title: "Undo Drawing",
        detail: "Reverted previous drawing stroke.",
      });
      setTimeout(() => setToastNotification(null), 1500);
    } else {
      setToastNotification({
        title: "Undo",
        detail: "No previous strokes to revert.",
      });
      setTimeout(() => setToastNotification(null), 1500);
    }
  };

  const handleRedoDraw = () => {
    const canvas = drawingCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (redoStackRef.current.length > 0) {
      const currentState = ctx.getImageData(0, 0, canvas.width, canvas.height);
      historyStackRef.current.push(currentState);
      const nextState = redoStackRef.current.pop()!;
      ctx.putImageData(nextState, 0, 0);
      setToastNotification({
        title: "Redo Drawing",
        detail: "Restored drawing stroke.",
      });
      setTimeout(() => setToastNotification(null), 1500);
    } else {
      setToastNotification({
        title: "Redo",
        detail: "No forward strokes to restore.",
      });
      setTimeout(() => setToastNotification(null), 1500);
    }
  };

  const handleClearDrawings = () => {
    const canvas = drawingCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    saveCanvasHistory();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawings(false);
    setToastNotification({
      title: "Drawings Cleared",
      detail: "Hand-drawn sketch layers have been cleared.",
    });
    setTimeout(() => setToastNotification(null), 2000);
  };

  const handleFinalOrderFromCanvas = () => {
    setStage("SIZE_CHECK_PRICING");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const buildStudioCartItem = () => ({
    id: `bespoke-canvas-${chosenConcept.id}-${Date.now()}`,
    cakeId: `BESPOKE-CANVAS-${chosenConcept.id}`,
    cakeName: `${chosenConcept.title} (Personalized 2D Canvas)`,
    cakeImage: chosenConcept.imgUrl,
    price: canvasBakeryTotal || 160000,
    quantity: 1,
    category: "Bespoke 2D AI Studio",
    customization: {
      size: selectedSizeCm,
      tiers: selectedTiers,
      spongeFlavor: selectedSponge?.name || "Vanille de Madagascar",
      frostingColor: selectedColor?.hex || selectedColor?.name || "#FFF8F4",
      letteringText: letteringText,
      letteringColor: "#4C0816",
      blueprintId: savedBlueprintId || undefined,
      toppers: [
        chosenConcept.topper,
        ...(hasDrawings ? ["Hand-Drawn Pastel Sketch & Piping"] : []),
        ...attachedItemsList.map((a) => a.name),
      ].filter(Boolean) as string[],
      accessories: attachedItemsList.map((a) =>
        a.id === "acc-silk-bow"
          ? `${a.name} (${ribbonColorName}) (+${a.price.toLocaleString("vi-VN")} VND)`
          : `${a.name} (+${a.price.toLocaleString("vi-VN")} VND)`
      ),
      customConceptImageUrl: chosenConcept.imgUrl,
    },
  });

  const handleAddToCart = () => {
    addItem(buildStudioCartItem());
    // Clear persisted Studio draft so returning to /studio starts a fresh cake design cleanly
    suppressPersistRef.current = true;
    clearPersistedStudioState();
    setIsAddedToCart(true);
    setToastNotification({
      title: locale === "vi" ? "Đã thêm bánh vào giỏ hàng" : "Added to Cart",
      detail:
        locale === "vi"
          ? "Bạn có thể quay về Menu để chọn thêm bánh hoặc vào Giỏ hàng để thanh toán."
          : "You can browse the Menu for more cakes or open your Cart to check out together.",
    });
    setTimeout(() => setIsAddedToCart(false), 2500);
    setTimeout(() => setToastNotification(null), 4000);
  };

  const handleAddRecommendedMenuCake = (cake: MenuCakeItem) => {
    addItem({
      id: `menu-rec-${cake.id}-${Date.now()}`,
      cakeId: cake.id,
      cakeName: cake.name,
      cakeImage: cake.img,
      price: cake.price || 120000,
      quantity: 1,
      category: cake.mainCategory || "Menu Cake",
      customization: {
        size: 16,
        tiers: 1,
        spongeFlavor: cake.flavor || "Vanilla",
        frostingColor: "",
        letteringText: "",
        letteringColor: "#4C0816",
        toppers: [],
        accessories: [],
      },
    });
    setToastNotification({
      title: locale === "vi" ? "Đã thêm bánh gợi ý vào giỏ hàng" : "Added Recommended Cake to Cart",
      detail: `${cake.name} (${Math.round(cake.price || 0).toLocaleString("vi-VN")} VND)`,
    });
    setTimeout(() => setToastNotification(null), 3500);
  };

  const handleProceedToCheckout = () => {
    startExpressCheckout(buildStudioCartItem());
    router.push("/checkout?mode=express");
  };

  const handleConfirmOrder = async () => {
    handleProceedToCheckout();
    return;
    setIsSubmittingOrder(true);
    addItem({
      id: `bespoke-canvas-${chosenConcept.id}-${Date.now()}`,
      cakeId: `BESPOKE-CANVAS-${chosenConcept.id}`,
      cakeName: `${chosenConcept.title} (Personalized 2D Canvas)`,
      cakeImage: chosenConcept.imgUrl,
      price: finalDue,
      quantity: 1,
      category: "Bespoke 2D AI Studio",
      customization: {
        size: selectedSizeCm,
        tiers: selectedTiers,
        spongeFlavor: "Soft Vanilla Chiffon (Diplomat Cream)",
        frostingColor: selectedColor.hex,
        letteringText: letteringText,
        letteringColor: "#4C0816",
        toppers: [
          chosenConcept.topper,
          ...(hasDrawings ? ["Hand-Drawn Pastel Sketch & Piping"] : []),
          ...attachedItemsList.map((a) => a.name),
        ],
        accessories: attachedItemsList.map((a) =>
          a.id === "acc-silk-bow"
            ? `${a.name} (${ribbonColorName}) (+${a.price.toLocaleString("vi-VN")} VND)`
            : `${a.name} (+${a.price.toLocaleString("vi-VN")} VND)`
        ),
        customConceptImageUrl: chosenConcept.imgUrl,
      },
    });

    try {
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("cakeai_token") ||
            localStorage.getItem("access_token") ||
            localStorage.getItem("accessToken") ||
            localStorage.getItem("auth_token")
          : null;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const payload = {
        blueprint_id: savedBlueprintId || undefined,
        fulfillment_type: fulfillmentType === "delivery" ? "DELIVERY" : "PICKUP",
        delivery_address: deliveryStreet ? `${deliveryStreet}, ${deliveryDistrict}` : "439 Phan Châu Trinh, Hải Châu, Đà Nẵng",
        due_time: new Date(Date.now() + 86400000).toISOString(),
        test_amount: null,
        recipient_name: recipientName || "Atelier Guest",
        recipient_phone: recipientPhone || "0909322844",
        delivery_notes: deliveryNotes,
        items: []
      };

      const res = await fetch(`${apiBase}/client/orders`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (json.status === 1 && json.data) {
        setCreatedOrderCode(json.data.order_code);
        setCreatedOrderId(json.data.order_id);
        setVietQrInfo(json.data.payment_vietqr);

        if (paymentMethod === "VIETQR") {
          setStage("VIETQR_PAYMENT");
        } else {
          setStage("PAYMENT_SUCCESS");
        }
      } else {
        throw new Error(json.message || "Order creation fallback");
      }
    } catch (err) {
      console.warn("Could not create real order via API, fallback generated:", err);
      const fallbackCode = `CC-${Date.now().toString().slice(-6)}`;
      setCreatedOrderCode(fallbackCode);
      setVietQrInfo({
        bank_name: "VPBank",
        account_number: "0909322844",
        account_name: "NGO THI PHUONG UYEN",
        transfer_content: fallbackCode.replace(/-/g, ""),
        clean_memo: fallbackCode.replace(/-/g, ""),
        vietqr_url: `https://api.vietqr.io/image/970432-0909322844-compact2.jpg?amount=${finalDue}&addInfo=${fallbackCode.replace(/-/g, "")}&accountName=NGO%20THI%20PHUONG%20UYEN`,
        sepay_qr_url: `https://qr.sepay.vn/img?acc=0909322844&bank=VPBank&amount=${finalDue}&des=${fallbackCode.replace(/-/g, "")}&template=qr_only`,
        amount: finalDue
      });
      if (paymentMethod === "VIETQR") {
        setStage("VIETQR_PAYMENT");
      } else {
        setStage("PAYMENT_SUCCESS");
      }
    } finally {
      setIsSubmittingOrder(false);
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }
  };

  const renderPoliceChiefModal = () => {
    if (!policeChiefAlert) return null;
    return (
      <div className="fixed inset-0 z-[999] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
        <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border-2 border-[#BA1A1A] text-center space-y-4 animate-in zoom-in-95">
          <div className="w-16 h-16 rounded-full bg-[#FFDAD6] text-[#BA1A1A] flex items-center justify-center mx-auto">
            <Icon name="shield" className="text-[32px]" />
          </div>
          <h3 className="font-headline font-bold text-lg text-[#BA1A1A]">
            {policeChiefAlert.title}
          </h3>
          <p className="text-xs sm:text-sm text-[#544243] leading-relaxed text-left bg-[#FFF8F4] p-4 rounded-2xl border border-[#7A3E2D]/20">
            {policeChiefAlert.message}
          </p>
          <button
            type="button"
            onClick={() => setPoliceChiefAlert(null)}
            className="w-full py-3.5 px-6 rounded-full bg-[#4C0816] text-white font-bold text-sm hover:bg-[#280006] transition-all cursor-pointer shadow-md"
          >
            {locale === "vi" ? "Đã hiểu, để tôi chỉnh lại" : "I Understand, Let Me Adjust"}
          </button>
        </div>
      </div>
    );
  };

  const renderLightboxModal = () => {
    if (!lightboxImage) return null;

    return (
      <div
        className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-md flex flex-col items-center justify-between p-4 sm:p-6 animate-in fade-in duration-200 select-none"
        onClick={closeLightbox}
      >
        
        <div
          className="w-full max-w-5xl flex items-center justify-between text-white z-20 pt-2"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex flex-col">
            <h3 className="font-headline font-bold text-base sm:text-lg text-[#FFDEA4] drop-shadow-sm truncate max-w-xs sm:max-w-xl">
              {lightboxImage.title}
            </h3>
            <span className="text-[11px] text-white/70">
              {locale === "vi"
                ? "Cuộn chuột hoặc bấm nút để phóng to/thu nhỏ • Kéo để di chuyển • Nhấn đúp để phóng to 2x"
                : "Scroll wheel or buttons to zoom • Drag to pan when zoomed • Double-click to toggle 2x"}
            </span>
          </div>

          
          <button
            type="button"
            onClick={closeLightbox}
            className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center transition-all cursor-pointer backdrop-blur-xs border border-white/20"
            title={locale === "vi" ? "Đóng (ESC)" : "Close viewer (ESC)"}
          >
            <Icon name="close" className="text-[22px]" />
          </button>
        </div>

        
        <div
          ref={lightboxStageRef}
          className="relative flex-1 w-full flex items-center justify-center overflow-hidden my-3"
          onMouseDown={handleModalMouseDown}
          onMouseMove={handleModalMouseMove}
          onMouseUp={handleModalMouseUp}
          onMouseLeave={handleModalMouseUp}
          onClick={(e) => e.stopPropagation()}
          style={{ cursor: modalZoomScale > 1 ? (isModalPanning ? "grabbing" : "grab") : "zoom-in" }}
          onDoubleClick={() => (modalZoomScale === 1 ? setModalZoomScale(2) : handleModalZoomReset())}
        >
          <img
            src={lightboxImage.url}
            alt={lightboxImage.title}
            className="max-w-[92vw] max-h-[76vh] object-contain rounded-2xl shadow-2xl transition-transform duration-75 ease-out pointer-events-none"
            style={{
              transform: `translate(${modalPanOffset.x}px, ${modalPanOffset.y}px) scale(${modalZoomScale})`,
            }}
          />
        </div>

        
        <div
          className="z-20 bg-black/70 backdrop-blur-md border border-white/20 px-5 py-2 rounded-full shadow-2xl flex items-center gap-3 text-white"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={handleModalZoomOut}
            disabled={modalZoomScale <= 0.5}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40"
            title="Zoom Out (-)"
          >
            <Icon name="remove" className="text-[18px]" />
          </button>

          <span className="text-xs font-mono font-bold min-w-[55px] text-center text-[#FFDEA4]">
            {Math.round(modalZoomScale * 100)}%
          </span>

          <button
            type="button"
            onClick={handleModalZoomIn}
            disabled={modalZoomScale >= 3.5}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40"
            title="Zoom In (+)"
          >
            <Icon name="add" className="text-[18px]" />
          </button>

          <div className="w-[1px] h-5 bg-white/20 mx-1" />

          <button
            type="button"
            onClick={handleModalZoomReset}
            className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/25 text-xs font-medium transition-colors cursor-pointer flex items-center gap-1 text-white/90"
            title="Reset Zoom (0)"
          >
            <Icon name="restart_alt" className="text-[15px]" />
            <span>Reset</span>
          </button>
        </div>
      </div>
    );
  };

  const hasLocalToken =
    typeof window !== "undefined" &&
    Boolean(
      localStorage.getItem("cakeai_token") ||
      localStorage.getItem("access_token") ||
      localStorage.getItem("accessToken") ||
      document.cookie.includes("cakeai_token=") ||
      document.cookie.includes("client_token=")
    );

  if (!hasMounted || (!hasHydrated && hasLocalToken)) {
    return (
      <main className="w-full pt-16 pb-28 bg-[#FFF8F4] min-h-[calc(100vh-5rem)] flex items-center justify-center px-4">
        <div className="flex flex-col items-center gap-3 text-[#4C0816]">
          <div className="w-8 h-8 border-2 border-[#4C0816] border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-bold font-headline uppercase tracking-widest text-[#71594D]">
            Loading Atelier Studio...
          </span>
        </div>
      </main>
    );
  }

  if (hasMounted && hasHydrated && !isAuthenticated && !hasLocalToken) {
    return (
      <main className="w-full pt-16 pb-28 bg-[#FFF8F4] min-h-[calc(100vh-5rem)] flex items-center justify-center px-4">
        <div className="max-w-xl w-full bg-white rounded-3xl p-8 sm:p-10 border border-[#7A3E2D]/20 shadow-xl text-center flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl bg-[#4C0816]/10 text-[#4C0816] flex items-center justify-center mb-5">
            <Icon name="lock" className="text-[32px]" />
          </div>
          <span className="px-3.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest bg-[#4C0816] text-[#FFF8F4] mb-3">
            Atelier Studio Exclusive
          </span>
          <h1 className="font-headline font-bold text-2xl sm:text-3xl text-[#4C0816] mb-3">
            Member Access Required
          </h1>
          <p className="text-xs sm:text-sm text-[#544243] leading-relaxed mb-6 max-w-md">
            Our AI-powered Custom Cake Studio is exclusively available for registered Atelier members. 
            Sign in or create an account to personalize bespoke cakes with AI voice synthesis, 3NF specifications, and 2D canvas sketching.
          </p>

          <div className="w-full flex flex-col sm:flex-row gap-3 mb-4">
            <Link
              href="/login?redirect=/studio"
              className="flex-1 py-3 px-5 rounded-xl bg-[#4C0816] text-[#FFF8F4] font-headline font-bold text-sm hover:bg-[#5c0a1b] transition-all shadow-md flex items-center justify-center gap-2"
            >
              <Icon name="login" className="text-[18px]" />
              <span>Sign In</span>
            </Link>
            <Link
              href="/register?redirect=/studio"
              className="flex-1 py-3 px-5 rounded-xl border border-[#4C0816] text-[#4C0816] font-headline font-bold text-sm hover:bg-[#FFF8F4] transition-all flex items-center justify-center gap-2"
            >
              <Icon name="person_add" className="text-[18px]" />
              <span>Create Account</span>
            </Link>
          </div>

          
          <button
            type="button"
            onClick={async () => {
              try {
                const apiBase =
                  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
                const res = await fetch(`${apiBase}/client/auth/login`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    email: "customer@customcake.vn",
                    password: "CakeAI@2026",
                  }),
                });
                const data = await res.json();
                if (data.status === 1) {
                  loginAsMember(
                    {
                      id: data.data.user.user_id,
                      name: data.data.user.full_name,
                      email: data.data.user.email,
                      phone: data.data.user.phone || "0774568612",
                      authProvider: "LOCAL",
                    },
                    data.data.access_token
                  );
                  return;
                }
              } catch (_) {}
              loginAsMember(
                {
                  id: "d4fdb95b-7349-4432-9113-aaec6665f72e",
                  name: "Customer Test",
                  email: "customer@customcake.vn",
                  phone: "0774568612",
                  authProvider: "LOCAL",
                },
                "mock-cust-token"
              );
            }}
            className="text-xs text-[#7A3E2D] hover:underline mb-6 flex items-center gap-1.5 opacity-80 cursor-pointer"
          >
            <Icon name="bolt" className="text-[16px] text-[#C9A45C]" />
            <span>Fast Test Sign-In (Atelier Member Simulator)</span>
          </button>

          
          <div className="w-full pt-6 border-t border-[#7A3E2D]/15 flex flex-col items-center">
            <span className="text-xs font-bold text-[#71594D] uppercase tracking-wider mb-2">
              Visiting as a Guest?
            </span>
            <p className="text-xs text-[#71594D] mb-4">
              You can freely browse and order any of our 100+ daily freshly baked signature cakes without creating an account!
            </p>
            <Link
              href="/menu"
              className="w-full py-3 px-5 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/30 text-[#4C0816] font-bold text-xs hover:bg-[#F3EDE9] transition-all flex items-center justify-center gap-2"
            >
              <Icon name="restaurant_menu" className="text-[18px]" />
              <span>Browse Daily Fresh Cake Menu (Guest Ordering)</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (stage === "QUICK_FORM_VOICE_TEXT") {
    return (
      <main className="w-full pt-6 pb-20 bg-[#FFF8F4] min-h-[calc(100vh-5rem)]">
        {renderPoliceChiefModal()}
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 flex flex-col items-center">
          
          <div className="w-full max-w-5xl mb-6">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-xs font-semibold text-[#71594D] mb-4"
            >
              <Link href="/home" className="hover:text-[#4C0816] transition-colors">
                {t.header.navHome}
              </Link>
              <span>/</span>
              <span className="text-[#544243]">{t.studio.breadcrumbStudio}</span>
              <span>/</span>
              <span className="text-[#4C0816] font-bold">
                {locale === "vi" ? "1. Mô tả chiếc bánh của bạn" : "1. Describe Your Cake"}
              </span>
            </nav>

            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 bg-[#F3EDE9] p-1.5 rounded-2xl border border-[#7A3E2D]/20 shadow-xs mb-6">
              <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#4C0816] text-[#FFF8F4] shadow-sm">
                <span className="w-5 h-5 rounded-full bg-[#C9A45C] text-[#280006] flex items-center justify-center font-bold text-xs">
                  1
                </span>
                <span className="text-xs font-bold whitespace-nowrap truncate">
                  {t.studio.step1Label}
                </span>
              </div>
              <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/70 text-[#71594D]">
                <span className="w-5 h-5 rounded-full bg-[#E5D7D0] text-[#71594D] flex items-center justify-center font-bold text-xs">
                  2
                </span>
                <span className="text-xs font-semibold whitespace-nowrap truncate">
                  {t.studio.step2Label}
                </span>
              </div>
              <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/70 text-[#71594D]">
                <span className="w-5 h-5 rounded-full bg-[#E5D7D0] text-[#71594D] flex items-center justify-center font-bold text-xs">
                  3
                </span>
                <span className="text-xs font-semibold whitespace-nowrap truncate">
                  {t.studio.step3Label}
                </span>
              </div>
              <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/70 text-[#71594D]">
                <span className="w-5 h-5 rounded-full bg-[#E5D7D0] text-[#71594D] flex items-center justify-center font-bold text-xs">
                  4
                </span>
                <span className="text-xs font-semibold whitespace-nowrap truncate">
                  {t.studio.step4Label}
                </span>
              </div>
            </div>

            
            <div className="space-y-1.5 text-left">
              <div className="inline-flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-[#EDCDBE] text-[#4C0816] text-[10px] font-bold uppercase tracking-wider border border-[#7A3E2D]/20">
                  {locale === "vi" ? "Tiệm bánh Đà Nẵng • Thiết kế bánh riêng" : "Bespoke 2D Atelier • Da Nang Kitchen"}
                </span>
                <span className="inline-flex items-center gap-1 text-[#C9A45C] text-xs font-bold">
                  <Icon name="palette" className="text-[14px]" />
                  {locale === "vi" ? "Góc sáng tạo bánh" : "Custom Cake Studio"}
                </span>
              </div>
              <h1 className="font-headline text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#4C0816] tracking-tight">
                {t.studio.pageTitle}
              </h1>
            </div>
          </div>

          
          {(() => {
            const formLock = getOptionLockState("form");
            const voiceLock = getOptionLockState("voice");
            const sketchLock = getOptionLockState("sketch");
            const activeLock =
              creationMode === "FORM_SPECS"
                ? formLock
                : creationMode === "PROMPT_VOICE"
                  ? voiceLock
                  : sketchLock;

            return (
              <>
          <div className="w-full max-w-5xl mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              
              <button
                type="button"
                aria-disabled={formLock.locked}
                onClick={() => {
                  if (isOptionExpanded && creationMode === "FORM_SPECS") {
                    setIsOptionExpanded(false);
                  } else {
                    setCreationMode("FORM_SPECS");
                    setIsOptionExpanded(true);
                  }
                }}
                className={`group flex items-center justify-between gap-3 py-4 px-5 rounded-2xl text-left transition-all duration-200 border cursor-pointer ${
                  isOptionExpanded && creationMode === "FORM_SPECS"
                    ? formLock.locked
                      ? "bg-[#F3EDE9] text-[#4C0816] border-[#7A3E2D]/40 shadow-sm"
                      : "bg-[#4C0816] text-[#FFDEA4] shadow-lg border-[#4C0816]"
                    : formLock.locked
                      ? "bg-[#F9F2EE]/80 text-[#71594D] border-[#7A3E2D]/20 hover:border-[#7A3E2D]/40"
                      : "bg-white text-[#4C0816] border-[#7A3E2D]/20 hover:border-[#4C0816]/50 hover:shadow-sm"
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                      formLock.locked
                        ? "bg-[#E5D7D0] text-[#71594D]"
                        : isOptionExpanded && creationMode === "FORM_SPECS"
                          ? "bg-[#280006] text-[#FFDEA4]"
                          : "bg-[#F9F2EE] text-[#4C0816] group-hover:bg-[#EDCDBE]/50"
                    }`}
                  >
                    <Icon name={formLock.locked ? "build_circle" : "tune"} className="text-[20px]" />
                  </div>
                  <div className="min-w-0">
                    <span className="font-headline font-bold text-sm sm:text-base truncate block">
                      {t.studio.option1Title}
                    </span>
                    {formLock.locked && (
                      <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold uppercase tracking-wide">
                        {formLock.badge}
                      </span>
                    )}
                  </div>
                </div>
                <Icon
                  name={
                    isOptionExpanded && creationMode === "FORM_SPECS"
                      ? "expand_less"
                      : "expand_more"
                  }
                  className="text-[20px] shrink-0 opacity-75"
                />
              </button>

              
              <button
                type="button"
                aria-disabled={voiceLock.locked}
                onClick={() => {
                  if (isOptionExpanded && creationMode === "PROMPT_VOICE") {
                    setIsOptionExpanded(false);
                  } else {
                    setCreationMode("PROMPT_VOICE");
                    if (!voiceLock.locked) {
                      resetToNeutralSpecs();
                    }
                    setIsOptionExpanded(true);
                  }
                }}
                className={`group flex items-center justify-between gap-3 py-4 px-5 rounded-2xl text-left transition-all duration-200 border cursor-pointer ${
                  isOptionExpanded && creationMode === "PROMPT_VOICE"
                    ? voiceLock.locked
                      ? "bg-[#F3EDE9] text-[#4C0816] border-[#7A3E2D]/40 shadow-sm"
                      : "bg-[#4C0816] text-[#FFDEA4] shadow-lg border-[#4C0816]"
                    : voiceLock.locked
                      ? "bg-[#F9F2EE]/80 text-[#71594D] border-[#7A3E2D]/20 hover:border-[#7A3E2D]/40"
                      : "bg-white text-[#4C0816] border-[#7A3E2D]/20 hover:border-[#4C0816]/50 hover:shadow-sm"
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                      voiceLock.locked
                        ? "bg-[#E5D7D0] text-[#71594D]"
                        : isOptionExpanded && creationMode === "PROMPT_VOICE"
                          ? "bg-[#280006] text-[#FFDEA4]"
                          : "bg-[#F9F2EE] text-[#4C0816] group-hover:bg-[#EDCDBE]/50"
                    }`}
                  >
                    <Icon name={voiceLock.locked ? "build_circle" : "mic"} className="text-[20px]" />
                  </div>
                  <div className="min-w-0">
                    <span className="font-headline font-bold text-sm sm:text-base truncate block">
                      {t.studio.option2Title}
                    </span>
                    {voiceLock.locked && (
                      <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold uppercase tracking-wide">
                        {voiceLock.badge}
                      </span>
                    )}
                  </div>
                </div>
                <Icon
                  name={
                    isOptionExpanded && creationMode === "PROMPT_VOICE"
                      ? "expand_less"
                      : "expand_more"
                  }
                  className="text-[20px] shrink-0 opacity-75"
                />
              </button>

              
              <button
                type="button"
                aria-disabled={sketchLock.locked}
                onClick={() => {
                  if (isOptionExpanded && creationMode === "SKETCH_CANVAS") {
                    setIsOptionExpanded(false);
                  } else {
                    setCreationMode("SKETCH_CANVAS");
                    if (!sketchLock.locked) {
                      setIsDrawMode(true);
                    }
                    setIsOptionExpanded(true);
                  }
                }}
                className={`group flex items-center justify-between gap-3 py-4 px-5 rounded-2xl text-left transition-all duration-200 border cursor-pointer ${
                  isOptionExpanded && creationMode === "SKETCH_CANVAS"
                    ? sketchLock.locked
                      ? "bg-[#F3EDE9] text-[#4C0816] border-[#7A3E2D]/40 shadow-sm"
                      : "bg-[#4C0816] text-[#FFDEA4] shadow-lg border-[#4C0816]"
                    : sketchLock.locked
                      ? "bg-[#F9F2EE]/80 text-[#71594D] border-[#7A3E2D]/20 hover:border-[#7A3E2D]/40"
                      : "bg-white text-[#4C0816] border-[#7A3E2D]/20 hover:border-[#4C0816]/50 hover:shadow-sm"
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                      sketchLock.locked
                        ? "bg-[#E5D7D0] text-[#71594D]"
                        : isOptionExpanded && creationMode === "SKETCH_CANVAS"
                          ? "bg-[#280006] text-[#FFDEA4]"
                          : "bg-[#F9F2EE] text-[#4C0816] group-hover:bg-[#EDCDBE]/50"
                    }`}
                  >
                    <Icon name={sketchLock.locked ? "build_circle" : "palette"} className="text-[20px]" />
                  </div>
                  <div className="min-w-0">
                    <span className="font-headline font-bold text-sm sm:text-base truncate block">
                      {t.studio.option3Title}
                    </span>
                    {sketchLock.locked && (
                      <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold uppercase tracking-wide">
                        {sketchLock.badge}
                      </span>
                    )}
                  </div>
                </div>
                <Icon
                  name={
                    isOptionExpanded && creationMode === "SKETCH_CANVAS"
                      ? "expand_less"
                      : "expand_more"
                  }
                  className="text-[20px] shrink-0 opacity-75"
                />
              </button>
            </div>
          </div>

          
          {!isOptionExpanded ? (
            <div key="studio-collapsed" className="w-full max-w-5xl rounded-3xl border border-dashed border-[#7A3E2D]/25 bg-white/60 py-12 px-6 text-center space-y-2 client-tab-panel">
              <div className="mx-auto w-12 h-12 rounded-full bg-[#F3EDE9] text-[#4C0816] flex items-center justify-center">
                <Icon name="cake" className="text-[22px]" />
              </div>
              <p className="font-headline font-bold text-base text-[#4C0816]">
                {t.studio.chooseMethodTitle}
              </p>
              <p className="text-xs text-[#71594D]">
                {t.studio.chooseMethodSubtitle}
              </p>
            </div>
          ) : activeLock.locked ? (
            <div key="studio-maintenance" className="w-full max-w-5xl rounded-3xl border border-[#7A3E2D]/25 bg-white py-14 px-6 text-center space-y-2.5 shadow-sm client-tab-panel">
              <div className="mx-auto w-12 h-12 rounded-full bg-amber-50 border border-amber-200 text-amber-800 flex items-center justify-center">
                <Icon name="build_circle" className="text-[24px]" />
              </div>
              <p className="font-headline font-bold text-lg text-[#4C0816]">
                {activeLock.isMaintenance
                  ? locale === "vi"
                    ? "Đang bảo trì — Hẹn gặp lại quý khách!"
                    : "Under Maintenance — See You Again Soon!"
                  : locale === "vi"
                  ? "Đã hết lượt hôm nay — Hẹn gặp lại quý khách ngày mai!"
                  : "Daily Limit Reached — See You Tomorrow!"}
              </p>
              <p className="text-xs sm:text-sm text-[#71594D] max-w-md mx-auto">
                {activeLock.reason}
              </p>
            </div>
          ) : creationMode === "SKETCH_CANVAS" ? (
            <div key="studio-sketch" className="w-full max-w-6xl bg-white rounded-3xl border-[1.5px] border-[#7A3E2D]/20 shadow-xl p-5 sm:p-7 space-y-5 client-tab-panel">
              <div className="flex items-center justify-between pb-3.5 border-b border-[#7A3E2D]/15 gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center shadow-xs">
                    <Icon name="draw" className="text-[22px]" />
                  </div>
                  <div>
                    <h2 className="font-headline font-bold text-lg sm:text-xl text-[#4C0816]">
                      {locale === "vi" ? "Bảng vẽ bánh 2D" : "2D Canvas Atelier"}
                    </h2>
                    <p className="text-xs text-[#71594D]">
                      {locale === "vi" ? "Tự do vẽ phác thảo chiếc bánh của bạn" : "Freehand Custom Sketchpad"}
                    </p>
                  </div>
                </div>
              </div>

              <SketchCanvas
                shape={sketchShape}
                onShapeChange={setSketchShape}
                tiers={sketchTiers}
                onTiersChange={setSketchTiers}
                tierOptions={activeTiers
                  .filter((t) => t.tiers === 1 || t.tiers === 2)
                  .map((t) => ({
                    id: t.id,
                    tiers: t.tiers as 1 | 2,
                    label: t.label,
                    surchargePrice: t.surchargePrice,
                  }))}
                sizeOptions={activeSizes.map((s) => ({
                  cm: s.cm,
                  label: s.label,
                  basePrice: s.basePrice,
                }))}
                bottomDiameterCm={sketchBottomSize}
                onBottomDiameterChange={setSketchBottomSize}
                topDiameterCm={sketchTopSize}
                onTopDiameterChange={setSketchTopSize}
                frostingColor={sketchFrostingColor}
                onFrostingColorChange={(sw) => {
                  const found =
                    activeFrostings.find(
                      (c) => c.name.toLowerCase() === sw.name.toLowerCase()
                    ) || sw;
                  setSketchFrostingColor(found as ColorSwatch);
                }}
                frostingPalette={activeFrostings}
                frostingPriceMap={frostingPriceMap}
                spongeFlavors={activeSponges}
                selectedSponge={selectedSponge}
                onSpongeChange={(sp) => {
                  const found =
                    activeSponges.find(
                      (item) =>
                        item.id === sp.id ||
                        item.name.toLowerCase() === sp.name.toLowerCase()
                    ) || sp;
                  setSelectedSponge(found);
                }}
                letteringText={sketchLettering}
                onLetteringTextChange={setSketchLettering}
                onGenerateSketch={handleGenerateFromSketch}
                onCancelToStudio={() => setIsOptionExpanded(false)}
              />
            </div>
          ) : creationMode === "FORM_SPECS" ? (
          
          <div key="studio-form" className="w-full max-w-5xl bg-white rounded-3xl border-[1.5px] border-[#7A3E2D]/20 shadow-xl p-6 sm:p-8 lg:p-10 space-y-8 client-tab-panel">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              
              <div className="lg:col-span-7 space-y-6">
                <div className="flex items-center pb-3 border-b border-[#7A3E2D]/15">
                  <h2 className="font-headline font-bold text-lg text-[#4C0816] flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-[#fddccc] text-[#4C0816] flex items-center justify-center">
                      <Icon name="tune" className="text-[18px]" />
                    </div>
                    <span>{t.studio.option1Title}</span>
                  </h2>
                </div>

                
                <div className="space-y-2">
                  <label className="text-xs font-bold text-[#280006] uppercase tracking-wider block">
                    Sponge Flavor &amp; Crumb Density
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {activeSponges.map((sp) => {
                      const isSelected =
                        selectedSponge.id === sp.id ||
                        selectedSponge.name.toLowerCase() === sp.name.toLowerCase();
                      const spSurcharge = Number(sp.surcharge || 0);
                      return (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => setSelectedSponge(sp)}
                          className={`px-3.5 py-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                            isSelected
                              ? "bg-[#4C0816] text-white border-[#4C0816] shadow-sm"
                              : "bg-[#FFF8F4] border-[#7A3E2D]/20 hover:border-[#4C0816] text-[#280006]"
                          }`}
                        >
                          <span className="font-headline font-bold text-xs sm:text-sm truncate">
                            {sp.name}
                          </span>
                          <span
                            className={`text-[10px] font-bold shrink-0 px-2 py-0.5 rounded-full tabular-nums ${
                              isSelected
                                ? "bg-white/15 text-[#FFDEA4]"
                                : "bg-white text-[#4C0816] border border-[#7A3E2D]/15"
                            }`}
                          >
                            +{spSurcharge.toLocaleString("vi-VN")}₫
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>


                <div className="space-y-2">
                  <label className="text-xs font-bold text-[#280006] uppercase tracking-wider block">
                    Cake Structure &amp; Tiers
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {activeTiers.map((tierOpt) => {
                      const isSelected = Number(selectedTiers) === Number(tierOpt.tiers);
                      const tierFee = Number(tierOpt.surchargePrice || 0);
                      return (
                        <button
                          key={tierOpt.id || tierOpt.tiers}
                          type="button"
                          onClick={() => setSelectedTiers(tierOpt.tiers)}
                          className={`px-4 py-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                            isSelected
                              ? "bg-[#fddccc]/80 border-2 border-[#4C0816] shadow-sm"
                              : "bg-[#FFF8F4] border border-[#7A3E2D]/20 hover:border-[#4C0816]"
                          }`}
                        >
                          <span className="font-headline font-bold text-sm text-[#4C0816] flex items-center gap-1.5 whitespace-nowrap">
                            <Icon name="layers" className="text-[18px] shrink-0" />
                            <span>{tierOpt.label}</span>
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 whitespace-nowrap tabular-nums ${
                              isSelected
                                ? "bg-white text-[#4C0816]"
                                : "bg-white/80 text-[#4C0816] border border-[#7A3E2D]/15"
                            }`}
                          >
                            +{tierFee.toLocaleString("vi-VN")} VND
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>


                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[#280006] uppercase tracking-wider block">
                      Cake Diameter &amp; Serving Size
                    </label>
                    <span className="text-[10px] font-bold text-[#C9A45C] bg-[#FFF8F4] px-2 py-0.5 rounded border border-[#7A3E2D]/20">
                      Standard Recipe Matrix
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {activeSizes.map((sz) => {
                      const isSelected = Number(selectedSizeCm) === Number(sz.cm);
                      const displayPrice = Number(sz.basePrice);
                      return (
                        <button
                          key={sz.id || sz.cm}
                          type="button"
                          onClick={() => setSelectedSizeCm(sz.cm)}
                          className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                            isSelected
                              ? "bg-[#4C0816] text-white border-[#4C0816] shadow-md"
                              : "bg-[#FFF8F4] border-[#7A3E2D]/20 text-[#280006] hover:border-[#4C0816]"
                          }`}
                        >
                          <span className="font-headline font-extrabold text-base block">
                            {sz.cm} cm
                          </span>
                          <span
                            className={`text-[10px] block mt-0.5 ${
                              isSelected ? "text-[#EDCDBE]" : "text-[#71594D]"
                            }`}
                          >
                            {sz.servings}
                          </span>
                          <span
                            className={`text-xs font-bold block mt-1 tabular-nums ${
                              isSelected ? "text-[#C9A45C]" : "text-[#4C0816]"
                            }`}
                          >
                            {displayPrice.toLocaleString("vi-VN")} ₫
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>


                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[#280006] uppercase tracking-wider block">
                      Pastel Color Palette
                    </label>
                    <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFF8F4] border border-[#7A3E2D]/20">
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-[#7A3E2D]/30 shadow-xs"
                        style={{ backgroundColor: selectedColor.hex }}
                      />
                      <span className="text-[11px] font-bold text-[#4C0816]">
                        {selectedColor.name}
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#4C0816]/8 text-[#4C0816] tabular-nums">
                        +{frostingSurcharge.toLocaleString("vi-VN")}₫
                      </span>
                    </div>
                  </div>


                  <div className="p-3 rounded-2xl bg-[#FFF8F4] border border-[#7A3E2D]/20 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {activeFrostings.map((swatch) => {
                        const isSelected =
                          selectedColor.name.toLowerCase() === swatch.name.toLowerCase() &&
                          selectedColor.hex.toLowerCase() === swatch.hex.toLowerCase();
                        const swPrice = getFrostingPrice(swatch.name);
                        const priceTag = `+${swPrice.toLocaleString("vi-VN")} VND`;
                        return (
                          <button
                            key={swatch.id || swatch.name}
                            type="button"
                            onClick={() => setSelectedColor(swatch)}
                            title={`${swatch.name} — ${priceTag}`}
                            className={`relative w-8 h-8 rounded-full transition-all flex items-center justify-center cursor-pointer ${
                              swatch.border ? "border border-[#7A3E2D]/30" : "border border-black/10"
                            } ${
                              isSelected
                                ? "ring-2 ring-[#4C0816] ring-offset-2 scale-110 shadow-sm z-10"
                                : "hover:scale-105 hover:shadow-xs opacity-90 hover:opacity-100"
                            }`}
                            style={{ backgroundColor: swatch.hex }}
                          >
                            {isSelected && (
                              <Icon
                                name="check"
                                className={`text-[15px] font-bold ${
                                  swatch.textColor === "#ffffff" ? "text-white" : "text-[#4C0816]"
                                }`}
                              />
                            )}
                          </button>
                        );
                      })}

                      <label
                        title="Custom shade picker (+5.000 VND)"
                        className="relative w-8 h-8 rounded-full border border-dashed border-[#7A3E2D]/40 bg-white hover:border-[#4C0816] hover:bg-[#F3EDE9] flex items-center justify-center cursor-pointer transition-all hover:scale-105"
                      >
                        <input
                          type="color"
                          value={selectedColor.hex}
                          onChange={(e) =>
                            setSelectedColor({
                              name: "Custom Pastel",
                              hex: e.target.value,
                              dotColor: e.target.value,
                            })
                          }
                          className="sr-only"
                        />
                        <Icon name="palette" className="text-[16px] text-[#4C0816]" />
                      </label>
                    </div>
                    <p className="text-[11px] text-[#71594D] leading-snug">
                      {(() => {
                        const freeList = activeFrostings.filter((f) => getFrostingPrice(f.name) === 0);
                        const paidList = activeFrostings.filter((f) => getFrostingPrice(f.name) > 0);
                        const freeLabel =
                          freeList.length > 0
                            ? `+0₫: ${freeList.map((f) => f.name).slice(0, 3).join(", ")}${freeList.length > 3 ? ` +${freeList.length - 3}` : ""}`
                            : "Select a frosting tone";
                        const paidLabel =
                          paidList.length > 0
                            ? ` · Specialty tones (+${Math.min(...paidList.map((f) => getFrostingPrice(f.name))).toLocaleString("vi-VN")}₫–+${Math.max(...paidList.map((f) => getFrostingPrice(f.name))).toLocaleString("vi-VN")}₫)`
                            : "";
                        return `${freeLabel}${paidLabel}`;
                      })()}
                    </p>
                  </div>
                </div>

                
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="board-lettering-input"
                      className="text-xs font-bold text-[#280006] uppercase tracking-wider block"
                    >
                      {locale === "vi"
                        ? "Chữ viết trên bánh (Miễn phí)"
                        : "Lettering on Cake Board (Free Piped Message)"}
                    </label>
                    <span className="text-[11px] text-[#71594D]">
                      {letteringText.length}/35 {locale === "vi" ? "ký tự" : "characters"}
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      id="board-lettering-input"
                      type="text"
                      maxLength={35}
                      value={letteringText}
                      onChange={(e) => setLetteringTextInput(e.target.value)}
                      placeholder={
                        locale === "vi"
                          ? "VD: Chúc mừng sinh nhật Bé An"
                          : "e.g. Happy 5th Birthday An"
                      }
                      className="w-full h-11 px-4 pr-10 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/30 text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816] focus:ring-1 focus:ring-[#C9A45C]"
                    />
                    <Icon
                      name="edit_note"
                      className="absolute right-3 top-2.5 text-[#71594D] text-[20px]"
                    />
                  </div>
                </div>
              </div>

              
              <div className="lg:col-span-5 space-y-5 bg-[#FFF8F4] p-6 sm:p-7 rounded-3xl border border-[#7A3E2D]/20">
                <div className="flex items-center gap-2 pb-3 border-b border-[#7A3E2D]/15">
                  <Icon name="receipt_long" className="text-[20px] text-[#4C0816]" />
                  <h3 className="font-headline font-bold text-base text-[#4C0816]">
                    {locale === "vi" ? "Tóm tắt lựa chọn (Cách 1)" : "Technical Summary (Option 1)"}
                  </h3>
                </div>

                <ul className="space-y-3 text-xs text-[#544243]">
                  <li className="flex justify-between pb-2 border-b border-[#7A3E2D]/10">
                    <span className="text-[#71594D]">Tier Architecture:</span>
                    <strong className="text-[#280006]">
                      {selectedTierObj?.label ||
                        `${selectedTiers} ${selectedTiers === 1 ? "Tier" : "Tiers"}`}
                    </strong>
                  </li>
                  <li className="flex justify-between pb-2 border-b border-[#7A3E2D]/10">
                    <span className="text-[#71594D]">Diameter &amp; Servings:</span>
                    <strong className="text-[#280006]">
                      {selectedSizeCm} cm ({currentSizeObj.servings})
                    </strong>
                  </li>
                  <li className="flex justify-between pb-2 border-b border-[#7A3E2D]/10">
                    <span className="text-[#71594D]">Sponge Flavor:</span>
                    <strong className="text-[#280006]">{selectedSponge.name}</strong>
                  </li>
                  <li className="flex justify-between pb-2 border-b border-[#7A3E2D]/10">
                    <span className="text-[#71594D]">Frosting Tone:</span>
                    <div className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-full border border-black/10" style={{ backgroundColor: selectedColor.hex }} />
                      <strong className="text-[#280006]">{selectedColor.name}</strong>
                    </div>
                  </li>
                  <li className="flex justify-between pb-2 border-b border-[#7A3E2D]/10">
                    <span className="text-[#71594D]">Board Lettering:</span>
                    <strong className="text-[#4C0816] italic">
                      {letteringText.trim() ? `“${letteringText.trim()}”` : "None"}
                    </strong>
                  </li>
                </ul>

                <div className="space-y-2 pt-2 border-t border-[#7A3E2D]/15">
                  <div className="flex justify-between text-xs text-[#544243]">
                    <span>Base Tier ({selectedSizeCm}cm):</span>
                    <span className="font-bold tabular-nums">{effectiveSizeBasePrice.toLocaleString("vi-VN")} VND</span>
                  </div>
                  {tierExtraFee > 0 && (
                    <div className="flex justify-between text-xs text-[#544243]">
                      <span>
                        {selectedTiers === 2
                          ? "2-Tier Dowel Reinforcement:"
                          : `${selectedTierObj?.label || `${selectedTiers}-Tier`} Surcharge:`}
                      </span>
                      <span className="font-bold tabular-nums">+{tierExtraFee.toLocaleString("vi-VN")} VND</span>
                    </div>
                  )}
                  {spongeSurcharge > 0 && (
                    <div className="flex justify-between text-xs text-[#544243]">
                      <span>Sponge Surcharge ({selectedSponge.name}):</span>
                      <span className="font-bold tabular-nums">+{spongeSurcharge.toLocaleString("vi-VN")} VND</span>
                    </div>
                  )}
                  {frostingSurcharge > 0 && (
                    <div className="flex justify-between text-xs text-[#544243]">
                      <span>Frosting Surcharge ({selectedColor.name}):</span>
                      <span className="font-bold tabular-nums">+{frostingSurcharge.toLocaleString("vi-VN")} VND</span>
                    </div>
                  )}
                  <div className="pt-3 border-t border-[#7A3E2D]/15 flex justify-between items-baseline">
                    <span className="font-headline font-bold text-sm text-[#4C0816]">
                      {locale === "vi" ? "Tạm tính:" : "Estimated Subtotal:"}
                    </span>
                    <span className="font-headline font-extrabold text-2xl text-[#4C0816] tabular-nums">
                      {baseCakeTotal.toLocaleString("vi-VN")} VND
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleProceedToConfirmSpecs}
                  className="w-full h-12 rounded-full bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] font-headline font-bold text-sm shadow-md hover:shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer mt-4"
                >
                  <Icon name="palette" className="text-[18px] text-[#C9A45C]" />
                  <span>
                    {locale === "vi"
                      ? "Xác nhận thông số bánh →"
                      : "Confirm Culinary Specifications →"}
                  </span>
                </button>
              </div>
            </div>

          </div>
          ) : (
          
          <div key="studio-voice" className="w-full max-w-4xl bg-white rounded-3xl border-[1.5px] border-[#7A3E2D]/20 shadow-xl p-6 sm:p-8 lg:p-10 space-y-6 client-tab-panel">
            <div className="flex items-center pb-4 border-b border-[#7A3E2D]/15 gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center shadow-xs">
                  <Icon name="mic" className="text-[22px]" />
                </div>
                <h2 className="font-headline font-bold text-lg sm:text-xl text-[#4C0816]">
                  {t.studio.option2Title}
                </h2>
              </div>
            </div>

            
            <div className="relative rounded-2xl bg-gradient-to-b from-[#FFF8F4] to-[#F9F2EE] border-[1.5px] border-[#7A3E2D]/25 p-8 flex flex-col items-center text-center shadow-sm overflow-hidden">
              <span className="px-3 py-0.5 rounded-full bg-white text-[#4C0816] text-[10px] font-bold border border-[#7A3E2D]/15 mb-4 shadow-xs">
                {locale === "vi" ? "Nói ý tưởng bằng giọng nói" : "Natural Voice Input"}
              </span>

              
              <div className="relative mb-3">
                {isRecording && (
                  <div className="absolute -inset-3 rounded-full bg-[#BA1A1A]/20 animate-ping pointer-events-none" />
                )}
                <button
                  type="button"
                  onClick={handleToggleVoice}
                  className={`relative w-20 h-20 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-xl active:scale-95 ${
                    isRecording
                      ? "bg-[#BA1A1A] text-white animate-pulse"
                      : "bg-[#4C0816] text-[#FFF8F4] hover:bg-[#280006]"
                  }`}
                  title={isRecording ? t.studio.stopRecordingBtn : t.studio.recordVoiceBtn}
                >
                  <Icon
                    name={isRecording ? "stop" : "mic"}
                    className="text-[40px] text-[#C9A45C]"
                  />
                </button>
              </div>

              
              <p className="text-sm font-bold text-[#4C0816]">
                {isRecording
                  ? locale === "vi"
                    ? `Đang nghe... (${recordingSeconds}s)`
                    : `Listening... (${recordingSeconds}s)`
                  : locale === "vi"
                  ? "Nhấn vào micro để nói ý tưởng chiếc bánh của bạn"
                  : "Tap microphone to speak your cake idea"}
              </p>

              
              <div className="flex items-center justify-center gap-1.5 h-8 w-full mt-3 px-4">
                {[12, 28, 40, 32, 40, 24, 12, 35, 20].map((height, i) => (
                  <div
                    key={i}
                    className={`w-1 rounded-full transition-all duration-300 ${
                      isRecording ? "bg-[#BA1A1A] animate-bounce" : "bg-[#C9A45C]/60"
                    }`}
                    style={{
                      height: isRecording ? `${height}px` : "12px",
                      animationDelay: `${i * 0.08}s`,
                    }}
                  />
                ))}
              </div>
            </div>

            
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-[#280006] uppercase tracking-wider block">
                  {locale === "vi"
                    ? "Hoặc nhập mô tả chiếc bánh bạn muốn"
                    : "Or Type Your Cake Idea"}
                </label>
                {promptText && (
                  <button
                    type="button"
                    onClick={() => setPromptText("")}
                    className="text-xs text-[#BA1A1A] hover:underline cursor-pointer"
                  >
                    {locale === "vi" ? "Xóa nội dung" : "Clear"}
                  </button>
                )}
              </div>
              <textarea
                rows={4}
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                placeholder={
                  locale === "vi"
                    ? "Mô tả chiếc bánh bạn mong muốn (VD: Bánh 2 tầng màu hồng pastel có vương miện vàng và hoa hồng)..."
                    : "Describe your cake concept (e.g. 2-tier pastel pink cake with golden crown and roses)..."
                }
                className="w-full p-4 rounded-2xl bg-[#FFF8F4] border border-[#7A3E2D]/30 text-xs sm:text-sm text-[#1D1B19] placeholder:text-[#877273] focus:outline-none focus:border-[#4C0816] focus:ring-1 focus:ring-[#C9A45C] leading-relaxed shadow-xs"
              />
            </div>

            
            <div className="pt-6 border-t-[1.5px] border-[#7A3E2D]/20 flex items-center justify-end bg-[#F9F2EE] -mx-6 sm:-mx-8 lg:-mx-10 -mb-6 sm:-mb-8 lg:-mb-10 p-6 sm:p-8 rounded-b-3xl">
              <button
                type="button"
                onClick={handleProceedToConfirmSpecs}
                disabled={isValidatingPrompt}
                className="w-full sm:w-auto h-12 px-8 rounded-full bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] font-headline font-bold text-sm shadow-md hover:shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0 disabled:opacity-60"
              >
                <span>
                  {isValidatingPrompt
                    ? locale === "vi"
                      ? "Đang đọc ý tưởng của bạn..."
                      : "Reading your cake idea..."
                    : t.studio.proceedToSpecsBtn}
                </span>
              </button>
            </div>
          </div>
          )}
              </>
            );
          })()}
        </div>
      </main>
    );
  }

  if (stage === "CONFIRM_SPECS") {
    const maxActiveStudioTiers = Math.max(
      ...activeTiers.map((tierOpt) => Number(tierOpt.tiers) || 1),
      1
    );
    const requestedPromptTiers: number | null = (() => {
      if (creationMode !== "PROMPT_VOICE" || !promptText) return null;
      const asciiPrompt = promptText
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/gi, "d")
        .toLowerCase();
      const numMatch = asciiPrompt.match(/\b(\d+)\s*[-\s]*(?:tang|tiers?)\b/);
      if (numMatch) {
        const parsed = parseInt(numMatch[1], 10);
        if (Number.isFinite(parsed) && parsed >= 1) return parsed;
      }
      if (/\b(?:nam|five)[-\s]*(?:tang|tiers?)\b/.test(asciiPrompt)) return 5;
      if (/\b(?:bon|four)[-\s]*(?:tang|tiers?)\b/.test(asciiPrompt)) return 4;
      if (/\b(?:ba|three)[-\s]*(?:tang|tiers?)\b/.test(asciiPrompt)) return 3;
      if (/\b(?:hai|two|double)[-\s]*(?:tang|tiers?)\b/.test(asciiPrompt)) return 2;
      if (/\b(?:mot|one|single)[-\s]*(?:tang|tiers?)\b/.test(asciiPrompt)) return 1;
      return null;
    })();
    const isTierClampedByAtelier =
      creationMode === "PROMPT_VOICE" &&
      requestedPromptTiers !== null &&
      requestedPromptTiers > maxActiveStudioTiers;

    const isOccasionFromPrompt =
      creationMode === "PROMPT_VOICE" &&
      specSources.occasion === "prompt" &&
      effectiveOccasion === promptSpecs?.occasion;
    const isArchitectureFromPrompt =
      creationMode === "PROMPT_VOICE" &&
      !isTierClampedByAtelier &&
      ((specSources.tiers === "prompt" && selectedTiers === promptSpecs?.tiers) ||
        (specSources.diameter_cm === "prompt" && selectedSizeCm === promptSpecs?.diameterCm));
    const isSpongeFromPrompt =
      creationMode === "PROMPT_VOICE" &&
      specSources.sponge_flavor === "prompt" &&
      selectedSponge.id === promptSpecs?.spongeId;
    const isFrostingFromPrompt =
      creationMode === "PROMPT_VOICE" &&
      specSources.frosting_color === "prompt" &&
      selectedColor.name === promptSpecs?.frostingColorName;
    const isLetteringFromPrompt =
      creationMode === "PROMPT_VOICE" &&
      specSources.lettering_text === "prompt" &&
      letteringText.trim() === (promptSpecs?.letteringText || "").trim();

    const mentionedParts: string[] = [];
    const confirmedParts: string[] = [];

    if (creationMode === "PROMPT_VOICE" && promptSpecs) {
      const formatColorLabel = (colorName: string) =>
        locale === "vi" ? COLOR_VI[colorName] ?? colorName : colorName;
      const formatSpongeLabel = (spongeId: string) => {
        const sp = activeSponges.find((s) => s.id === spongeId);
        return sp ? sp.name : spongeId;
      };
      const formatOccasionLabel = (occ: string) =>
        locale === "vi" ? OCCASION_VI[occ] ?? occ : occ;
      const formatArchLabel = (tiers: number, cm: number) =>
        `${tiers} ${tiers === 1 ? t.studio.tierSingular : t.studio.tierPlural} (${cm}cm)`;

      const explicitColor =
        typeof promptSpecs.explicitExtracted?.frosting_color === "string"
          ? resolveFrostingColor(promptSpecs.explicitExtracted.frosting_color, activeFrostings).name
          : promptSpecs.frostingColorName;
      if (selectedColor.name !== explicitColor || selectedColor.name !== promptSpecs.frostingColorName) {
        mentionedParts.push(formatColorLabel(explicitColor));
        confirmedParts.push(formatColorLabel(selectedColor.name));
      }

      const explicitTiers =
        promptSpecs.explicitExtracted?.tiers !== undefined
          ? Math.max(1, Number(promptSpecs.explicitExtracted.tiers) || 1)
          : promptSpecs.tiers;
      const explicitDiameter =
        promptSpecs.explicitExtracted?.diameter_cm !== undefined
          ? resolveArchitecture(
              explicitTiers,
              promptSpecs.explicitExtracted.diameter_cm,
              activeSizes,
              activeTiers
            ).diameterCm
          : promptSpecs.diameterCm;
      if (
        selectedTiers !== explicitTiers ||
        selectedSizeCm !== explicitDiameter ||
        selectedTiers !== promptSpecs.tiers ||
        selectedSizeCm !== promptSpecs.diameterCm
      ) {
        mentionedParts.push(formatArchLabel(explicitTiers, explicitDiameter));
        confirmedParts.push(formatArchLabel(selectedTiers, selectedSizeCm));
      }

      const explicitSpongeId =
        typeof promptSpecs.explicitExtracted?.sponge_flavor === "string"
          ? resolveSpongeFlavor(promptSpecs.explicitExtracted.sponge_flavor, activeSponges).id
          : promptSpecs.spongeId;
      if (selectedSponge.id !== explicitSpongeId || selectedSponge.id !== promptSpecs.spongeId) {
        mentionedParts.push(formatSpongeLabel(explicitSpongeId));
        confirmedParts.push(formatSpongeLabel(selectedSponge.id));
      }

      const explicitOccasion =
        typeof promptSpecs.explicitExtracted?.occasion === "string"
          ? resolveOccasionName(promptSpecs.explicitExtracted.occasion)
          : promptSpecs.occasion;
      if (effectiveOccasion !== explicitOccasion || effectiveOccasion !== promptSpecs.occasion) {
        mentionedParts.push(formatOccasionLabel(explicitOccasion));
        confirmedParts.push(formatOccasionLabel(effectiveOccasion));
      }

      const explicitLettering =
        typeof promptSpecs.explicitExtracted?.lettering_text === "string"
          ? promptSpecs.explicitExtracted.lettering_text.trim()
          : promptSpecs.letteringText.trim();
      if (
        letteringText.trim() !== explicitLettering ||
        letteringText.trim() !== promptSpecs.letteringText.trim()
      ) {
        mentionedParts.push(explicitLettering ? `"${explicitLettering}"` : t.studio.noLetteringLabel);
        confirmedParts.push(letteringText.trim() ? `"${letteringText.trim()}"` : t.studio.noLetteringLabel);
      }
    }
    const hasPromptDivergence = mentionedParts.length > 0;

    const detectedThemeDisplay = (() => {
      if (creationMode !== "PROMPT_VOICE" || !promptSpecs || extractErrorBanner) return "";
      if (promptSpecs.themeRaw) return promptSpecs.themeRaw;
      if (promptSpecs.themeEn) return promptSpecs.themeEn;
      return "";
    })();

    return (
      <main className="w-full pt-6 pb-20 bg-[#FFF8F4] min-h-[calc(100vh-5rem)]">
        {renderPoliceChiefModal()}
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 flex flex-col items-center">
          
          <div className="w-full max-w-2xl mb-6 flex items-center justify-between text-xs font-semibold text-[#71594D]">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2">
              <Link href="/home" className="hover:text-[#4C0816] transition-colors">
                {t.header.navHome}
              </Link>
              <span>/</span>
              <button
                type="button"
                onClick={() => setStage("QUICK_FORM_VOICE_TEXT")}
                className="hover:text-[#4C0816] transition-colors cursor-pointer"
              >
                {t.studio.breadcrumbStudio}
              </button>
              <span>/</span>
              <span className="text-[#4C0816] font-bold">{t.studio.step2Label}</span>
            </nav>
          </div>

          
          <div className="w-full max-w-2xl mb-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 bg-[#F3EDE9] p-1.5 rounded-2xl border border-[#7A3E2D]/20 shadow-xs">
              <button
                type="button"
                onClick={() => setStage("QUICK_FORM_VOICE_TEXT")}
                className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-[#71594D] hover:text-[#4C0816] transition-colors cursor-pointer"
              >
                <div className="w-5 h-5 rounded-full bg-[#D8F3DC] text-[#2D6A4F] flex items-center justify-center">
                  <Icon name="check" className="text-[14px]" />
                </div>
                <span className="text-xs font-semibold truncate">{t.studio.step1Label}</span>
              </button>
              <div className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#4C0816] text-white shadow-sm">
                <div className="w-5 h-5 rounded-full bg-[#C9A45C] text-[#280006] flex items-center justify-center font-bold text-xs">
                  2
                </div>
                <span className="text-xs font-bold truncate">{t.studio.step2Label}</span>
              </div>
              <div className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-[#877273] opacity-60">
                <div className="w-5 h-5 rounded-full bg-[#E5D7D0] flex items-center justify-center font-bold text-xs">
                  3
                </div>
                <span className="text-xs truncate">{t.studio.step3Label}</span>
              </div>
              <div className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-[#877273] opacity-60">
                <div className="w-5 h-5 rounded-full bg-[#E5D7D0] flex items-center justify-center font-bold text-xs">
                  4
                </div>
                <span className="text-xs truncate">{t.studio.step4Label}</span>
              </div>
            </div>
          </div>

          
          <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl p-6 sm:p-10 border-[1.5px] border-[#7A3E2D]/20 relative overflow-hidden space-y-6">
            
            <div className="flex flex-col items-center text-center space-y-2">
              <div className="inline-flex items-center gap-1.5 bg-[#FFF8F4] px-4 py-1.5 rounded-full border border-[#7A3E2D]/20 shadow-xs">
                <Icon name="rule" className="text-[#4C0816] text-[16px]" />
                <span className="text-xs font-bold text-[#4C0816] uppercase tracking-wider">
                  {locale === "vi" ? "Bước 2 / 4 • Kiểm tra thông số" : "Step 2 of 4 • Specification Check"}
                </span>
              </div>
              <h1 className="font-headline font-extrabold text-2xl sm:text-3xl text-[#4C0816] tracking-tight">
                {locale === "vi" ? "Xác nhận thông tin chiếc bánh" : "Confirm Your Cake Design Details"}
              </h1>
            </div>

            
            <div className="w-full rounded-2xl bg-[#F9F2EE] p-2 flex flex-col gap-2">
              
              <div className="p-4 bg-gradient-to-r from-[#FFF8F4] to-[#fddccc]/40 rounded-xl border border-[#C9A45C]/40 shadow-xs space-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#C9A45C] shrink-0" />
                  <span className="text-xs font-bold text-[#4C0816] uppercase tracking-wider whitespace-nowrap">
                    {creationMode === "FORM_SPECS"
                      ? locale === "vi"
                        ? "Cách 1: Chọn theo mẫu form"
                        : "Option 1: Form Specifications"
                      : locale === "vi"
                      ? "Cách 2: Giọng nói & Mô tả"
                      : "Option 2: Natural Voice & Prompt"}
                  </span>
                </div>

                {creationMode === "PROMPT_VOICE" && (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-white/90 px-3.5 py-2.5 rounded-xl border border-[#7A3E2D]/15">
                      <p className="text-xs sm:text-sm font-semibold text-[#280006] italic">
                        &ldquo;{promptText || (locale === "vi" ? "Chưa nhập mô tả" : "No prompt entered")}&rdquo;
                      </p>
                      {detectedThemeDisplay && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFF8F4] border border-[#7A3E2D]/20 text-[11px] font-bold text-[#4C0816] shrink-0">
                          {t.studio.detectedThemePrefix} {detectedThemeDisplay}
                        </span>
                      )}
                    </div>
                    {extractErrorBanner ? (
                      <div className="bg-[#FFF8F4] px-3.5 py-2.5 rounded-xl border border-[#7A3E2D]/25 text-xs text-[#71594D]">
                        {t.studio.extractErrorNotice}
                      </div>
                    ) : (
                      <div className="bg-white/80 px-3.5 py-2.5 rounded-xl border border-[#7A3E2D]/15 flex flex-wrap items-center gap-1.5 text-[11px] text-[#4C0816]">
                        <span className="font-bold text-[#71594D] mr-1">
                          {locale === "vi" ? "Tóm tắt:" : "Summary:"}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-[#FFF8F4] border border-[#7A3E2D]/15 font-semibold">
                          {selectedTiers} {selectedTiers === 1 ? "Tier" : "Tiers"} · {selectedSizeCm}cm
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-[#FFF8F4] border border-[#7A3E2D]/15 font-semibold">
                          {selectedSponge.name}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FFF8F4] border border-[#7A3E2D]/15 font-semibold">
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-[#7A3E2D]/30 shrink-0"
                            style={{ backgroundColor: selectedColor.hex }}
                          />
                          {selectedColor.name}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-[#FFF8F4] border border-[#7A3E2D]/15 font-semibold">
                          {locale === "vi" ? OCCASION_VI[effectiveOccasion] ?? effectiveOccasion : effectiveOccasion}
                        </span>
                        {letteringText.trim() && (
                          <span className="px-2 py-0.5 rounded-md bg-[#FFF8F4] border border-[#7A3E2D]/15 font-semibold">
                            &ldquo;{letteringText.trim()}&rdquo;
                          </span>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>

              
              <div className="flex items-center justify-between p-3.5 bg-white rounded-xl shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#fddccc] text-[#4C0816] flex items-center justify-center">
                    <Icon name="celebration" className="text-[18px]" />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-semibold text-[#71594D]">
                      {locale === "vi" ? "Dịp kỷ niệm" : "Celebration Occasion"}
                    </span>
                    {isOccasionFromPrompt && (
                      <span className="px-2 py-0.5 rounded-full bg-[#FFF8F4] border border-[#7A3E2D]/20 text-[10px] font-medium text-[#71594D]">
                        {t.studio.fromYourDescriptionTag}
                      </span>
                    )}
                  </div>
                </div>
                <select
                  value={effectiveOccasion}
                  onChange={(e) => {
                    setSelectedOccasion(e.target.value);
                    setSpecExplanations((prev) => ({
                      ...prev,
                      occasion:
                        locale === "vi"
                          ? `Chủ đề riêng cho dịp ${OCCASION_VI[e.target.value] ?? e.target.value}`
                          : `Customized celebration theme tailored for ${e.target.value}`,
                    }));
                  }}
                  className="px-3 py-1.5 rounded-xl border border-[#7A3E2D]/20 bg-[#FFF8F4] text-xs font-bold text-[#4C0816] outline-none focus:border-[#4C0816] cursor-pointer"
                >
                  {OCCASIONS.map((o) => (
                    <option key={o.id} value={o.name}>
                      {locale === "vi" ? OCCASION_VI[o.name] ?? o.name : o.name}
                    </option>
                  ))}
                </select>
              </div>

              
              <div className="p-3.5 bg-white rounded-xl shadow-xs space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#fddccc] text-[#4C0816] flex items-center justify-center shrink-0">
                      <Icon name="cake" className="text-[18px]" />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-semibold text-[#71594D]">
                        {locale === "vi" ? "Kích thước & Số tầng" : "Size & Architecture"}
                      </span>
                      {isTierClampedByAtelier ? (
                        <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] border border-[#F59E0B]/40 text-[10px] font-semibold text-[#92400E]">
                          {locale === "vi"
                            ? `Giới hạn xưởng (tối đa ${maxActiveStudioTiers} tầng)`
                            : `Adjusted to Atelier Max (${maxActiveStudioTiers} ${maxActiveStudioTiers === 1 ? "Tier" : "Tiers"})`}
                        </span>
                      ) : isArchitectureFromPrompt ? (
                        <span className="px-2 py-0.5 rounded-full bg-[#FFF8F4] border border-[#7A3E2D]/20 text-[10px] font-medium text-[#71594D]">
                          {t.studio.fromYourDescriptionTag}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <select
                    value={`${selectedTiers}-${selectedSizeCm}`}
                    onChange={(e) => {
                      const [tiersStr, sizeStr] = e.target.value.split("-");
                      const tiersVal = parseInt(tiersStr, 10);
                      const sizeVal = parseInt(sizeStr, 10);
                      setSelectedTiers(tiersVal);
                      setSelectedSizeCm(sizeVal);
                      setSpecExplanations((prev) => ({
                        ...prev,
                        architecture: `Customized sizing: ${tiersVal} ${tiersVal === 1 ? "Tier" : "Tiers"} (${sizeVal}cm) celebration architecture`,
                      }));
                    }}
                    className="px-3 py-1.5 rounded-xl border border-[#7A3E2D]/20 bg-[#FFF8F4] text-xs font-bold text-[#280006] outline-none focus:border-[#4C0816] cursor-pointer"
                  >
                    {activeTiers.flatMap((tierOpt) => {
                      const sizesForTier =
                        tierOpt.tiers >= 2 && activeSizes.some((s) => s.cm >= 20)
                          ? activeSizes.filter((s) => s.cm >= 20)
                          : activeSizes;
                      return sizesForTier.map((sz) => {
                        const fee = Number(tierOpt.surchargePrice || 0);
                        const combinedPrice = Number(sz.basePrice || 0) + fee;
                        const tierTitle = `${tierOpt.tiers} ${tierOpt.tiers === 1 ? "Tier" : "Tiers"}`;
                        return (
                          <option
                            key={`${tierOpt.tiers}-${sz.cm}`}
                            value={`${tierOpt.tiers}-${sz.cm}`}
                          >
                            {tierTitle} • {sz.cm}cm ({sz.servings}) — {combinedPrice.toLocaleString("vi-VN")} VND
                          </option>
                        );
                      });
                    })}
                  </select>
                </div>
                {isTierClampedByAtelier && requestedPromptTiers !== null && (
                  <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-[#FFFBEB] border border-[#F59E0B]/35 text-[11px] text-[#92400E] leading-relaxed">
                    <Icon name="info" className="text-[15px] text-[#D97706] shrink-0 mt-0.5" />
                    <span>
                      {locale === "vi"
                        ? `Bạn đã yêu cầu ${requestedPromptTiers} tầng, nhưng xưởng hiện mở tối đa ${maxActiveStudioTiers} tầng trực tuyến để đảm bảo an toàn kết cấu và giao hàng. Hệ thống đã tự động điều chỉnh về ${selectedTiers} tầng và AI sẽ tạo bản vẽ đúng ${selectedTiers} tầng.`
                        : `You requested ${requestedPromptTiers} tiers, but our atelier currently accepts up to ${maxActiveStudioTiers} ${maxActiveStudioTiers === 1 ? "tier" : "tiers"} online for structural & delivery safety. Adjusted automatically to ${selectedTiers} ${selectedTiers === 1 ? "Tier" : "Tiers"} — AI will generate your concept strictly in ${selectedTiers} ${selectedTiers === 1 ? "tier" : "tiers"}.`}
                    </span>
                  </div>
                )}
              </div>


              <div className="flex items-center justify-between p-3.5 bg-white rounded-xl shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#fddccc] text-[#4C0816] flex items-center justify-center">
                    <Icon name="bakery_dining" className="text-[18px]" />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-semibold text-[#71594D]">
                      Sponge Flavor
                    </span>
                    {isSpongeFromPrompt && (
                      <span className="px-2 py-0.5 rounded-full bg-[#FFF8F4] border border-[#7A3E2D]/20 text-[10px] font-medium text-[#71594D]">
                        {t.studio.fromYourDescriptionTag}
                      </span>
                    )}
                  </div>
                </div>
                <select
                  value={selectedSponge.id}
                  onChange={(e) => {
                    const sp = activeSponges.find((s) => s.id === e.target.value);
                    if (sp) {
                      setSelectedSponge(sp);
                      setSpecExplanations((prev) => ({
                        ...prev,
                        sponge: `Custom internal crumb: ${sp.name} — exterior celebratory theme fully preserved`,
                      }));
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl border border-[#7A3E2D]/20 bg-[#FFF8F4] text-xs font-bold text-[#280006] outline-none focus:border-[#4C0816] cursor-pointer"
                >
                  {activeSponges.map((sp) => {
                    const surcharge = Number(sp.surcharge || 0);
                    return (
                      <option key={sp.id} value={sp.id}>
                        {sp.name} (+{surcharge.toLocaleString("vi-VN")} VND)
                      </option>
                    );
                  })}
                </select>
              </div>


              <div className="p-3.5 bg-white rounded-xl shadow-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#fddccc] text-[#4C0816] flex items-center justify-center shrink-0">
                      <Icon name="palette" className="text-[18px]" />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-semibold text-[#71594D]">
                        Artisanal Frosting
                      </span>
                      {isFrostingFromPrompt && (
                        <span className="px-2 py-0.5 rounded-full bg-[#FFF8F4] border border-[#7A3E2D]/20 text-[10px] font-medium text-[#71594D]">
                          {t.studio.fromYourDescriptionTag}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFF8F4] border border-[#7A3E2D]/25">
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-[#7A3E2D]/35 shrink-0"
                      style={{ backgroundColor: selectedColor.dotColor }}
                    />
                    <span className="text-xs font-bold text-[#280006]">
                      {selectedColor.name}
                    </span>
                    <span className="text-[11px] font-bold text-[#4C0816] tabular-nums">
                      {frostingSurcharge > 0
                        ? `(+${frostingSurcharge.toLocaleString("vi-VN")}₫)`
                        : "(+0₫)"}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5">
                  {activeFrostings.map((c) => {
                    const isActive =
                      selectedColor.name.toLowerCase() === c.name.toLowerCase() &&
                      selectedColor.hex.toLowerCase() === c.hex.toLowerCase();
                    const price = getFrostingPrice(c.name);
                    return (
                      <button
                        key={c.id || c.name}
                        type="button"
                        onClick={() => {
                          setSelectedColor(c);
                          setSpecExplanations((prev) => ({
                            ...prev,
                            frosting: `Custom exterior tone: ${c.name} buttercream base coat`,
                          }));
                        }}
                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-left transition-all cursor-pointer ${
                          isActive
                            ? "border-[#4C0816] bg-[#FFF2EA] ring-1 ring-[#4C0816]/40 shadow-xs"
                            : "border-[#7A3E2D]/15 bg-[#FFFBF8] hover:border-[#7A3E2D]/40 hover:bg-[#FFF8F4]"
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full border border-[#7A3E2D]/30 shrink-0 flex items-center justify-center"
                          style={{ backgroundColor: c.hex }}
                        >
                          {isActive && (
                            <Icon
                              name="check"
                              className={`text-[10px] font-bold ${
                                c.textColor === "#ffffff" ? "text-white" : "text-[#4C0816]"
                              }`}
                            />
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[11px] font-bold text-[#280006] truncate leading-tight">
                            {c.name}
                          </span>
                          <span className="block text-[10px] font-semibold text-[#71594D] tabular-nums leading-tight">
                            +{price.toLocaleString("vi-VN")}₫
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              
              <div className="flex items-center justify-between p-3.5 bg-white rounded-xl shadow-xs gap-3">
                <div className="flex items-center gap-3 shrink-0">
                  <div className="w-8 h-8 rounded-full bg-[#fddccc] text-[#4C0816] flex items-center justify-center">
                    <Icon name="draw" className="text-[18px]" />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-semibold text-[#71594D]">
                      {locale === "vi" ? "Chữ viết trên bánh" : "Lettering on Board"}
                    </span>
                    {isLetteringFromPrompt && (
                      <span className="px-2 py-0.5 rounded-full bg-[#FFF8F4] border border-[#7A3E2D]/20 text-[10px] font-medium text-[#71594D]">
                        {t.studio.fromYourDescriptionTag}
                      </span>
                    )}
                  </div>
                </div>
                <input
                  type="text"
                  value={letteringText}
                  onChange={(e) => {
                    setLetteringTextInput(e.target.value);
                    setSpecExplanations((prev) => ({
                      ...prev,
                      lettering: e.target.value.trim()
                        ? locale === "vi"
                          ? `Chữ viết trên bánh: "${e.target.value.trim()}"`
                          : `Custom plaque inscription: "${e.target.value.trim()}"`
                        : locale === "vi"
                        ? "Không có (Tuỳ chọn)"
                        : "None (Optional board inscription)",
                    }));
                  }}
                  placeholder={
                    locale === "vi"
                      ? "Không có (Để trống hoặc nhập lời chúc)"
                      : "None (Leave empty or type custom text)"
                  }
                  maxLength={35}
                  className="px-3 py-1.5 rounded-xl border border-[#7A3E2D]/20 bg-[#FFF8F4] text-xs font-headline text-[#4C0816] font-bold outline-none focus:border-[#4C0816] text-right w-full max-w-[240px] sm:max-w-[280px] placeholder:text-[#71594D]/60 placeholder:font-normal placeholder:italic"
                />
              </div>
            </div>

            
            <div className="p-4 rounded-2xl bg-[#FFF8F4] border border-[#7A3E2D]/20 space-y-2">
              <div className="flex justify-between text-xs text-[#544243]">
                <span>
                  {locale === "vi"
                    ? `Bánh nền thủ công (${selectedSizeCm}cm):`
                    : `Base Handcrafted Cake (${selectedSizeCm}cm):`}
                </span>
                <span className="font-bold tabular-nums">
                  {effectiveSizeBasePrice.toLocaleString("vi-VN")} VND
                </span>
              </div>
              {tierExtraFee > 0 && (
                <div className="flex justify-between text-xs text-[#544243]">
                  <span>
                    {selectedTiers === 2
                      ? "Structural Tiers Upgrade (2 Tiers):"
                      : `${selectedTierObj?.label || `${selectedTiers}-Tier`} Surcharge:`}
                  </span>
                  <span className="font-bold tabular-nums">
                    +{tierExtraFee.toLocaleString("vi-VN")} VND
                  </span>
                </div>
              )}
              {spongeSurcharge > 0 && (
                <div className="flex justify-between text-xs text-[#544243]">
                  <span>
                    {locale === "vi"
                      ? `Phụ thu vị (${SPONGE_VI[selectedSponge.id]?.name ?? selectedSponge.name}):`
                      : `Sponge Surcharge (${selectedSponge.name}):`}
                  </span>
                  <span className="font-bold tabular-nums">
                    +{spongeSurcharge.toLocaleString("vi-VN")} VND
                  </span>
                </div>
              )}
              {frostingSurcharge > 0 && (
                <div className="flex justify-between text-xs text-[#544243]">
                  <span>
                    {locale === "vi"
                      ? `Phụ thu kem phủ (${selectedColor.name}):`
                      : `Frosting Surcharge (${selectedColor.name}):`}
                  </span>
                  <span className="font-bold tabular-nums">
                    +{frostingSurcharge.toLocaleString("vi-VN")} VND
                  </span>
                </div>
              )}
              <div className="pt-2 border-t border-[#7A3E2D]/15 flex items-baseline justify-between">
                <span className="font-headline font-bold text-sm text-[#4C0816]">
                  {locale === "vi" ? "Tổng ước tính:" : "Total Estimated Amount:"}
                </span>
                <span className="font-headline font-extrabold text-xl text-[#4C0816] tabular-nums">
                  {grandTotalEstimate.toLocaleString("vi-VN")} VND
                </span>
              </div>
              <p className="text-[10px] text-[#71594D] pt-1">
                {locale === "vi"
                  ? "* Tạo bản phác thảo 2D hoàn toàn miễn phí. Giá niêm yết đã bao gồm 10% VAT; phí giao hàng được tính tự động theo khoảng cách ở bước thanh toán."
                  : "* Free instant 2D concept generation. Listed prices include 10% VAT; delivery fee is calculated by distance at checkout."}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStage("QUICK_FORM_VOICE_TEXT")}
                className="w-full sm:w-auto h-12 px-6 rounded-full border border-[#7A3E2D]/30 text-[#71594D] hover:text-[#4C0816] hover:bg-[#FFF8F4] text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Icon name="arrow_back" className="text-[16px]" />
                <span>{locale === "vi" ? "Chỉnh lại thông tin" : "Edit Details"}</span>
              </button>

              <button
                type="button"
                onClick={handleGenerateDrafts}
                className="w-full sm:w-auto h-12 px-8 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs sm:text-sm font-headline font-bold shadow-lg hover:shadow-xl active:translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Icon name="palette" className="text-[18px] text-[#C9A45C]" />
                <span>{t.studio.generateConceptsBtn}</span>
                <Icon name="arrow_forward" className="text-[16px]" />
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (stage === "GENERATING_CONCEPTS") {
    return (
      <main className="w-full pt-6 pb-20 bg-[#FFF8F4] min-h-[calc(100vh-5rem)]">
        
        <div className="relative w-full overflow-hidden py-6 md:py-10">
          
          <div className="absolute inset-0 pointer-events-none select-none overflow-hidden opacity-30">
            <svg
              className="absolute top-12 left-10 text-[#71594D] w-8 h-8 animate-pulse"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              viewBox="0 0 24 24"
            >
              <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z" />
            </svg>
            <svg
              className="absolute top-44 right-16 text-[#C9A45C] w-10 h-10 animate-bounce"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              style={{ animationDuration: "4s" }}
              viewBox="0 0 24 24"
            >
              <circle cx="12" cy="12" r="3" />
              <path d="M12 2V6M12 18V22M2 12H6M18 12H22M4.93 4.93L7.76 7.76M16.24 16.24L19.07 19.07M4.93 19.07L7.76 16.24M16.24 7.76L19.07 4.93" />
            </svg>
            <svg
              className="absolute bottom-24 left-1/4 text-[#71594D] w-7 h-7"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              viewBox="0 0 24 24"
            >
              <path d="M5 12h14M12 5v14M7 7l10 10M7 17L17 7" strokeLinecap="round" />
            </svg>
            <svg
              className="absolute top-1/3 right-1/4 text-[#4C0816] opacity-30 w-6 h-6 animate-pulse"
              fill="currentColor"
              style={{ animationDuration: "3s" }}
              viewBox="0 0 24 24"
            >
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          </div>

          <div className="relative w-full max-w-5xl mx-auto px-4 sm:px-6">
            
            <div className="w-full max-w-3xl mx-auto mb-8">
              <div className="flex items-center justify-between gap-2 relative">
                
                <div className="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-1 bg-[#E8E1DD] -z-0" />

                
                <div className="relative z-10 flex flex-col items-center">
                  <div className="w-9 h-9 rounded-full bg-[#E8E1DD] text-[#71594D] flex items-center justify-center shadow-xs">
                    <Icon name="check" className="text-[18px] text-[#2D6A4F] font-bold" />
                  </div>
                  <span className="text-xs font-semibold text-[#544243] whitespace-nowrap mt-1.5 hidden sm:block">
                    {t.studio.step1Label}
                  </span>
                </div>

                
                <div className="relative z-10 flex flex-col items-center">
                  <div className="w-9 h-9 rounded-full bg-[#E8E1DD] text-[#71594D] flex items-center justify-center shadow-xs">
                    <Icon name="check" className="text-[18px] text-[#2D6A4F] font-bold" />
                  </div>
                  <span className="text-xs font-semibold text-[#544243] whitespace-nowrap mt-1.5 hidden sm:block">
                    {t.studio.step2Label}
                  </span>
                </div>

                
                <div className="relative z-10 flex flex-col items-center">
                  <div className="px-4 py-1.5 rounded-full bg-[#4C0816] text-[#FFF8F4] flex items-center gap-1.5 shadow-md">
                    <Icon
                      name="cake"
                      className="text-[18px] text-[#C9A45C]"
                    />
                    <span className="text-xs font-bold tracking-wide">{t.studio.step3Label}</span>
                  </div>
                  <span className="text-xs font-bold text-[#4C0816] whitespace-nowrap mt-1.5 sm:hidden">
                    {locale === "vi" ? "Đang vẽ" : "Drafting"}
                  </span>
                </div>

                
                <div className="relative z-10 flex flex-col items-center">
                  <div className="w-9 h-9 rounded-full bg-[#F9F2EE] text-[#877273] flex items-center justify-center border border-[#7A3E2D]/15">
                    <span className="text-xs font-bold text-[#544243]">4</span>
                  </div>
                  <span className="text-xs text-[#877273] whitespace-nowrap mt-1.5 hidden sm:block">
                    {t.studio.step4Label}
                  </span>
                </div>
              </div>
            </div>

            
            <div className="w-full max-w-lg mx-auto bg-white p-6 sm:p-10 text-center rounded-3xl shadow-xl border border-[#7A3E2D]/15 relative overflow-hidden">
              
              <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-64 h-64 bg-[#C9A45C]/15 rounded-full blur-3xl pointer-events-none" />

              
              <div className="relative w-56 h-48 mx-auto flex items-center justify-center mb-4">

                
                <svg
                  className="w-full h-full drop-shadow-md"
                  fill="none"
                  viewBox="0 0 240 200"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  
                  <rect
                    fill="#F3EDE9"
                    height="156"
                    rx="20"
                    stroke="#7A3E2D"
                    strokeWidth="3"
                    width="200"
                    x="20"
                    y="24"
                  />
                  
                  <line
                    stroke="#7A3E2D"
                    strokeLinecap="round"
                    strokeWidth="2.5"
                    x1="45"
                    x2="65"
                    y1="36"
                    y2="36"
                  />
                  <line
                    stroke="#7A3E2D"
                    strokeLinecap="round"
                    strokeWidth="2.5"
                    x1="75"
                    x2="95"
                    y1="36"
                    y2="36"
                  />
                  
                  <circle cx="185" cy="38" fill="#FFF8F4" r="10" stroke="#7A3E2D" strokeWidth="2" />
                  <circle cx="185" cy="38" fill="#4C0816" r="2.5" />
                  <line
                    stroke="#C9A45C"
                    strokeLinecap="round"
                    strokeWidth="2"
                    x1="185"
                    x2="190"
                    y1="38"
                    y2="34"
                  />
                  <line
                    stroke="#7A3E2D"
                    strokeLinecap="round"
                    strokeWidth="2"
                    x1="156"
                    x2="164"
                    y1="38"
                    y2="38"
                  />
                  
                  <rect fill="#280006" height="106" rx="14" width="156" x="42" y="58" />
                  
                  <rect fill="url(#ovenWarmth)" height="100" rx="11" width="150" x="45" y="61" />
                  
                  <line
                    stroke="#EDCDBE"
                    strokeOpacity="0.4"
                    strokeWidth="2"
                    x1="46"
                    x2="194"
                    y1="138"
                    y2="138"
                  />
                  
                  <g
                    className="animate-bounce"
                    style={{ animationDuration: "2.8s", transformOrigin: "center bottom" }}
                  >
                    
                    <path
                      d="M102 142H138L124 150H116L102 142Z"
                      fill="#FFF8F4"
                      stroke="#7A3E2D"
                      strokeWidth="1.5"
                    />
                    <ellipse
                      cx="120"
                      cy="142"
                      fill="#FFF8F4"
                      rx="34"
                      ry="5"
                      stroke="#7A3E2D"
                      strokeWidth="1.5"
                    />
                    
                    <path
                      d="M92 116H148V139C148 141.5 142 143.5 120 143.5C98 143.5 92 141.5 92 139V116Z"
                      fill="#EDCDBE"
                      stroke="#7A3E2D"
                      strokeWidth="2"
                    />
                    
                    <path
                      d="M92 124C96 126 100 126 104 124C108 126 112 126 116 124C120 126 124 126 128 124C132 126 136 126 140 124C144 126 148 124 148 124"
                      stroke="#FFF8F4"
                      strokeLinecap="round"
                      strokeWidth="2"
                    />
                    
                    <path
                      d="M100 98H140V116C140 118 134 119.5 120 119.5C106 119.5 100 118 100 116V98Z"
                      fill="#FFF8F4"
                      stroke="#7A3E2D"
                      strokeWidth="2"
                    />
                    
                    <path
                      d="M120 84L123 91H130L124.5 95L126.5 102L120 98L113.5 102L115.5 95L110 91H117L120 84Z"
                      fill="#C9A45C"
                      stroke="#7A3E2D"
                      strokeWidth="1.2"
                    />
                    
                    <line
                      stroke="#BA1A1A"
                      strokeLinecap="round"
                      strokeWidth="1.5"
                      x1="120"
                      x2="120"
                      y1="84"
                      y2="78"
                    />
                    <circle cx="120" cy="75" fill="#FFDEA4" r="2.5" />
                  </g>
                  
                  <path d="M50 64L105 64L62 154H46L50 64Z" fill="#FFF8F4" fillOpacity="0.12" />
                  
                  <rect fill="#7A3E2D" height="8" rx="3" width="18" x="36" y="180" />
                  <rect fill="#7A3E2D" height="8" rx="3" width="18" x="186" y="180" />
                  
                  <defs>
                    <radialGradient cx="50%" cy="65%" id="ovenWarmth" r="60%">
                      <stop offset="0%" stopColor="#FFDEA4" stopOpacity="0.95" />
                      <stop offset="55%" stopColor="#C9A45C" stopOpacity="0.45" />
                      <stop offset="100%" stopColor="#4C0816" stopOpacity="0.95" />
                    </radialGradient>
                  </defs>
                </svg>
              </div>

              
              <h2 className="font-headline text-2xl font-bold text-[#4C0816] tracking-tight">
                {locale === "vi" ? "Đang phác thảo chiếc bánh của bạn..." : "Sketching Your Sweet Idea..."}
              </h2>
              <p className="text-xs sm:text-sm text-[#544243] max-w-sm mx-auto mt-1.5 leading-relaxed">
                {locale === "vi"
                  ? "Tiệm bánh đang chuẩn bị các bản phác thảo 2D xinh xắn cho buổi tiệc của bạn."
                  : "Our digital bakery team is preparing custom 2D concept drafts for your celebration."}
              </p>

              
              <div className="w-[280px] h-2.5 rounded-full mx-auto my-4 bg-[#fddccc] overflow-hidden relative shadow-inner">
                <div
                  className="h-full bg-[#4C0816] rounded-full relative transition-all duration-700 ease-out"
                  style={{ width: `${loadingProgress}%` }}
                >
                  
                  <span className="absolute right-0 top-0 bottom-0 w-4 bg-[#C9A45C]/90 blur-[1px] animate-pulse" />
                </div>
              </div>

              
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#f3ede9] text-[#1D1B19] shadow-xs mb-4">
                <Icon
                  name="skillet"
                  className="text-[18px] text-[#C9A45C] animate-spin"
                  style={{ animationDuration: "3s" }}
                />
                <span className="text-xs font-bold text-[#4C0816] transition-opacity duration-300">
                  {loadingStatusText}
                </span>
              </div>

              
              <div className="bg-[#FFF8F4] rounded-xl p-3.5 mx-auto max-w-md border border-[#7A3E2D]/15 shadow-xs mb-4">
                <div className="flex items-center justify-center gap-2 flex-wrap text-xs">
                  <span className="text-[#4C0816] font-bold">
                    {locale === "vi"
                      ? `Màu ${COLOR_VI[selectedColor.name] ?? selectedColor.name}`
                      : `${selectedColor.name} Theme`}
                  </span>
                  <span className="text-[#71594D]">•</span>
                  <span className="text-[#1D1B19] font-semibold">
                    {locale === "vi"
                      ? `${selectedTiers} tầng ${selectedSizeCm}cm`
                      : `${selectedTiers} Tier ${selectedSizeCm}cm`}
                  </span>
                  <span className="text-[#71594D]">•</span>
                  <span className="text-[#1D1B19] font-semibold">
                    {locale === "vi" ? OCCASION_VI[effectiveOccasion] ?? effectiveOccasion : effectiveOccasion}
                  </span>
                </div>
              </div>

              
              <div className="pt-1 flex flex-col sm:flex-row items-center justify-center gap-2.5">
                <Link
                  href="/menu"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold shadow-md hover:shadow-lg transition-all"
                >
                  <Icon name="storefront" className="text-[16px] text-[#C9A45C]" />
                  <span>
                    {locale === "vi"
                      ? "Lướt Menu trong lúc chờ"
                      : "Browse Menu While Waiting"}
                  </span>
                  <Icon name="arrow_forward" className="text-[15px]" />
                </Link>
                <button
                  type="button"
                  onClick={handleCancelGeneration}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full border border-[#7A3E2D]/25 bg-[#FFF8F4] text-xs font-bold text-[#4C0816] hover:bg-[#fddccc]/60 transition-colors cursor-pointer"
                >
                  <Icon name="close" className="text-[16px]" />
                  <span>
                    {locale === "vi"
                      ? "Hủy & Sửa thông số"
                      : "Cancel & Edit Specs"}
                  </span>
                </button>
              </div>
              <p className="text-[11px] text-[#71594D] max-w-md mx-auto mt-2.5 leading-relaxed">
                {locale === "vi"
                  ? "Tiến trình vẫn tiếp tục chạy ngầm — bạn có thể thoải mái chọn thêm bánh có sẵn & Macaron, tiệm sẽ báo ngay khi mẫu bánh hoàn tất."
                  : "Your design continues in the background — explore ready-to-eat cakes & macarons freely, and we'll notify you the moment it's ready."}
              </p>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (stage === "CHOOSE_CONCEPT") {
    return (
      <main className="w-full pt-6 pb-20 bg-[#FFF8F4] min-h-[calc(100vh-5rem)]">
        {renderLightboxModal()}
        
        {toastNotification && (
          <div className="fixed bottom-6 right-6 max-w-sm bg-[#4C0816] text-[#FFF8F4] p-4 rounded-2xl shadow-2xl z-50 animate-in fade-in slide-in-from-bottom-3 duration-300 flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-[#fddccc] text-[#4C0816] flex items-center justify-center shrink-0">
              <Icon name="check" className="text-[18px]" />
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-bold">{toastNotification.title}</span>
              <span className="text-[11px] text-[#EDCDBE] mt-0.5">{toastNotification.detail}</span>
            </div>
          </div>
        )}

        <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center">
          
          <nav aria-label="Breadcrumb" className="w-full mb-4">
            <ol className="flex items-center gap-2 text-xs font-semibold text-[#71594D]">
              <li>
                <Link href="/home" className="hover:text-[#4C0816] transition-colors flex items-center gap-1">
                  <Icon name="home" className="text-[16px]" />
                  <span>{t.header.navHome}</span>
                </Link>
              </li>
              <li className="opacity-50">/</li>
              <li>
                <button
                  type="button"
                  onClick={() => setStage(creationMode === "SKETCH_CANVAS" ? "QUICK_FORM_VOICE_TEXT" : "CONFIRM_SPECS")}
                  className="hover:text-[#4C0816] transition-colors cursor-pointer"
                >
                  {t.studio.breadcrumbStudio}
                </button>
              </li>
              <li className="opacity-50">/</li>
              <li className="text-[#4C0816] font-bold">{t.studio.step3Label}</li>
            </ol>
          </nav>

          
          <div className="w-full mb-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3">
              
              <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-[#f3ede9] text-[#544243]">
                <div className="w-5 h-5 rounded-full bg-[#D8F3DC] text-[#2D6A4F] flex items-center justify-center shrink-0">
                  <Icon name="check" className="text-[14px] font-bold" />
                </div>
                <span className="text-xs font-medium truncate">{t.studio.step1Label}</span>
              </div>

              
              <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-[#f3ede9] text-[#544243]">
                <div className="w-5 h-5 rounded-full bg-[#D8F3DC] text-[#2D6A4F] flex items-center justify-center shrink-0">
                  <Icon name="check" className="text-[14px] font-bold" />
                </div>
                <span className="text-xs font-medium truncate">{t.studio.step2Label}</span>
              </div>

              
              <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-[#4C0816] text-[#FFF8F4] shadow-sm">
                <div className="w-5 h-5 rounded-full bg-[#fddccc] text-[#4C0816] flex items-center justify-center shrink-0">
                  <Icon name="palette" className="text-[14px]" />
                </div>
                <span className="text-xs font-bold truncate">{t.studio.step3Label}</span>
              </div>

              
              <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-[#f3ede9]/60 text-[#71594D] opacity-60">
                <div className="w-5 h-5 rounded-full bg-[#dfd9d5] text-[#71594D] flex items-center justify-center shrink-0 text-[11px] font-bold">
                  4
                </div>
                <span className="text-xs font-medium truncate">{t.studio.step4Label}</span>
              </div>
            </div>
          </div>

          
          <header className="flex flex-col items-center text-center max-w-3xl mx-auto mb-6">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fddccc] text-[#4C0816] text-xs font-bold mb-2">
              <Icon name="palette" className="text-[15px] text-[#C9A45C]" />
              <span className="whitespace-nowrap uppercase tracking-wider">
                {locale === "vi" ? "Bản phác thảo 2D • Thiết kế riêng cho bạn" : "Atelier Design • Bespoke 2D Concept"}
              </span>
            </div>
            <h1 className="font-headline text-2xl sm:text-4xl font-extrabold text-[#4C0816] mb-3">
              {locale === "vi" ? "Mẫu phác thảo chiếc bánh của bạn" : "Master Artisanal Cake Elevation Blueprint"}
            </h1>

            
            <div className="inline-flex flex-wrap items-center justify-center gap-2 px-4 py-1.5 bg-[#f3ede9] rounded-full text-[#544243] text-xs">
              <span className="flex items-center gap-1 text-[#4C0816] font-semibold">
                <Icon name="palette" className="text-[16px] text-[#C9A45C]" />
                {locale === "vi" ? "Màu:" : "Tone:"} {locale === "vi" ? COLOR_VI[selectedColor.name] ?? selectedColor.name : selectedColor.name}
              </span>
              <span className="hidden sm:inline text-[#71594D]">•</span>
              <span className="flex items-center gap-1">
                <Icon name="straighten" className="text-[16px] text-[#71594D]" />
                {selectedTiers} {selectedTiers === 1 ? "Tier" : "Tiers"} • {selectedSizeCm}cm
              </span>
              <span className="hidden sm:inline text-[#71594D]">•</span>
              <span className="flex items-center gap-1">
                <Icon name="bakery_dining" className="text-[16px] text-[#71594D]" />
                {locale === "vi" ? SPONGE_VI[selectedSponge.id]?.name ?? selectedSponge.name : selectedSponge.name}
              </span>
            </div>
          </header>

          
          {concepts.length === 1 ? (
            <div className="w-full max-w-4xl bg-white rounded-3xl border-2 border-[#C9A45C] shadow-2xl overflow-hidden my-6 group animate-in zoom-in-95 duration-300">
              <div className="grid grid-cols-1 md:grid-cols-2 items-stretch">
                
                <div
                  onClick={() => openLightbox(concepts[0].imgUrl, concepts[0].title)}
                  className="relative min-w-0 w-full aspect-square bg-[#FFF8F4] p-4 sm:p-6 flex items-center justify-center overflow-hidden border-b md:border-b-0 md:border-r border-[#7A3E2D]/15 cursor-zoom-in group/zoomimg"
                  title={locale === "vi" ? "Nhấn để phóng to" : "Click to expand & zoom"}
                >
                  <div className="relative w-full h-full flex items-center justify-center">
                    {concepts[0].imgUrl ? (
                      <Image
                        src={concepts[0].imgUrl}
                        alt={concepts[0].title}
                        fill
                        unoptimized={true}
                        className="object-contain p-2 transition-transform duration-500 group-hover/zoomimg:scale-105"
                        sizes="(max-width: 768px) 100vw, 50vw"
                      />
                    ) : (
                      <span className="text-xs font-medium text-[#7A6363]">
                        {locale === "vi" ? "Chưa có hình xem trước" : "Concept preview unavailable"}
                      </span>
                    )}
                    <div className="absolute bottom-3 right-3 bg-black/75 backdrop-blur-xs text-white text-[11px] font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-md pointer-events-none group-hover/zoomimg:bg-black/90 transition-all">
                      <Icon name="zoom_in" className="text-[16px] text-[#FFDEA4]" />
                      <span>{locale === "vi" ? "Nhấn để phóng to" : "Click to Zoom"}</span>
                    </div>
                  </div>
                </div>

                
                <div className="min-w-0 p-6 sm:p-8 flex flex-col justify-between space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-[#C9A45C] uppercase tracking-wider">
                        {locale === "vi" ? "Mẫu thiết kế riêng" : "Bespoke Atelier Design"}
                      </span>
                      <span className="text-xs font-bold text-[#2D6A4F] bg-[#D8F3DC] px-2.5 py-0.5 rounded-full">
                        {locale === "vi" ? "Đạt chuẩn làm bánh" : "Structural Stability Verified"}
                      </span>
                    </div>

                    <h2 className="font-headline font-extrabold text-xl sm:text-2xl text-[#280006] leading-tight">
                      {concepts[0].title}
                    </h2>

                    <ul className="flex flex-col gap-3 text-xs sm:text-sm text-[#544243] bg-[#FFF8F4] p-4 rounded-2xl border border-[#7A3E2D]/15">
                      <li className="flex items-start gap-2.5">
                        <Icon name="cake" className="text-[20px] text-[#4C0816] shrink-0 mt-0.5" />
                        <span>
                          <strong>Tier Architecture:</strong>{" "}
                          {selectedTiers} {selectedTiers === 1 ? "Tier" : "Tiers"} ({selectedSizeCm}cm) • {currentSizeObj.servings}
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <Icon name="bakery_dining" className="text-[20px] text-[#4C0816] shrink-0 mt-0.5" />
                        <span>
                          <strong>{locale === "vi" ? "Cốt bánh:" : "Sponge Flavor:"}</strong>{" "}
                          {locale === "vi" ? SPONGE_VI[selectedSponge.id]?.name ?? selectedSponge.name : selectedSponge.name}
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <Icon name="brush" className="text-[20px] text-[#4C0816] shrink-0 mt-0.5" />
                        <span>
                          <strong>{locale === "vi" ? "Màu kem phủ:" : "Frosting Palette:"}</strong>{" "}
                          {locale === "vi" ? COLOR_VI[selectedColor.name] ?? selectedColor.name : selectedColor.name}
                          {concepts[0].frostingStyle && !concepts[0].frostingStyle.includes("Kem bơ") ? ` (${concepts[0].frostingStyle})` : ""}
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <Icon name="star" className="text-[20px] text-[#C9A45C] shrink-0 mt-0.5" />
                        <span>
                          <strong>{locale === "vi" ? "Trang trí nổi bật:" : "Artisan Accents:"}</strong> {concepts[0].topper}
                        </span>
                      </li>
                      {letteringText && (
                        <li className="flex items-start gap-2.5">
                          <Icon name="draw" className="text-[20px] text-[#4C0816] shrink-0 mt-0.5" />
                          <span>
                            <strong>{locale === "vi" ? "Chữ viết trên bánh:" : "Board Inscription:"}</strong> &ldquo;{letteringText}&rdquo;
                          </span>
                        </li>
                      )}
                    </ul>
                  </div>

                  
                  <div className="pt-4 border-t border-[#7A3E2D]/15 space-y-4">
                    <div className="bg-[#F9F2EE] p-4 rounded-2xl flex items-baseline justify-between border border-[#7A3E2D]/10">
                      <div>
                        <span className="text-xs font-semibold text-[#71594D] block">
                          {locale === "vi" ? "Giá ước tính mẫu bánh:" : "Estimated Blueprint Total:"}
                        </span>
                        <span className="text-[10px] text-[#71594D]">
                          {locale === "vi"
                            ? "Đã bao gồm cốt bánh, kem phủ & trang trí cơ bản"
                            : "Includes sponge crumb, outer frosting & decor accents"}
                        </span>
                      </div>
                      <span className="font-headline font-extrabold text-2xl text-[#4C0816] tabular-nums">
                        {concepts[0].cakePrice.toLocaleString("vi-VN")} VND
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSelectAndDecorate(concepts[0])}
                      className="w-full py-4 px-6 rounded-full bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] font-headline font-bold text-sm sm:text-base shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer border border-[#C9A45C]/40"
                    >
                      <Icon name="palette" className="text-[20px] text-[#C9A45C]" />
                      <span>
                        {locale === "vi"
                          ? "Chọn mẫu này & Xem báo giá →"
                          : "Select This Concept & Proceed to Pricing →"}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
          
          <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-6 my-6">
            {concepts.map((concept, idx) => {
              const isRecommended = idx === 0;
              return (
                <article
                  key={concept.id}
                  className="relative flex flex-col bg-white rounded-3xl transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl overflow-hidden group"
                  style={{
                    border: isRecommended ? "2px solid #C9A45C" : "1.5px solid rgba(122, 62, 45, 0.18)",
                    boxShadow: isRecommended
                      ? "0 0 0 2px #C9A45C, 0 12px 32px -4px rgba(76, 8, 22, 0.12)"
                      : "0 4px 20px -2px rgba(76, 8, 22, 0.06)",
                  }}
                >
                  
                  {isRecommended && (
                    <div className="absolute top-4 right-4 z-10">
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#C9A45C] text-white text-[11px] font-bold whitespace-nowrap shadow-sm">
                        {locale === "vi" ? "Gợi ý phù hợp nhất" : "Recommended Match"}
                      </span>
                    </div>
                  )}

                  
                  <div
                    onClick={() => openLightbox(concept.imgUrl, concept.title)}
                    className="relative w-full aspect-square bg-[#FFF8F4] overflow-hidden flex items-center justify-center p-3 cursor-zoom-in group/cardzoom"
                    title={locale === "vi" ? "Nhấn để phóng to" : "Click to expand & zoom"}
                  >
                    <Image
                      src={concept.imgUrl}
                      alt={concept.title}
                      fill
                      unoptimized={true}
                      className="object-contain rounded-2xl transition-transform duration-500 group-hover/cardzoom:scale-105"
                    />
                    <div className="absolute bottom-3 right-3 bg-black/75 backdrop-blur-xs text-white text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-md pointer-events-none group-hover/cardzoom:bg-black/90 transition-all">
                      <Icon name="zoom_in" className="text-[14px] text-[#FFDEA4]" />
                      <span>{locale === "vi" ? "Phóng to" : "Zoom"}</span>
                    </div>
                  </div>

                  
                  <div className="flex flex-col flex-1 p-5 sm:p-6 bg-white justify-between">
                    <div className="space-y-3">
                      <h2 className="font-headline font-bold text-base sm:text-lg text-[#280006]">
                        {concept.title}
                      </h2>

                      
                      <ul className="flex flex-col gap-2 text-xs text-[#544243]">
                        <li className="flex items-start gap-2">
                          <Icon name="cake" className="text-[18px] text-[#71594D] shrink-0 mt-0.5" />
                          <span>
                            <strong>Structure:</strong>{" "}
                            {selectedTiers} {selectedTiers === 1 ? "Tier" : "Tiers"} • {selectedSizeCm}cm ({currentSizeObj.servings})
                          </span>
                        </li>
                        <li className="flex items-start gap-2">
                          <Icon name="brush" className="text-[18px] text-[#71594D] shrink-0 mt-0.5" />
                          <span>
                            <strong>{locale === "vi" ? "Kiểu kem:" : "Frosting Style:"}</strong> {concept.frostingStyle}
                          </span>
                        </li>
                        <li className="flex items-start gap-2">
                          <Icon name="draw" className="text-[18px] text-[#71594D] shrink-0 mt-0.5" />
                          <span>
                            <strong>{locale === "vi" ? "Trang trí:" : "Topper:"}</strong> {concept.topper}
                          </span>
                        </li>
                      </ul>
                    </div>

                    
                    <div className="pt-4 mt-4 border-t border-[#7A3E2D]/15 space-y-3">
                      <div className="bg-[#F9F2EE] p-3 rounded-xl flex items-baseline justify-between">
                        <span className="text-xs font-semibold text-[#71594D]">
                          {locale === "vi" ? "Giá bánh cơ bản" : "Atelier Base Cake"}
                        </span>
                        <span className="font-headline font-extrabold text-base text-[#4C0816] tabular-nums">
                          {concept.cakePrice.toLocaleString("vi-VN")} VND
                        </span>
                      </div>

                      
                      <button
                        type="button"
                        onClick={() => handleSelectAndDecorate(concept)}
                        className="w-full h-11 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all active:translate-y-0.5 cursor-pointer whitespace-nowrap"
                      >
                        <span>{locale === "vi" ? "Chọn mẫu & Xem giá" : "Select Concept & Pricing"}</span>
                        <Icon name="arrow_forward" className="text-[18px]" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          )}

          
          <div className="flex flex-col items-center justify-center gap-4 mt-4 mb-10 w-full">
            <div className="flex flex-col sm:flex-row items-center gap-4">
              
              <button
                type="button"
                onClick={handleRegenerateVariations}
                disabled={isRegenerating}
                className="h-11 px-6 rounded-full bg-[#fddccc] hover:bg-[#EDCDBE] text-[#4C0816] text-xs font-bold inline-flex items-center gap-2 transition-all active:scale-95 whitespace-nowrap shadow-xs cursor-pointer disabled:opacity-70"
              >
                <Icon
                  name="autorenew"
                  className={`text-[18px] text-[#C9A45C] ${isRegenerating ? "animate-spin" : ""}`}
                />
                <span>
                  {isRegenerating
                    ? locale === "vi"
                      ? "Đang tạo lại..."
                      : "Regenerating..."
                    : locale === "vi"
                    ? "Tạo mẫu khác"
                    : "Regenerate"}
                </span>
              </button>

              
              <button
                type="button"
                onClick={() => setStage(creationMode === "SKETCH_CANVAS" ? "QUICK_FORM_VOICE_TEXT" : "CONFIRM_SPECS")}
                className="inline-flex items-center gap-1.5 text-[#4C0816] hover:text-[#280006] hover:underline text-xs font-bold transition-colors py-2 cursor-pointer"
              >
                <Icon name="arrow_back" className="text-[18px]" />
                <span>
                  {locale === "vi" ? "Đổi thông số hoặc chủ đề" : "Change Specifications or Theme"}
                </span>
              </button>
            </div>
          </div>

          <CakeRecommendation
            recommendations={studioRecommendations}
            loading={recLoading}
            error={recError}
            activeReason={recReason}
            onOrderCake={handleAddRecommendedMenuCake}
            title={
              locale === "vi"
                ? "Gợi ý Top 5 bánh tương đồng từ Menu"
                : "Top 5 Visually Similar Cakes from Menu"
            }
            subtitle={
              locale === "vi"
                ? `Dựa trên hình ảnh thiết kế "${chosenConcept.title}" của bạn`
                : `Matched via CLIP visual similarity to "${chosenConcept.title}"`
            }
          />
        </div>
      </main>
    );
  }

  if (stage === "SIZE_CHECK_PRICING") {
    return (
      <main className="w-full pt-6 pb-20 bg-[#FFF8F4] min-h-[calc(100vh-5rem)]">
        {renderLightboxModal()}
        
        {toastNotification && (
          <div className="fixed bottom-6 right-6 max-w-sm bg-[#4C0816] text-[#FFF8F4] p-4 rounded-2xl shadow-2xl z-50 animate-in fade-in slide-in-from-bottom-3 duration-300 flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-[#fddccc] text-[#4C0816] flex items-center justify-center shrink-0">
              <Icon name="check" className="text-[18px]" />
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-bold">{toastNotification.title}</span>
              <span className="text-[11px] text-[#EDCDBE] mt-0.5">{toastNotification.detail}</span>
            </div>
          </div>
        )}

        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-6">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#7a3e2d]/15 pb-3">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#71594D] flex-wrap">
              <Link href="/home" className="hover:text-[#4C0816] transition-colors">
                {t.header.navHome}
              </Link>
              <span className="select-none">/</span>
              <button
                type="button"
                onClick={() => setStage("CHOOSE_CONCEPT")}
                className="hover:text-[#4C0816] transition-colors cursor-pointer"
              >
                {t.studio.breadcrumbStudio}
              </button>
              <span className="select-none">/</span>
              <button
                type="button"
                onClick={() => setStage("CHOOSE_CONCEPT")}
                className="hover:text-[#4C0816] transition-colors cursor-pointer"
              >
                {t.studio.step4Label}
              </button>
              <span className="select-none">/</span>
              <span className="text-[#4C0816] font-bold">
                {locale === "vi" ? "Kiểm tra kích thước & Báo giá" : "Size Check & Price Breakdown"}
              </span>
            </nav>
            <button
              type="button"
              onClick={() => {
                setStage("CHOOSE_CONCEPT");
                if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="inline-flex items-center gap-1.5 text-[#71594D] hover:text-[#4C0816] text-xs font-semibold transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
            >
              <Icon name="arrow_back" className="text-[16px]" />
              {locale === "vi" ? "Quay lại chọn mẫu bánh" : "Return to Concept Selection"}
            </button>
          </div>

          
          <div className="w-full bg-[#f3ede9] rounded-2xl p-4 shadow-xs border border-[#7a3e2d]/20 overflow-x-auto">
            <div className="min-w-[640px] flex items-center justify-between relative px-6">
              
              <div className="absolute left-10 right-10 top-1/2 -translate-y-1/2 h-[2px] bg-[#dac1c1] z-0" />
              <div className="absolute left-10 w-[75%] top-1/2 -translate-y-1/2 h-[2px] bg-[#4C0816] z-0" />

              
              <div className="relative z-10 flex flex-col items-center gap-1">
                <div className="w-9 h-9 rounded-full bg-[#4C0816] text-[#FFF8F4] flex items-center justify-center font-bold text-xs shadow-sm">
                  <Icon name="check" className="text-[18px]" />
                </div>
                <span className="text-xs text-[#4C0816] font-bold whitespace-nowrap">{t.studio.step1Label}</span>
              </div>
              
              <div className="relative z-10 flex flex-col items-center gap-1">
                <div className="w-9 h-9 rounded-full bg-[#4C0816] text-[#FFF8F4] flex items-center justify-center font-bold text-xs shadow-sm">
                  <Icon name="check" className="text-[18px]" />
                </div>
                <span className="text-xs text-[#4C0816] font-bold whitespace-nowrap">{t.studio.step2Label}</span>
              </div>
              
              <div className="relative z-10 flex flex-col items-center gap-1">
                <div className="w-9 h-9 rounded-full bg-[#4C0816] text-[#FFF8F4] flex items-center justify-center font-bold text-xs shadow-sm">
                  <Icon name="check" className="text-[18px]" />
                </div>
                <span className="text-xs text-[#4C0816] font-bold whitespace-nowrap">{t.studio.step3Label}</span>
              </div>
              
              <div className="relative z-10 flex flex-col items-center gap-1">
                <div className="w-9 h-9 rounded-full bg-[#fddccc] text-[#4C0816] flex items-center justify-center font-bold text-xs border-2 border-[#4C0816] shadow-sm ring-4 ring-[#fddccc]/40">
                  <Icon name="straighten" className="text-[18px]" />
                </div>
                <span className="text-xs text-[#4C0816] font-bold whitespace-nowrap">
                  {locale === "vi" ? "4. Kích thước & Giá" : "4. Size & Pricing"}
                </span>
              </div>
              
              <div className="relative z-10 flex flex-col items-center gap-1">
                <div className="w-9 h-9 rounded-full bg-[#e8e1dd] text-[#544243] flex items-center justify-center font-bold text-xs border border-[#7a3e2d]/20">
                  <Icon name="verified" className="text-[18px]" />
                </div>
                <span className="text-xs text-[#544243] whitespace-nowrap">
                  {locale === "vi" ? "5. Xác nhận đặt bánh" : "5. Order Verification"}
                </span>
              </div>
            </div>
          </div>

          
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#4C0816] tracking-tight">
              {locale === "vi" ? "Xem lại mẫu bánh thiết kế riêng" : "Review Your Custom Cake Design"}
            </h1>
            <p className="text-xs sm:text-sm text-[#544243] max-w-2xl leading-relaxed">
              {locale === "vi"
                ? "Vui lòng kiểm tra lại kích thước, hương vị và bảng giá chi tiết trước khi đặt bánh."
                : "Please verify your cake proportions, selected flavor, and pricing details before confirming your order."}
            </p>
          </div>

          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            <section className="lg:col-span-7 flex flex-col gap-6">
              
              <div className="w-full bg-white rounded-3xl border border-[#7a3e2d]/25 shadow-sm p-5 sm:p-6 flex flex-col gap-5">
                
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#7a3e2d]/15">
                  <div className="flex flex-col">
                    <span className="text-[11px] uppercase tracking-wider text-[#71594D] font-bold">
                      {locale === "vi" ? "Mã mẫu bánh" : "Atelier Spec ID"}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopySpecId}
                      className="flex items-center gap-2 text-left hover:opacity-80 transition-opacity cursor-pointer group"
                      title={locale === "vi" ? "Nhấn để sao chép mã" : "Click to copy Spec ID"}
                    >
                      <h2 className="font-headline text-xl text-[#4C0816] font-bold">#DA-89241</h2>
                      <Icon
                        name={copiedSpecId ? "check" : "content_copy"}
                        className={`text-[16px] ${copiedSpecId ? "text-[#2D6A4F]" : "text-[#71594D] group-hover:text-[#4C0816]"}`}
                      />
                    </button>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs px-3 py-1 rounded-full bg-[#fddccc] text-[#785f53] font-semibold whitespace-nowrap border border-[#7a3e2d]/20">
                      {selectedTiers} {selectedTiers === 1 ? "Tier" : "Tiers"} • {selectedSizeCm}cm
                    </span>
                  </div>
                </div>

                
                <div className="w-full flex flex-col gap-4">
                  <div
                    onClick={() => openLightbox(chosenConcept.imgUrl, chosenConcept.title)}
                    className="relative w-full rounded-2xl overflow-hidden aspect-[4/3] bg-[#f9f2ee] border border-[#7a3e2d]/20 shadow-md group cursor-zoom-in"
                    title={locale === "vi" ? "Nhấn để phóng to" : "Click to expand & zoom"}
                  >
                    <img
                      src={chosenConcept.imgUrl}
                      alt={chosenConcept.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    
                    <div className="absolute top-3 left-3 flex items-center gap-2 pointer-events-none">
                      <span className="px-3 py-1 rounded-full bg-[#4C0816]/90 backdrop-blur-md text-[#FFDEA4] text-xs font-bold shadow-md">
                        {selectedTiers} {selectedTiers === 1 ? "Tier" : "Tiers"} • {selectedSizeCm}cm
                      </span>
                    </div>
                    
                    <div className="absolute top-3 right-3 bg-black/75 backdrop-blur-xs text-white text-[11px] font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-md pointer-events-none group-hover:bg-black/90 transition-all">
                      <Icon name="zoom_in" className="text-[16px] text-[#FFDEA4]" />
                      <span>{locale === "vi" ? "Nhấn để phóng to" : "Click to Zoom"}</span>
                    </div>
                    
                    <div className="absolute bottom-0 inset-x-0 p-4 bg-gradient-to-t from-black/80 via-black/40 to-transparent text-white">
                      <h3 className="font-headline font-bold text-base sm:text-lg text-white drop-shadow-sm">
                        {chosenConcept.title}
                      </h3>
                      {letteringText && (
                        <p className="text-xs text-[#FFDEA4] italic mt-0.5 font-serif">
                          {locale === "vi" ? "Chữ trên bánh:" : "Board Inscription:"} &ldquo;{letteringText}&rdquo;
                        </p>
                      )}
                    </div>
                  </div>

                  
                  <div className="grid grid-cols-2 gap-3 w-full">
                    <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7a3e2d]/15 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-[#fddccc] text-[#4C0816] flex items-center justify-center shrink-0">
                        <Icon name="group" className="text-[18px]" />
                      </div>
                      <div>
                        <span className="text-[11px] text-[#71594D] block">
                          {locale === "vi" ? "Khẩu phần gợi ý" : "Proportion Guidance"}
                        </span>
                        <span className="text-xs sm:text-sm font-bold text-[#4C0816]">
                          {getServingsText(currentSizeObj.servings, locale)} ({getPaxText(currentSizeObj.paxLabel, locale)})
                        </span>
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7a3e2d]/15 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-[#d8f3dc] text-[#2d6a4f] flex items-center justify-center shrink-0">
                        <Icon name="check_circle" className="text-[18px]" />
                      </div>
                      <div>
                        <span className="text-[11px] text-[#71594D] block">
                          {locale === "vi" ? "Chất lượng tiệm bánh" : "Atelier Standard"}
                        </span>
                        <span className="text-xs sm:text-sm font-bold text-[#2d6a4f]">
                          {locale === "vi" ? "100% Nguyên liệu tươi sạch" : "100% Food-Grade Confectionery"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                
                <div className="flex flex-col gap-3">
                  <h3 className="font-headline text-base text-[#4C0816] font-bold flex items-center gap-2">
                    <Icon name="tune" className="text-[#71594D] text-[18px]" />
                    {locale === "vi" ? "Thông số bánh đã xác nhận" : "Confirmed Culinary Specifications"}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7a3e2d]/15 flex flex-col">
                      <span className="text-[11px] text-[#71594D]">
                        {locale === "vi" ? "Số tầng & Kích thước" : "Tier & Size Structure"}
                      </span>
                      <span className="text-xs font-semibold text-[#1d1b19] mt-0.5">
                        {locale === "vi"
                          ? `${selectedTiers} tầng • ${selectedSizeCm}cm (${getServingsText(currentSizeObj.servings, locale)})`
                          : `${selectedTiers} Tier • ${selectedSizeCm}cm (${currentSizeObj.servings})`}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7a3e2d]/15 flex flex-col">
                      <span className="text-[11px] text-[#71594D]">
                        {locale === "vi" ? "Cốt bánh & Nhân kem" : "Sponge & Crumb Filling"}
                      </span>
                      <span className="text-xs font-semibold text-[#1d1b19] mt-0.5">
                        {locale === "vi" ? SPONGE_VI[selectedSponge.id]?.name ?? selectedSponge.name : selectedSponge.name}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7a3e2d]/15 flex flex-col">
                      <span className="text-[11px] text-[#71594D]">
                        {locale === "vi" ? "Màu kem phủ" : "Frosting Tone Palette"}
                      </span>
                      <div className="flex items-center gap-2 mt-0.5">
                        <div
                          className="w-4 h-4 rounded-full border border-[#7a3e2d]/30 shadow-xs"
                          style={{ backgroundColor: selectedColor.hex }}
                        />
                        <span className="text-xs font-semibold text-[#1d1b19]">
                          {locale === "vi" ? COLOR_VI[selectedColor.name] ?? selectedColor.name : selectedColor.name}
                        </span>
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7a3e2d]/15 flex flex-col">
                      <span className="text-[11px] text-[#71594D]">
                        {locale === "vi" ? "Chữ viết trên bánh" : "Board Calligraphy Script"}
                      </span>
                      <span className="text-xs font-semibold text-[#4C0816] italic mt-0.5">
                        &quot;{letteringText}&quot;
                      </span>
                    </div>
                  </div>
                </div>

                
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setStage("CHOOSE_CONCEPT");
                      if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-6 h-11 rounded-full border-2 border-[#7a3e2d] text-[#4C0816] text-xs font-bold hover:bg-[#7a3e2d]/10 transition-colors cursor-pointer"
                  >
                    <Icon name="edit_note" className="text-[18px]" />
                    {locale === "vi" ? "Đổi mẫu bánh hoặc thiết kế khác" : "Change Selected Concept or Design"}
                  </button>
                </div>
              </div>
            </section>

            
            <section className="lg:col-span-5 flex flex-col gap-6 lg:sticky lg:top-24">
              
              <div className="w-full bg-white rounded-3xl border border-[#7a3e2d]/25 shadow-md p-5 sm:p-6 flex flex-col gap-4">
                <div className="flex items-center justify-between border-b border-[#7a3e2d]/15 pb-3">
                  <div>
                    <h3 className="font-headline text-lg text-[#4C0816] font-bold">
                      {locale === "vi" ? "Bảng giá chi tiết" : "Transparent Ledger"}
                    </h3>
                    <p className="text-[11px] text-[#71594D]">
                      {locale === "vi" ? "Giá niêm yết minh bạch (VNĐ)" : "Immutable VND Atelier Rates"}
                    </p>
                  </div>
                  <span className="text-[11px] px-2.5 py-1 rounded-full bg-[#fddccc] text-[#785f53] font-bold whitespace-nowrap">
                    {locale === "vi" ? "Giá chuẩn" : "Fixed Schedule"}
                  </span>
                </div>

                
                <div className="w-full overflow-x-auto min-w-0">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#7a3e2d]/20 text-[#71594D] text-[11px]">
                        <th className="py-2 pr-3 font-semibold">{locale === "vi" ? "MỤC CHI TIẾT" : "ITEM DESCRIPTION"}</th>
                        <th className="py-2 px-2 font-semibold text-center whitespace-nowrap">{locale === "vi" ? "SL" : "QTY"}</th>
                        <th className="py-2 pl-3 font-semibold text-right whitespace-nowrap">{locale === "vi" ? "THÀNH TIỀN" : "SUBTOTAL"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#7a3e2d]/10">
                      
                      <tr>
                        <td className="py-3 pr-3">
                          <span className="font-semibold text-[#1d1b19] block">
                            {locale === "vi"
                              ? `Bánh kem thiết kế size ${selectedSizeCm}cm`
                              : `Size ${selectedSizeCm}cm Vanilla Chiffon Cake`}
                          </span>
                          <span className="text-[11px] text-[#71594D] block">
                            {locale === "vi"
                              ? `${SPONGE_VI[selectedSponge.id]?.name ?? selectedSponge.name} • Kem ${COLOR_VI[selectedColor.name] ?? selectedColor.name}`
                              : `Three-layer sponge • Diplomat cream • ${selectedColor.name} frosting`}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-center text-[#544243] font-mono">1</td>
                        <td className="py-3 pl-3 text-right font-bold text-[#1d1b19] whitespace-nowrap font-mono">
                          {effectiveCakeBase.toLocaleString("vi-VN")} VND
                        </td>
                      </tr>

                      
                      {attachedItemsList.map((item) => {
                        const itemVi = ACCESSORY_VI[item.id];
                        const itemName = locale === "vi" ? itemVi?.name ?? item.name : item.name;
                        const itemDesc = locale === "vi" ? itemVi?.description ?? item.description : item.description;
                        const rName = locale === "vi" ? COLOR_VI[ribbonColorName] ?? ribbonColorName : ribbonColorName;
                        return (
                          <tr key={item.id}>
                            <td className="py-3 pr-3">
                              <span className="font-semibold text-[#1d1b19] block">
                                {item.id === "acc-silk-bow" ? `${itemName} (${rName})` : itemName}
                              </span>
                              <span className="text-[11px] text-[#71594D] block truncate max-w-[200px]">
                                {itemDesc}
                              </span>
                            </td>
                            <td className="py-3 px-2 text-center text-[#544243] font-mono">1</td>
                            <td className="py-3 pl-3 text-right font-bold text-[#1d1b19] whitespace-nowrap font-mono">
                              +{item.price.toLocaleString("vi-VN")} VND
                            </td>
                          </tr>
                        );
                      })}

                      
                      <tr>
                        <td className="py-3 pr-3">
                          <span className="font-semibold text-[#1d1b19] block">
                            {locale === "vi" ? "Giao bánh tận nơi nội thành Đà Nẵng" : "Atelier Metro Express Delivery"}
                          </span>
                          <span className="text-[11px] text-[#71594D] block">
                            {locale === "vi" ? "Miễn phí ≤ 2.0 km hoặc đơn ≥ 500k • Đồng giá 15.000đ trong 10 km" : "Free ≤ 2.0 km or orders ≥ 500k • Flat 15,000 VND within 10 km"}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-center text-[#544243] font-mono">1</td>
                        <td className="py-3 pl-3 text-right font-bold text-[#1d1b19] whitespace-nowrap font-mono">
                          {deliveryFee === 0 ? (locale === "vi" ? "MIỄN PHÍ" : "FREE") : `${deliveryFee.toLocaleString("vi-VN")} VND`}
                        </td>
                      </tr>

                      
                      <tr>
                        <td className="py-3 pr-3">
                          <span className="font-semibold text-[#1d1b19] block">
                            {locale === "vi" ? "Viết chữ lên bánh thủ công" : "Artisan Board Calligraphy Script"}
                          </span>
                          <span className="text-[11px] text-[#71594D] block">
                            {locale === "vi" ? "Viết tay bằng sô-cô-la trắng" : "White chocolate piped by hand"}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-center text-[#544243] font-mono">1</td>
                        <td className="py-3 pl-3 text-right text-xs font-bold text-[#2d6a4f] whitespace-nowrap">
                          {locale === "vi" ? "MIỄN PHÍ" : "COMPLIMENTARY"}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                
                <div className="p-3 rounded-xl bg-[#f3ede9] flex items-center justify-between border border-[#7a3e2d]/15">
                  <span className="text-xs font-bold text-[#4C0816]">
                    {locale === "vi" ? "Tổng cộng đơn bánh:" : "Subtotal Culinary Confection:"}
                  </span>
                  <span className="text-sm font-bold text-[#4C0816] whitespace-nowrap font-mono">
                    {gd16PreviewTotal.toLocaleString("vi-VN")} VND
                  </span>
                </div>

                
                <div className="rounded-2xl p-4 sm:p-5 bg-[#4C0816] text-[#FFF8F4] flex flex-col gap-2 shadow-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] tracking-wider uppercase text-[#dac1c1] font-semibold">
                      {locale === "vi" ? "Tổng cần thanh toán" : "Total Amount Due"}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-white/15 text-white font-mono">
                      VIETNAM DONG (VND)
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-headline text-3xl sm:text-4xl text-white font-bold tracking-tight">
                      {gd16PreviewTotal.toLocaleString("vi-VN")}{" "}
                      <span className="text-sm font-normal">VND</span>
                    </span>
                  </div>
                  <div className="pt-2 border-t border-white/20 flex flex-col gap-1 text-[#dac1c1] text-xs">
                    <div className="flex justify-between">
                      <span>{locale === "vi" ? "Tiền bánh:" : "Atelier Culinary Bake:"}</span>
                      <span className="font-mono text-white">
                        {canvasBakeryTotal.toLocaleString("vi-VN")} VND
                      </span>
                    </div>
                    <div className="flex justify-between text-[#D8F3DC]">
                      <span>{locale === "vi" ? "Thuế GTGT 10% (Đã gồm):" : "10% Confectionery VAT (Included):"}</span>
                      <span className="font-mono">
                        {locale === "vi"
                          ? `(Đã gồm: ${gd16PreviewVat.toLocaleString("vi-VN")} VND)`
                          : `(Included: ${gd16PreviewVat.toLocaleString("vi-VN")} VND)`}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>{locale === "vi" ? "Phí giao hàng:" : "Atelier Metro Dispatch:"}</span>
                      <span className="font-mono text-white">
                        {deliveryFee === 0 ? "0 VND" : `${deliveryFee.toLocaleString("vi-VN")} VND`}
                      </span>
                    </div>
                  </div>
                </div>

                
                <div className="flex flex-col gap-3 pt-1">
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      onClick={handleAddToCart}
                      className={`inline-flex items-center justify-center gap-2 sm:w-auto px-5 h-12 rounded-full border-2 text-xs sm:text-sm font-headline font-bold transition-all cursor-pointer shrink-0 ${
                        isAddedToCart
                          ? "bg-[#2D6A4F] border-[#2D6A4F] text-white shadow-md"
                          : "bg-white border-[#4C0816] text-[#4C0816] hover:bg-[#F3EDE9]"
                      }`}
                    >
                      <Icon name={isAddedToCart ? "check_circle" : "add_shopping_cart"} className="text-[18px]" />
                      <span>
                        {isAddedToCart
                          ? locale === "vi"
                            ? "Đã thêm vào giỏ!"
                            : "Added to Cart!"
                          : locale === "vi"
                          ? "Thêm vào giỏ hàng"
                          : "Add to Cart"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={handleProceedToCheckout}
                      className="inline-flex items-center justify-center gap-2 flex-1 h-12 px-6 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs sm:text-sm font-headline font-bold shadow-md hover:shadow-lg active:translate-y-0.5 transition-all cursor-pointer"
                    >
                      <span>
                        {locale === "vi"
                          ? `Tiếp tục giao hàng & thanh toán (${gd16PreviewTotal.toLocaleString("vi-VN")} VND)`
                          : `Proceed to Delivery & Payment (${gd16PreviewTotal.toLocaleString("vi-VN")} VND)`}
                      </span>
                      <Icon name="arrow_forward" className="text-[18px]" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#71594D] px-1">
                    <Link
                      href="/menu"
                      className="inline-flex items-center gap-1 font-semibold text-[#7A3E2D] hover:text-[#4C0816] hover:underline"
                    >
                      <Icon name="storefront" className="text-[15px]" />
                      <span>{locale === "vi" ? "Xem thêm bánh ở Menu" : "Browse more cakes in Menu"}</span>
                    </Link>
                    <Link
                      href="/cart"
                      className="inline-flex items-center gap-1 font-semibold text-[#4C0816] hover:underline"
                    >
                      <Icon name="shopping_bag" className="text-[15px]" />
                      <span>{locale === "vi" ? "Xem giỏ hàng" : "View Cart"}</span>
                    </Link>
                  </div>
                </div>
              </div>
            </section>
          </div>

          <CakeRecommendation
            recommendations={studioRecommendations}
            loading={recLoading}
            error={recError}
            activeReason={recReason}
            onOrderCake={handleAddRecommendedMenuCake}
            title={
              locale === "vi"
                ? "Gợi ý Top 5 bánh tương đồng từ Menu"
                : "Top 5 Visually Similar Cakes from Menu"
            }
            subtitle={
              locale === "vi"
                ? `Dựa trên hình ảnh thiết kế "${chosenConcept.title}" của bạn`
                : `Matched via CLIP visual similarity to "${chosenConcept.title}"`
            }
          />
        </div>
      </main>
    );
  }

  if (stage === "DELIVERY_ORDER_CONFIRM") {
    return (
      <main className="w-full pt-6 pb-20 bg-[#FFF8F4] min-h-[calc(100vh-5rem)]">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-6">
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#7a3e2d]/15 pb-3">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#71594D] overflow-x-auto whitespace-nowrap">
              <Link href="/home" className="hover:text-[#4C0816] transition-colors">
                {t.header.navHome}
              </Link>
              <span>/</span>
              <button
                type="button"
                onClick={() => setStage("CHOOSE_CONCEPT")}
                className="hover:text-[#4C0816] transition-colors cursor-pointer"
              >
                {t.studio.breadcrumbStudio}
              </button>
              <span>/</span>
              <button
                type="button"
                onClick={() => setStage("SIZE_CHECK_PRICING")}
                className="hover:text-[#4C0816] transition-colors cursor-pointer"
              >
                {locale === "vi" ? "Kiểm tra kích thước & Giá" : "Size Check & Price Breakdown"}
              </button>
              <span>/</span>
              <span className="text-[#4C0816] font-bold">{t.checkout.pageTitle}</span>
            </nav>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-xs font-semibold whitespace-nowrap self-start md:self-auto shadow-xs">
              <Icon name="verified_user" className="text-[16px]" />
              <span>
                {locale === "vi"
                  ? "Thanh toán bảo mật • Khách vãng lai & Thành viên"
                  : "Encrypted 256-Bit SSL Checkout • Guest & Member Friendly"}
              </span>
            </div>
          </div>

          
          <div className="w-full bg-[#f8f2ee] border border-[#ecd8ce] rounded-2xl shadow-xs px-4 sm:px-10 py-5">
            <div className="relative w-full max-w-[1200px] mx-auto">
              <div className="absolute top-5 left-[5%] right-[5%] h-[2.5px] -translate-y-1/2 z-0 pointer-events-none">
                <div className="absolute left-0 top-0 h-full w-full bg-[#4C0816]" />
              </div>
              <div className="relative z-10 grid grid-cols-5 text-center">
                
                <div className="flex flex-col items-center">
                  <div className="w-10 h-10 rounded-full bg-[#4C0816] text-white flex items-center justify-center shadow-sm ring-4 ring-[#f8f2ee]">
                    <Icon name="check" className="text-[19px] font-bold" />
                  </div>
                  <span className="text-xs sm:text-[13px] text-[#280006] font-semibold mt-2.5 whitespace-nowrap">
                    {t.studio.step1Label}
                  </span>
                </div>
                
                <div className="flex flex-col items-center">
                  <div className="w-10 h-10 rounded-full bg-[#4C0816] text-white flex items-center justify-center shadow-sm ring-4 ring-[#f8f2ee]">
                    <Icon name="check" className="text-[19px] font-bold" />
                  </div>
                  <span className="text-xs sm:text-[13px] text-[#280006] font-semibold mt-2.5 whitespace-nowrap">
                    {t.studio.step2Label}
                  </span>
                </div>
                
                <div className="flex flex-col items-center">
                  <div className="w-10 h-10 rounded-full bg-[#4C0816] text-white flex items-center justify-center shadow-sm ring-4 ring-[#f8f2ee]">
                    <Icon name="check" className="text-[19px] font-bold" />
                  </div>
                  <span className="text-xs sm:text-[13px] text-[#280006] font-semibold mt-2.5 whitespace-nowrap">
                    {t.studio.step3Label}
                  </span>
                </div>
                
                <div className="flex flex-col items-center">
                  <div className="w-10 h-10 rounded-full bg-[#4C0816] text-white flex items-center justify-center shadow-sm ring-4 ring-[#f8f2ee]">
                    <Icon name="check" className="text-[19px] font-bold" />
                  </div>
                  <span className="text-xs sm:text-[13px] text-[#280006] font-semibold mt-2.5 whitespace-nowrap">
                    {locale === "vi" ? "4. Kích thước & Giá" : "4. Size & Pricing"}
                  </span>
                </div>
                
                <div className="flex flex-col items-center">
                  <div className="w-10 h-10 rounded-full bg-[#fde8e1] border-[1.5px] border-[#4C0816] text-[#4C0816] flex items-center justify-center shadow-sm ring-4 ring-[#f8f2ee]">
                    <Icon name="verified" className="text-[20px]" />
                  </div>
                  <span className="text-xs sm:text-[13px] text-[#4C0816] font-bold mt-2.5 whitespace-nowrap">
                    {locale === "vi" ? "5. Xác nhận đơn hàng" : "5. Order Verification"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          
          <div className="w-full bg-[#ffeed9] border border-[#f5c79e] rounded-2xl p-3.5 sm:p-4 flex items-center gap-3 shadow-xs">
            <div className="w-8 h-8 rounded-full bg-[#8f4900]/10 flex items-center justify-center shrink-0 text-[#8f4900]">
              <Icon name="oven_gen" className="text-[20px]" />
            </div>
            <p className="text-xs sm:text-sm text-[#523300] leading-snug">
              <strong className="font-semibold text-[#8f4900]">
                {locale === "vi" ? "Lưu ý làm bánh tươi mỗi ngày:" : "Fresh Daily Bake Note:"}
              </strong>{" "}
              {locale === "vi"
                ? "Bếp bánh tại 439 Phan Châu Trinh, Đà Nẵng đang hoạt động bình thường. Đơn giao trong ngày nhận trước 11:00 sáng."
                : "Kitchen ovens operating normally for Da Nang deliveries from 439 Phan Chau Trinh. Same-day orders cut off at 11:00 AM."}
            </p>
          </div>

          
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            <div className="lg:col-span-7 flex flex-col gap-6">
              <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm border border-[#7a3e2d]/20 flex flex-col gap-5">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#f3ede9]">
                  <div>
                    <span className="text-[11px] uppercase tracking-wider text-[#71594D] font-bold">
                      {locale === "vi" ? "Bước 1 / 2" : "Step 1 of 2"}
                    </span>
                    <h2 className="font-headline text-xl text-[#4C0816] font-bold mt-0.5">
                      {locale === "vi" ? "1. Hình thức nhận bánh & Người nhận" : "1. Fulfillment Method & Recipient"}
                    </h2>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-[#f3ede9] flex items-center justify-center text-[#4C0816] shrink-0">
                    <Icon name="local_shipping" className="text-[22px]" />
                  </div>
                </div>

                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  
                  <label
                    onClick={() => setFulfillmentType("delivery")}
                    className={`relative flex flex-col justify-between p-4 rounded-2xl cursor-pointer shadow-xs transition-all border-2 ${
                      fulfillmentType === "delivery"
                        ? "border-[#4C0816] bg-[#FFF8F4]"
                        : "border-[#7A3E2D]/30 bg-white hover:bg-[#FFF8F4]"
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div className="w-11 h-11 rounded-xl bg-[#4C0816]/10 flex items-center justify-center shrink-0">
                          <Icon name="local_shipping" className="text-[#4C0816] text-[24px]" />
                        </div>
                        <div
                          className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                            fulfillmentType === "delivery"
                              ? "bg-[#4C0816] text-white"
                              : "border border-[#dac1c1] bg-[#f3ede9]"
                          }`}
                        >
                          {fulfillmentType === "delivery" && <Icon name="check" className="text-[14px]" />}
                        </div>
                      </div>
                      <h3 className="font-headline text-base text-[#4C0816] font-bold mb-1">
                        {t.checkout.deliveryOption}
                      </h3>
                      <p className="text-xs text-[#544243] leading-tight mb-3">
                        {locale === "vi"
                          ? "Giao bánh tươi tận nhà • Miễn phí trong 2 km"
                          : "Fresh delivery to your door • Free within 2 km"}
                      </p>
                    </div>
                    <div className="pt-2 flex items-center justify-between border-t border-[#dac1c1]/40">
                      <span className="px-2.5 py-1 rounded-full bg-[#4C0816] text-white text-[11px] font-semibold whitespace-nowrap shadow-xs">
                        +25,000 VND (4.5 km)
                      </span>
                      <span className="text-[11px] text-[#71594D] font-medium whitespace-nowrap">
                        {locale === "vi" ? "Giao giữ lạnh" : "Van Dispatch"}
                      </span>
                    </div>
                  </label>

                  
                  <label
                    onClick={() => setFulfillmentType("pickup")}
                    className={`relative flex flex-col justify-between p-4 rounded-2xl cursor-pointer shadow-xs transition-all border-2 ${
                      fulfillmentType === "pickup"
                        ? "border-[#4C0816] bg-[#FFF8F4]"
                        : "border-[#7A3E2D]/30 bg-white hover:bg-[#FFF8F4]"
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div className="w-11 h-11 rounded-xl bg-[#f3ede9] flex items-center justify-center shrink-0">
                          <Icon name="storefront" className="text-[#7A3E2D] text-[24px]" />
                        </div>
                        <div
                          className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                            fulfillmentType === "pickup"
                              ? "bg-[#4C0816] text-white"
                              : "border border-[#dac1c1] bg-[#f3ede9]"
                          }`}
                        >
                          {fulfillmentType === "pickup" && <Icon name="check" className="text-[14px]" />}
                        </div>
                      </div>
                      <h3 className="font-headline text-base text-[#1D1B19] font-bold mb-1">
                        {t.checkout.pickupOption}
                      </h3>
                      <p className="text-xs text-[#544243] leading-tight mb-3">
                        {locale === "vi"
                          ? "Nhận tại 439 Phan Châu Trinh • Miễn phí (0đ)"
                          : "Collect at 439 Phan Chau Trinh • Free (0 VND)"}
                      </p>
                    </div>
                    <div className="pt-2 flex items-center justify-between border-t border-[#dac1c1]/40">
                      <span className="px-2.5 py-1 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-[11px] font-bold whitespace-nowrap">
                        {locale === "vi" ? "Nhận miễn phí" : "Free Pickup"}
                      </span>
                      <span className="text-[11px] text-[#71594D] font-medium whitespace-nowrap">
                        {locale === "vi" ? "Tiệm Hải Châu" : "Hai Chau Atelier"}
                      </span>
                    </div>
                  </label>
                </div>

                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col">
                    <label className="text-xs font-semibold text-[#1d1b19] mb-1.5 flex items-center justify-between">
                      <span>{t.profile.fullNameLabel} <span className="text-[#ba1a1a]">*</span></span>
                      <span className="text-[#71594D] font-normal text-[11px]">
                        {locale === "vi" ? "Để xác nhận đơn" : "For verification"}
                      </span>
                    </label>
                    <input
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF8F4] text-xs sm:text-sm text-[#1d1b19] border-[1.5px] border-[#7A3E2D]/40 focus:outline-none focus:border-[#4C0816]"
                      placeholder={locale === "vi" ? "Họ và tên người nhận" : "Recipient's full name"}
                      type="text"
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                    />
                  </div>
                  <div className="flex flex-col">
                    <label className="text-xs font-semibold text-[#1d1b19] mb-1.5 flex items-center justify-between">
                      <span>{t.profile.phoneLabel} <span className="text-[#ba1a1a]">*</span></span>
                      <span className="text-[#71594D] font-normal text-[11px]">
                        {locale === "vi" ? "10 chữ số" : "10-digit format"}
                      </span>
                    </label>
                    <input
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF8F4] text-xs sm:text-sm text-[#1d1b19] border-[1.5px] border-[#7A3E2D]/40 focus:outline-none focus:border-[#4C0816]"
                      placeholder="090X XXX XXX"
                      type="tel"
                      value={recipientPhone}
                      onChange={(e) => setRecipientPhone(e.target.value)}
                    />
                  </div>
                </div>

                
                <div className="flex flex-col">
                  <label className="text-xs font-semibold text-[#1d1b19] mb-1.5 flex items-center justify-between">
                    <span>{t.auth.emailLabel} <span className="text-[#ba1a1a]">*</span></span>
                    <span className="text-[#71594D] font-normal text-[11px]">
                      {locale === "vi" ? "Để gửi hóa đơn" : "For order receipt"}
                    </span>
                  </label>
                  <div className="relative flex items-center">
                    <Icon name="mail" className="text-[18px] text-[#71594D] absolute left-3 pointer-events-none" />
                    <input
                      className="w-full pl-11 pr-3.5 py-2.5 rounded-xl bg-[#FFF8F4] text-xs sm:text-sm text-[#1d1b19] border-[1.5px] border-[#7A3E2D]/40 focus:outline-none focus:border-[#4C0816]"
                      placeholder="your.name@domain.com"
                      type="email"
                      value={recipientEmail}
                      onChange={(e) => setRecipientEmail(e.target.value)}
                    />
                  </div>
                  <span className="text-[11px] text-[#544243] mt-1.5">
                    {locale === "vi"
                      ? "Hóa đơn và cập nhật tiến độ làm bánh sẽ được gửi tự động qua email này."
                      : "Automated invoice receipt and baking updates will be sent to this email."}
                  </span>
                </div>

                
                {fulfillmentType === "delivery" ? (
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col">
                      <label className="text-xs font-semibold text-[#1d1b19] mb-1.5 flex items-center justify-between">
                        <span>
                          {locale === "vi" ? "Địa chỉ giao bánh tại Đà Nẵng" : "Delivery Street Address in Da Nang"}{" "}
                          <span className="text-[#ba1a1a]">*</span>
                        </span>
                        <span className="text-[#2D6A4F] font-medium text-[11px] flex items-center gap-1">
                          <Icon name="check_circle" className="text-[14px]" />{" "}
                          {locale === "vi" ? "Khu vực hỗ trợ" : "Verified Zone"}
                        </span>
                      </label>
                      <div className="relative flex items-center">
                        <Icon name="pin_drop" className="text-[20px] text-[#71594D] absolute left-3 pointer-events-none" />
                        <input
                          className="w-full pl-11 pr-3.5 py-2.5 rounded-xl bg-[#FFF8F4] text-xs sm:text-sm text-[#1d1b19] border-[1.5px] border-[#7A3E2D]/40 focus:outline-none focus:border-[#4C0816]"
                          placeholder={locale === "vi" ? "Số nhà và tên đường cụ thể" : "Specific house number and street name"}
                          type="text"
                          value={deliveryStreet}
                          onChange={(e) => setDeliveryStreet(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="flex flex-col">
                      <label className="text-xs font-semibold text-[#1d1b19] mb-1.5">
                        {locale === "vi" ? "Quận / Thành phố" : "District / City"} <span className="text-[#ba1a1a]">*</span>
                      </label>
                      <div className="relative">
                        <select
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF8F4] text-xs sm:text-sm text-[#1d1b19] border-[1.5px] border-[#7A3E2D]/40 focus:outline-none focus:border-[#4C0816] appearance-none pr-10 cursor-pointer"
                          value={deliveryDistrict}
                          onChange={(e) => setDeliveryDistrict(e.target.value)}
                        >
                          <option value="Hai Chau District, Da Nang City">{locale === "vi" ? "Quận Hải Châu, TP. Đà Nẵng" : "Hai Chau District, Da Nang City"}</option>
                          <option value="Thanh Khe District, Da Nang City">{locale === "vi" ? "Quận Thanh Khê, TP. Đà Nẵng" : "Thanh Khe District, Da Nang City"}</option>
                          <option value="Son Tra District, Da Nang City">{locale === "vi" ? "Quận Sơn Trà, TP. Đà Nẵng" : "Son Tra District, Da Nang City"}</option>
                          <option value="Ngu Hanh Son District, Da Nang City">{locale === "vi" ? "Quận Ngũ Hành Sơn, TP. Đà Nẵng" : "Ngu Hanh Son District, Da Nang City"}</option>
                          <option value="Cam Le District, Da Nang City">{locale === "vi" ? "Quận Cẩm Lệ, TP. Đà Nẵng" : "Cam Le District, Da Nang City"}</option>
                          <option value="Lien Chieu District, Da Nang City">{locale === "vi" ? "Quận Liên Chiểu, TP. Đà Nẵng" : "Lien Chieu District, Da Nang City"}</option>
                        </select>
                        <Icon name="expand_more" className="text-[20px] text-[#71594D] absolute right-3 top-2.5 pointer-events-none" />
                      </div>
                    </div>

                    
                    <div className="rounded-2xl p-4 bg-[#f3ede9] border border-[#dac1c1]/40 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-full bg-[#fddccc] text-[#4C0816] flex items-center justify-center shrink-0 mt-0.5">
                          <Icon name="route" className="text-[18px]" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs sm:text-sm font-bold text-[#4C0816]">
                              {locale === "vi"
                                ? "Khoảng cách: 4.5 km từ tiệm (439 Phan Châu Trinh) • Phí giao: +25,000 VND"
                                : "Distance: 4.5 km from bakery (439 Phan Chau Trinh) • Fee: +25,000 VND"}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-[#fddccc] text-[#785f53] text-[10px] font-bold whitespace-nowrap">
                              {locale === "vi" ? "Chi nhánh Hải Châu" : "Hai Chau Hub"}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#544243] leading-relaxed mt-1">
                            {locale === "vi"
                              ? "Chính sách giao: <= 2 km MIỄN PHÍ (0đ) • Trên 2 km: +10,000 VND / km"
                              : "Distance Policy: <= 2 km FREE (0 VND) • Over 2 km: +10,000 VND / km"}
                            <br />
                            <span className="text-[#1d1b19] font-medium">
                              {locale === "vi"
                                ? "(2 km đầu miễn phí + 2.5 km x 10,000 VND = 25,000 VND)"
                                : "(First 2 km Free + 2.5 km x 10,000 VND = 25,000 VND)"}
                            </span>
                          </p>
                        </div>
                      </div>
                      <div className="shrink-0 text-right sm:border-l sm:pl-4 sm:border-[#dac1c1]/50">
                        <span className="text-[10px] text-[#71594D] uppercase font-semibold block">
                          {locale === "vi" ? "Phí tính toán" : "Calculated Fee"}
                        </span>
                        <span className="text-sm font-bold text-[#4C0816] font-mono">+25,000 VND</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  
                  <div className="rounded-2xl p-4 bg-[#f3ede9] border border-[#dac1c1]/40 shadow-xs">
                    <div className="flex items-start gap-3">
                      <Icon name="storefront" className="text-[22px] text-[#4C0816] shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-headline text-sm font-bold text-[#4C0816] mb-1">
                          {locale === "vi"
                            ? "Nhận bánh trực tiếp tại tiệm Đà Nẵng"
                            : "Pick up directly at our Da Nang Atelier"}
                        </h4>
                        <p className="text-xs text-[#544243] mb-2 leading-relaxed">
                          {locale === "vi"
                            ? "439 Phan Châu Trinh, Quận Hải Châu, TP. Đà Nẵng (Gần vòng xoay cầu Nguyễn Văn Trỗi)"
                            : "439 Phan Chau Trinh, Hai Chau District, Da Nang City (Near Nguyen Van Troi Bridge roundabout)"}
                        </p>
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg bg-[#D8F3DC] text-[#2D6A4F]">
                          <Icon name="schedule" className="text-[14px]" />
                          {locale === "vi"
                            ? "Bánh được bảo quản mát sẵn sàng trước giờ hẹn 30 phút"
                            : "Ready in safe refrigeration chiller 30 mins prior to selected time slot"}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col">
                    <label className="text-xs font-semibold text-[#1d1b19] mb-1.5 flex items-center justify-between">
                      <span>{t.checkout.deliveryDateLabel} <span className="text-[#ba1a1a]">*</span></span>
                      <span className="text-[#71594D] font-normal text-[11px]">
                        {locale === "vi" ? "Mẻ bánh tươi mỗi sáng" : "Fresh Morning Batch"}
                      </span>
                    </label>
                    <div className="relative flex items-center">
                      <Icon name="calendar_today" className="text-[18px] text-[#71594D] absolute left-3 pointer-events-none" />
                      <input
                        className="w-full pl-11 pr-3.5 py-2.5 rounded-xl bg-[#FFF8F4] text-xs sm:text-sm text-[#1d1b19] border border-[#dac1c1]/60 focus:outline-none"
                        type="text"
                        value={deliveryDate}
                        onChange={(e) => setDeliveryDate(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="flex flex-col">
                    <label className="text-xs font-semibold text-[#1d1b19] mb-1.5 flex items-center justify-between">
                      <span>{t.checkout.deliverySlotLabel} <span className="text-[#ba1a1a]">*</span></span>
                      <span className="text-[#71594D] font-normal text-[11px]">
                        {locale === "vi" ? "Giao giữ lạnh an toàn" : "Cold-chain guarantee"}
                      </span>
                    </label>
                    <div className="relative">
                      {(() => {
                        const nowParts = new Intl.DateTimeFormat("en-CA", {
                          timeZone: "Asia/Ho_Chi_Minh",
                          year: "numeric",
                          month: "2-digit",
                          day: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                          hour12: false,
                        }).formatToParts(new Date());
                        const mp: Record<string, string> = {};
                        for (const p of nowParts) if (p.type !== "literal") mp[p.type] = p.value;
                        const todayIso = `${mp.year}-${mp.month}-${mp.day}`;
                        const todayDmy = `${mp.day}/${mp.month}/${mp.year}`;
                        const todayDot = `${mp.day}.${mp.month}.${mp.year}`;
                        const curMins = Number(mp.hour === "24" ? 0 : mp.hour || 0) * 60 + Number(mp.minute || 0);
                        const dLow = (deliveryDate || "").toLowerCase();
                        const isStudioToday =
                          dLow.includes("today") ||
                          deliveryDate.includes(todayIso) ||
                          deliveryDate.includes(todayDmy) ||
                          deliveryDate.includes(todayDot);
                        const slotOpts = [
                          { label: "09:00 - 10:30 (Morning Batch)", labelVi: "09:00 - 10:30 (Buổi sáng)", mins: 9 * 60 },
                          { label: "10:30 - 12:00 (Lunch Celebrations)", labelVi: "10:30 - 12:00 (Buổi trưa)", mins: 10 * 60 + 30 },
                          { label: "14:00 - 15:00 (Afternoon Celebration)", labelVi: "14:00 - 15:00 (Buổi chiều)", mins: 14 * 60 },
                          { label: "16:00 - 17:30 (Tea & Gathering)", labelVi: "16:00 - 17:30 (Chiều trà)", mins: 16 * 60 },
                          { label: "18:00 - 19:30 (Evening Dinner)", labelVi: "18:00 - 19:30 (Buổi tối)", mins: 18 * 60 },
                        ];
                        return (
                          <select
                            className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF8F4] text-xs sm:text-sm text-[#1d1b19] border border-[#dac1c1]/60 focus:outline-none appearance-none pr-10 cursor-pointer"
                            value={deliveryTimeSlot}
                            onChange={(e) => setDeliveryTimeSlot(e.target.value)}
                          >
                            {slotOpts.map((opt) => {
                              const isPast = isStudioToday && opt.mins < curMins;
                              const text = locale === "vi" ? opt.labelVi : opt.label;
                              return (
                                <option key={opt.label} value={opt.label} disabled={isPast}>
                                  {text}{isPast ? (locale === "vi" ? " (Đã qua)" : " (Passed)") : ""}
                                </option>
                              );
                            })}
                          </select>
                        );
                      })()}
                      <Icon name="schedule" className="text-[20px] text-[#71594D] absolute right-3 top-2.5 pointer-events-none" />
                    </div>
                  </div>
                </div>

                
                <div className="flex flex-col">
                  <label className="text-xs font-semibold text-[#1d1b19] mb-1.5">
                    {locale === "vi" ? "Ghi chú giao hàng (Tuỳ chọn)" : "Special Delivery Notes (Optional)"}
                  </label>
                  <textarea
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF8F4] text-xs sm:text-sm text-[#1d1b19] border border-[#dac1c1]/60 focus:outline-none"
                    placeholder={
                      locale === "vi"
                        ? "Ghi chú cổng vào, người nhận hộ hoặc lời nhắn bất ngờ..."
                        : "Gate codes, delivery recipient instructions, or surprise notes..."
                    }
                    rows={2}
                    value={deliveryNotes}
                    onChange={(e) => setDeliveryNotes(e.target.value)}
                  />
                </div>

                
                <div className="space-y-2 pt-1">
                  <label className="flex items-start gap-3 p-3 rounded-2xl bg-[#FFF8F4] border border-[#dac1c1]/30 cursor-pointer select-none">
                    <input
                      checked={isPackagingChecked}
                      onChange={(e) => setIsPackagingChecked(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded text-[#4c0816] accent-[#4c0816] cursor-pointer"
                      type="checkbox"
                    />
                    <div className="text-xs text-[#1d1b19] leading-relaxed">
                      <span className="font-semibold text-[#4C0816]">
                        {locale === "vi" ? "Hộp quà tặng kèm miễn phí:" : "Complimentary Presentation Packaging:"}
                      </span>{" "}
                      {locale === "vi"
                        ? "Bao gồm hộp mica trong suốt kèm ruy băng lụa, nến diêm và dao cắt bánh."
                        : "Includes luxury transparent keepsake box with silk ribbon, matchbox, and cake knife."}
                    </div>
                  </label>

                  <label className="flex items-start gap-3 p-3 rounded-2xl bg-[#FFF8F4] border border-[#dac1c1]/30 cursor-pointer select-none">
                    <input
                      checked={isEmailUpdatesChecked}
                      onChange={(e) => setIsEmailUpdatesChecked(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded text-[#4c0816] accent-[#4c0816] cursor-pointer"
                      type="checkbox"
                    />
                    <div className="text-xs text-[#1d1b19] leading-relaxed">
                      <span className="font-semibold text-[#4C0816]">
                        {locale === "vi" ? "Nhận hóa đơn & cập nhật qua Email:" : "Email Order Invoice & Baking Updates:"}
                      </span>{" "}
                      {locale === "vi"
                        ? "Nhận thông báo từng bước làm bánh và hóa đơn qua email."
                        : "Receive real-time baking stage updates and tax receipt directly via email."}
                    </div>
                  </label>
                </div>

                
              </div>
            </div>

            
            <div className="lg:col-span-5 flex flex-col gap-6 lg:sticky lg:top-24">
              <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-md border border-[#7a3e2d]/20 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3 pb-2 border-b border-[#f3ede9]">
                  <div>
                    <span className="text-[11px] uppercase tracking-wider text-[#71594D] font-bold">
                      {locale === "vi" ? "Bước 2 / 2" : "Step 2 of 2"}
                    </span>
                    <h2 className="font-headline text-xl text-[#4C0816] font-bold mt-0.5">
                      {locale === "vi" ? "2. Kiểm tra đơn & Thanh toán" : "2. Order Review & Ledger"}
                    </h2>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[#fddccc] text-[#785f53] text-xs font-bold whitespace-nowrap">
                    ID: #CC-2609-881
                  </span>
                </div>

                
                <div className="p-3.5 rounded-2xl bg-[#FFF8F4] border border-[#dac1c1]/30 flex gap-3.5 items-start">
                  <div className="relative w-20 h-20 rounded-xl overflow-hidden shrink-0 shadow-xs bg-[#f3ede9]">
                    <img
                      className="w-full h-full object-cover"
                      alt={chosenConcept.title}
                      src={chosenConcept.imgUrl}
                    />
                    <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-[#4C0816]/90 text-white text-[10px] font-bold">
                      {selectedSizeCm}cm
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="font-headline text-sm font-bold text-[#4C0816] truncate leading-tight">
                      {chosenConcept.title}
                    </h4>
                    <p className="text-xs text-[#544243] leading-snug mt-1">
                      {locale === "vi" ? COLOR_VI[selectedColor.name] ?? selectedColor.name : selectedColor.name} •{" "}
                      {locale === "vi" ? `${selectedTiers} tầng` : `${selectedTiers} Tier`} ({getServingsText(currentSizeObj.servings, locale)})
                      <br />
                      {locale === "vi" ? SPONGE_VI[selectedSponge.id]?.name ?? selectedSponge.name : selectedSponge.name}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {hasDrawings && (
                        <span className="px-2 py-0.5 rounded-md bg-[#f3ede9] text-[10px] text-[#71594D] font-medium">
                          {locale === "vi" ? "Hình vẽ riêng" : "Custom Drawing"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                
                <div className="p-3.5 rounded-2xl bg-[#f9f2ee] border border-[#dac1c1]/40 flex flex-col gap-1.5">
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Icon name="confirmation_number" className="text-[18px] text-[#71594D] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        className="w-full pl-9 pr-2 py-1.5 rounded-xl bg-white text-xs font-bold text-[#4C0816] uppercase tracking-wider focus:outline-none border border-[#dac1c1]/40"
                        readOnly
                        type="text"
                        value={voucherCode}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsVoucherApplied(!isVoucherApplied)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shadow-xs cursor-pointer transition-colors ${
                        isVoucherApplied
                          ? "bg-[#D8F3DC] text-[#2D6A4F]"
                          : "bg-[#4C0816] text-white"
                      }`}
                    >
                      {isVoucherApplied
                        ? locale === "vi"
                          ? "Đã áp dụng (-10%)"
                          : "Applied (10% OFF)"
                        : t.cart.applyVoucherBtn}
                    </button>
                  </div>
                  {isVoucherApplied && (
                    <p className="text-xs text-[#2D6A4F] font-medium flex items-center gap-1 mt-0.5">
                      <Icon name="check_circle" className="text-[14px]" />
                      {locale === "vi"
                        ? `Đã áp dụng mã 'BANHNGOT10': Giảm 10% giá bánh (-${voucherDiscount.toLocaleString("vi-VN")} VND).`
                        : `Code 'BANHNGOT10' applied: 10% off cake value (-${voucherDiscount.toLocaleString("vi-VN")} VND).`}
                    </p>
                  )}
                </div>

                
                <div className="space-y-2 py-2 text-xs text-[#1d1b19] border-t border-b border-[#f3ede9]">
                  <div className="flex items-center justify-between text-[#544243]">
                    <span>
                      {locale === "vi"
                        ? `Bánh kem size ${selectedSizeCm}cm`
                        : `Size ${selectedSizeCm}cm Vanilla Chiffon Cake`}
                    </span>
                    <span className="font-semibold text-[#1d1b19] font-mono">
                      {effectiveCakeBase.toLocaleString("vi-VN")} VND
                    </span>
                  </div>

                  {attachedItemsList.map((item) => {
                    const itemName = locale === "vi" ? ACCESSORY_VI[item.id]?.name ?? item.name : item.name;
                    const rName = locale === "vi" ? COLOR_VI[ribbonColorName] ?? ribbonColorName : ribbonColorName;
                    return (
                      <div key={item.id} className="flex items-center justify-between text-[#544243]">
                        <span>{item.id === "acc-silk-bow" ? `${itemName} (${rName})` : itemName}</span>
                        <span className="font-semibold text-[#1d1b19] font-mono">
                          +{item.price.toLocaleString("vi-VN")} VND
                        </span>
                      </div>
                    );
                  })}

                  <div className="flex items-center justify-between pt-1 text-[#1d1b19] font-semibold">
                    <span>{locale === "vi" ? "Tạm tính bánh & phụ kiện" : "Subtotal Cake & Accents"}</span>
                    <span className="font-mono">{canvasBakeryTotal.toLocaleString("vi-VN")} VND</span>
                  </div>

                  {isVoucherApplied && (
                    <div className="flex items-center justify-between text-[#2D6A4F] font-medium">
                      <span>{t.cart.discountLabel}</span>
                      <span className="font-bold font-mono">-{voucherDiscount.toLocaleString("vi-VN")} VND</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-[#544243]">
                    <span className="flex items-center gap-1">
                      {fulfillmentType === "delivery"
                        ? locale === "vi"
                          ? "Phí giao hàng tận nơi (4.5 km)"
                          : "Atelier Courier Delivery (4.5 km)"
                        : locale === "vi"
                        ? "Nhận bánh tại tiệm"
                        : "Self Pickup at Atelier"}
                    </span>
                    <span className={`font-semibold font-mono ${deliveryFee === 0 ? "text-[#2D6A4F]" : "text-[#1d1b19]"}`}>
                      {deliveryFee === 0
                        ? locale === "vi"
                          ? "0 VND (Miễn phí)"
                          : "0 VND (Free Pickup)"
                        : `+${deliveryFee.toLocaleString("vi-VN")} VND`}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#2D6A4F]">
                    <span className="font-semibold">
                      {locale === "vi" ? "Thuế GTGT 10% (Đã gồm):" : "10% Confectionery VAT (Included):"}
                    </span>
                    <span className="font-bold">
                      {locale === "vi"
                        ? `(Đã gồm: ${studioTaxAmount.toLocaleString("vi-VN")} VND)`
                        : `(Included: ${studioTaxAmount.toLocaleString("vi-VN")} VND)`}
                    </span>
                  </div>
                </div>

                
                <div className="p-4 rounded-2xl bg-[#4C0816] text-white shadow-md flex items-center justify-between">
                  <div>
                    <span className="text-[11px] uppercase tracking-wider text-[#ffdadb] opacity-90 block">
                      {t.cart.totalLabel}
                    </span>
                    <span className="text-[11px] text-white opacity-80">
                      {locale === "vi" ? "Đã gồm 10% VAT & bảo quản lạnh" : "Includes 10% VAT & Cold-chain courier"}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="font-headline text-2xl sm:text-3xl font-bold text-white tracking-tight font-mono">
                      {finalDue.toLocaleString("vi-VN")}
                    </span>
                    <span className="text-xs font-bold text-[#ffdadb] ml-1">VND</span>
                  </div>
                </div>

                
                <div className="space-y-3">
                  <span className="text-xs font-bold text-[#4C0816] block">{t.checkout.paymentHeading}</span>

                  
                  <label
                    onClick={() => setPaymentMethod("VIETQR")}
                    className={`p-3.5 rounded-2xl flex flex-col gap-2 cursor-pointer shadow-xs transition-all border-2 ${
                      paymentMethod === "VIETQR"
                        ? "border-[#4C0816] bg-[#FFF8F4]"
                        : "border-[#dac1c1]/40 bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${paymentMethod === "VIETQR" ? "bg-[#4C0816]" : "border border-[#dac1c1]"}`}>
                          {paymentMethod === "VIETQR" && <span className="w-2 h-2 rounded-full bg-white" />}
                        </div>
                        <span className="font-headline text-sm font-bold text-[#4C0816] flex items-center gap-1.5">
                          <Icon name="qr_code_2" className="text-[18px] text-[#4C0816]" />
                          {t.checkout.vietqrOption}
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-[10px] font-bold whitespace-nowrap">
                        {locale === "vi" ? "Xác nhận tức thì" : "Instant Webhook"}
                      </span>
                    </div>
                    <p className="text-xs text-[#544243] leading-relaxed pl-7">
                      {locale === "vi"
                        ? "Tạo mã VietQR tự động, không mất phí chuyển khoản và xác nhận ngay lập tức."
                        : "Generates dynamic VietQR code with zero transaction fees and instant automated verification."}
                    </p>
                    <div className="pl-7 flex items-center gap-1.5 flex-wrap pt-1">
                      {["Vietcombank", "MB Bank", "Techcombank", "MoMo", "Napas 247"].map((bank) => (
                        <span key={bank} className="px-2 py-0.5 rounded bg-[#f3ede9] text-[10px] font-semibold text-[#71594D]">
                          {bank}
                        </span>
                      ))}
                    </div>
                  </label>

                  
                  <label
                    onClick={() => setPaymentMethod("COD")}
                    className={`p-3.5 rounded-2xl flex flex-col gap-2 cursor-pointer shadow-xs transition-all border-2 ${
                      paymentMethod === "COD"
                        ? "border-[#4C0816] bg-[#FFF8F4]"
                        : "border-[#dac1c1]/40 bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${paymentMethod === "COD" ? "bg-[#4C0816]" : "border border-[#dac1c1]"}`}>
                          {paymentMethod === "COD" && <span className="w-2 h-2 rounded-full bg-white" />}
                        </div>
                        <span className="font-headline text-sm font-bold text-[#1D1B19] flex items-center gap-1.5">
                          <Icon name="payments" className="text-[18px] text-[#71594D]" />
                          {t.checkout.codOption}
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-[#fddccc] text-[#785f53] text-[10px] font-bold whitespace-nowrap">
                        {locale === "vi" ? "Trả khi nhận" : "Pay upon receipt"}
                      </span>
                    </div>
                    <p className="text-xs text-[#544243] leading-relaxed pl-7">
                      {locale === "vi"
                        ? "Thanh toán tiền mặt khi nhận bánh và kiểm tra bánh xong, hoặc thanh toán tại quầy."
                        : "Pay cash upon delivery after inspecting cake condition, or settle at atelier counter during pickup."}
                    </p>
                  </label>
                </div>

                
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      onClick={handleAddToCart}
                      className={`inline-flex items-center justify-center gap-2 sm:w-auto px-5 h-12 rounded-full border-2 text-xs sm:text-sm font-headline font-bold transition-all cursor-pointer shrink-0 ${
                        isAddedToCart
                          ? "bg-[#2D6A4F] border-[#2D6A4F] text-white shadow-md"
                          : "bg-white border-[#4C0816] text-[#4C0816] hover:bg-[#F3EDE9]"
                      }`}
                    >
                      <Icon name={isAddedToCart ? "check_circle" : "add_shopping_cart"} className="text-[18px]" />
                      <span>
                        {isAddedToCart
                          ? locale === "vi"
                            ? "Đã thêm vào giỏ!"
                            : "Added to Cart!"
                          : locale === "vi"
                          ? "Thêm vào giỏ hàng"
                          : "Add to Cart"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={handleProceedToCheckout}
                      className="flex-1 h-12 rounded-full bg-[#4C0816] hover:bg-[#38040f] text-white font-headline text-xs sm:text-sm font-bold shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center gap-2 group active:translate-y-0.5 cursor-pointer"
                    >
                      <span>
                        {locale === "vi"
                          ? `Xác nhận đặt bánh & Thanh toán (${finalDue.toLocaleString("vi-VN")} VND)`
                          : `Confirm Order & Pay (${finalDue.toLocaleString("vi-VN")} VND)`}
                      </span>
                      <Icon name="arrow_forward" className="text-[20px] group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#71594D] px-1">
                    <Link
                      href="/menu"
                      className="inline-flex items-center gap-1 font-semibold text-[#7A3E2D] hover:text-[#4C0816] hover:underline"
                    >
                      <Icon name="storefront" className="text-[15px]" />
                      <span>{locale === "vi" ? "Xem thêm bánh ở Menu" : "Browse more cakes in Menu"}</span>
                    </Link>
                    <Link
                      href="/cart"
                      className="inline-flex items-center gap-1 font-semibold text-[#4C0816] hover:underline"
                    >
                      <Icon name="shopping_bag" className="text-[15px]" />
                      <span>{locale === "vi" ? "Xem giỏ hàng" : "View Cart"}</span>
                    </Link>
                  </div>
                </div>

                
              </div>
            </div>
          </div>

          <CakeRecommendation
            recommendations={studioRecommendations}
            loading={recLoading}
            error={recError}
            activeReason={recReason}
            onOrderCake={handleAddRecommendedMenuCake}
            title={
              locale === "vi"
                ? "Gợi ý Top 5 bánh tương đồng từ Menu"
                : "Top 5 Visually Similar Cakes from Menu"
            }
            subtitle={
              locale === "vi"
                ? `Dựa trên hình ảnh thiết kế "${chosenConcept.title}" của bạn`
                : `Matched via CLIP visual similarity to "${chosenConcept.title}"`
            }
          />
        </div>
      </main>
    );
  }

  if (stage === "VIETQR_PAYMENT") {
    const displayCode = createdOrderCode || "#CC-2610-881";
    const cleanMemo = vietQrInfo?.clean_memo || displayCode.replace(/#/g, "").replace(/-/g, "");
    const qrDisplayUrl =
      vietQrInfo?.qr_data_url ||
      vietQrInfo?.sepay_qr_url ||
      `https://qr.sepay.vn/img?acc=0909322844&bank=VPBank&amount=${finalDue}&des=${cleanMemo}&template=qr_only`;

    return (
      <main className="w-full pt-6 pb-20 bg-[#FFF8F4] min-h-[calc(100vh-5rem)]">
        
        {toastNotification && (
          <div className="fixed bottom-6 right-6 max-w-sm bg-[#4C0816] text-[#FFF8F4] p-4 rounded-2xl shadow-2xl z-50 animate-in fade-in slide-in-from-bottom-3 duration-300 flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-[#fddccc] text-[#4C0816] flex items-center justify-center shrink-0">
              <Icon name="check" className="text-[18px]" />
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-bold">{toastNotification.title}</span>
              <span className="text-[11px] text-[#EDCDBE] mt-0.5">{toastNotification.detail}</span>
            </div>
          </div>
        )}

        
        <section className="w-full bg-[#F9F2EE] py-3.5 border-b border-[#7A3E2D]/10 px-4 sm:px-6 lg:px-12 mb-6">
          <div className="max-w-5xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center flex-wrap gap-2 text-xs font-medium text-[#71594D]">
              <button
                type="button"
                onClick={() => setStage("DELIVERY_ORDER_CONFIRM")}
                className="inline-flex items-center gap-1 font-bold text-[#4C0816] hover:underline mr-2 cursor-pointer"
              >
                <Icon name="arrow_back" className="text-[16px]" />
                <span>{locale === "vi" ? "Quay lại thông tin đơn hàng" : "Back to Order Details"}</span>
              </button>
              <span className="text-[#dac1c1]">/</span>
              <Link href="/home" className="hover:text-[#4C0816]">{t.header.navHome}</Link>
              <Icon name="chevron_right" className="text-[14px]" />
              <span className="font-bold text-[#4C0816]">
                {locale === "vi" ? "Thanh toán VietQR (SePay)" : "VietQR Payment (SePay)"}
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs text-[#2D6A4F] font-semibold bg-[#D8F3DC] px-3.5 py-1 rounded-full border border-[#2D6A4F]/20 w-fit">
              <Icon name="verified_user" className="text-[15px]" />
              <span>
                {locale === "vi" ? "Chuyển khoản nhanh NAPAS 24/7 (SePay)" : "NAPAS 24/7 Fast Transfer (SePay Gateway)"}
              </span>
            </div>
          </div>
        </section>

        <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-6">
          
          <div className="w-full text-center mb-2">
            <div className="inline-flex items-center gap-2 bg-[#F3EDE9] px-4 py-1.5 rounded-full mb-3 border border-[#7A3E2D]/20">
              <span className="text-xs font-bold text-[#71594D] tracking-wider uppercase">
                {locale === "vi" ? "MÃ ĐƠN HÀNG:" : "ORDER REFERENCE:"}
              </span>
              <span className="font-mono text-sm font-bold text-[#4C0816]">
                {displayCode}
              </span>
              <button
                type="button"
                aria-label={locale === "vi" ? "Sao chép mã đơn hàng" : "Copy order reference"}
                onClick={() =>
                  handleCopyClipboardText(
                    displayCode.replace("#", ""),
                    locale === "vi" ? "Đã sao chép mã đơn hàng!" : "Order reference copied!"
                  )
                }
                className="text-[#4C0816] hover:text-[#280006] transition-colors inline-flex items-center cursor-pointer"
              >
                <Icon name="content_copy" className="text-[15px]" />
              </button>
            </div>

            <h1 className="font-headline text-3xl sm:text-4xl lg:text-5xl font-bold text-[#4C0816] tracking-tight">
              {Number(vietQrInfo?.amount ?? finalDue).toLocaleString("vi-VN")} VND
            </h1>
            <p className="text-xs sm:text-sm text-[#544243] max-w-lg mx-auto mt-2 leading-relaxed">
              {locale === "vi"
                ? "Mở ứng dụng ngân hàng hoặc ví điện tử (VPBank, Vietcombank, MB Bank, Techcombank, MoMo...) để quét mã VietQR bên dưới. Hệ thống sẽ tự động xác nhận ngay khi bạn chuyển khoản."
                : "Open your mobile banking app or e-wallet (VPBank, Vietcombank, MB Bank, Techcombank, MoMo, etc.) and scan the dynamic VietQR code below. System verifies payment automatically via NAPAS 24/7 webhook."}
            </p>
          </div>

          
          <div className="w-full bg-white rounded-2xl p-6 sm:p-8 shadow-[0_12px_32px_-4px_rgba(76,8,22,0.08)] relative overflow-hidden border-[1.5px] border-[#7A3E2D] space-y-6">
            
            <div className="w-full bg-[#F9F2EE] rounded-xl px-4 py-2.5 flex items-center justify-between overflow-x-auto gap-4 border border-[#7A3E2D]/15">
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-bold text-[#4C0816] tracking-wider">VietQR</span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#71594D]"></span>
                <span className="text-xs text-[#71594D] font-medium">
                  {locale === "vi" ? "NAPAS 24/7 Tự động" : "NAPAS 24/7 Real-Time"}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0 text-xs font-bold">
                <span className="px-2 py-0.5 rounded bg-white text-[#008744] border border-[#7A3E2D]/15">VPBank</span>
                <span className="px-2 py-0.5 rounded bg-white text-[#008744] border border-[#7A3E2D]/15">VCB</span>
                <span className="px-2 py-0.5 rounded bg-white text-[#003B70] border border-[#7A3E2D]/15">MB</span>
                <span className="px-2 py-0.5 rounded bg-white text-[#DA291C] border border-[#7A3E2D]/15">TCB</span>
                <span className="px-2 py-0.5 rounded bg-[#FDDCCC] text-[#4C0816] border border-[#7A3E2D]/20">MoMo</span>
              </div>
            </div>

            
            <div className="flex flex-col items-center justify-center">
              <div className="relative p-5 bg-white rounded-2xl shadow-md border-[2px] border-[#7A3E2D]/30 group">
                <div className="w-64 h-64 sm:w-72 sm:h-72 bg-white rounded-xl flex items-center justify-center relative p-2">
                  <img
                    src={qrDisplayUrl}
                    alt="VietQR Napas 24/7 Payment Code"
                    className="w-full h-full object-contain"
                  />
                </div>

                
                <div className="flex items-center justify-center gap-3 mt-3 pt-2 border-t border-[#7A3E2D]/10">
                  <a
                    href={qrDisplayUrl}
                    target="_blank"
                    rel="noreferrer"
                    download={`VietQR_${cleanMemo}.png`}
                    className="flex items-center gap-1.5 text-xs font-bold text-[#4C0816] bg-[#F3EDE9] px-4 py-2 rounded-full hover:bg-[#EDCDBE] transition-all border border-[#7A3E2D]/20 cursor-pointer"
                  >
                    <Icon name="download" className="text-[16px]" />
                    <span>{locale === "vi" ? "Lưu mã QR" : "Save QR Code"}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyClipboardText(
                        displayCode.replace("#", ""),
                        locale === "vi" ? "Đã sao chép mã đơn hàng!" : "Order reference copied!"
                      )
                    }
                    className="flex items-center gap-1.5 text-xs font-bold text-[#4C0816] bg-[#F3EDE9] px-4 py-2 rounded-full hover:bg-[#EDCDBE] transition-all border border-[#7A3E2D]/20 cursor-pointer"
                  >
                    <Icon name="share" className="text-[16px]" />
                    <span>{locale === "vi" ? "Sao chép mã" : "Share"}</span>
                  </button>
                </div>
              </div>

              
              <div className="mt-4 flex flex-col items-center text-center space-y-1.5">
                <div className="inline-flex items-center gap-2 bg-[#FEF3C7] text-[#B45309] px-4 py-1.5 rounded-full text-xs font-bold shadow-xs border border-[#B45309]/20">
                  <span className="w-2 h-2 rounded-full bg-[#B45309] animate-ping"></span>
                  <Icon name="schedule" className="text-[16px]" />
                  <span>
                    {locale === "vi"
                      ? "Đang chờ xác nhận chuyển khoản... (Mã có hiệu lực trong "
                      : "Waiting for SePay webhook... (Code valid for "}
                    <span className="font-mono">{formatCountdown(vietQrCountdown)}</span>)
                  </span>
                </div>
                <p className="text-xs text-[#544243] max-w-sm leading-snug">
                  {locale === "vi"
                    ? "Vui lòng không đóng trang này. Ngay khi nhận được tiền, hệ thống sẽ tự động xác nhận và hiển thị hóa đơn của bạn."
                    : "Do not close this window. As soon as our SePay banking webhook detects your transfer, this page will automatically confirm and load your official invoice."}
                </p>
              </div>
            </div>

            
            <div className="bg-[#F9F2EE] rounded-xl p-4 border-[1.5px] border-[#7A3E2D] space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#7A3E2D]/15">
                <span className="font-headline font-bold text-sm text-[#4C0816]">
                  {locale === "vi" ? "Thông tin chuyển khoản thủ công" : "Manual Transfer Details"}
                </span>
                <span className="text-xs text-[#71594D] font-medium">VPBank Napas 24/7</span>
              </div>

              <div className="divide-y divide-[#7A3E2D]/10 text-xs">
                <div className="flex items-center justify-between py-2">
                  <span className="text-[#544243]">{locale === "vi" ? "Ngân hàng" : "Bank Name"}</span>
                  <span className="font-bold text-[#1D1B19] text-right">{vietQrInfo?.bank_name || "VPBank"}</span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-[#544243]">{locale === "vi" ? "Chủ tài khoản" : "Account Holder"}</span>
                  <span className="font-bold text-[#1D1B19] uppercase tracking-wide text-right">{vietQrInfo?.account_name || "NGO THI PHUONG UYEN"}</span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-[#544243]">{locale === "vi" ? "Số tài khoản" : "Account Number"}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-[#4C0816] text-sm">{vietQrInfo?.account_number || "0909322844"}</span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyClipboardText(
                          vietQrInfo?.account_number || "0909322844",
                          locale === "vi" ? "Đã sao chép số tài khoản!" : "Account number copied!"
                        )
                      }
                      className="inline-flex items-center text-xs font-bold text-[#4C0816] bg-white px-2 py-0.5 rounded shadow-xs border border-[#7A3E2D]/20 cursor-pointer hover:bg-[#FFF8F4]"
                    >
                      <Icon name="content_copy" className="text-[14px] mr-1" />
                      <span>{locale === "vi" ? "Sao chép" : "Copy"}</span>
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between py-2">
                  <div className="flex flex-col">
                    <span className="text-[#544243]">{locale === "vi" ? "Nội dung chuyển khoản" : "Transfer Memo"}</span>
                    <span className="text-[10px] text-[#BA1A1A] font-semibold">
                      {locale === "vi" ? "Cần nhập đúng chính xác" : "Must be entered verbatim"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-sm text-[#4C0816] bg-white px-2.5 py-0.5 rounded shadow-xs border border-[#7A3E2D]/20">
                      {cleanMemo}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyClipboardText(
                          cleanMemo,
                          locale === "vi" ? "Đã sao chép nội dung chuyển khoản!" : "Transfer memo copied!"
                        )
                      }
                      className="inline-flex items-center text-xs font-bold text-[#4C0816] bg-white px-2 py-0.5 rounded shadow-xs border border-[#7A3E2D]/20 cursor-pointer hover:bg-[#FFF8F4]"
                    >
                      <Icon name="content_copy" className="text-[14px] mr-1" />
                      <span>{locale === "vi" ? "Sao chép" : "Copy"}</span>
                    </button>
                  </div>
                </div>
              </div>

              
              <div className="p-3 bg-[#FFDAD6]/40 rounded-lg flex items-start gap-2 border border-[#BA1A1A]/20">
                <Icon name="error" className="text-[18px] text-[#BA1A1A] shrink-0 mt-0.5" />
                <p className="text-xs text-[#544243] leading-relaxed">
                  <strong className="text-[#BA1A1A]">{locale === "vi" ? "Lưu ý:" : "Important:"}</strong>{" "}
                  {locale === "vi" ? (
                    <>
                      Vui lòng nhập chính xác nội dung chuyển khoản{" "}
                      <code className="bg-white px-1 py-0.5 rounded font-mono font-bold text-[#BA1A1A] border border-[#BA1A1A]/20">{cleanMemo}</code>{" "}
                      để hệ thống xác nhận đơn hàng tự động trong vài giây.
                    </>
                  ) : (
                    <>
                      Please ensure your payment description contains strictly{" "}
                      <code className="bg-white px-1 py-0.5 rounded font-mono font-bold text-[#BA1A1A] border border-[#BA1A1A]/20">{cleanMemo}</code>{" "}
                      so that our SePay system can instantly verify your order in 3 seconds.
                    </>
                  )}
                </p>
              </div>
            </div>

            
            <div className="w-full bg-[#F4FBF7] border-[1.5px] border-[#2D6A4F] rounded-2xl p-5 flex flex-col items-center justify-center text-center shadow-xs relative overflow-hidden space-y-3">
              {isWebhookVerified ? (
                <div className="p-4 bg-[#D8F3DC] border border-[#2D6A4F] rounded-xl text-center text-[#2D6A4F] w-full animate-in fade-in">
                  <div className="flex items-center justify-center gap-2 font-bold text-sm">
                    <Icon name="verified" className="text-[20px]" />
                    <span>
                      {locale === "vi"
                        ? "Đã xác nhận thanh toán! Đang mở hóa đơn..."
                        : "Payment Verified! Loading official invoice..."}
                    </span>
                  </div>
                  <p className="text-xs text-[#2D6A4F]/90 mt-1">
                    {locale === "vi"
                      ? "Đang chuyển sang trang hóa đơn & theo dõi đơn trong 2 giây..."
                      : "Redirecting to invoice & atelier tracker in 2 seconds..."}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <div className="flex items-center justify-center gap-2 text-[#2D6A4F] font-bold text-sm">
                    <Icon name="sync" className="text-[18px] animate-spin text-[#2D6A4F]" />
                    <span>
                      {locale === "vi" ? "Đang chờ xác nhận thanh toán..." : "Awaiting payment confirmation..."}
                    </span>
                  </div>
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={handleSimulateWebhook}
                      disabled={isSimulatingPayment}
                      className="px-6 py-2.5 rounded-full bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] text-xs font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer border border-[#C9A45C]/40 active:scale-95 disabled:opacity-60"
                      title={
                        locale === "vi"
                          ? "Giả lập xác nhận chuyển khoản để kiểm tra"
                          : "Simulate bank transfer confirmation for testing"
                      }
                    >
                      <Icon name="check_circle" className="text-[18px] text-[#C9A45C]" />
                      <span>
                        {isSimulatingPayment
                          ? locale === "vi"
                            ? "Đang xác nhận..."
                            : "Verifying..."
                          : locale === "vi"
                          ? "Mô phỏng đã chuyển khoản (Xác nhận đơn)"
                          : "Simulate Bank Transfer (Pass Order)"}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            
            <div className="flex flex-col gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setStage("DELIVERY_ORDER_CONFIRM");
                  if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="w-full h-11 rounded-full border border-[#7a3e2d]/30 text-[#71594D] hover:text-[#4C0816] text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Icon name="arrow_back" className="text-[16px]" />
                <span>
                  {locale === "vi"
                    ? "Đổi thông tin giao hàng hoặc cách thanh toán"
                    : "Change Delivery Details or Payment Method"}
                </span>
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (stage === "PAYMENT_SUCCESS") {
    return (
      <main className="w-full pt-8 pb-20 bg-[#FFF8F4] min-h-[calc(100vh-5rem)]">
        <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 flex flex-col gap-6 items-center text-center">
          
          <div className="w-20 h-20 rounded-full bg-[#D8F3DC] border-4 border-[#2D6A4F] text-[#2D6A4F] flex items-center justify-center shadow-lg animate-in zoom-in-75 duration-300">
            <Icon name="check" className="text-[44px] font-bold" />
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs uppercase tracking-widest text-[#2D6A4F] font-bold">
              {locale === "vi" ? "Đã xác nhận đơn & Gửi đến bếp bánh" : "Order Verified & Kitchen Notified"}
            </span>
            <h1 className="font-headline text-3xl sm:text-4xl font-bold text-[#4C0816] tracking-tight">
              {locale === "vi"
                ? "Cảm ơn bạn! Đơn bánh của bạn đã được lên lịch"
                : "Thank You! Your Celebration Cake is Scheduled"}
            </h1>
            <p className="text-xs sm:text-sm text-[#544243] max-w-lg mx-auto leading-relaxed">
              {locale === "vi"
                ? "Đội ngũ thợ bánh tại Đà Nẵng (439 Phan Châu Trinh) đã nhận mẫu thiết kế riêng và bắt đầu chuẩn bị cho chiếc bánh của bạn."
                : "Our master bakers at Da Nang Atelier (439 Phan Chau Trinh) have received your bespoke specifications and started temperature prep."}
            </p>
          </div>

          
          <div className="w-full bg-white rounded-3xl p-6 border border-[#7a3e2d]/20 shadow-md text-left flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#f3ede9]">
              <div>
                <span className="text-[11px] text-[#71594D] uppercase font-bold">
                  {t.orders.orderCodeLabel}
                </span>
                <h3 className="font-headline text-xl font-bold text-[#4C0816]">#CC-2609-881</h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-xs font-bold">
                  {paymentMethod === "VIETQR"
                    ? locale === "vi"
                      ? "Đã thanh toán qua VietQR Napas 24/7"
                      : "Paid via VietQR Napas 24/7"
                    : locale === "vi"
                    ? "Thanh toán khi nhận hàng (COD)"
                    : "Payment: Cash on Delivery (COD)"}
                </span>
              </div>
            </div>

            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-2xl bg-[#FFF8F4] border border-[#7a3e2d]/10 flex flex-col gap-1">
                <span className="text-[11px] text-[#71594D] font-bold">
                  {locale === "vi" ? "Người nhận & Liên hệ:" : "Recipient & Contact:"}
                </span>
                <span className="font-bold text-[#1d1b19]">{recipientName}</span>
                <span className="text-[#544243]">{recipientPhone} • {recipientEmail}</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#FFF8F4] border border-[#7a3e2d]/10 flex flex-col gap-1">
                <span className="text-[11px] text-[#71594D] font-bold">
                  {locale === "vi" ? "Ngày & Khung giờ giao:" : "Delivery Slot & Dispatch:"}
                </span>
                <span className="font-bold text-[#1d1b19]">{deliveryDate}</span>
                <span className="text-[#544243]">{deliveryTimeSlot}</span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#FFF8F4] border border-[#7a3e2d]/10 flex flex-col gap-1 text-xs">
              <span className="text-[11px] text-[#71594D] font-bold">
                {fulfillmentType === "delivery"
                  ? locale === "vi"
                    ? "Địa chỉ giao bánh:"
                    : "Delivery Address:"
                  : locale === "vi"
                  ? "Địa chỉ nhận tại tiệm:"
                  : "Self Pickup Atelier:"}
              </span>
              <span className="font-semibold text-[#1d1b19]">
                {fulfillmentType === "delivery"
                  ? `${deliveryStreet}, ${deliveryDistrict}`
                  : locale === "vi"
                  ? "439 Phan Châu Trinh, Quận Hải Châu, TP. Đà Nẵng"
                  : "439 Phan Chau Trinh, Hai Chau District, Da Nang City"}
              </span>
              {deliveryNotes && (
                <span className="text-[11px] text-[#71594D] italic mt-1">
                  {locale === "vi" ? "Ghi chú:" : "Note:"} {deliveryNotes}
                </span>
              )}
            </div>

            
            <div className="p-3.5 rounded-2xl bg-[#f3ede9] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="relative w-14 h-14 rounded-xl overflow-hidden shrink-0 bg-white shadow-xs">
                  <img
                    src={chosenConcept.imgUrl}
                    alt={chosenConcept.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex flex-col text-xs">
                  <span className="font-bold text-[#4C0816] truncate max-w-[240px] sm:max-w-sm">
                    {chosenConcept.title}
                  </span>
                  <span className="text-[#71594D]">
                    {selectedSizeCm}cm • {locale === "vi" ? COLOR_VI[selectedColor.name] ?? selectedColor.name : selectedColor.name} • &quot;{letteringText}&quot;
                  </span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-xs text-[#71594D] block">
                  {locale === "vi" ? "Tổng thanh toán" : "Total Settled"}
                </span>
                <span className="font-headline font-bold text-base text-[#4C0816] font-mono">
                  {Number(vietQrInfo?.amount ?? finalDue).toLocaleString("vi-VN")} VND
                </span>
              </div>
            </div>
          </div>

          
          <div className="flex flex-wrap items-center justify-center gap-3 w-full">
            <Link
              href="/track"
              className="h-12 px-8 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs sm:text-sm font-headline font-bold shadow-md hover:shadow-lg transition-all flex items-center gap-2"
            >
              <Icon name="local_shipping" className="text-[20px]" />
              <span>{t.header.trackOrderProgressLink}</span>
            </Link>

            <button
              type="button"
              onClick={() => {
                setStage("QUICK_FORM_VOICE_TEXT");
                if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="h-12 px-6 rounded-full border-2 border-[#7a3e2d] text-[#4C0816] hover:bg-[#7a3e2d]/10 text-xs sm:text-sm font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Icon name="palette" className="text-[18px]" />
              <span>{locale === "vi" ? "Thiết kế thêm bánh mới" : "Design Another Bespoke Cake"}</span>
            </button>

            <Link
              href="/home"
              className="h-12 px-6 rounded-full bg-[#f3ede9] hover:bg-[#EDCDBE] text-[#71594D] text-xs sm:text-sm font-bold transition-colors flex items-center gap-1.5"
            >
              <span>{locale === "vi" ? "Về trang chủ" : "Return to Home"}</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return null;
}
