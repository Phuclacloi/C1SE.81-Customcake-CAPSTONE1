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
  | "DECORATING_CANVAS"     // Screen 5: GD-14 [3f60afe1d3d840ada24019aacd2a7e20]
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
  cm: number;
  servings: string;
  basePrice: number;
  paxLabel: string;
}

const SIZE_OPTIONS: SizeOption[] = [
  { cm: 16, servings: "4–6 servings", basePrice: 120000, paxLabel: "4–6 people" },
  { cm: 20, servings: "8–10 servings", basePrice: 160000, paxLabel: "8–10 people (Standard)" },
  { cm: 24, servings: "12–15 servings", basePrice: 200000, paxLabel: "12–15 people" },
  { cm: 28, servings: "16–20 servings", basePrice: 250000, paxLabel: "16–20 people" },
];

interface ColorSwatch {
  name: string;
  hex: string;
  dotColor: string;
  textColor?: string;
  border?: string;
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
  subtext: string;
  surcharge: number;
  densityClass: "Class A (High Load-Bearing)" | "Class B (Standard)" | "Class C (Light & Tender)";
  icon: string;
}

export const SPONGE_FLAVORS: SpongeFlavorOption[] = [
  {
    id: "sp-choc",
    name: "Valrhona Chocolate 70%",
    subtext: "Rich 70% pure Belgian dark chocolate, exceptional structural support for multi-tier cakes",
    surcharge: 15000,
    densityClass: "Class A (High Load-Bearing)",
    icon: "cookie",
  },
  {
    id: "sp-vani",
    name: "Vanille de Madagascar",
    subtext: "Traditional fragrant AOP vanilla chiffon, airy and delicate crumb",
    surcharge: 0,
    densityClass: "Class B (Standard)",
    icon: "cake",
  },
  {
    id: "sp-redvelvet",
    name: "Red Velvet & Cream Cheese",
    subtext: "Aristocratic cocoa crumb paired with rich, balanced cream cheese frosting",
    surcharge: 15000,
    densityClass: "Class A (High Load-Bearing)",
    icon: "favorite",
  },
  {
    id: "sp-matcha",
    name: "Kyoto Uji Matcha Organic",
    subtext: "Ceremonial Uji green tea, crisp and refreshing with light sweet dairy cream",
    surcharge: 15000,
    densityClass: "Class C (Light & Tender)",
    icon: "eco",
  },
  {
    id: "sp-earlgrey",
    name: "Earl Grey Lavender Infusion",
    subtext: "Aromatic black tea infused with Bergamot citrus & soothing French lavender",
    surcharge: 10000,
    densityClass: "Class B (Standard)",
    icon: "local_florist",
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
  tiers: 1 | 2;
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

function resolveFrostingColor(raw?: string | null): ColorSwatch {
  const val = String(raw || "").trim().toLowerCase();
  if (!val) return PASTEL_PALETTE[4];
  const matched = PASTEL_PALETTE.find((c) => c.name.toLowerCase() === val);
  return matched || PASTEL_PALETTE[4];
}

function resolveSpongeFlavor(raw?: string | null): SpongeFlavorOption {
  const val = String(raw || "").trim().toLowerCase();
  if (!val) return SPONGE_FLAVORS[1];
  const exact = SPONGE_FLAVORS.find(
    (sp) => sp.name.toLowerCase() === val || sp.id.toLowerCase() === val
  );
  if (exact) return exact;
  if (val.includes("chocolate") || val.includes("valrhona") || val.includes("cocoa") || val.includes("socola")) {
    return SPONGE_FLAVORS[0];
  }
  if (val.includes("red velvet")) {
    return SPONGE_FLAVORS[2];
  }
  if (val.includes("matcha") || val.includes("green tea") || val.includes("tra xanh")) {
    return SPONGE_FLAVORS[3];
  }
  if (val.includes("earl grey") || val.includes("lavender") || val.includes("ba tuoc")) {
    return SPONGE_FLAVORS[4];
  }
  if (val.includes("vanilla") || val.includes("vanille")) {
    return SPONGE_FLAVORS[1];
  }
  return SPONGE_FLAVORS[1];
}

function resolveArchitecture(rawTiers?: unknown, rawDiameter?: unknown): { tiers: 1 | 2; diameterCm: number } {
  const tiers: 1 | 2 = Number(rawTiers) >= 2 ? 2 : 1;
  const parsed = Number(rawDiameter);
  const validSizes = [16, 20, 24, 28];
  let diameterCm = validSizes.includes(parsed)
    ? parsed
    : Number.isFinite(parsed) && parsed > 0
    ? validSizes.reduce((prev, curr) => (Math.abs(curr - parsed) < Math.abs(prev - parsed) ? curr : prev), 20)
    : 20;
  if (tiers === 2 && diameterCm < 20) {
    diameterCm = 20;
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

  const [selectedTiers, setSelectedTiers] = useState<1 | 2>(1);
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
  const [activeAccessoryCategory, setActiveAccessoryCategory] = useState<AccessoryCategory>("All");
  const [ribbonColor, setRibbonColor] = useState<string>("#F8BBD0");
  const [ribbonColorName, setRibbonColorName] = useState<string>("Blush Pink");
  const [attachedAccessories, setAttachedAccessories] = useState<string[]>([
    "acc-candle-5",
    "acc-gold-script",
  ]);
  const [zoomLevel, setZoomLevel] = useState(100);
  const [canvasViewMode, setCanvasViewMode] = useState<"Front" | "BirdsEye">("Front");
  const [selectedTopperId, setSelectedTopperId] = useState<string | null>("acrylic");

  const [creationMode, setCreationMode] = useState<"FORM_SPECS" | "PROMPT_VOICE" | "SKETCH_CANVAS">("FORM_SPECS");
  const isPostImageStage =
    stage === "CHOOSE_CONCEPT" ||
    stage === "DECORATING_CANVAS" ||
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

  useEffect(() => {
    const fetchStudioAvailability = async () => {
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
    };
    fetchStudioAvailability();
    window.addEventListener("focus", fetchStudioAvailability);
    return () => window.removeEventListener("focus", fetchStudioAvailability);
  }, []);

  const getOptionLockState = (key: "form" | "voice" | "sketch") => {
    const info = studioAvailability?.[key];
    if (!info) return { locked: false, isMaintenance: false, badge: "", reason: "" };
    const isDisabled = info.enabled === false;
    const isLimitReached = info.remaining_today <= 0;
    if (!isDisabled && !isLimitReached) {
      return { locked: false, isMaintenance: false, badge: "", reason: "" };
    }
    const fallbackMsg = isDisabled
      ? locale === "vi"
        ? "Tùy chọn này hiện đang bảo trì. Hẹn gặp lại quý khách!"
        : "This option is currently under maintenance. See you again soon!"
      : locale === "vi"
      ? "Đã hết lượt thiết kế hôm nay. Hẹn gặp lại quý khách vào ngày mai!"
      : "Today's daily quota has been reached. See you again soon!";
    return {
      locked: true,
      isMaintenance: isDisabled,
      badge: isDisabled ? t.studio.maintenanceBadge : t.studio.dailyLimitBadge,
      reason: (info.message || "").trim() || fallbackMsg,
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

  const handleGenerateFromSketch = async (
    payload: SketchGeneratePayload,
    overrideVariation?: number
  ) => {
    const activeVariation = overrideVariation ?? 1;
    setLastSketchPayload(payload);
    setSketchSnapshotUrl(payload.sketchImageB64);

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

      const resp = await fetch(`${apiBase}/client/studio/generate-sketch-concept`, {
        method: "POST",
        headers,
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

      clearInterval(progressInterval);
      const json = await resp.json().catch(() => ({ status: 0, message: "Invalid server response." }));

      if (!resp.ok || json.status === 0) {
        setStage("CONFIRM_SPECS");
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
        setStage("CONFIRM_SPECS");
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
      const matchedSwatch = PASTEL_PALETTE.find(
        (c) => c.name.toLowerCase() === payload.frostingColor.toLowerCase()
      );
      if (matchedSwatch) setSelectedColor(matchedSwatch);
      const matchedSponge = SPONGE_FLAVORS.find((s) => s.name === payload.spongeFlavor);
      if (matchedSponge) setSelectedSponge(matchedSponge);
      if (json.data?.blueprint_id) setSavedBlueprintId(json.data.blueprint_id);

      setConcepts([mappedConcept]);
      setChosenConcept(mappedConcept);
      setLoadingProgress(100);
      setStage("CHOOSE_CONCEPT");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      clearInterval(progressInterval);
      console.warn("Sketch AI generation network error:", err);
      setStage("CONFIRM_SPECS");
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
    sizes?: Array<{ diameterCm: number; basePrice: number; servings?: string }>;
    tiers?: Array<{ tiers: number; surchargePrice: number }>;
    sponges?: Array<{ name: string; surchargePrice: number }>;
    frostings?: Array<{ name: string; surchargePrice: number }>;
    accessories?: Array<{ id: string; name: string; category?: string; unitPrice?: number; price?: number; stockQty?: number; image_url?: string }>;
  } | null>(null);

  useEffect(() => {
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
    const loadMatrix = () => {
      fetch(`${apiBase}/client/pricing-config`, { cache: "no-store" })
        .then((r) => r.json())
        .then((res) => {
          if (res.status === 1 && res.data) {
            setLivePricingMatrix(res.data);
          }
        })
        .catch(() => {});
    };
    loadMatrix();
    window.addEventListener("pricing-updated", loadMatrix);
    return () => window.removeEventListener("pricing-updated", loadMatrix);
  }, []);

  const currentSizeObj =
    SIZE_OPTIONS.find((s) => s.cm === selectedSizeCm) || SIZE_OPTIONS[1];
  const liveSizeMatch = livePricingMatrix?.sizes?.find(
    (s) => Number(s.diameterCm) === Number(selectedSizeCm)
  );
  const liveTierMatch = livePricingMatrix?.tiers?.find(
    (t) => Number(t.tiers) === Number(selectedTiers)
  );
  const liveSpongeMatch = livePricingMatrix?.sponges?.find(
    (sp) => sp.name.toLowerCase() === selectedSponge.name.toLowerCase()
  );
  const liveFrostingMatch = livePricingMatrix?.frostings?.find(
    (fr) => fr.name.toLowerCase() === selectedColor.name.toLowerCase()
  );

  const effectiveSizeBasePrice = liveSizeMatch
    ? Number(liveSizeMatch.basePrice)
    : currentSizeObj.basePrice;
  const tierExtraFee = liveTierMatch
    ? Number(liveTierMatch.surchargePrice)
    : selectedTiers === 2
    ? 40000
    : 0;
  const spongeSurcharge = liveSpongeMatch
    ? Number(liveSpongeMatch.surchargePrice)
    : selectedSponge.surcharge || 0;
  const frostingSurcharge = liveFrostingMatch
    ? Number(liveFrostingMatch.surchargePrice)
    : 0;
  const baseCakeTotal =
    effectiveSizeBasePrice + tierExtraFee + spongeSurcharge + frostingSurcharge;
  const grandTotalEstimate = baseCakeTotal;

  const effectiveAccessories: AccessoryItem[] = useMemo(() => {
    if (!livePricingMatrix?.accessories || livePricingMatrix.accessories.length === 0) {
      return ACCESSORY_CATALOG;
    }
    return livePricingMatrix.accessories
      .filter((acc: any) => acc.active !== false && acc.is_active !== false)
      .map((acc: any) => {
        const match = ACCESSORY_CATALOG.find(
          (c) => c.name.toLowerCase() === acc.name.toLowerCase() || c.id === acc.id
        );
        return {
          id: acc.id || acc.accessory_id || match?.id || `acc-${acc.name}`,
          name: acc.name,
          price: Number(acc.unitPrice ?? acc.price ?? match?.price ?? 15000),
          category: (acc.category || match?.category || "Toppers") as any,
          stockText: acc.stockQty !== undefined ? `${acc.stockQty} in stock` : match?.stockText || "In stock",
          imgUrl: acc.image_url || match?.imgUrl || "https://images.unsplash.com/photo-1513151233558-d860c5398176?w=400&q=80",
          iconVisual: match?.iconVisual || "✨",
          description: match?.description || `Artisanal ${acc.name}`,
        };
      });
  }, [livePricingMatrix]);

  const attachedItemsList = effectiveAccessories.filter((acc) =>
    attachedAccessories.includes(acc.id)
  );
  const decorationsTotal = attachedItemsList.reduce((sum, item) => sum + item.price, 0);
  const effectiveCakeBase = baseCakeTotal > 0 ? baseCakeTotal : (chosenConcept.cakePrice || 200000);
  const canvasBakeryTotal = effectiveCakeBase + decorationsTotal;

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

  const deliveryFee = fulfillmentType === "delivery" ? 25000 : 0;
  const voucherDiscount = isVoucherApplied ? Math.round(canvasBakeryTotal * 0.1) : 0;
  const rawFinalDue = canvasBakeryTotal - voucherDiscount + deliveryFee;
  const finalDue = rawFinalDue;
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
    setSelectedTiers(1);
    setSelectedSizeCm(20);
    setSelectedSponge(SPONGE_FLAVORS[1]);
    setSelectedColor(PASTEL_PALETTE[4]);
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
    const resolvedColor = resolveFrostingColor(rawSpecs.frosting_color);
    const resolvedSponge = resolveSpongeFlavor(rawSpecs.sponge_flavor);
    const { tiers: resolvedTiers, diameterCm: resolvedDiameter } = resolveArchitecture(
      rawSpecs.tiers,
      rawSpecs.diameter_cm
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
      if (!extractResp.ok) {
        throw new Error(`extract-specs HTTP ${extractResp.status}`);
      }
      const extractJson = await extractResp.json();
      if (
        extractJson.status === 0 &&
        (extractJson.code === "STUDIO_OPTION_DISABLED" ||
          extractJson.code === "STUDIO_DAILY_LIMIT")
      ) {
        if (options?.alertOnDisabled) {
          setPoliceChiefAlert({
            title: t.studio.optionUnavailableTitle,
            message:
              extractJson.message ||
              "Voice & Prompt studio is currently unavailable.",
          });
        }
        return { blocked: true, ok: false };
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
    const sp = SPONGE_FLAVORS.find((item) => item.id === promptSpecs.spongeId) || SPONGE_FLAVORS[1];
    setSelectedSponge(sp);
    const clr = PASTEL_PALETTE.find((item) => item.name === promptSpecs.frostingColorName) || PASTEL_PALETTE[4];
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
          setPoliceChiefAlert({
            title: "Bakery Standards Policy Gate Notice",
            message: json.message || "Request declined due to bakery confectionery standards.",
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

      const resp = await fetch(`${apiBase}/client/studio/generate-form-concept`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });

      clearInterval(progressInterval);
      const json = await resp
        .json()
        .catch(() => ({ status: 0, message: "Invalid server response." }));

      if (json.status === 0) {
        setStage("CONFIRM_SPECS");
        const msg =
          json.message ||
          (locale === "vi"
            ? "Yêu cầu chưa phù hợp với tiêu chuẩn làm bánh của tiệm."
            : "Request declined due to bakery confectionery standards.");
        const isStudioGate =
          json.code === "STUDIO_OPTION_DISABLED" ||
          json.code === "STUDIO_DAILY_LIMIT";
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
    } catch (err) {
      clearInterval(progressInterval);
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
              You can freely browse and order any of our 23 daily freshly baked signature cakes without creating an account!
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
                      setSelectedTiers(1);
                      setSelectedSizeCm(20);
                      setSelectedSponge(SPONGE_FLAVORS[1]);
                      setSelectedColor(PASTEL_PALETTE[4]);
                      setLetteringTextInput("");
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
                bottomDiameterCm={sketchBottomSize}
                onBottomDiameterChange={setSketchBottomSize}
                topDiameterCm={sketchTopSize}
                onTopDiameterChange={setSketchTopSize}
                frostingColor={sketchFrostingColor}
                onFrostingColorChange={(sw) => {
                  const found = PASTEL_PALETTE.find((c) => c.name === sw.name) || PASTEL_PALETTE[0];
                  setSketchFrostingColor(found);
                }}
                frostingPalette={PASTEL_PALETTE}
                spongeFlavors={SPONGE_FLAVORS}
                selectedSponge={selectedSponge}
                onSpongeChange={(sp) => {
                  const found = SPONGE_FLAVORS.find((item) => item.id === sp.id);
                  if (found) setSelectedSponge(found);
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
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[#280006] uppercase tracking-wider block">
                      {locale === "vi" ? "Hương vị & Độ mềm cốt bánh" : "Sponge Flavor & Crumb Density"}
                    </label>
                    <span className="text-[10px] font-bold text-[#4C0816] bg-[#fddccc] px-2 py-0.5 rounded-full">
                      {locale === "vi"
                        ? SPONGE_VI[selectedSponge.id]?.densityClass ?? selectedSponge.densityClass
                        : selectedSponge.densityClass}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {SPONGE_FLAVORS.map((sp) => {
                      const isSelected = selectedSponge.id === sp.id;
                      const spVi = SPONGE_VI[sp.id];
                      const liveSp = livePricingMatrix?.sponges?.find((s) => s.name.toLowerCase() === sp.name.toLowerCase());
                      const spSurcharge = liveSp?.surchargePrice !== undefined ? Number(liveSp.surchargePrice) : sp.surcharge;
                      return (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => setSelectedSponge(sp)}
                          className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                            isSelected
                              ? "bg-[#4C0816] text-white border-[#4C0816] shadow-sm"
                              : "bg-[#FFF8F4] border-[#7A3E2D]/20 hover:border-[#4C0816] text-[#280006]"
                          }`}
                        >
                          <div className="flex items-center justify-between w-full mb-1">
                            <span className="font-headline font-bold text-xs sm:text-sm flex items-center gap-1.5 truncate">
                              <Icon name={sp.icon} className={`text-[16px] ${isSelected ? "text-[#C9A45C]" : "text-[#71594D]"}`} />
                              {locale === "vi" ? spVi?.name ?? sp.name : sp.name}
                            </span>
                            {spSurcharge > 0 && (
                              <span className={`text-[10px] font-bold shrink-0 ml-1 ${isSelected ? "text-[#FFDEA4]" : "text-[#4C0816]"}`}>
                                +{spSurcharge.toLocaleString("vi-VN")}₫
                              </span>
                            )}
                          </div>
                          <p className={`text-[11px] leading-tight line-clamp-2 ${isSelected ? "text-white/80" : "text-[#71594D]"}`}>
                            {locale === "vi" ? spVi?.subtext ?? sp.subtext : sp.subtext}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                
                <div className="space-y-2">
                  <label className="text-xs font-bold text-[#280006] uppercase tracking-wider block">
                    {locale === "vi" ? "Kiểu dáng & Số tầng bánh" : "Cake Structure & Tiers"}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedTiers(1)}
                      className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                        selectedTiers === 1
                          ? "bg-[#fddccc]/80 border-2 border-[#4C0816] shadow-sm"
                          : "bg-[#FFF8F4] border border-[#7A3E2D]/20 hover:border-[#4C0816]"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-headline font-bold text-sm text-[#4C0816] flex items-center gap-1.5">
                          <Icon name="layers" className="text-[18px]" />
                          {locale === "vi" ? "Bánh 1 tầng" : "1 Tier Cake"}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-white text-[#4C0816] text-[10px] font-bold">
                          {locale === "vi" ? "Tiêu chuẩn" : "Default"}
                        </span>
                      </div>
                      <p className="text-xs text-[#71594D]">
                        {locale === "vi"
                          ? "Bánh kem 1 tầng gọn đẹp, ấm cúng cho tiệc sinh nhật gia đình."
                          : "Standard celebration cake. Ideal for centerpieces and family birthdays."}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedTiers(2)}
                      className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                        selectedTiers === 2
                          ? "bg-[#fddccc]/80 border-2 border-[#4C0816] shadow-sm"
                          : "bg-[#FFF8F4] border border-[#7A3E2D]/20 hover:border-[#4C0816]"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-headline font-bold text-sm text-[#280006] flex items-center gap-1.5">
                          <Icon name="dynamic_feed" className="text-[18px]" />
                          {locale === "vi" ? "Bánh 2 tầng" : "2 Tiers Cake"}
                        </span>
                        <span className="font-bold text-xs text-[#4C0816]">+{tierExtraFee.toLocaleString("vi-VN")} VND</span>
                      </div>
                      <p className="text-xs text-[#71594D]">
                        {locale === "vi"
                          ? "Bánh 2 tầng sang trọng (tầng trên 16cm + tầng dưới 22cm)."
                          : "Artisanal double-layer architecture (16cm top + 22cm base tier)."}
                      </p>
                    </button>
                  </div>
                </div>

                
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[#280006] uppercase tracking-wider block">
                      {locale === "vi" ? "Kích thước bánh & Số người ăn" : "Cake Diameter & Serving Size"}
                    </label>
                    <span className="text-[10px] font-bold text-[#C9A45C] bg-[#FFF8F4] px-2 py-0.5 rounded border border-[#7A3E2D]/20">
                      {locale === "vi" ? "Kích thước chuẩn" : "Standard Recipe Matrix"}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {SIZE_OPTIONS.map((sz) => {
                      const isSelected = selectedSizeCm === sz.cm;
                      const liveSize = livePricingMatrix?.sizes?.find((s) => Number(s.diameterCm) === Number(sz.cm));
                      const displayPrice = liveSize?.basePrice !== undefined ? Number(liveSize.basePrice) : sz.basePrice;
                      return (
                        <button
                          key={sz.cm}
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
                            {getServingsText(sz.servings, locale)}
                          </span>
                          <span
                            className={`text-xs font-bold block mt-1 ${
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
                      {locale === "vi" ? "Bảng màu kem pastel" : "Pastel Color Palette"}
                    </label>
                    <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFF8F4] border border-[#7A3E2D]/20">
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-[#7A3E2D]/30 shadow-xs"
                        style={{ backgroundColor: selectedColor.hex }}
                      />
                      <span className="text-[11px] font-bold text-[#4C0816]">
                        {locale === "vi" ? COLOR_VI[selectedColor.name] ?? selectedColor.name : selectedColor.name}
                      </span>
                    </div>
                  </div>

                  
                  <div className="p-3 rounded-2xl bg-[#FFF8F4] border border-[#7A3E2D]/20 flex flex-wrap items-center gap-2">
                    {PASTEL_PALETTE.map((swatch) => {
                      const isSelected = selectedColor.hex.toLowerCase() === swatch.hex.toLowerCase();
                      const swatchLabel = locale === "vi" ? COLOR_VI[swatch.name] ?? swatch.name : swatch.name;
                      return (
                        <button
                          key={swatch.name}
                          type="button"
                          onClick={() => setSelectedColor(swatch)}
                          title={`${swatchLabel} (${swatch.hex})`}
                          className={`relative w-8 h-8 rounded-full transition-all flex items-center justify-center cursor-pointer ${
                            swatch.border ? "border border-[#7A3E2D]/30" : "border border-black/5"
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
                      title={locale === "vi" ? "Chọn màu tùy ý..." : "Custom shade picker..."}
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
                    <span className="text-[#71594D]">{locale === "vi" ? "Số tầng:" : "Tier Architecture:"}</span>
                    <strong className="text-[#280006]">
                      {locale === "vi"
                        ? selectedTiers === 1
                          ? "1 tầng"
                          : "2 tầng"
                        : selectedTiers === 1
                        ? "1 Tier"
                        : "2 Tiers"}
                    </strong>
                  </li>
                  <li className="flex justify-between pb-2 border-b border-[#7A3E2D]/10">
                    <span className="text-[#71594D]">{locale === "vi" ? "Kích thước & khẩu phần:" : "Diameter & Servings:"}</span>
                    <strong className="text-[#280006]">
                      {selectedSizeCm} cm ({getServingsText(currentSizeObj.servings, locale)})
                    </strong>
                  </li>
                  <li className="flex justify-between pb-2 border-b border-[#7A3E2D]/10">
                    <span className="text-[#71594D]">{locale === "vi" ? "Hương vị cốt bánh:" : "Sponge Flavor:"}</span>
                    <strong className="text-[#280006]">
                      {locale === "vi" ? SPONGE_VI[selectedSponge.id]?.name ?? selectedSponge.name : selectedSponge.name}
                    </strong>
                  </li>
                  <li className="flex justify-between pb-2 border-b border-[#7A3E2D]/10">
                    <span className="text-[#71594D]">{locale === "vi" ? "Màu kem phủ:" : "Frosting Tone:"}</span>
                    <div className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-full border border-black/10" style={{ backgroundColor: selectedColor.hex }} />
                      <strong className="text-[#280006]">
                        {locale === "vi" ? COLOR_VI[selectedColor.name] ?? selectedColor.name : selectedColor.name}
                      </strong>
                    </div>
                  </li>
                  <li className="flex justify-between pb-2 border-b border-[#7A3E2D]/10">
                    <span className="text-[#71594D]">{locale === "vi" ? "Chữ viết trên bánh:" : "Board Lettering:"}</span>
                    <strong className="text-[#4C0816] italic">
                      {letteringText.trim()
                        ? `“${letteringText.trim()}”`
                        : locale === "vi"
                        ? "Không có"
                        : "None"}
                    </strong>
                  </li>
                </ul>

                <div className="space-y-2 pt-2 border-t border-[#7A3E2D]/15">
                  <div className="flex justify-between text-xs text-[#544243]">
                    <span>
                      {locale === "vi" ? `Bánh nền (${selectedSizeCm}cm):` : `Base Tier (${selectedSizeCm}cm):`}
                    </span>
                    <span className="font-bold">{currentSizeObj.basePrice.toLocaleString("vi-VN")} VND</span>
                  </div>
                  {tierExtraFee > 0 && (
                    <div className="flex justify-between text-xs text-[#544243]">
                      <span>
                        {locale === "vi" ? "Phụ thu bánh 2 tầng (trụ đỡ):" : "2-Tier Dowel Reinforcement:"}
                      </span>
                      <span className="font-bold">+{tierExtraFee.toLocaleString("vi-VN")} VND</span>
                    </div>
                  )}
                  {spongeSurcharge > 0 && (
                    <div className="flex justify-between text-xs text-[#544243]">
                      <span>
                        {locale === "vi"
                          ? `Phụ thu vị (${SPONGE_VI[selectedSponge.id]?.name ?? selectedSponge.name}):`
                          : `Sponge Surcharge (${selectedSponge.name}):`}
                      </span>
                      <span className="font-bold">+{spongeSurcharge.toLocaleString("vi-VN")} VND</span>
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
    const isOccasionFromPrompt =
      creationMode === "PROMPT_VOICE" &&
      specSources.occasion === "prompt" &&
      effectiveOccasion === promptSpecs?.occasion;
    const isArchitectureFromPrompt =
      creationMode === "PROMPT_VOICE" &&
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
        const sp = SPONGE_FLAVORS.find((s) => s.id === spongeId);
        if (!sp) return spongeId;
        return locale === "vi" ? SPONGE_VI[sp.id]?.name ?? sp.name : sp.name;
      };
      const formatOccasionLabel = (occ: string) =>
        locale === "vi" ? OCCASION_VI[occ] ?? occ : occ;
      const formatArchLabel = (tiers: number, cm: number) =>
        `${tiers} ${tiers === 1 ? t.studio.tierSingular : t.studio.tierPlural} (${cm}cm)`;

      const explicitColor =
        typeof promptSpecs.explicitExtracted?.frosting_color === "string"
          ? resolveFrostingColor(promptSpecs.explicitExtracted.frosting_color).name
          : promptSpecs.frostingColorName;
      if (selectedColor.name !== explicitColor || selectedColor.name !== promptSpecs.frostingColorName) {
        mentionedParts.push(formatColorLabel(explicitColor));
        confirmedParts.push(formatColorLabel(selectedColor.name));
      }

      const explicitTiers =
        promptSpecs.explicitExtracted?.tiers !== undefined
          ? Number(promptSpecs.explicitExtracted.tiers) >= 2
            ? 2
            : 1
          : promptSpecs.tiers;
      const explicitDiameter =
        promptSpecs.explicitExtracted?.diameter_cm !== undefined
          ? resolveArchitecture(explicitTiers, promptSpecs.explicitExtracted.diameter_cm).diameterCm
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
          ? resolveSpongeFlavor(promptSpecs.explicitExtracted.sponge_flavor).id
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
            <div className="hidden sm:flex items-center gap-1.5 text-[#2D6A4F]">
              <Icon name="verified" className="text-[16px]" />
              <span>{locale === "vi" ? "Tiệm bánh Đà Nẵng" : "Da Nang Central Kitchen #09"}</span>
            </div>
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
              <p className="text-xs sm:text-sm text-[#71594D] max-w-lg leading-relaxed">
                {locale === "vi"
                  ? "Hãy kiểm tra lại các lựa chọn trước khi tiệm tạo các mẫu bánh phác thảo 2D dành riêng cho bạn."
                  : "Review your custom selections before we craft clean 2D concept sketches tailored for your Da Nang celebration."}
              </p>
            </div>

            
            <div className="w-full rounded-2xl bg-[#F9F2EE] p-2 flex flex-col gap-2">
              
              <div className="p-4 bg-gradient-to-r from-[#FFF8F4] to-[#fddccc]/40 rounded-xl border border-[#C9A45C]/40 shadow-xs space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#C9A45C] animate-pulse" />
                    <span className="text-xs font-bold text-[#4C0816] uppercase tracking-wider flex items-center gap-1.5">
                      <Icon name="psychology" className="text-[16px] text-[#4C0816]" />
                      {creationMode === "FORM_SPECS"
                        ? locale === "vi"
                          ? "Từ Cách 1: Chọn theo mẫu form"
                          : "Derived from Option 1: Form Specs"
                        : locale === "vi"
                        ? "Từ Cách 2: Giọng nói & Mô tả"
                        : "Derived from Option 2: Natural Voice & Prompt"}
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#4C0816] text-[#FFDEA4] text-[10px] font-bold">
                    {creationMode === "FORM_SPECS"
                      ? locale === "vi"
                        ? "Đã chọn"
                        : "Verified"
                      : locale === "vi"
                      ? "Gợi ý phù hợp"
                      : "Smart Recommendation"}
                  </span>
                </div>

                {creationMode === "PROMPT_VOICE" && (
                  <>
                    <p className="text-xs sm:text-sm font-semibold text-[#280006] italic bg-white/90 p-3 rounded-xl border border-[#7A3E2D]/15">
                      &ldquo;{promptText || (locale === "vi" ? "Chưa nhập mô tả" : "No prompt entered")}&rdquo;
                    </p>
                    {detectedThemeDisplay && (
                      <div className="inline-flex flex-wrap items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#7A3E2D]/20 text-xs text-[#4C0816]">
                        <span className="font-semibold text-[#71594D]">{t.studio.detectedThemePrefix}</span>
                        <span className="font-bold text-[#4C0816]">{detectedThemeDisplay}</span>
                      </div>
                    )}
                    {extractErrorBanner ? (
                      <div className="bg-[#FFF8F4] px-3.5 py-2.5 rounded-xl border border-[#7A3E2D]/25 text-xs text-[#71594D]">
                        {t.studio.extractErrorNotice}
                      </div>
                    ) : (
                      <div className="bg-[#D8F3DC]/70 p-3 rounded-xl border border-[#2D6A4F]/20 text-xs text-[#2D6A4F] flex items-start gap-2">
                        <Icon name="tips_and_updates" className="text-[18px] shrink-0 mt-0.5" />
                        <div className="leading-relaxed">
                          <strong>
                            {locale === "vi"
                              ? "Gợi ý thông số từ mô tả của bạn:"
                              : "Extracted Details & Suggestions:"}
                          </strong>
                          <ul className="list-disc list-inside mt-1 space-y-0.5 text-[11px] text-[#2D6A4F]">
                            <li>
                              {locale === "vi" ? "Dịp kỷ niệm:" : "Celebration Occasion:"}{" "}
                              <strong>{locale === "vi" ? OCCASION_VI[effectiveOccasion] ?? effectiveOccasion : effectiveOccasion}</strong>{" "}
                              <em>({specExplanations.occasion || (locale === "vi" ? "Phù hợp theo dịp lễ" : "Theme matched to celebration")})</em>
                            </li>
                            <li>
                              {locale === "vi" ? "Chữ viết trên bánh:" : "Board Inscription:"}{" "}
                              {letteringText ? (
                                <strong>&ldquo;{letteringText}&rdquo;</strong>
                              ) : (
                                <em>
                                  {locale === "vi"
                                    ? "Không có (Tuỳ chọn — có thể để trống hoặc nhập bên dưới)"
                                    : "None (Optional — leave empty or customize below)"}
                                </em>
                              )}{" "}
                              {specExplanations.lettering && <em>({specExplanations.lettering})</em>}
                            </li>
                            <li>
                              {locale === "vi" ? "Màu kem phủ:" : "Frosting Tone:"}{" "}
                              <strong>{locale === "vi" ? COLOR_VI[selectedColor.name] ?? selectedColor.name : selectedColor.name}</strong>{" "}
                              <em>({specExplanations.frosting || (locale === "vi" ? "Màu sắc hài hòa tự nhiên" : "Matched to theme & natural palette")})</em>
                            </li>
                            <li>
                              {locale === "vi" ? "Hương vị cốt bánh:" : "Sponge Flavor:"}{" "}
                              <strong>{locale === "vi" ? SPONGE_VI[selectedSponge.id]?.name ?? selectedSponge.name : selectedSponge.name}</strong>{" "}
                              <em>({specExplanations.sponge || (locale === "vi" ? "Cốt bánh bông lan mềm xốp" : "Standard airy chiffon base")})</em>
                            </li>
                            <li>
                              {locale === "vi" ? "Kiểu dáng:" : "Architecture:"}{" "}
                              <strong>
                                {locale === "vi"
                                  ? `${selectedTiers === 1 ? "1 tầng" : "2 tầng"} (${selectedSizeCm}cm)`
                                  : `${selectedTiers === 1 ? "1 Tier" : "2 Tiers"} (${selectedSizeCm}cm)`}
                              </strong>{" "}
                              <em>({specExplanations.architecture || (locale === "vi" ? "Kích thước tiêu chuẩn" : "Standard celebration sizing")})</em>
                            </li>
                          </ul>
                        </div>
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

              
              <div className="flex items-center justify-between p-3.5 bg-white rounded-xl shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#fddccc] text-[#4C0816] flex items-center justify-center">
                    <Icon name="cake" className="text-[18px]" />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-semibold text-[#71594D]">
                      {locale === "vi" ? "Kích thước & Số tầng" : "Size & Architecture"}
                    </span>
                    {isArchitectureFromPrompt && (
                      <span className="px-2 py-0.5 rounded-full bg-[#FFF8F4] border border-[#7A3E2D]/20 text-[10px] font-medium text-[#71594D]">
                        {t.studio.fromYourDescriptionTag}
                      </span>
                    )}
                  </div>
                </div>
                <select
                  value={`${selectedTiers}-${selectedSizeCm}`}
                  onChange={(e) => {
                    const [tiersStr, sizeStr] = e.target.value.split("-");
                    const tiersVal = parseInt(tiersStr) as 1 | 2;
                    const sizeVal = parseInt(sizeStr);
                    setSelectedTiers(tiersVal);
                    setSelectedSizeCm(sizeVal);
                    setSpecExplanations((prev) => ({
                      ...prev,
                      architecture:
                        locale === "vi"
                          ? `Kích thước đã chọn: ${tiersVal} tầng (${sizeVal}cm)`
                          : `Customized sizing: ${tiersVal} Tier (${sizeVal}cm) celebration architecture`,
                    }));
                  }}
                  className="px-3 py-1.5 rounded-xl border border-[#7A3E2D]/20 bg-[#FFF8F4] text-xs font-bold text-[#280006] outline-none focus:border-[#4C0816] cursor-pointer"
                >
                  <option value="1-16">
                    {locale === "vi" ? "1 tầng • 16cm (4–6 phần)" : "1 Tier • 16cm (4–6 servings)"}
                  </option>
                  <option value="1-20">
                    {locale === "vi" ? "1 tầng • 20cm (8–10 phần)" : "1 Tier • 20cm (8–10 servings)"}
                  </option>
                  <option value="1-24">
                    {locale === "vi" ? "1 tầng • 24cm (12–15 phần)" : "1 Tier • 24cm (12–15 servings)"}
                  </option>
                  <option value="1-28">
                    {locale === "vi" ? "1 tầng • 28cm (16–20 phần)" : "1 Tier • 28cm (16–20 servings)"}
                  </option>
                  <option value="2-20">
                    {locale === "vi" ? "2 tầng • 16+20cm (+40,000 VND)" : "2 Tiers • 16+20cm (+40,000 VND)"}
                  </option>
                  <option value="2-24">
                    {locale === "vi" ? "2 tầng • 16+24cm (+40,000 VND)" : "2 Tiers • 16+24cm (+40,000 VND)"}
                  </option>
                  <option value="2-28">
                    {locale === "vi" ? "2 tầng • 20+28cm (+40,000 VND)" : "2 Tiers • 20+28cm (+40,000 VND)"}
                  </option>
                </select>
              </div>

              
              <div className="flex items-center justify-between p-3.5 bg-white rounded-xl shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#fddccc] text-[#4C0816] flex items-center justify-center">
                    <Icon name="bakery_dining" className="text-[18px]" />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-semibold text-[#71594D]">
                      {locale === "vi" ? "Hương vị cốt bánh" : "Sponge Flavor"}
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
                    const sp = SPONGE_FLAVORS.find((s) => s.id === e.target.value);
                    if (sp) {
                      setSelectedSponge(sp);
                      setSpecExplanations((prev) => ({
                        ...prev,
                        sponge:
                          locale === "vi"
                            ? `Cốt bánh: ${SPONGE_VI[sp.id]?.name ?? sp.name}`
                            : `Custom internal crumb: ${sp.name} — exterior celebratory theme fully preserved`,
                      }));
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl border border-[#7A3E2D]/20 bg-[#FFF8F4] text-xs font-bold text-[#280006] outline-none focus:border-[#4C0816] cursor-pointer"
                >
                  {SPONGE_FLAVORS.map((sp) => {
                    const liveSp = livePricingMatrix?.sponges?.find((s) => s.name.toLowerCase() === sp.name.toLowerCase());
                    const surcharge = liveSp?.surchargePrice !== undefined ? Number(liveSp.surchargePrice) : sp.surcharge;
                    return (
                      <option key={sp.id} value={sp.id}>
                        {locale === "vi" ? SPONGE_VI[sp.id]?.name ?? sp.name : sp.name}{" "}
                        {surcharge > 0
                          ? `(+${surcharge.toLocaleString("vi-VN")} VND)`
                          : locale === "vi"
                          ? "(Tiêu chuẩn +0 VND)"
                          : "(Standard +0 VND)"}
                      </option>
                    );
                  })}
                </select>
              </div>

              
              <div className="flex items-center justify-between p-3.5 bg-white rounded-xl shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#fddccc] text-[#4C0816] flex items-center justify-center">
                    <Icon name="palette" className="text-[18px]" />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-semibold text-[#71594D]">
                      {locale === "vi" ? "Màu kem phủ" : "Artisanal Frosting"}
                    </span>
                    {isFrostingFromPrompt && (
                      <span className="px-2 py-0.5 rounded-full bg-[#FFF8F4] border border-[#7A3E2D]/20 text-[10px] font-medium text-[#71594D]">
                        {t.studio.fromYourDescriptionTag}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className="w-4 h-4 rounded-full border border-[#7A3E2D]/30 shadow-xs shrink-0"
                    style={{ backgroundColor: selectedColor.dotColor }}
                  />
                  <select
                    value={selectedColor.name}
                    onChange={(e) => {
                      const clr = PASTEL_PALETTE.find((c) => c.name === e.target.value);
                      if (clr) {
                        setSelectedColor(clr);
                        setSpecExplanations((prev) => ({
                          ...prev,
                          frosting:
                            locale === "vi"
                              ? `Màu kem phủ: ${COLOR_VI[clr.name] ?? clr.name}`
                              : `Custom exterior tone: ${clr.name} buttercream base coat`,
                        }));
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl border border-[#7A3E2D]/20 bg-[#FFF8F4] text-xs font-bold text-[#280006] outline-none focus:border-[#4C0816] cursor-pointer"
                  >
                    {PASTEL_PALETTE.map((c) => (
                      <option key={c.name} value={c.name}>
                        {locale === "vi" ? COLOR_VI[c.name] ?? c.name : c.name}
                      </option>
                    ))}
                  </select>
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
                  {currentSizeObj.basePrice.toLocaleString("vi-VN")} VND
                </span>
              </div>
              {tierExtraFee > 0 && (
                <div className="flex justify-between text-xs text-[#544243]">
                  <span>
                    {locale === "vi" ? "Nâng cấp bánh 2 tầng:" : "Structural Tiers Upgrade (2 Tiers):"}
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
                  ? "* Tạo bản phác thảo 2D hoàn toàn miễn phí. Bạn có thể tùy chọn thêm nến, phụ kiện và ruy băng ở bước tiếp theo."
                  : "* Free instant 2D sketch generation. You can freely customize candles, artisanal toppers, and satin ribbons in the subsequent decorating studio."}
              </p>
            </div>

            {hasPromptDivergence && (
              <div className="rounded-xl border border-[#7A3E2D]/20 bg-[#FFF8F4] px-4 py-2.5 text-xs text-[#544243] flex flex-wrap items-center justify-between gap-2">
                <span>
                  {t.studio.youMentionedPrefix}{" "}
                  <strong className="font-semibold text-[#4C0816]">{mentionedParts.join(" · ")}</strong>.{" "}
                  {t.studio.willUseConfirmedPrefix}{" "}
                  <strong className="font-semibold text-[#280006]">{confirmedParts.join(" · ")}</strong>.
                </span>
                <button
                  type="button"
                  onClick={handleRestorePromptSpecs}
                  className="text-xs font-bold text-[#4C0816] underline underline-offset-2 hover:text-[#280006] transition-colors cursor-pointer shrink-0"
                >
                  {t.studio.useDescriptionInsteadBtn}
                </button>
              </div>
            )}

            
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

          
          <div className="w-full max-w-2xl mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
            <div className="flex items-center justify-center gap-2 p-3 bg-white rounded-xl border border-[#7A3E2D]/15 shadow-xs">
              <Icon name="palette" className="text-[#4C0816] text-[18px]" />
              <span className="text-xs font-bold text-[#280006]">
                {locale === "vi" ? "Miễn phí tạo phác thảo" : "Zero Cost for Sketches"}
              </span>
            </div>
            <div className="flex items-center justify-center gap-2 p-3 bg-white rounded-xl border border-[#7A3E2D]/15 shadow-xs">
              <Icon name="verified_user" className="text-[#4C0816] text-[18px]" />
              <span className="text-xs font-bold text-[#280006]">
                {locale === "vi" ? "Thợ bánh kiểm duyệt" : "Baker Feasibility Checked"}
              </span>
            </div>
            <div className="flex items-center justify-center gap-2 p-3 bg-white rounded-xl border border-[#7A3E2D]/15 shadow-xs">
              <Icon name="qr_code_2" className="text-[#4C0816] text-[18px]" />
              <span className="text-xs font-bold text-[#280006]">
                {locale === "vi" ? "Thanh toán VietQR an toàn" : "Verified VietQR Deposit"}
              </span>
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

              
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setStage("CONFIRM_SPECS")}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#71594D] hover:text-[#4C0816] transition-colors hover:underline cursor-pointer"
                >
                  <Icon name="edit_note" className="text-[16px]" />
                  <span>
                    {locale === "vi"
                      ? "Cần chỉnh lại? Quay lại sửa thông số"
                      : "Need to change something? Edit Specifications"}
                  </span>
                </button>
              </div>
            </div>

            
            <div className="w-full max-w-lg mx-auto mt-4 mb-6">
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-6 text-xs text-[#544243] text-center">
                <div className="flex items-center gap-1">
                  <Icon name="check_circle" className="text-[16px] text-[#2D6A4F]" />
                  <span>{locale === "vi" ? "Miễn phí tạo bản phác thảo" : "Zero Upfront Cost for Sketches"}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Icon name="check_circle" className="text-[16px] text-[#2D6A4F]" />
                  <span>{locale === "vi" ? "Thợ bánh kiểm duyệt kỹ" : "Real Baker Feasibility Checked"}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Icon name="check_circle" className="text-[16px] text-[#2D6A4F]" />
                  <span>{locale === "vi" ? "Hoàn thành trong vài giây" : "Ready in Seconds"}</span>
                </div>
              </div>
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
                  onClick={() => setStage("CONFIRM_SPECS")}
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
                {locale === "vi"
                  ? selectedTiers === 1
                    ? "1 tầng"
                    : "2 tầng"
                  : selectedTiers === 1
                  ? "Single Tier"
                  : "Double Tier"}{" "}
                • {selectedSizeCm}cm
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
                          <strong>{locale === "vi" ? "Số tầng & kích thước:" : "Tier Architecture:"}</strong>{" "}
                          {locale === "vi"
                            ? selectedTiers === 1
                              ? "1 tầng"
                              : "2 tầng"
                            : selectedTiers === 1
                            ? "1 Tier"
                            : "2 Tiers"}{" "}
                          ({selectedSizeCm}cm) • {getServingsText(currentSizeObj.servings, locale)}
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
                            <strong>{locale === "vi" ? "Kết cấu:" : "Structure:"}</strong>{" "}
                            {locale === "vi"
                              ? selectedTiers === 1
                                ? "1 tầng"
                                : "2 tầng"
                              : selectedTiers === 1
                              ? "1 Tier"
                              : "2 Tiers"}{" "}
                            • {selectedSizeCm}cm ({getServingsText(currentSizeObj.servings, locale)})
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
                onClick={() => setStage("CONFIRM_SPECS")}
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

  const filteredAccessories =
    activeAccessoryCategory === "All"
      ? effectiveAccessories
      : effectiveAccessories.filter((acc) => acc.category === activeAccessoryCategory);

  if (stage === "DECORATING_CANVAS") {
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

      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-6">
        
        <div className="w-full bg-[#f3ede9] rounded-2xl p-3 sm:p-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-semibold text-[#71594D]">
              <Link href="/home" className="hover:text-[#4C0816] transition-colors">
                {t.header.navHome}
              </Link>
              <Icon name="chevron_right" className="text-[14px]" />
              <button
                type="button"
                onClick={() => setStage("CHOOSE_CONCEPT")}
                className="hover:text-[#4C0816] transition-colors cursor-pointer"
              >
                {t.studio.breadcrumbStudio}
              </button>
              <Icon name="chevron_right" className="text-[14px]" />
              <span className="text-[#4C0816] font-bold">{t.studio.step4Label}</span>
            </nav>

            
            <div className="flex items-center gap-2 sm:gap-3">
              
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#eee7e3] text-[#1D1B19]">
                <span className="w-4 h-4 rounded-full bg-[#2D6A4F] text-white flex items-center justify-center text-[10px] font-bold">
                  ✓
                </span>
                <span className="text-xs font-semibold hidden sm:inline text-[#544243]">{t.studio.step1Label}</span>
              </div>
              
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#eee7e3] text-[#1D1B19]">
                <span className="w-4 h-4 rounded-full bg-[#2D6A4F] text-white flex items-center justify-center text-[10px] font-bold">
                  ✓
                </span>
                <span className="text-xs font-semibold hidden sm:inline text-[#544243]">{t.studio.step2Label}</span>
              </div>
              
              <button
                type="button"
                onClick={() => setStage("CHOOSE_CONCEPT")}
                className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#eee7e3] text-[#1D1B19] hover:bg-[#EDCDBE] transition-colors cursor-pointer"
              >
                <span className="w-4 h-4 rounded-full bg-[#2D6A4F] text-white flex items-center justify-center text-[10px] font-bold">
                  ✓
                </span>
                <span className="text-xs font-semibold hidden sm:inline text-[#544243]">{t.studio.step3Label}</span>
              </button>
              
              <div className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#4C0816] text-[#FFF8F4] shadow-sm">
                <Icon name="palette" className="text-[15px] text-[#C9A45C]" />
                <span className="text-xs font-bold tracking-wide">{t.studio.step4Label}</span>
              </div>
            </div>
          </div>
        </div>

        
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 bg-white p-6 sm:p-8 rounded-3xl border border-[#7A3E2D]/15 shadow-sm">
          <div className="flex flex-col gap-1.5 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#4C0816]" />
              <span className="text-xs uppercase tracking-widest text-[#71594D] font-bold">
                {locale === "vi" ? "Bàn trang trí bánh 2D" : "2D Interactive Decorating Table"}
              </span>
            </div>
            <h1 className="font-headline text-2xl sm:text-4xl font-extrabold text-[#4C0816] leading-tight">
              {locale === "vi" ? "Trang trí thêm cho chiếc bánh của bạn" : "Personalize Your 2D Birthday Cake"}
            </h1>
            <p className="text-xs sm:text-sm text-[#544243]">
              {locale === "vi"
                ? "Chọn thêm nến, phụ kiện và trái cây tươi có sẵn tại tiệm. Giá bánh được cập nhật ngay lập tức."
                : "Add in-stock candles, toppers, and fresh accents onto your cake canvas. Pricing calculates in real time."}
            </p>
          </div>
        </div>

        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          <aside className="lg:col-span-3 flex flex-col gap-4 bg-white rounded-3xl p-4 sm:p-5 border border-[#7A3E2D]/15 shadow-sm">
            <div className="flex flex-col gap-1 pb-2 bg-[#F9F2EE] p-3 rounded-2xl">
              <div className="flex items-center justify-between">
                <span className="font-headline font-bold text-base text-[#4C0816]">
                  {locale === "vi" ? "Phụ kiện & Topping có sẵn" : "In-Stock Toppings"}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#D8F3DC] text-[#2D6A4F]">
                  {locale === "vi" ? "Tươi & Sẵn có" : "Fresh & Ready"}
                </span>
              </div>
              <p className="text-[11px] text-[#71594D]">
                {locale === "vi"
                  ? "Phụ kiện và trái cây tươi sẵn sàng gắn lên bánh."
                  : "Physical atelier accessories & toppings ready for attachment."}
              </p>
            </div>

            
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-thin">
              {([
                "All",
                "Jams & Raisins",
                "Fresh Fruits",
                "Candies & Sweets",
                "Stickers",
                "Ribbons",
                "Candles",
                "Toppers",
              ] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveAccessoryCategory(cat)}
                  className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    activeAccessoryCategory === cat
                      ? "bg-[#4C0816] text-white shadow-xs"
                      : "bg-[#f3ede9] text-[#544243] hover:bg-[#EDCDBE]"
                  }`}
                >
                  {locale === "vi" ? ACCESSORY_CAT_VI[cat] : cat}
                </button>
              ))}
            </div>

            
            <div className="flex flex-col gap-2.5 max-h-[560px] overflow-y-auto pr-1 scrollbar-thin">
              {filteredAccessories.map((item) => {
                const isPlaced = attachedAccessories.includes(item.id);
                const itemVi = ACCESSORY_VI[item.id];
                const itemName = locale === "vi" ? itemVi?.name ?? item.name : item.name;
                const itemStock = locale === "vi" ? itemVi?.stockText ?? item.stockText : item.stockText;
                return (
                  <div
                    key={item.id}
                    className={`p-3 rounded-2xl flex flex-col gap-2 transition-all ${
                      isPlaced
                        ? "bg-[#EDCDBE]/35 border border-[#7A3E2D]/20 shadow-xs"
                        : "bg-[#F9F2EE] hover:bg-[#f3ede9] border border-transparent"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 w-full">
                      <div className="flex items-center gap-2.5">
                        <div className="w-12 h-12 rounded-xl bg-white overflow-hidden flex items-center justify-center relative shadow-inner shrink-0 border border-[#7A3E2D]/10">
                          {item.iconVisual ? (
                            <span className="text-2xl select-none">{item.iconVisual}</span>
                          ) : (
                            <Image src={item.imgUrl} alt={itemName} fill className="object-cover" />
                          )}
                        </div>
                        <div className="flex flex-col text-left">
                          <span className="text-xs font-bold text-[#1D1B19] leading-snug">{itemName}</span>
                          <span className="text-xs font-semibold text-[#4C0816] mt-0.5">
                            +{item.price.toLocaleString("vi-VN")} VND
                          </span>
                          <span className="text-[10px] text-[#2D6A4F] font-medium">{itemStock}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleAccessory(item.id)}
                        className={`h-8 px-2.5 rounded-full text-xs font-bold flex items-center gap-1 transition-all cursor-pointer shrink-0 ${
                          isPlaced
                            ? "bg-[#4C0816] text-white shadow-xs"
                            : "bg-white text-[#4C0816] border border-[#7A3E2D]/20 hover:bg-[#4C0816] hover:text-white"
                        }`}
                        title={
                          isPlaced
                            ? locale === "vi"
                              ? "Gỡ khỏi bánh"
                              : "Remove from cake"
                            : locale === "vi"
                            ? "Thêm vào bánh"
                            : "Add to cake"
                        }
                      >
                        {isPlaced ? (
                          <>
                            <Icon name="check" className="text-[14px]" />
                            <span>{locale === "vi" ? "Đã chọn" : "Placed"}</span>
                          </>
                        ) : (
                          <>
                            <Icon name="add" className="text-[16px]" />
                            <span>{locale === "vi" ? "Thêm" : "Add"}</span>
                          </>
                        )}
                      </button>
                    </div>

                    
                    {item.category === "Ribbons" && (
                      <div className="pt-2 border-t border-[#7A3E2D]/15 flex flex-col gap-1.5 w-full">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-[#71594D]">
                            {locale === "vi" ? "Chọn màu ruy băng:" : "Select Ribbon Color:"}
                          </span>
                          <span className="font-semibold text-[#4C0816]">
                            {locale === "vi" ? COLOR_VI[ribbonColorName] ?? ribbonColorName : ribbonColorName}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {RIBBON_COLOR_OPTIONS.map((rc) => (
                            <button
                              key={rc.name}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setRibbonColor(rc.hex);
                                setRibbonColorName(rc.name);
                              }}
                              title={locale === "vi" ? COLOR_VI[rc.name] ?? rc.name : rc.name}
                              className={`w-5 h-5 rounded-full border transition-all cursor-pointer ${
                                ribbonColor === rc.hex
                                  ? "ring-2 ring-offset-1 ring-[#4C0816] scale-110 border-white"
                                  : "border-black/15 hover:scale-105"
                              }`}
                              style={{ backgroundColor: rc.hex }}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            
            <div className="p-3 bg-[#F9F2EE] rounded-2xl flex items-start gap-2 mt-2 border border-[#7A3E2D]/15">
              <Icon name="construction" className="text-[#71594D] text-[18px] shrink-0 mt-0.5" />
              <p className="text-[11px] text-[#71594D] leading-snug">
                {locale === "vi"
                  ? "Cần bảng tên mica khắc riêng? Tiệm nhận làm bảng tên theo yêu cầu khi đặt trước 24 giờ."
                  : "Need a custom acrylic name topper? Our team crafts custom laser-cut toppers with 24h advance notice."}
              </p>
            </div>
          </aside>

          
          <section className="lg:col-span-5 flex flex-col gap-3 bg-white rounded-3xl p-4 sm:p-5 border border-[#7A3E2D]/15 shadow-sm relative min-h-[580px]">
            
            <div className="w-full flex flex-wrap items-center justify-between gap-2 bg-[#f3ede9] p-1.5 rounded-2xl shadow-xs">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleUndoDraw}
                  className="w-8 h-8 rounded-xl bg-white text-[#1D1B19] flex items-center justify-center hover:bg-[#eee7e3] transition-colors shadow-xs cursor-pointer"
                  title={locale === "vi" ? "Hoàn tác nét vẽ" : "Undo Stroke"}
                >
                  <Icon name="undo" className="text-[18px]" />
                </button>
                <button
                  type="button"
                  onClick={handleRedoDraw}
                  className="w-8 h-8 rounded-xl bg-white text-[#1D1B19] flex items-center justify-center hover:bg-[#eee7e3] transition-colors shadow-xs cursor-pointer"
                  title={locale === "vi" ? "Làm lại nét vẽ" : "Redo Stroke"}
                >
                  <Icon name="redo" className="text-[18px]" />
                </button>
                <div className="w-px h-5 bg-[#7A3E2D]/20 mx-1" />
                <button
                  type="button"
                  onClick={() => setZoomLevel((prev) => Math.max(prev - 10, 70))}
                  className="w-8 h-8 rounded-xl bg-white text-[#1D1B19] flex items-center justify-center hover:bg-[#eee7e3] transition-colors text-xs font-bold shadow-xs cursor-pointer"
                  title={locale === "vi" ? "Thu nhỏ" : "Zoom Out"}
                >
                  -
                </button>
                <span className="text-xs font-bold px-1.5 text-[#71594D]">{zoomLevel}%</span>
                <button
                  type="button"
                  onClick={() => setZoomLevel((prev) => Math.min(prev + 10, 130))}
                  className="w-8 h-8 rounded-xl bg-white text-[#1D1B19] flex items-center justify-center hover:bg-[#eee7e3] transition-colors text-xs font-bold shadow-xs cursor-pointer"
                  title={locale === "vi" ? "Phóng to" : "Zoom In"}
                >
                  +
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setZoomLevel(100)}
                  className="w-8 h-8 rounded-xl bg-white text-[#1D1B19] flex items-center justify-center hover:bg-[#eee7e3] transition-colors shadow-xs cursor-pointer"
                  title={locale === "vi" ? "Căn giữa" : "Snap to Center"}
                >
                  <Icon name="filter_center_focus" className="text-[18px]" />
                </button>

                
                <button
                  type="button"
                  onClick={() => {
                    setIsDrawMode((prev) => !prev);
                    if (!isDrawMode) {
                      setToastNotification({
                        title: locale === "vi" ? "Đã bật chế độ vẽ màu pastel" : "Pastel Sketch Studio Active",
                        detail:
                          locale === "vi"
                            ? "Vẽ & tô màu trực tiếp lên bánh bằng bảng màu pastel."
                            : "Draw & color on the cake with our recommended pastel palette.",
                      });
                      setTimeout(() => setToastNotification(null), 2500);
                    }
                  }}
                  className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all shadow-xs cursor-pointer ${
                    isDrawMode
                      ? "bg-[#4C0816] text-[#FFF8F4] ring-2 ring-[#C9A45C] shadow-md"
                      : "bg-white text-[#1D1B19] hover:bg-[#eee7e3]"
                  }`}
                  title={locale === "vi" ? "Vẽ & tô màu pastel" : "Draw & Color with Recommended Pastel Palette"}
                >
                  <Icon name="palette" className="text-[18px]" />
                </button>

                <button
                  type="button"
                  onClick={handleClearAccessories}
                  className="w-8 h-8 rounded-xl bg-white text-[#ba1a1a] flex items-center justify-center hover:bg-[#ffdad6] transition-colors shadow-xs cursor-pointer"
                  title={locale === "vi" ? "Xóa tất cả phụ kiện" : "Clear Toppings"}
                >
                  <Icon name="delete" className="text-[18px]" />
                </button>
                <div className="w-px h-5 bg-[#7A3E2D]/20 mx-1" />
                
                <div className="flex bg-[#eee7e3] p-0.5 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setCanvasViewMode("Front")}
                    className={`px-2.5 py-0.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      canvasViewMode === "Front"
                        ? "bg-[#4C0816] text-white shadow-xs"
                        : "text-[#544243] hover:text-[#1D1B19]"
                    }`}
                  >
                    {locale === "vi" ? "Mặt trước" : "Front"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCanvasViewMode("BirdsEye")}
                    className={`px-2.5 py-0.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      canvasViewMode === "BirdsEye"
                        ? "bg-[#4C0816] text-white shadow-xs"
                        : "text-[#544243] hover:text-[#1D1B19]"
                    }`}
                  >
                    {locale === "vi" ? "Nhìn từ trên" : "Bird's-Eye"}
                  </button>
                </div>
              </div>
            </div>

            
            {isDrawMode && (
              <div className="w-full bg-white rounded-2xl p-3 border-2 border-[#C9A45C]/60 shadow-md flex flex-col gap-2.5 animate-in fade-in slide-in-from-top-2 duration-200">
                
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#7A3E2D]/10">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#4C0816] flex items-center gap-1.5 uppercase tracking-wider font-headline">
                      <Icon name="draw" className="text-[18px] text-[#C9A45C]" />
                      {locale === "vi" ? "Bút vẽ & Bắt kem pastel" : "Pastel Pencil & Piping"}
                    </span>
                    <span className="text-[11px] text-[#71594D] hidden md:inline">
                      {locale === "vi"
                        ? "(Vẽ trực tiếp lên mặt bánh với màu pastel dịu mắt)"
                        : "(Draw directly on the cake surface with curated pastel shades)"}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    
                    <button
                      type="button"
                      onClick={() => setDrawTool("pencil")}
                      className={`h-7 px-2.5 rounded-lg flex items-center gap-1 text-xs font-bold transition-all cursor-pointer ${
                        drawTool === "pencil"
                          ? "bg-[#4C0816] text-white shadow-xs"
                          : "bg-[#F9F2EE] text-[#544243] hover:bg-[#eee7e3]"
                      }`}
                    >
                      <Icon name="edit" className="text-[15px]" />
                      <span>{locale === "vi" ? "Bút vẽ" : "Pencil"}</span>
                    </button>

                    
                    <button
                      type="button"
                      onClick={() => setDrawTool("eraser")}
                      className={`h-7 px-2.5 rounded-lg flex items-center gap-1 text-xs font-bold transition-all cursor-pointer ${
                        drawTool === "eraser"
                          ? "bg-[#4C0816] text-white shadow-xs"
                          : "bg-[#F9F2EE] text-[#544243] hover:bg-[#eee7e3]"
                      }`}
                    >
                      <Icon name="ink_eraser" className="text-[15px]" />
                      <span>{locale === "vi" ? "Tẩy" : "Eraser"}</span>
                    </button>

                    <div className="w-px h-4 bg-[#7A3E2D]/20 mx-1" />

                    
                    <div className="flex items-center gap-1 bg-[#F9F2EE] p-0.5 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setDrawSize(2)}
                        className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold transition-all cursor-pointer ${
                          drawSize === 2 ? "bg-white text-[#4C0816] shadow-xs" : "text-[#71594D]"
                        }`}
                        title={locale === "vi" ? "Nét mảnh (2px)" : "Fine Pencil (2px)"}
                      >
                        <div className="w-1 h-1 rounded-full bg-current" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDrawSize(5)}
                        className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold transition-all cursor-pointer ${
                          drawSize === 5 ? "bg-white text-[#4C0816] shadow-xs" : "text-[#71594D]"
                        }`}
                        title={locale === "vi" ? "Nét vừa (5px)" : "Medium Piping (5px)"}
                      >
                        <div className="w-2 h-2 rounded-full bg-current" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDrawSize(12)}
                        className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold transition-all cursor-pointer ${
                          drawSize === 12 ? "bg-white text-[#4C0816] shadow-xs" : "text-[#71594D]"
                        }`}
                        title={locale === "vi" ? "Nét kem to (12px)" : "Cream Swirl (12px)"}
                      >
                        <div className="w-3 h-3 rounded-full bg-current" />
                      </button>
                    </div>

                    <div className="w-px h-4 bg-[#7A3E2D]/20 mx-1" />

                    
                    <button
                      type="button"
                      onClick={handleClearDrawings}
                      className="h-7 px-2 rounded-lg bg-[#fff0ed] text-[#ba1a1a] hover:bg-[#ffd9d4] flex items-center gap-1 text-[11px] font-bold transition-all cursor-pointer"
                      title={locale === "vi" ? "Xóa hết nét vẽ tay" : "Clear all hand-drawn sketch strokes"}
                    >
                      <Icon name="delete_sweep" className="text-[16px]" />
                      <span className="hidden sm:inline">{locale === "vi" ? "Xóa nét" : "Clear Lines"}</span>
                    </button>

                    
                    <button
                      type="button"
                      onClick={() => setIsDrawMode(false)}
                      className="h-7 px-2.5 rounded-lg bg-[#2D6A4F] text-white hover:bg-[#1E4D38] flex items-center gap-1 text-[11px] font-bold transition-all cursor-pointer ml-1"
                    >
                      <Icon name="check" className="text-[15px]" />
                      <span>{locale === "vi" ? "Xong" : "Done"}</span>
                    </button>
                  </div>
                </div>

                
                <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-thin">
                  <span className="text-[11px] font-bold text-[#71594D] uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1">
                    <Icon name="palette" className="text-[14px]" />
                    {locale === "vi" ? "Màu pastel:" : "Pastel Palette:"}
                  </span>
                  <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                    {DRAWING_PASTEL_PALETTE.map((swatch) => {
                      const isSelected = drawColor === swatch.hex && drawTool === "pencil";
                      return (
                        <button
                          key={swatch.name}
                          type="button"
                          onClick={() => {
                            setDrawColor(swatch.hex);
                            setDrawTool("pencil");
                          }}
                          title={`${swatch.name} (${swatch.hex})`}
                          className={`group relative flex items-center justify-center transition-all cursor-pointer shrink-0 ${
                            isSelected ? "scale-110" : "hover:scale-105"
                          }`}
                        >
                          <div
                            className={`w-7 h-7 rounded-full shadow-xs border transition-all ${
                              isSelected
                                ? "ring-2 ring-offset-2 ring-[#4C0816] border-white"
                                : "border-black/10 group-hover:border-black/25"
                            }`}
                            style={{ backgroundColor: swatch.hex }}
                          />
                          {isSelected && (
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                              <Icon
                                name="check"
                                className={`text-[14px] font-bold ${
                                  swatch.hex === "#FFFFFF" || swatch.hex === "#FFF8E7" || swatch.hex === "#FFF9C4"
                                    ? "text-[#4C0816]"
                                    : "text-white"
                                }`}
                              />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            
            <div
              className="relative w-full flex-1 rounded-2xl bg-[#FFF8F4] overflow-hidden flex flex-col items-center justify-center p-6 min-h-[460px] shadow-inner select-none border border-[#7A3E2D]/10"
              style={{
                backgroundImage: "radial-gradient(#dac1c1 0.85px, transparent 0.85px)",
                backgroundSize: "16px 16px",
              }}
            >
              
              <div className="absolute left-4 top-20 bottom-24 flex flex-col items-center justify-between text-[#71594D]">
                <div className="w-2 h-0.5 bg-[#7A3E2D]/30" />
                <span className="[writing-mode:vertical-rl] text-[10px] font-mono font-bold tracking-wider opacity-75">
                  HEIGHT: 120mm
                </span>
                <div className="w-2 h-0.5 bg-[#7A3E2D]/30" />
              </div>

              
              <div
                className="relative w-full max-w-[420px] flex flex-col items-center justify-center mt-4 transition-transform duration-200"
                style={{ transform: `scale(${zoomLevel / 100})` }}
              >
                
                {isDrawMode && (
                  <div className="absolute -top-10 left-1/2 -translate-x-1/2 z-40 bg-[#4C0816]/90 backdrop-blur-md text-white text-[11px] font-bold px-3.5 py-1 rounded-full shadow-lg flex items-center gap-1.5 pointer-events-none border border-[#C9A45C]/50 whitespace-nowrap animate-pulse">
                    <div
                      className="w-2.5 h-2.5 rounded-full border border-white shrink-0"
                      style={{ backgroundColor: drawColor }}
                    />
                    <span>
                      {drawTool === "eraser"
                        ? locale === "vi"
                          ? "Đang dùng Tẩy — kéo lên nét vẽ để xóa"
                          : "Eraser Active — drag on lines to erase"
                        : locale === "vi"
                        ? `Đang vẽ màu ${COLOR_VI[DRAWING_PASTEL_PALETTE.find((p) => p.hex === drawColor)?.name || ""] || "Pastel"}`
                        : `Drawing with ${DRAWING_PASTEL_PALETTE.find((p) => p.hex === drawColor)?.name || "Pastel"}`}
                    </span>
                  </div>
                )}

                
                <canvas
                  ref={drawingCanvasRef}
                  width={480}
                  height={520}
                  onPointerDown={handleStartDrawing}
                  onPointerMove={handleDraw}
                  onPointerUp={handleEndDrawing}
                  onPointerLeave={handleEndDrawing}
                  className={`absolute inset-0 w-full h-full z-30 touch-none select-none ${
                    isDrawMode ? "cursor-crosshair pointer-events-auto" : "pointer-events-none"
                  }`}
                />
                {canvasViewMode === "Front" ? (
                  <>
                    
                    <div className="relative w-72 h-36 flex items-end justify-center pointer-events-none z-20 -mb-4">
                      
                      {attachedAccessories.includes("acc-gold-script") && (
                        <div
                          className="absolute left-14 bottom-2 cursor-move pointer-events-auto group"
                          id="acrylic-topper"
                        >
                          <div className="relative p-2 rounded-lg border border-dashed border-[#C9A45C] bg-white/70 backdrop-blur-xs shadow-xs">
                            
                            <div className="absolute -top-1 -left-1 w-2 h-2 bg-[#C9A45C] rounded-full shadow" />
                            <div className="absolute -top-1 -right-1 w-2 h-2 bg-[#C9A45C] rounded-full shadow" />
                            <div className="absolute -bottom-1 -left-1 w-2 h-2 bg-[#C9A45C] rounded-full shadow" />
                            <div className="absolute -bottom-1 -right-1 w-2 h-2 bg-[#C9A45C] rounded-full shadow" />
                            
                            <div className="flex flex-col items-center">
                              <span
                                className="font-headline text-sm font-extrabold tracking-tight text-[#91681E] drop-shadow-xs select-none"
                                style={{ fontFamily: "var(--font-playfair), serif" }}
                              >
                                Happy Birthday
                              </span>
                              <div className="w-1 h-5 bg-[#C9A45C]/80 rounded-b" />
                            </div>
                          </div>
                        </div>
                      )}

                      
                      {attachedAccessories.includes("acc-tiara-crown") && (
                        <div className="absolute left-20 bottom-8 pointer-events-auto filter drop-shadow">
                          <span className="text-3xl animate-pulse">👑</span>
                        </div>
                      )}

                      
                      {attachedAccessories.includes("acc-laser-plaque") && (
                        <div className="absolute right-20 bottom-6 pointer-events-auto p-1.5 rounded-lg bg-white/90 border border-[#C9A45C] text-[10px] font-bold text-[#91681E] shadow-xs select-none">
                          ✧ Atelier Bespoke ✧
                        </div>
                      )}

                      
                      {attachedAccessories.includes("acc-candle-5") && (
                        <div
                          className="absolute right-14 bottom-2 cursor-move pointer-events-auto"
                          id="candle-topper"
                        >
                          <div className="relative flex flex-col items-center group">
                            
                            <div className="w-3 h-5 rounded-full bg-gradient-to-t from-amber-400 via-yellow-200 to-white shadow-[0_0_12px_#F59E0B] animate-pulse" />
                            <div className="w-0.5 h-1.5 bg-neutral-800" />
                            
                            <div className="w-7 h-10 bg-[#fddccc] rounded-t-md flex items-center justify-center shadow-md border border-[#7A3E2D]/20">
                              <span className="font-headline font-extrabold text-sm text-[#4C0816]">5</span>
                            </div>
                            <div className="w-1.5 h-3 bg-[#e8c176] rounded-b" />
                          </div>
                        </div>
                      )}

                      
                      {attachedAccessories.includes("acc-spiral-candles") && (
                        <div className="absolute right-24 bottom-3 flex items-center gap-1 pointer-events-auto">
                          <span className="text-xl filter drop-shadow">🕯️</span>
                          <span className="text-lg filter drop-shadow">🕯️</span>
                        </div>
                      )}

                      {attachedAccessories.includes("acc-sparkler") && (
                        <div className="absolute left-28 bottom-4 pointer-events-auto animate-bounce">
                          <span className="text-lg">🕯️</span>
                        </div>
                      )}

                      
                      {attachedAccessories.includes("acc-strawberries") && (
                        <div className="absolute left-6 bottom-1 flex items-center gap-1 pointer-events-auto">
                          <span className="text-xl filter drop-shadow">🍓</span>
                          <span className="text-lg filter drop-shadow">🍓</span>
                        </div>
                      )}

                      {attachedAccessories.includes("acc-blueberries") && (
                        <div className="absolute left-16 bottom-1 flex items-center gap-0.5 pointer-events-auto">
                          <span className="text-sm filter drop-shadow">🫐</span>
                          <span className="text-xs filter drop-shadow">🫐</span>
                        </div>
                      )}

                      {attachedAccessories.includes("acc-kiwi-slices") && (
                        <div className="absolute left-24 bottom-1 pointer-events-auto">
                          <span className="text-base filter drop-shadow">🥝</span>
                        </div>
                      )}

                      
                      {attachedAccessories.includes("acc-golden-raisins") && (
                        <div className="absolute right-20 bottom-1 flex items-center gap-0.5 pointer-events-auto">
                          <span className="text-xs filter drop-shadow">🍇</span>
                          <span className="text-xs filter drop-shadow">🍇</span>
                        </div>
                      )}

                      {attachedAccessories.includes("acc-wild-berry-jam") && (
                        <div className="absolute right-28 bottom-1 pointer-events-auto bg-[#BA1A1A]/20 px-2 py-0.5 rounded-full text-[9px] font-bold text-[#4C0816] border border-[#BA1A1A]/30">
                          Berry Glaze
                        </div>
                      )}

                      {attachedAccessories.includes("acc-candied-citrus") && (
                        <div className="absolute left-12 bottom-2 pointer-events-auto">
                          <span className="text-sm filter drop-shadow">🍊</span>
                        </div>
                      )}

                      
                      {attachedAccessories.includes("acc-macarons") && (
                        <div className="absolute right-14 bottom-1 flex items-center gap-0.5 pointer-events-auto">
                          <span className="text-sm filter drop-shadow">🧁</span>
                          <span className="text-xs filter drop-shadow">🧁</span>
                        </div>
                      )}

                      {attachedAccessories.includes("acc-gold-chocolate") && (
                        <div className="absolute right-10 bottom-2 pointer-events-auto">
                          <span className="text-base filter drop-shadow">🍫</span>
                        </div>
                      )}

                      {attachedAccessories.includes("acc-marshmallows") && (
                        <div className="absolute left-20 bottom-1 flex items-center gap-0.5 pointer-events-auto">
                          <span className="text-xs filter drop-shadow">🍬</span>
                          <span className="text-xs filter drop-shadow">🍬</span>
                        </div>
                      )}

                      
                      {attachedAccessories.includes("acc-wafer-butterflies") && (
                        <div className="absolute right-4 bottom-8 pointer-events-auto animate-pulse">
                          <span className="text-lg filter drop-shadow">🦋</span>
                        </div>
                      )}

                      {attachedAccessories.includes("acc-gold-decals") && (
                        <div className="absolute left-4 bottom-6 pointer-events-auto">
                          <span className="text-sm filter drop-shadow text-amber-500">⭐</span>
                        </div>
                      )}

                      {attachedAccessories.includes("acc-kawaii-stickers") && (
                        <div className="absolute left-10 bottom-5 pointer-events-auto">
                          <span className="text-sm filter drop-shadow text-rose-400">💖</span>
                        </div>
                      )}

                      
                      {attachedAccessories.includes("acc-silk-bow") && (
                        <div
                          className="absolute right-6 bottom-1 pointer-events-auto filter drop-shadow-md"
                          title={`Silk Ribbon in ${ribbonColorName}`}
                        >
                          <svg width="36" height="30" viewBox="0 0 24 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M12 9C9 4 3 4 3 8C3 12 9 11 12 10" fill={ribbonColor} stroke="#7A3E2D" strokeWidth="0.8" />
                            <path d="M12 9C15 4 21 4 21 8C21 12 15 11 12 10" fill={ribbonColor} stroke="#7A3E2D" strokeWidth="0.8" />
                            <circle cx="12" cy="9.5" r="3" fill={ribbonColor} stroke="#7A3E2D" strokeWidth="0.8" />
                            <path d="M11 11L7 19L10 17L12 12" fill={ribbonColor} stroke="#7A3E2D" strokeWidth="0.6" />
                            <path d="M13 11L17 19L14 17L12 12" fill={ribbonColor} stroke="#7A3E2D" strokeWidth="0.6" />
                          </svg>
                        </div>
                      )}
                    </div>

                    
                    <div className="relative z-10 flex flex-col items-center">
                      
                      <div className="w-64 h-5 bg-[#FBD7CE] rounded-t-2xl shadow-inner flex items-center justify-around px-2 border-t border-x border-[#7A3E2D]/15">
                        {[...Array(8)].map((_, i) => (
                          <div key={i} className="w-3 h-3 rounded-full bg-[#FFF1EB] shadow-xs" />
                        ))}
                      </div>

                      
                      <div
                        className="w-64 h-32 shadow-lg flex flex-col justify-center items-center relative overflow-hidden border-x border-[#7A3E2D]/20"
                        style={{
                          background: `linear-gradient(to bottom, ${selectedColor.hex}dd, ${selectedColor.hex}, #E9A797)`,
                        }}
                      >
                        
                        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_50%_50%,#ffffff_2px,transparent_3px)] bg-[length:12px_12px]" />
                        <div className="text-center z-10 px-4">
                          <span className="text-[10px] uppercase tracking-widest text-[#7A3E2D]/80 font-bold block">
                            Artisanal {selectedSizeCm}cm
                          </span>
                          <span className="font-headline text-base text-[#4C0816] font-bold italic">
                            Velvet {selectedColor.name} Buttercream
                          </span>
                        </div>
                      </div>

                      
                      <div className="w-68 h-4 bg-[#E29888] rounded-b-md shadow flex items-center justify-around px-4 -mt-0.5 border-b border-x border-[#7A3E2D]/20">
                        {[...Array(6)].map((_, i) => (
                          <div key={i} className="w-2.5 h-2.5 rounded-full bg-[#FFF1EB]/80 shadow-xs" />
                        ))}
                      </div>
                    </div>

                    
                    <div className="relative w-80 bg-[#eee7e3] rounded-full py-2 px-6 shadow-md flex items-center justify-center mt-1 border border-[#7A3E2D]/15">
                      <span className="font-headline text-xs sm:text-sm text-[#4C0816] tracking-wider font-bold italic">
                        &ldquo;{letteringText}&rdquo;
                      </span>
                    </div>

                    
                    <div className="flex flex-col items-center">
                      <div className="w-84 h-3 bg-[#E5DCD6] rounded-full shadow-md" />
                      <div className="w-20 h-8 bg-gradient-to-b from-[#D9CCC4] to-[#C9B9AF] rounded-b-lg shadow-inner" />
                      <div className="w-36 h-3 bg-[#BFADA2] rounded-full shadow-lg" />
                    </div>
                  </>
                ) : (
                  
                  <div className="relative w-64 h-64 rounded-full bg-[#FAD2C7] border-4 border-[#E29888] shadow-2xl flex items-center justify-center p-4">
                    <div className="absolute inset-2 rounded-full border border-dashed border-[#4C0816]/30" />
                    <div className="text-center z-10 space-y-1">
                      <span className="text-[11px] font-bold text-[#4C0816] block uppercase tracking-wider">
                        {locale === "vi"
                          ? `Góc nhìn từ trên (${selectedSizeCm}cm)`
                          : `Top-Down View (${selectedSizeCm}cm)`}
                      </span>
                      <p className="font-headline italic text-xs text-[#280006] font-bold">
                        &ldquo;{letteringText}&rdquo;
                      </p>
                      <div className="flex justify-center gap-1 text-sm pt-1">
                        {attachedAccessories.map((id) => (
                          <span key={id} className="text-base">✦</span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                
                <div className="w-64 flex items-center justify-between text-[#71594D] mt-3">
                  <div className="h-2 w-0.5 bg-[#7A3E2D]/30" />
                  <div className="h-px bg-[#7A3E2D]/30 flex-1 mx-2 relative flex items-center justify-center">
                    <span className="bg-[#FFF8F4] px-2 text-[10px] font-mono font-bold text-[#71594D]">
                      DIAMETER: {selectedSizeCm * 10}mm ({selectedSizeCm}cm)
                    </span>
                  </div>
                  <div className="h-2 w-0.5 bg-[#7A3E2D]/30" />
                </div>
              </div>

              
              <div className="absolute bottom-2 inset-x-0 flex justify-center pointer-events-none">
                <span className="text-[10px] bg-white/90 backdrop-blur-md px-4 py-1 rounded-full text-[#71594D] shadow-xs border border-[#7A3E2D]/10">
                  {locale === "vi"
                    ? "Bảng trang trí 2D • Chọn phụ kiện bên trái để gắn lên bánh • Giá cập nhật trực tiếp"
                    : "Interactive 2D Canvas • Click toppers to attach or detach • Live real-time pricing"}
                </span>
              </div>
            </div>
          </section>

          
          <aside className="lg:col-span-4 flex flex-col gap-4 bg-white rounded-3xl p-5 sm:p-6 border border-[#7A3E2D]/15 shadow-sm">
            
            <div className="flex flex-col gap-2 bg-[#F9F2EE] p-4 rounded-2xl border border-[#7A3E2D]/10">
              <div className="flex items-center justify-between pb-1">
                <span className="font-headline font-bold text-base text-[#4C0816]">
                  {locale === "vi" ? "Thông số bánh đã chọn" : "Selected Specifications"}
                </span>
                <Icon name="layers" className="text-[#71594D] text-[20px]" />
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#71594D]">{locale === "vi" ? "Kết cấu:" : "Structure:"}</span>
                  <span className="font-semibold text-[#1D1B19]">
                    {locale === "vi"
                      ? `${selectedTiers} tầng • ${selectedSizeCm}cm (8–10 người)`
                      : `${selectedTiers} Tier • ${selectedSizeCm}cm (8–10 pax)`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#71594D]">{locale === "vi" ? "Cốt bánh:" : "Sponge Core:"}</span>
                  <span className="font-semibold text-[#1D1B19]">
                    {locale === "vi" ? SPONGE_VI[selectedSponge.id]?.name ?? selectedSponge.name : selectedSponge.name}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#71594D]">{locale === "vi" ? "Kem phủ:" : "Frosting:"}</span>
                  <span className="font-semibold text-[#1D1B19]">
                    {locale === "vi" ? COLOR_VI[selectedColor.name] ?? selectedColor.name : selectedColor.name}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#71594D]">{locale === "vi" ? "Viết chữ lên bánh:" : "Board Piping:"}</span>
                  <span className="font-semibold text-[#2D6A4F]">
                    {locale === "vi" ? "Miễn phí (Đã gồm)" : "Free (Included)"}
                  </span>
                </div>
              </div>
            </div>

            
            <div className="flex flex-col gap-2">
              <span className="text-[11px] uppercase tracking-wider text-[#71594D] font-bold">
                {locale === "vi"
                  ? `Phụ kiện đã chọn (${attachedItemsList.length})`
                  : `Attached Accessories (${attachedItemsList.length})`}
              </span>
              <div className="flex flex-col gap-2">
                {attachedItemsList.length > 0 ? (
                  attachedItemsList.map((acc) => {
                    const accName = locale === "vi" ? ACCESSORY_VI[acc.id]?.name ?? acc.name : acc.name;
                    const rColor = locale === "vi" ? COLOR_VI[ribbonColorName] ?? ribbonColorName : ribbonColorName;
                    return (
                      <div
                        key={acc.id}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-[#F9F2EE] text-xs border border-[#7A3E2D]/10"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-[#4C0816]" />
                          <span className="font-semibold text-[#1D1B19]">
                            {acc.id === "acc-silk-bow" ? `${accName} (${rColor})` : accName}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#4C0816]">
                            +{acc.price.toLocaleString("vi-VN")} VND
                          </span>
                          <button
                            type="button"
                            onClick={() => handleToggleAccessory(acc.id)}
                            className="text-[#71594D] hover:text-[#ba1a1a] transition-colors cursor-pointer"
                            title={locale === "vi" ? "Gỡ phụ kiện" : "Remove accessory"}
                          >
                            <Icon name="close" className="text-[16px]" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-xs text-[#71594D] italic py-2">
                    {locale === "vi"
                      ? "Chưa chọn phụ kiện nào. Nhấn Thêm ở danh sách bên trái để gắn lên bánh."
                      : "None attached. Click any topping on the left table to place it."}
                  </p>
                )}
              </div>
            </div>

            
            <div className="pt-2 flex flex-col gap-2 border-t border-[#7A3E2D]/15">
              <span className="text-[11px] uppercase tracking-wider text-[#71594D] font-bold">
                {locale === "vi" ? "Bảng tính giá trực tiếp" : "Live Atelier Calculation"}
              </span>
              <div className="flex justify-between text-xs text-[#544243]">
                <span>
                  {locale === "vi"
                    ? `Bánh kem size ${selectedSizeCm}cm:`
                    : `${selectedSizeCm}cm Custom Chiffon Cake:`}
                </span>
                <span className="font-semibold text-[#1D1B19]">
                  {effectiveCakeBase.toLocaleString("vi-VN")} VND
                </span>
              </div>
              <div className="flex justify-between text-xs text-[#544243]">
                <span>
                  {locale === "vi"
                    ? `Phụ kiện trang trí (${attachedItemsList.length} món):`
                    : `Decorations Subtotal (${attachedItemsList.length} items):`}
                </span>
                <span className="font-semibold text-[#1D1B19]">
                  +{decorationsTotal.toLocaleString("vi-VN")} VND
                </span>
              </div>
              
              <div className="flex justify-between items-center py-2 px-3 rounded-xl bg-[#f3ede9] text-xs">
                <span className="font-bold text-[#4C0816]">
                  {locale === "vi" ? "Tổng tiền bánh:" : "Bakery Product Total:"}
                </span>
                <span className="font-headline font-extrabold text-sm text-[#4C0816]">
                  {canvasBakeryTotal.toLocaleString("vi-VN")} VND
                </span>
              </div>

              
              <div className="mt-2 p-4 rounded-2xl bg-[#4C0816] text-[#FFF8F4] flex flex-col gap-1.5 shadow-md">
                <div className="flex justify-between items-baseline">
                  <span className="text-xs uppercase tracking-wider opacity-85 font-semibold">
                    {locale === "vi" ? "Tổng thanh toán" : "Checkout Total"}
                  </span>
                  <span className="font-headline text-2xl font-extrabold text-white tabular-nums">
                    {canvasBakeryTotal.toLocaleString("vi-VN")} VND
                  </span>
                </div>
                <span className="text-[11px] text-[#C9A45C] flex items-center gap-1 font-medium">
                  <Icon name="store" className="text-[14px]" />
                  {locale === "vi"
                    ? "Miễn phí nhận bánh tại 09 Lê Duẩn, Đà Nẵng"
                    : "Free pickup at 09 Le Duan, Da Nang"}
                </span>
              </div>
            </div>
          </aside>
        </div>

        
        <div className="w-full bg-white rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4 border border-[#7A3E2D]/15 shadow-sm">
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <Link
              href="/menu"
              className="text-xs font-bold text-[#71594D] hover:text-[#4C0816] transition-colors flex items-center gap-1 group"
            >
              <Icon name="arrow_back" className="text-[16px] group-hover:-translate-x-1 transition-transform" />
              <span>{locale === "vi" ? "Xem các mẫu bánh có sẵn" : "See Similar Cakes We've Baked"}</span>
            </Link>
            <div className="hidden md:block w-px h-4 bg-[#7A3E2D]/20" />
            <button
              type="button"
              onClick={handleSaveBlueprintDraft}
              className="text-xs font-bold text-[#71594D] hover:text-[#4C0816] transition-colors flex items-center gap-1 cursor-pointer"
            >
              <Icon name="bookmark_border" className="text-[16px]" />
              <span>{locale === "vi" ? "Lưu bản nháp" : "Save Draft to Atelier Blueprints"}</span>
            </button>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleFinalOrderFromCanvas}
              className="w-full sm:w-auto h-12 px-8 bg-[#4C0816] hover:bg-[#280006] text-white text-xs sm:text-sm font-headline font-bold rounded-full shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer group active:translate-y-0.5"
            >
              <span>
                {locale === "vi"
                  ? `Kiểm tra kích thước & Đặt bánh (${canvasBakeryTotal.toLocaleString("vi-VN")} VND)`
                  : `Check Size & Continue to Order (${canvasBakeryTotal.toLocaleString("vi-VN")} VND)`}
              </span>
              <Icon name="arrow_forward" className="text-[18px] group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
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
                      {locale === "vi"
                        ? selectedTiers === 1
                          ? "1 tầng"
                          : "2 tầng"
                        : selectedTiers === 1
                        ? "Single-Tier"
                        : "Double-Tier"}{" "}
                      • {selectedSizeCm}cm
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
                        {locale === "vi"
                          ? selectedTiers === 1
                            ? "1 tầng"
                            : "2 tầng"
                          : selectedTiers === 1
                          ? "Single Tier"
                          : "Double Tier"}{" "}
                        • {selectedSizeCm}cm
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

                  
                  <div className="p-3 rounded-xl bg-[#f3ede9] border border-[#7a3e2d]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Icon name="extension" className="text-[#71594D] text-[18px]" />
                      <span className="text-xs font-semibold text-[#1d1b19]">
                        {locale === "vi" ? "Phụ kiện đi kèm:" : "Installed Decor Accents:"}
                      </span>
                      <span className="text-xs text-[#544243] truncate max-w-xs">
                        {attachedItemsList.length > 0
                          ? attachedItemsList
                              .map((a) => {
                                const aName = locale === "vi" ? ACCESSORY_VI[a.id]?.name ?? a.name : a.name;
                                const rName = locale === "vi" ? COLOR_VI[ribbonColorName] ?? ribbonColorName : ribbonColorName;
                                return a.id === "acc-silk-bow" ? `${aName} (${rName})` : aName;
                              })
                              .join(", ")
                          : locale === "vi"
                          ? "Không có"
                          : "None attached"}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-[#4C0816] whitespace-nowrap">
                      +{decorationsTotal.toLocaleString("vi-VN")} VND
                    </span>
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
                            {locale === "vi" ? "Giao giữ lạnh khu vực Hải Châu / Sơn Trà" : "Da Nang Metro: Hai Chau / Son Tra handover courier"}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-center text-[#544243] font-mono">1</td>
                        <td className="py-3 pl-3 text-right font-bold text-[#1d1b19] whitespace-nowrap font-mono">
                          25,000 VND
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
                    <div className="flex justify-between">
                      <span>{locale === "vi" ? "Phí giao hàng:" : "Atelier Metro Dispatch:"}</span>
                      <span className="font-mono text-white">25,000 VND</span>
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
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FFF8F4] text-xs sm:text-sm text-[#1d1b19] border-[1.5px] border-[#7A3E2D]/40 focus:outline-none focus:border-[#4C0816]"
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
                          className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FFF8F4] text-xs sm:text-sm text-[#1d1b19] border-[1.5px] border-[#7A3E2D]/40 focus:outline-none focus:border-[#4C0816]"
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
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FFF8F4] text-xs sm:text-sm text-[#1d1b19] border border-[#dac1c1]/60 focus:outline-none"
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
                      {attachedItemsList.slice(0, 2).map((item) => (
                        <span key={item.id} className="px-2 py-0.5 rounded-md bg-[#f3ede9] text-[10px] text-[#71594D] font-medium">
                          {locale === "vi" ? ACCESSORY_VI[item.id]?.name ?? item.name : item.name}
                        </span>
                      ))}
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
                      <Icon name="confirmation_number" className="text-[18px] text-[#71594D] absolute left-2.5 top-2" />
                      <input
                        className="w-full pl-8 pr-2 py-1.5 rounded-xl bg-white text-xs font-bold text-[#4C0816] uppercase tracking-wider focus:outline-none border border-[#dac1c1]/40"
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
                </div>

                
                <div className="p-4 rounded-2xl bg-[#4C0816] text-white shadow-md flex items-center justify-between">
                  <div>
                    <span className="text-[11px] uppercase tracking-wider text-[#ffdadb] opacity-90 block">
                      {t.cart.totalLabel}
                    </span>
                    <span className="text-[11px] text-white opacity-80">
                      {locale === "vi" ? "Đã gồm VAT & bảo quản lạnh" : "Includes 8% VAT & Cold-chain courier"}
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
              {finalDue.toLocaleString("vi-VN")} VND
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
                  {finalDue.toLocaleString("vi-VN")} VND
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
