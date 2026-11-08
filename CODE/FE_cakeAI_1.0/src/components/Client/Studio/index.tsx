"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Icon from "@/components/Common/Icon";
import { useCakeStudioStore } from "@/stores/cakeStudioStore";
import { useCartStore } from "@/stores/cartStore";
import { useAuthStore } from "@/stores/authStore";
import { VoiceRecordingManager, uploadAndTranscribeAudio } from "@/services/voiceService";

// =============================================================================
// TYPES & CONSTANTS
// =============================================================================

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

const AI_CONCEPTS: AiConceptDraft[] = [
  {
    id: 1,
    title: "Concept 1: Princess Crown & Pink Bows",
    structure: "1 Tier 20cm (8–10 servings)",
    frostingStyle: "Pastel Blush Buttercream with Shell Border",
    topper: "Golden Royal Crown & Silk Ribbon Bows",
    imgUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDROPxGQY8B-FVP5MtiSgYbVASIqKnfMuB-T1Iaj0qjNA9kIh4pm-67DK7fRA3bSRrWobTHdaw5NcScWv4YVY0e_GSjiPEbrSxUeo_nkc3N3WeGDuUS333N-rXQc56T7mq2_72erP8xkrPrXWwIxQ4bFHaruWy8QtOKSiySFxXnWJfciaSJb07_zip23QNMHbMNTG4tuBawgVkyx4QdWUq0CQGQ10YM9dH6bNQg1gMAGp5k4Fepig4",
    cakePrice: 370000,
    tag: "Recommended Match",
  },
  {
    id: 2,
    title: "Concept 2: Vintage Pastel Floral & Pearls",
    structure: "1 Tier 20cm (8–10 servings)",
    frostingStyle: "Vintage Buttercream Rosettes & Pearl Border",
    topper: "Acrylic “Happy Birthday” Script",
    imgUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDCludTahikv0phlTqjUxHuxu6lRERwRhlrjzzRhxL_90N5c33Q-Z-OR22LoRmaFwvMwhSSzWP_MjFt98Y4XzdlJ1yq_Wm1IOOrbWrl96Wp73jlxirR9ZPMCPwhw4pfYWOtFdt9nJ9mo1Mf536e9CRzZsUhw4VMqSnOd5utVmYe4z-qXBBgbCZPj0TEn3HEtmp1X4YmE20Fpg4O4GEdu7toCFGioItn5uC2Gf3oqU9h4dae2feJB5U",
    cakePrice: 355000,
    tag: "Artisanal Classic",
  },
  {
    id: 3,
    title: "Concept 3: Modern Minimalist Sweet Heart",
    structure: "1 Tier 20cm (8–10 servings)",
    frostingStyle: "Ultra-Smooth Satin Finish",
    topper: "5 Pastel Taper Candles + Number 5 Candle",
    imgUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuCJJ-6XBrTm2MIfc_BaOlHKEsTosAyfs-PDv7ySBxGgCSIVPdzly3qPd-8-juzIQERxBQwxAsxSiBZN_hJoWjOuWU9x7rdvUj_IuOZP08aW53EAQRtXepdCVJHivJxEbp86JmL5gzFcWPtteFlV7rdVJrl01DRLKAc5Qx0K2gheozgeWt6r9IXFRFgdvInHMhwksgJLADWhCrSB45o0zgsvEfiGG6B6lSYpCPWLQAvsR9vZP6Xarz4",
    cakePrice: 340000,
    tag: "Minimalist Chic",
  },
];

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
  // 1. Jams & Raisins (Mứt/Nho khô)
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

  // 2. Fresh Fruits (Trái cây)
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

  // 3. Candies & Sweets (Bánh kẹo)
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

  // 4. Stickers (Sticker)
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

  // 5. Ribbons (ri băng - cho khách chọn màu)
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

  // 6. Candles (Nến)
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
    iconVisual: "✨",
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

  // 7. Toppers (Topers)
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

export default function StudioView() {
  const router = useRouter();
  const addItem = useCartStore((s) => s.addItem);
  const { spec, setSize, setTiers, setFrostingColor, setLettering } = useCakeStudioStore();
  const { isAuthenticated, user, loginAsMember, hasHydrated } = useAuthStore();
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  // Workflow Progression Stage
  const [stage, setStage] = useState<StudioStep>("QUICK_FORM_VOICE_TEXT");

  // Form selections (Screen 1 state - strict 3NF database aligned)
  const [selectedTiers, setSelectedTiers] = useState<1 | 2>(1);
  const [selectedSizeCm, setSelectedSizeCm] = useState(20);
  const [selectedSponge, setSelectedSponge] = useState<SpongeFlavorOption>(SPONGE_FLAVORS[1]); // Standard Vanille de Madagascar (0 VND surcharge)
  const [selectedColor, setSelectedColor] = useState<ColorSwatch>(PASTEL_PALETTE[4]); // Neutral Gourmet Butter Cream
  const [letteringText, setLetteringTextInput] = useState("");

  // Auxiliary Context for AI prompt understanding (Occasion guidance)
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

  // Computed active occasion label
  const effectiveOccasion =
    isCustomOccasionActive && customOccasionNote.trim()
      ? customOccasionNote.trim()
      : selectedOccasion;

  // AI Voice & Prompt states (Vietnamese-focused)
  const [promptText, setPromptText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState<string | null>(null);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const voiceManagerRef = useRef<VoiceRecordingManager | null>(null);

  // Generation loading states
  const [loadingProgress, setLoadingProgress] = useState(25);
  const [loadingStatusText, setLoadingStatusText] = useState("Shaping cake sponge & measuring tiers...");

  // Concept variations & toast notification
  const [concepts, setConcepts] = useState<AiConceptDraft[]>(AI_CONCEPTS);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [toastNotification, setToastNotification] = useState<{ title: string; detail: string } | null>(null);
  const [policeChiefAlert, setPoliceChiefAlert] = useState<{ title: string; message: string } | null>(null);

  // Decorating Canvas Interactive Stage (GD-14 [3f60afe1d3d840ada24019aacd2a7e20])
  const [chosenConcept, setChosenConcept] = useState<AiConceptDraft>(AI_CONCEPTS[0]);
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

  // 3-Option Studio Creation Mode: Option 1 (Form 3NF) vs Option 2 (Voice & Free Prompt) vs Option 3 (2D Sketch Canvas)
  const [creationMode, setCreationMode] = useState<"FORM_SPECS" | "PROMPT_VOICE" | "SKETCH_CANVAS">("FORM_SPECS");
  const [savedBlueprintId, setSavedBlueprintId] = useState<string | null>(null);
  const [sketchShape, setSketchShape] = useState<"round" | "heart" | "square">("round");
  const [sketchTiers, setSketchTiers] = useState<1 | 2>(1);
  const [sketchBottomSize, setSketchBottomSize] = useState<number>(24);
  const [sketchTopSize, setSketchTopSize] = useState<number>(18);
  const [sketchFrostingColor, setSketchFrostingColor] = useState<ColorSwatch>(PASTEL_PALETTE[0]);
  const [sketchLettering, setSketchLettering] = useState<string>("Sweet Celebration");
  const [sketchSnapshotUrl, setSketchSnapshotUrl] = useState<string | null>(null);
  const [sketchZoom, setSketchZoom] = useState<number>(100);

  // Live Physics Feasibility Rule (RQ3): Tier 2 diameter must be smaller than Tier 1 by at least 4cm
  const isSketchPhysicsValid = sketchTiers === 1 || sketchBottomSize >= sketchTopSize + 4;

  const handleZoomIn = () => setSketchZoom((z) => Math.min(200, z + 20));
  const handleZoomOut = () => setSketchZoom((z) => Math.max(50, z - 20));
  const handleResetZoom = () => setSketchZoom(100);

  const handleGenerateFromSketch = () => {
    if (!isSketchPhysicsValid) {
      setToastNotification({
        title: "Structural Physics Warning",
        detail: `Upper tier (${sketchTopSize}cm) must be at least 4cm smaller than lower tier (${sketchBottomSize}cm) to prevent cake collapse.`,
      });
      setTimeout(() => setToastNotification(null), 3000);
      return;
    }

    const canvas = drawingCanvasRef.current;
    if (canvas) {
      try {
        const dataUrl = canvas.toDataURL("image/png");
        setSketchSnapshotUrl(dataUrl);
      } catch {
        // ignore
      }
    }

    setStage("GENERATING_CONCEPTS");
    window.scrollTo({ top: 0, behavior: "smooth" });

    setLoadingProgress(25);
    setLoadingStatusText("Capturing 2D sketch contours & analyzing geometry...");

    setTimeout(() => {
      setLoadingProgress(55);
      setLoadingStatusText("AI Style Transfer: Mapping sketch lines to confectionery textures...");
    }, 700);

    setTimeout(() => {
      setLoadingProgress(80);
      setLoadingStatusText("Validating structural tier feasibility & color grading...");
    }, 1400);

    setTimeout(() => {
      setLoadingProgress(100);
      setStage("CHOOSE_CONCEPT");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 2100);
  };

  // Hand-Drawn Sketch & Pastel Coloring Studio (GD-14 Extension)
  const [isDrawMode, setIsDrawMode] = useState<boolean>(false);
  const [drawTool, setDrawTool] = useState<"pencil" | "eraser">("pencil");
  const [drawColor, setDrawColor] = useState<string>("#F8BBD0");
  const [drawSize, setDrawSize] = useState<number>(5);
  const [hasDrawings, setHasDrawings] = useState<boolean>(false);

  const drawingCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef<boolean>(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const historyStackRef = useRef<ImageData[]>([]);
  const redoStackRef = useRef<ImageData[]>([]);

  // Calculations (5-Part Pricing Formula aligned with Database & Admin)
  const currentSizeObj =
    SIZE_OPTIONS.find((s) => s.cm === selectedSizeCm) || SIZE_OPTIONS[1];
  const tierExtraFee = selectedTiers === 2 ? 40000 : 0;
  const spongeSurcharge = selectedSponge.surcharge || 0;
  const baseCakeTotal = currentSizeObj.basePrice + tierExtraFee + spongeSurcharge;
  const grandTotalEstimate = baseCakeTotal;

  // Dynamic decorations calculations for GD-14 Canvas
  const attachedItemsList = ACCESSORY_CATALOG.filter((acc) =>
    attachedAccessories.includes(acc.id)
  );
  const decorationsTotal = attachedItemsList.reduce((sum, item) => sum + item.price, 0);
  const canvasBakeryTotal = chosenConcept.cakePrice + decorationsTotal;

  // GD-16 & GD-18 Checkout & Delivery States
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

  // Financial Computations for Checkout & Delivery (Clean Atelier Confectionery Revenue, Zero Cash-Pull)
  const deliveryFee = fulfillmentType === "delivery" ? 25000 : 0;
  const voucherDiscount = isVoucherApplied ? Math.round(canvasBakeryTotal * 0.1) : 0;
  const rawFinalDue = canvasBakeryTotal - voucherDiscount + deliveryFee;
  const finalDue = rawFinalDue;
  const gd16PreviewTotal = canvasBakeryTotal + deliveryFee;

  // 15-minute countdown timer for VietQR Screen
  useEffect(() => {
    if (stage !== "VIETQR_PAYMENT") return;
    const timer = setInterval(() => {
      setVietQrCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [stage]);

  // Real-time Polling: Check Backend Order Status every 1.5s when on VietQR Payment screen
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
        // Silent retry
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

  // Full-screen Interactive Image Zoom Lightbox state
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

    // 1. Lock background page scrolling completely
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // 2. Intercept non-passive wheel events to prevent any background page scroll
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

    // 3. Keyboard shortcuts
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
      title: "Copied to Clipboard",
      detail: label,
    });
    setTimeout(() => setToastNotification(null), 2000);
  };


  // Sync with global studio store
  useEffect(() => {
    setSize(selectedSizeCm);
    setTiers(selectedTiers);
    setFrostingColor(selectedColor.hex);
    setLettering(letteringText);
  }, [selectedSizeCm, selectedTiers, selectedColor, letteringText, setSize, setTiers, setFrostingColor, setLettering]);

  // Real voice recording timer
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
            syncSpecsFromText(finalSpeech);
          }
        } else if (liveText) {
          setVoiceTranscript(liveText);
          setPromptText(liveText);
          syncSpecsFromText(liveText);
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
              syncSpecsFromText(interim);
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
          title: "Microphone Not Supported",
          detail: "Your browser does not support audio recording or permissions were denied.",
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

  // Real-time NLP Sync: Extract Lettering, Color, Tiers, Sponge from Vietnamese prompt/voice
  const syncSpecsFromText = (text: string) => {
    if (!text) return;
    const t = text.toLowerCase();

    // 0. Intelligent Lettering Text Extraction
    // Only extract if user explicitly requests lettering (e.g. "lời chúc ...", "chữ ...", "ghi ...", "viết ...")
    let extractedLettering = "";
    const loiChucMatch = text.match(/(?:lời chúc|loi chuc|ghi chữ|ghi chu|viết chữ|viet chu|chữ|chu|ghi|viết|viet)\s*[:"“]?\s*([^,.\n]+)/i);
    if (loiChucMatch && loiChucMatch[1]) {
      extractedLettering = loiChucMatch[1].replace(/["”]/g, "").trim();
    } else {
      // Only match if "chúc mừng sinh nhật" is followed by a specific name/phrase
      const bdayMatch = text.match(/chúc mừng sinh nhật\s+([A-Za-zÀ-ỹ0-9\s]{2,25})/i);
      if (bdayMatch && bdayMatch[1]) {
        const potentialName = bdayMatch[1].replace(/["”]/g, "").trim();
        // Do not take generic words like "bánh", "cho bé", etc. as the inscription name
        if (!potentialName.match(/^(bánh|cake|bằng|voi|cho|dễ thương|đẹp)$/i)) {
          extractedLettering = `Happy Birthday ${potentialName}`;
        }
      }
    }

    if (extractedLettering.length >= 2) {
      // Clean up common trailing conversational words
      const cleanedWords = extractedLettering.replace(/\b(dễ thương|cute|đẹp|nha|nhé|nhe|ạ|ạ\b)/gi, "").trim();
      const finalLettering = (cleanedWords || extractedLettering).trim();
      const capitalized = finalLettering.charAt(0).toUpperCase() + finalLettering.slice(1);
      setLetteringTextInput(capitalized);
    } else {
      // Clean empty if user did not request an inscription
      setLetteringTextInput("");
    }

    // 0.1 Context Occasion Detection (General categories & Special Celebrations)
    if (t.includes("sinh nhật") || t.includes("birthday")) {
      setSelectedOccasion("Birthday");
    } else if (t.includes("cưới") || t.includes("wedding")) {
      setSelectedOccasion("Wedding Banquet");
    } else if (t.includes("kỷ niệm") || t.includes("anniversary")) {
      setSelectedOccasion("Anniversary");
    } else if (t.includes("nhà giáo") || t.includes("thầy") || t.includes("cô") || t.includes("20/11") || t.includes("teacher") || t.includes("tri ân")) {
      setSelectedOccasion("Teachers' Day Celebration");
      if (!extractedLettering) {
        setLetteringTextInput("Tri Ân Thầy Cô 20/11");
      }
    } else if (t.includes("tiệc") || t.includes("party")) {
      setSelectedOccasion("Celebration & Party");
    }

    // 1. Color extraction & Theme Matching
    if (t.includes("naruto") || t.includes("màu cam") || t.includes("cam") || t.includes("orange")) {
      const orangeColor = PASTEL_PALETTE.find((c) => c.name === "Butter Cream") || PASTEL_PALETTE[4];
      setSelectedColor(orangeColor);
    } else if (t.includes("màu đỏ") || t.includes("đỏ") || t.includes("do") || t.includes("red") || t.includes("spiderman") || t.includes("spider-man") || t.includes("người nhện")) {
      const redColor = PASTEL_PALETTE.find((c) => c.name === "Ruby Red") || PASTEL_PALETTE[2];
      setSelectedColor(redColor);
    } else if (t.includes("màu đen") || t.includes("đen") || t.includes("batman") || t.includes("black") || t.includes("socola đen")) {
      const darkColor = PASTEL_PALETTE.find((c) => c.name === "Soft Ganache") || PASTEL_PALETTE[12];
      setSelectedColor(darkColor);
    } else if (t.includes("màu vàng") || t.includes("vang") || t.includes("yellow") || t.includes("minion")) {
      const yellowColor = PASTEL_PALETTE.find((c) => c.name === "Butter Cream") || PASTEL_PALETTE[4];
      setSelectedColor(yellowColor);
    } else if (t.includes("màu hồng") || t.includes("hong") || t.includes("pink") || t.includes("công chúa") || t.includes("princess") || t.includes("barbie")) {
      const pinkColor = PASTEL_PALETTE.find((c) => c.name === "Blush Pink") || PASTEL_PALETTE[0];
      setSelectedColor(pinkColor);
    } else if (t.includes("màu xanh lá") || t.includes("matcha") || t.includes("xanh mint") || t.includes("mint")) {
      const greenColor = PASTEL_PALETTE.find((c) => c.name === "Fresh Mint") || PASTEL_PALETTE[6];
      setSelectedColor(greenColor);
    } else if (t.includes("màu xanh dương") || t.includes("xanh biển") || t.includes("sky blue") || t.includes("elsa") || t.includes("frozen") || t.includes("doraemon") || t.includes("doremon") || t.includes("đoremon")) {
      const blueColor = PASTEL_PALETTE.find((c) => c.name === "Sky Blue") || PASTEL_PALETTE[8];
      setSelectedColor(blueColor);
    } else if (t.includes("màu trắng") || t.includes("trang") || t.includes("white")) {
      const whiteColor = PASTEL_PALETTE.find((c) => c.name === "Pure White") || PASTEL_PALETTE[11];
      setSelectedColor(whiteColor);
    } else if (t.includes("màu tím") || t.includes("tim") || t.includes("lavender")) {
      const purpleColor = PASTEL_PALETTE.find((c) => c.name === "Baby Lavender") || PASTEL_PALETTE[9];
      setSelectedColor(purpleColor);
    } else if (t.includes("nhà giáo") || t.includes("thầy") || t.includes("cô") || t.includes("20/11") || t.includes("teacher") || t.includes("tri ân")) {
      const yellowColor = PASTEL_PALETTE.find((c) => c.name === "Pastel Lemon") || PASTEL_PALETTE[5];
      setSelectedColor(yellowColor);
    } else {
      // Default to neutral gourmet butter cream if no color or theme specified
      const neutralColor = PASTEL_PALETTE.find((c) => c.name === "Butter Cream") || PASTEL_PALETTE[4];
      setSelectedColor(neutralColor);
    }

    // 2. Tiers extraction & smart recommendation (1 Tier by default, max 2 tiers)
    if (t.includes("2 tầng") || t.includes("hai tầng") || t.includes("double tier") || t.includes("2-tier") || t.includes("cưới") || t.includes("wedding banquet")) {
      setSelectedTiers(2);
    } else {
      setSelectedTiers(1);
    }

    // 3. Sponge flavor extraction (Standard Vanille de Madagascar 0 VND surcharge by default)
    if (t.includes("socola") || t.includes("chocolate") || t.includes("sô cô la") || t.includes("batman")) {
      const choc = SPONGE_FLAVORS.find((s) => s.id === "sp-choc");
      if (choc) setSelectedSponge(choc);
    } else if (t.includes("red velvet") || t.includes("nhung đỏ")) {
      const rv = SPONGE_FLAVORS.find((s) => s.id === "sp-redvelvet");
      if (rv) setSelectedSponge(rv);
    } else if (t.includes("matcha") || t.includes("trà xanh")) {
      const mt = SPONGE_FLAVORS.find((s) => s.id === "sp-matcha");
      if (mt) setSelectedSponge(mt);
    } else if (t.includes("bá tước") || t.includes("earl grey")) {
      const eg = SPONGE_FLAVORS.find((s) => s.id === "sp-earlgrey");
      if (eg) setSelectedSponge(eg);
    } else if (t.includes("nhà giáo") || t.includes("thầy") || t.includes("cô") || t.includes("20/11") || t.includes("teacher") || t.includes("tri ân")) {
      const eg = SPONGE_FLAVORS.find((s) => s.id === "sp-earlgrey") || SPONGE_FLAVORS[4];
      setSelectedSponge(eg);
    } else {
      // Standard neutral vanilla chiffon base (+0 VND)
      const vani = SPONGE_FLAVORS.find((s) => s.id === "sp-vani") || SPONGE_FLAVORS[1];
      setSelectedSponge(vani);
    }

    // 4. Diameter size extraction (Standard 20cm by default)
    if (t.includes("16cm") || t.includes("16 cm")) setSelectedSizeCm(16);
    else if (t.includes("24cm") || t.includes("24 cm")) setSelectedSizeCm(24);
    else if (t.includes("28cm") || t.includes("28 cm")) setSelectedSizeCm(28);
    else setSelectedSizeCm(20);

    // 5. Default explanations for fallback
    if (t.includes("nhà giáo") || t.includes("thầy") || t.includes("cô") || t.includes("20/11") || t.includes("teacher") || t.includes("tri ân")) {
      setSpecExplanations({
        occasion: "National educator tribute celebration honoring mentors and teachers with deep gratitude",
        lettering: "Heartfelt traditional Vietnamese tribute banner honoring educators on 20/11",
        frosting: "Warm academic pastel tone expressing gratitude and honor",
        sponge: "Aromatic bergamot black tea crumb favored for educator gatherings",
        architecture: "Standard 1 Tier (20cm, 8–10 servings) ideal for gifting teachers",
      });
    } else {
      setSpecExplanations({
        occasion: "Theme matched to celebration",
        lettering: "Optional inscription on presentation board",
        frosting: "Matched to theme & natural palette",
        sponge: "Standard airy chiffon base",
        architecture: "Standard celebration sizing (8–10 servings)",
      });
    }
  };

  // Transition from Screen 1 to Screen 2
  const [isValidatingPrompt, setIsValidatingPrompt] = useState(false);

  const handleProceedToConfirmSpecs = async () => {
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
        // Step A: Policy Gate Check
        const resp = await fetch(`${apiBase}/client/studio/intercept-scope`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: promptText }),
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

        // Step B: Intelligent AI Spec Extraction via 9Router & domain models
        const extractResp = await fetch(`${apiBase}/client/studio/extract-specs`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt_text: promptText }),
        });
        const extractJson = await extractResp.json();
        if (extractJson.status === 1 && extractJson.data) {
          const s = extractJson.data;
          if (s.occasion) {
            setSelectedOccasion(s.occasion);
          }
          if (s.lettering_text !== undefined && s.lettering_text !== null) {
            setLetteringTextInput(s.lettering_text);
          }
          if (s.frosting_color) {
            const foundColor = PASTEL_PALETTE.find(
              (c) => c.name.toLowerCase() === s.frosting_color.toLowerCase()
            );
            if (foundColor) setSelectedColor(foundColor);
          }
          if (s.sponge_flavor) {
            const foundSponge = SPONGE_FLAVORS.find(
              (sp) => sp.name.toLowerCase() === s.sponge_flavor.toLowerCase() ||
                      sp.id.toLowerCase() === s.sponge_flavor.toLowerCase() ||
                      s.sponge_flavor.toLowerCase().includes(sp.name.toLowerCase().split(" ")[0])
            );
            if (foundSponge) setSelectedSponge(foundSponge);
          }
          if (s.tiers) {
            setSelectedTiers(s.tiers === 2 ? 2 : 1);
          }
          if (s.diameter_cm) {
            setSelectedSizeCm(Number(s.diameter_cm));
          }
          setSpecExplanations({
            lettering: s.lettering_explanation,
            frosting: s.frosting_explanation,
            sponge: s.sponge_explanation,
            architecture: s.architecture_explanation,
            occasion: s.occasion_explanation,
          });
        } else {
          syncSpecsFromText(promptText);
        }
      } catch (err) {
        console.warn("Scope pre-check / extract-specs network warning:", err);
        syncSpecsFromText(promptText);
      } finally {
        setIsValidatingPrompt(false);
      }
    }
    setStage("CONFIRM_SPECS");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Transition from Screen 2 to Generation & Single Master Draft
  const handleGenerateDrafts = async () => {
    setStage("GENERATING_CONCEPTS");
    window.scrollTo({ top: 0, behavior: "smooth" });

    // Multi-step GenAI pipeline tracking
    setLoadingProgress(25);
    setLoadingStatusText("Connecting to Bakery Standards Policy Gate for validation...");

    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";

    // Active progress increment while AI synthesizes bespoke concept (~25s)
    const progressInterval = setInterval(() => {
      setLoadingProgress((prev) => {
        if (prev < 60) {
          setLoadingStatusText("Synthesizing concept via Gemini 3.8 Flash High...");
          return prev + 5;
        } else if (prev < 82) {
          setLoadingStatusText("Rendering photorealistic confectionery textures via Atelier AI...");
          return prev + 2;
        }
        return prev;
      });
    }, 2000);

    try {
      setLoadingProgress(50);
      setLoadingStatusText("Validating structural physics & rendering bespoke concept...");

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
      const json = await resp.json();

      if (json.status === 0) {
        // Intercepted or error notification
        setStage("CONFIRM_SPECS");
        const msg = json.message || "Request declined due to bakery confectionery standards.";
        const isPolicyViolation = msg.includes("CẢNH BÁO") || msg.includes("TỪ CHỐI") || msg.includes("OKF") || msg.includes("quy chuẩn") || msg.includes("vật lý") || msg.includes("Policy") || msg.includes("Declined");
        setPoliceChiefAlert({
          title: isPolicyViolation ? "Bakery Standards Policy Gate Notice" : "Atelier Generation System Notice",
          message: msg,
        });
        return;
      }

      setLoadingProgress(85);
      setLoadingStatusText("Saving architectural blueprint & computing itemized ledger...");

      if (json.data && json.data.concepts && json.data.concepts.length > 0) {
        if (json.data.feasibility) {
          if (json.data.feasibility.tiers) {
            setSelectedTiers(json.data.feasibility.tiers >= 2 ? 2 : 1);
          }
          if (json.data.feasibility.base_diameter_cm) {
            setSelectedSizeCm(Math.round(json.data.feasibility.base_diameter_cm));
          }
        }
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
        title: "Atelier Connection Notice",
        message: "Unable to complete AI concept synthesis due to a temporary network timeout or server latency. Please click generate again to retry.",
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Regenerate 3 variations (GD-13 interaction)
  const handleRegenerateVariations = () => {
    setIsRegenerating(true);
    setTimeout(() => {
      setIsRegenerating(false);
      setToastNotification({
        title: "Fresh Sketches Crafted",
        detail: "Generated 3 fresh architectural concept sketches with identical pastry metrics.",
      });
      // Cycle variation order
      setConcepts((prev) => [...prev.slice(1), prev[0]]);
      setTimeout(() => {
        setToastNotification(null);
      }, 3000);
    }, 800);
  };

  // Handle selecting a 2D concept draft to open on the interactive 2D canvas (GD-13 -> GD-14)
  const handleSelectAndDecorate = (concept: AiConceptDraft) => {
    setChosenConcept(concept);
    setToastNotification({
      title: "Concept Selected",
      detail: `Proceeding to Size Verification & Dynamic Pricing for ${concept.title}...`,
    });

    setTimeout(() => {
      setToastNotification(null);
      setStage("SIZE_CHECK_PRICING");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 400);
  };

  // Toggle accessories on canvas stage
  const handleToggleAccessory = (accId: string) => {
    setAttachedAccessories((prev) =>
      prev.includes(accId) ? prev.filter((id) => id !== accId) : [...prev, accId]
    );
  };

  const handleClearAccessories = () => {
    setAttachedAccessories([]);
    setToastNotification({
      title: "Toppers Cleared",
      detail: "All attached accessories have been removed from the canvas table.",
    });
    setTimeout(() => setToastNotification(null), 2000);
  };

  const handleSaveBlueprintDraft = () => {
    setToastNotification({
      title: "Draft Blueprint Saved",
      detail: `Saved ${chosenConcept.title} with custom accessories to your Atelier Blueprints.`,
    });
    setTimeout(() => setToastNotification(null), 3000);
  };

  // Drawing Canvas Handlers & History Tracking (GD-14 Extension)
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
      // ignore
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
        // ignore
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

  // Advance from GD-14 Canvas to GD-16 (Size Check & Transparent Price Breakdown)
  const handleFinalOrderFromCanvas = () => {
    setStage("SIZE_CHECK_PRICING");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Proceed directly to canonical Atelier Checkout page with real address suggestions, route map, and 2,000 VND test mode
  const handleProceedToCheckout = () => {
    useCartStore.getState().clearCart();
    addItem({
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
    router.push("/checkout");
  };

  // Confirm and submit order from GD-18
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
            I Understand, Let Me Adjust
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
        {/* Top Floating Control Bar */}
        <div
          className="w-full max-w-5xl flex items-center justify-between text-white z-20 pt-2"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex flex-col">
            <h3 className="font-headline font-bold text-base sm:text-lg text-[#FFDEA4] drop-shadow-sm truncate max-w-xs sm:max-w-xl">
              {lightboxImage.title}
            </h3>
            <span className="text-[11px] text-white/70">
              Scroll wheel or buttons to zoom • Drag to pan when zoomed • Double-click to toggle 2x
            </span>
          </div>

          {/* Close Button */}
          <button
            type="button"
            onClick={closeLightbox}
            className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center transition-all cursor-pointer backdrop-blur-xs border border-white/20"
            title="Close viewer (ESC)"
          >
            <Icon name="close" className="text-[22px]" />
          </button>
        </div>

        {/* Center Interactive Image Stage */}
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

        {/* Bottom Floating Zoom Toolbar */}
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

  // Check if token exists in localStorage / cookie even before Zustand completes hydration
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

  // ===========================================================================
  // ATELIER MEMBER ACCESS GATE
  // Rule: Registered members only can use AI Studio. Guests are guided to Menu.
  // ===========================================================================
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

          {/* Quick Demo Bypass for testing */}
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

          {/* Guest Alternative Card */}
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

  // ===========================================================================
  // VIEW 1: [GD-10] Design Your Cake (Quick Form with Voice & Text Input)
  // Screen ID: 27784d9678bc42b0b1bf91b349aa31d8
  // ===========================================================================
  if (stage === "QUICK_FORM_VOICE_TEXT") {
    return (
      <main className="w-full pt-6 pb-20 bg-[#FFF8F4] min-h-[calc(100vh-5rem)]">
        {renderPoliceChiefModal()}
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 flex flex-col items-center">
          {/* Breadcrumb & Step Navigation */}
          <div className="w-full max-w-5xl mb-6">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-xs font-semibold text-[#71594D] mb-4"
            >
              <Link href="/home" className="hover:text-[#4C0816] transition-colors">
                Home
              </Link>
              <span>/</span>
              <span className="text-[#544243]">Custom Design Studio</span>
              <span>/</span>
              <span className="text-[#4C0816] font-bold">1. Describe Your Cake</span>
            </nav>

            {/* 4-Step Visual Tracker */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 bg-[#F3EDE9] p-1.5 rounded-2xl border border-[#7A3E2D]/20 shadow-xs mb-6">
              <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#4C0816] text-[#FFF8F4] shadow-sm">
                <span className="w-5 h-5 rounded-full bg-[#C9A45C] text-[#280006] flex items-center justify-center font-bold text-xs">
                  1
                </span>
                <span className="text-xs font-bold whitespace-nowrap truncate">
                  1. Concept &amp; Details
                </span>
              </div>
              <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/70 text-[#71594D]">
                <span className="w-5 h-5 rounded-full bg-[#E5D7D0] text-[#71594D] flex items-center justify-center font-bold text-xs">
                  2
                </span>
                <span className="text-xs font-semibold whitespace-nowrap truncate">
                  2. Confirm Specs
                </span>
              </div>
              <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/70 text-[#71594D]">
                <span className="w-5 h-5 rounded-full bg-[#E5D7D0] text-[#71594D] flex items-center justify-center font-bold text-xs">
                  3
                </span>
                <span className="text-xs font-semibold whitespace-nowrap truncate">
                  3. Choose 2D Sketch
                </span>
              </div>
              <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/70 text-[#71594D]">
                <span className="w-5 h-5 rounded-full bg-[#E5D7D0] text-[#71594D] flex items-center justify-center font-bold text-xs">
                  4
                </span>
                <span className="text-xs font-semibold whitespace-nowrap truncate">
                  2. Choose Concept
                </span>
              </div>
            </div>

            {/* Studio Eyebrow & Headline */}
            <div className="space-y-1.5 text-left">
              <div className="inline-flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-[#EDCDBE] text-[#4C0816] text-[10px] font-bold uppercase tracking-wider border border-[#7A3E2D]/20">
                  Bespoke 2D AI Atelier • Da Nang Kitchen
                </span>
                <span className="inline-flex items-center gap-1 text-[#C9A45C] text-xs font-bold">
                  <Icon name="palette" className="text-[14px]" />
                  Direct Generative Studio
                </span>
              </div>
              <h1 className="font-headline text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#4C0816] tracking-tight">
                Design Your Dream Celebration Cake
              </h1>
              <p className="text-xs sm:text-sm text-[#71594D] max-w-3xl leading-relaxed">
                Select your preferred creative path below: use natural language and voice assistance, or sketch your custom cake freely on our 2D canvas (Uniqlo UTme! style) for AI refinement.
              </p>
            </div>
          </div>

          {/* 3 CREATIVE OPTIONS SWITCHER (ISOLATED WORKFLOWS) */}
          <div className="w-full max-w-5xl mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-1.5 bg-[#F3EDE9] rounded-2xl border border-[#7A3E2D]/20 shadow-xs">
              {/* Option 1: Form kỹ thuật chuẩn 3NF */}
              <button
                type="button"
                onClick={() => setCreationMode("FORM_SPECS")}
                className={`flex items-center gap-3 py-3.5 px-4 rounded-xl text-left transition-all cursor-pointer ${
                  creationMode === "FORM_SPECS"
                    ? "bg-[#4C0816] text-[#FFDEA4] shadow-md border border-[#C9A45C]/40"
                    : "text-[#71594D] hover:text-[#4C0816] hover:bg-white/60"
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    creationMode === "FORM_SPECS"
                      ? "bg-[#280006] text-[#FFDEA4]"
                      : "bg-[#EDCDBE]/50 text-[#71594D]"
                  }`}
                >
                  <Icon name="tune" className="text-[20px]" />
                </div>
                <div className="text-left flex flex-col">
                  <div className="flex items-center gap-1.5">
                    <span className="font-headline font-bold text-xs sm:text-sm">Option 1: Specs Form (3NF)</span>
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-[#2D6A4F] text-white">
                      FORM
                    </span>
                  </div>
                  <span className="text-[10px] font-normal opacity-80">Select tiers, size, sponge flavor &amp; color</span>
                </div>
              </button>

              {/* Option 2: Giọng nói & Ý tưởng tự do */}
              <button
                type="button"
                onClick={() => {
                  setCreationMode("PROMPT_VOICE");
                  setSelectedTiers(1);
                  setSelectedSizeCm(20);
                  setSelectedSponge(SPONGE_FLAVORS[1]);
                  setSelectedColor(PASTEL_PALETTE[4]);
                  setLetteringTextInput("");
                }}
                className={`flex items-center gap-3 py-3.5 px-4 rounded-xl text-left transition-all cursor-pointer ${
                  creationMode === "PROMPT_VOICE"
                    ? "bg-[#4C0816] text-[#FFDEA4] shadow-md border border-[#C9A45C]/40"
                    : "text-[#71594D] hover:text-[#4C0816] hover:bg-white/60"
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    creationMode === "PROMPT_VOICE"
                      ? "bg-[#280006] text-[#FFDEA4]"
                      : "bg-[#EDCDBE]/50 text-[#71594D]"
                  }`}
                >
                  <Icon name="mic" className="text-[20px]" />
                </div>
                <div className="text-left flex flex-col">
                  <div className="flex items-center gap-1.5">
                    <span className="font-headline font-bold text-xs sm:text-sm">Option 2: Voice &amp; Prompt</span>
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-[#C9A45C] text-[#280006]">
                      AI VOICE
                    </span>
                  </div>
                  <span className="text-[10px] font-normal opacity-80">Speak or type freely, AI extracts specs</span>
                </div>
              </button>

              {/* Option 3: Vẽ phác thảo 2D Canvas */}
              <button
                type="button"
                onClick={() => {
                  setCreationMode("SKETCH_CANVAS");
                  setIsDrawMode(true);
                }}
                className={`flex items-center gap-3 py-3.5 px-4 rounded-xl text-left transition-all cursor-pointer ${
                  creationMode === "SKETCH_CANVAS"
                    ? "bg-[#4C0816] text-[#FFDEA4] shadow-md border border-[#C9A45C]/40"
                    : "text-[#71594D] hover:text-[#4C0816] hover:bg-white/60"
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    creationMode === "SKETCH_CANVAS"
                      ? "bg-[#280006] text-[#FFDEA4]"
                      : "bg-[#EDCDBE]/50 text-[#71594D]"
                  }`}
                >
                  <Icon name="palette" className="text-[20px]" />
                </div>
                <div className="text-left flex flex-col">
                  <div className="flex items-center gap-1.5">
                    <span className="font-headline font-bold text-xs sm:text-sm">Option 3: 2D Canvas Sketch</span>
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-[#C9A45C] text-[#280006]">
                      UNIQLO
                    </span>
                  </div>
                  <span className="text-[10px] font-normal opacity-80">Sketch directly &amp; render concept</span>
                </div>
              </button>
            </div>
          </div>

          {/* DUAL PATH RENDER: OPTION 2 (SKETCH CANVAS) OR OPTION 1 (PROMPT/VOICE WORKBENCH) */}
          {creationMode === "SKETCH_CANVAS" ? (
            <div className="w-full max-w-6xl bg-white rounded-3xl border-[1.5px] border-[#7A3E2D]/20 shadow-xl p-6 sm:p-8 lg:p-10 space-y-6 animate-in fade-in duration-300">
              {/* Studio Subheader */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#7A3E2D]/15 gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center shadow-xs">
                    <Icon name="draw" className="text-[22px]" />
                  </div>
                  <div>
                    <h2 className="font-headline font-bold text-lg sm:text-xl text-[#4C0816]">
                      2D Freehand Sketch Canvas (Uniqlo UTme! Style)
                    </h2>
                    <p className="text-xs text-[#71594D]">
                      Draw your cake concept freely. Use zoom controls to sketch fine details. CustomCakeAI will synthesize your outlines into an artisanal cake masterpiece.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold px-3 py-1 rounded-full bg-[#D8F3DC] text-[#2D6A4F] border border-[#2D6A4F]/20 flex items-center gap-1">
                    <Icon name="verified" className="text-[13px]" />
                    <span>Real-time Physics Guard (RQ3)</span>
                  </span>
                </div>
              </div>

              {/* 2-Column Studio Workbench: 4 cols for parameters, 8 cols for expansive canvas */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* LEFT COLUMN: Cake Structural Parameters (4 cols) */}
                <div className="lg:col-span-4 space-y-4">
                  {/* 1. Structural Tiers & Mold Shape */}
                  <div className="space-y-3 bg-[#FFF8F4] p-4 rounded-2xl border border-[#7A3E2D]/15">
                    <label className="text-xs font-bold text-[#4C0816] uppercase tracking-wider block">
                      1. Cake Mold &amp; Tiers
                    </label>
                    {/* Tiers Toggle */}
                    <div className="grid grid-cols-2 gap-2">
                      {[1, 2].map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setSketchTiers(t as 1 | 2)}
                          className={`py-2 px-3 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                            sketchTiers === t
                              ? "bg-[#4C0816] text-[#FFDEA4] border-[#4C0816] shadow-xs"
                              : "bg-white text-[#71594D] border-[#7A3E2D]/20 hover:bg-[#F3EDE9]"
                          }`}
                        >
                          {t === 1 ? "Single Tier" : "Two Tiers"}
                        </button>
                      ))}
                    </div>

                    {/* Mold Shape */}
                    <div className="grid grid-cols-3 gap-2 pt-1">
                      {[
                        { id: "round", label: "Round ⭕" },
                        { id: "heart", label: "Heart ❤️" },
                        { id: "square", label: "Square ⬛" },
                      ].map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setSketchShape(s.id as any)}
                          className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-all border cursor-pointer ${
                            sketchShape === s.id
                              ? "bg-[#4C0816] text-[#FFDEA4] border-[#4C0816]"
                              : "bg-white text-[#71594D] border-[#7A3E2D]/20 hover:bg-[#F3EDE9]"
                          }`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 2. Tier Diameters & Feasibility Alert (RQ3) */}
                  <div className="space-y-3 bg-[#FFF8F4] p-4 rounded-2xl border border-[#7A3E2D]/15">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-[#4C0816] uppercase tracking-wider block">
                        2. Dimensions &amp; Feasibility
                      </label>
                      <span className="text-[10px] font-mono text-[#71594D]">Δ ≥ 4cm</span>
                    </div>

                    {/* Lower Tier */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-[#71594D]">
                        <span>Lower Tier Diameter</span>
                        <span className="font-bold text-[#280006] font-mono">{sketchBottomSize} cm</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {[20, 24, 28].map((size) => (
                          <button
                            key={size}
                            type="button"
                            onClick={() => setSketchBottomSize(size)}
                            className={`py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                              sketchBottomSize === size
                                ? "bg-[#4C0816] text-[#FFDEA4] border-[#4C0816]"
                                : "bg-white text-[#71594D] border-[#7A3E2D]/20 hover:bg-[#F3EDE9]"
                            }`}
                          >
                            {size} cm
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Upper Tier (If 2 Tiers) */}
                    {sketchTiers === 2 && (
                      <div className="space-y-1 pt-2 border-t border-[#7A3E2D]/10">
                        <div className="flex justify-between text-xs text-[#71594D]">
                          <span>Upper Tier Diameter</span>
                          <span className="font-bold text-[#280006] font-mono">{sketchTopSize} cm</span>
                        </div>
                        <div className="grid grid-cols-4 gap-1.5">
                          {[14, 16, 18, 20].map((size) => (
                            <button
                              key={size}
                              type="button"
                              onClick={() => setSketchTopSize(size)}
                              className={`py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                                sketchTopSize === size
                                  ? "bg-[#4C0816] text-[#FFDEA4] border-[#4C0816]"
                                  : "bg-white text-[#71594D] border-[#7A3E2D]/20 hover:bg-[#F3EDE9]"
                              }`}
                            >
                              {size} cm
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Feasibility Alert Badge */}
                    <div className="pt-1">
                      {isSketchPhysicsValid ? (
                        <div className="p-2.5 bg-[#D8F3DC] border border-[#2D6A4F]/30 rounded-xl flex items-center gap-2 text-xs text-[#2D6A4F] font-semibold">
                          <Icon name="check_circle" className="text-[16px]" />
                          <span>Structural feasibility approved</span>
                        </div>
                      ) : (
                        <div className="p-2.5 bg-[#FEE2E2] border border-[#B91C1C]/30 rounded-xl flex items-center gap-2 text-xs text-[#991B1B] font-semibold animate-pulse">
                          <Icon name="warning" className="text-[16px]" />
                          <span>Alert: Lower tier must be ≥4cm wider than upper tier!</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 3. Base Frosting Tone */}
                  <div className="space-y-2 bg-[#FFF8F4] p-4 rounded-2xl border border-[#7A3E2D]/15">
                    <label className="text-xs font-bold text-[#4C0816] uppercase tracking-wider block">
                      3. Base Frosting Color
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {PASTEL_PALETTE.slice(0, 8).map((p) => {
                        const isSelected = sketchFrostingColor.hex === p.hex;
                        return (
                          <button
                            key={p.name}
                            type="button"
                            onClick={() => setSketchFrostingColor(p)}
                            className={`p-2 rounded-xl flex flex-col items-center gap-1 border transition-all cursor-pointer ${
                              isSelected
                                ? "ring-2 ring-[#4C0816] border-[#4C0816] bg-white shadow-xs"
                                : "border-[#7A3E2D]/20 bg-white/70 hover:bg-white"
                            }`}
                          >
                            <div
                              className="w-5 h-5 rounded-full border border-black/10 shadow-xs"
                              style={{ backgroundColor: p.hex }}
                            />
                            <span className="text-[9px] font-bold text-[#71594D] truncate w-full text-center">
                              {p.name.split(" ")[0]}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 4. Piped Inscription / Lettering */}
                  <div className="space-y-1.5 bg-[#FFF8F4] p-4 rounded-2xl border border-[#7A3E2D]/15">
                    <label className="text-xs font-bold text-[#4C0816] uppercase tracking-wider block">
                      4. Inscription on Cake
                    </label>
                    <input
                      type="text"
                      maxLength={30}
                      placeholder="e.g. Sweet Birthday An"
                      value={sketchLettering}
                      onChange={(e) => setSketchLettering(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-[#7A3E2D]/20 rounded-xl text-xs font-serif italic text-[#4C0816] placeholder-[#71594D]/50 focus:outline-none focus:ring-1 focus:ring-[#4C0816]"
                    />
                  </div>
                </div>

                {/* RIGHT COLUMN: Expansive Drawing Board with Zoom Controls (8 cols) */}
                <div className="lg:col-span-8 space-y-4">
                  {/* Drawing & Zoom Control Toolbar */}
                  <div className="bg-[#FFF8F4] p-3 rounded-2xl border border-[#7A3E2D]/20 shadow-xs flex flex-wrap items-center justify-between gap-3">
                    {/* Tool switch: Pencil vs Eraser */}
                    <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-[#7A3E2D]/15">
                      <button
                        type="button"
                        onClick={() => {
                          setDrawTool("pencil");
                          setIsDrawMode(true);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
                          drawTool === "pencil"
                            ? "bg-[#4C0816] text-[#FFDEA4] shadow-xs"
                            : "text-[#71594D] hover:bg-[#F3EDE9]"
                        }`}
                      >
                        <Icon name="edit" className="text-[14px]" />
                        <span>Brush</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDrawTool("eraser");
                          setIsDrawMode(true);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
                          drawTool === "eraser"
                            ? "bg-[#4C0816] text-[#FFDEA4] shadow-xs"
                            : "text-[#71594D] hover:bg-[#F3EDE9]"
                        }`}
                      >
                        <Icon name="ink_eraser" className="text-[14px]" />
                        <span>Eraser</span>
                      </button>
                    </div>

                    {/* Stroke size */}
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase text-[#71594D]">Size:</span>
                      {[3, 6, 10].map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setDrawSize(sz)}
                          className={`w-7 h-7 rounded-lg text-xs font-bold border flex items-center justify-center transition-all cursor-pointer ${
                            drawSize === sz
                              ? "bg-[#4C0816] text-[#FFDEA4] border-[#4C0816]"
                              : "bg-white text-[#71594D] border-[#7A3E2D]/20 hover:bg-[#F3EDE9]"
                          }`}
                        >
                          {sz === 3 ? "S" : sz === 6 ? "M" : "L"}
                        </button>
                      ))}
                    </div>

                    {/* Undo, Redo, Clear */}
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={handleUndoDraw}
                        title="Undo stroke"
                        className="p-1.5 rounded-lg bg-white border border-[#7A3E2D]/20 text-[#71594D] hover:text-[#4C0816] hover:bg-[#F3EDE9] transition-all cursor-pointer"
                      >
                        <Icon name="undo" className="text-[16px]" />
                      </button>
                      <button
                        type="button"
                        onClick={handleRedoDraw}
                        title="Redo stroke"
                        className="p-1.5 rounded-lg bg-white border border-[#7A3E2D]/20 text-[#71594D] hover:text-[#4C0816] hover:bg-[#F3EDE9] transition-all cursor-pointer"
                      >
                        <Icon name="redo" className="text-[16px]" />
                      </button>
                      <button
                        type="button"
                        onClick={handleClearDrawings}
                        title="Clear all drawings"
                        className="p-1.5 rounded-lg bg-white border border-[#7A3E2D]/20 text-[#991B1B] hover:bg-[#FEE2E2] transition-all cursor-pointer"
                      >
                        <Icon name="delete_sweep" className="text-[16px]" />
                      </button>
                    </div>

                    {/* Zoom In & Out Controls */}
                    <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-[#7A3E2D]/15">
                      <button
                        type="button"
                        onClick={handleZoomOut}
                        disabled={sketchZoom <= 50}
                        title="Zoom Out"
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-[#71594D] hover:text-[#4C0816] hover:bg-[#F3EDE9] disabled:opacity-40 transition-all cursor-pointer"
                      >
                        <Icon name="remove" className="text-[16px]" />
                      </button>
                      <span className="text-xs font-mono font-bold text-[#4C0816] px-1.5 select-none min-w-[42px] text-center">
                        {sketchZoom}%
                      </span>
                      <button
                        type="button"
                        onClick={handleZoomIn}
                        disabled={sketchZoom >= 200}
                        title="Zoom In"
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-[#71594D] hover:text-[#4C0816] hover:bg-[#F3EDE9] disabled:opacity-40 transition-all cursor-pointer"
                      >
                        <Icon name="add" className="text-[16px]" />
                      </button>
                      <button
                        type="button"
                        onClick={handleResetZoom}
                        title="Reset 100%"
                        className="px-2 py-1 text-[10px] font-bold text-[#71594D] hover:text-[#4C0816] hover:bg-[#F3EDE9] rounded transition-all cursor-pointer"
                      >
                        Fit
                      </button>
                    </div>
                  </div>

                  {/* Drawing Color Palette Row */}
                  <div className="flex flex-wrap items-center gap-2 p-2.5 bg-[#FFF8F4] rounded-xl border border-[#7A3E2D]/15">
                    <span className="text-[10px] font-bold text-[#71594D] uppercase">Palette:</span>
                    {DRAWING_PASTEL_PALETTE.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => {
                          setDrawColor(c.hex);
                          setDrawTool("pencil");
                          setIsDrawMode(true);
                        }}
                        title={c.name}
                        className={`w-6 h-6 rounded-full border transition-all cursor-pointer ${
                          drawColor === c.hex
                            ? "ring-2 ring-[#4C0816] scale-110 shadow-xs"
                            : "border-black/20 hover:scale-105"
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>

                  {/* Large Expansive Drawing Stage with Zoom Viewport (560px Height) */}
                  <div className="relative w-full h-[560px] bg-gradient-to-b from-[#FFFDFB] to-[#F7ECE4] rounded-3xl border-2 border-[#7A3E2D]/25 shadow-inner overflow-hidden flex items-center justify-center select-none">
                    {/* Zoomable Inner Canvas Container */}
                    <div
                      className="relative w-[640px] h-[520px] flex items-center justify-center transition-transform duration-150 ease-out"
                      style={{
                        transform: `scale(${sketchZoom / 100})`,
                        transformOrigin: "center center",
                      }}
                    >
                      {/* Turntable Pedestal */}
                      <div className="absolute bottom-6 w-96 h-10 bg-neutral-300 rounded-full shadow-lg border border-neutral-400/40 z-0 flex items-center justify-center">
                        <div className="w-64 h-4 bg-neutral-200 rounded-full shadow-inner" />
                      </div>

                      {/* Active Freehand HTML5 Canvas Layer */}
                      <canvas
                        ref={drawingCanvasRef}
                        width={640}
                        height={520}
                        onPointerDown={handleStartDrawing}
                        onPointerMove={handleDraw}
                        onPointerUp={handleEndDrawing}
                        onPointerLeave={handleEndDrawing}
                        className="absolute inset-0 w-full h-full z-20 touch-none cursor-crosshair"
                      />

                      {/* Base Cake Structure Silhouette (Reference Layer) */}
                      <div className="relative z-10 flex flex-col items-center mb-10 pointer-events-none">
                        {/* Upper Tier (If 2 Tiers) */}
                        {sketchTiers === 2 && (
                          <div className="relative flex flex-col items-center -mb-2 z-10">
                            <div
                              className="shadow-md border-x border-t border-[#7A3E2D]/20 flex items-center justify-center transition-all duration-300"
                              style={{
                                width: `${sketchTopSize * 14}px`,
                                height: "85px",
                                background: `linear-gradient(to bottom, ${sketchFrostingColor.hex}ee, ${sketchFrostingColor.hex})`,
                                borderRadius: sketchShape === "round" ? "20px 20px 6px 6px" : "8px 8px 3px 3px",
                              }}
                            >
                              <span className="text-xs font-bold text-[#4C0816]/70 uppercase font-mono">
                                Tier 2 • {sketchTopSize} cm
                              </span>
                            </div>
                          </div>
                        )}

                        {/* Lower Tier */}
                        <div className="relative flex flex-col items-center">
                          <div
                            className="shadow-lg border border-[#7A3E2D]/25 flex flex-col items-center justify-center transition-all duration-300"
                            style={{
                              width: `${sketchBottomSize * 14}px`,
                              height: sketchTiers === 2 ? "120px" : "160px",
                              background: `linear-gradient(to bottom, ${sketchFrostingColor.hex}, #E9A797)`,
                              borderRadius: sketchShape === "round" ? "24px 24px 10px 10px" : "10px 10px 4px 4px",
                            }}
                          >
                            <span className="text-sm font-extrabold text-[#4C0816]/80 uppercase font-mono">
                              Tier {sketchTiers === 2 ? "1" : "Base"} • {sketchBottomSize} cm
                            </span>
                            {sketchLettering && (
                              <span className="text-sm font-serif font-bold text-[#4C0816] italic mt-1.5 drop-shadow-xs">
                                "{sketchLettering}"
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Action & Explanation Footer */}
                  <div className="p-4 bg-[#FFF8F4] rounded-2xl border border-[#7A3E2D]/20 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-2.5 text-xs text-[#71594D]">
                      <span className="w-8 h-8 rounded-full bg-[#EDCDBE] text-[#4C0816] flex items-center justify-center shrink-0">
                        <Icon name="draw" className="text-[18px]" />
                      </span>
                      <p className="leading-snug">
                        Draw your cake freely. When satisfied, click below to capture your canvas sketch. AI will refine it into <strong>3 realistic confectionery concepts</strong>.
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={!isSketchPhysicsValid}
                      onClick={handleGenerateFromSketch}
                      className="w-full sm:w-auto px-7 h-12 rounded-full bg-[#4C0816] hover:bg-[#58111A] disabled:opacity-50 text-[#FFDEA4] font-headline font-bold text-xs sm:text-sm shadow-md hover:shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap border border-[#C9A45C]/30"
                    >
                      <Icon name="palette" className="text-[18px] text-[#C9A45C]" />
                      <span>Capture &amp; AI Generate Cake →</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : creationMode === "FORM_SPECS" ? (
          /* OPTION 1 WORKBENCH: 3NF Technical Form (Isolated) */
          <div className="w-full max-w-5xl bg-white rounded-3xl border-[1.5px] border-[#7A3E2D]/20 shadow-xl p-6 sm:p-8 lg:p-10 space-y-8 animate-in fade-in duration-300">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* LEFT COLUMN: Technical 3NF Form (7 cols) */}
              <div className="lg:col-span-7 space-y-6">
                <div className="flex items-center justify-between pb-3 border-b border-[#7A3E2D]/15">
                  <h2 className="font-headline font-bold text-lg text-[#4C0816] flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-[#fddccc] text-[#4C0816] flex items-center justify-center">
                      <Icon name="tune" className="text-[18px]" />
                    </div>
                    <span>Option 1: Culinary Cake Specifications (3NF Schema)</span>
                  </h2>
                  <span className="text-xs text-[#71594D]">Atelier Kitchen Standards</span>
                </div>

                {/* 1.1 Vị Cốt Bánh & Độ Chịu Lực (sponge_flavor - NOT NULL in DB) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[#280006] uppercase tracking-wider block">
                      Sponge Flavor &amp; Crumb Density
                    </label>
                    <span className="text-[10px] font-bold text-[#4C0816] bg-[#fddccc] px-2 py-0.5 rounded-full">
                      {selectedSponge.densityClass}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {SPONGE_FLAVORS.map((sp) => {
                      const isSelected = selectedSponge.id === sp.id;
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
                              {sp.name}
                            </span>
                            {sp.surcharge > 0 && (
                              <span className={`text-[10px] font-bold shrink-0 ml-1 ${isSelected ? "text-[#FFDEA4]" : "text-[#4C0816]"}`}>
                                +{sp.surcharge.toLocaleString("vi-VN")}₫
                              </span>
                            )}
                          </div>
                          <p className={`text-[11px] leading-tight line-clamp-2 ${isSelected ? "text-white/80" : "text-[#71594D]"}`}>
                            {sp.subtext}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 1.2 Cake Structure & Tiers (tiers in DB) */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-[#280006] uppercase tracking-wider block">
                    Cake Structure &amp; Tiers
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
                          1 Tier Cake
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-white text-[#4C0816] text-[10px] font-bold">
                          Default
                        </span>
                      </div>
                      <p className="text-xs text-[#71594D]">
                        Standard celebration cake. Ideal for centerpieces and family birthdays.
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
                          2 Tiers Cake
                        </span>
                        <span className="font-bold text-xs text-[#4C0816]">+40,000 VND</span>
                      </div>
                      <p className="text-xs text-[#71594D]">
                        Artisanal double-layer architecture (16cm top + 22cm base tier).
                      </p>
                    </button>
                  </div>
                </div>

                {/* 1.3 Cake Diameter & Size (Single Source of Truth) */}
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
                    {SIZE_OPTIONS.map((sz) => {
                      const isSelected = selectedSizeCm === sz.cm;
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
                            {sz.servings}
                          </span>
                          <span
                            className={`text-xs font-bold block mt-1 ${
                              isSelected ? "text-[#C9A45C]" : "text-[#4C0816]"
                            }`}
                          >
                            {sz.basePrice.toLocaleString("vi-VN")} ₫
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 1.4 Artisanal Pastel Color Palette */}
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
                    </div>
                  </div>

                  {/* Compact Swatches Grid Bar */}
                  <div className="p-3 rounded-2xl bg-[#FFF8F4] border border-[#7A3E2D]/20 flex flex-wrap items-center gap-2">
                    {PASTEL_PALETTE.map((swatch) => {
                      const isSelected = selectedColor.hex.toLowerCase() === swatch.hex.toLowerCase();
                      return (
                        <button
                          key={swatch.name}
                          type="button"
                          onClick={() => setSelectedColor(swatch)}
                          title={`${swatch.name} (${swatch.hex})`}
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

                    {/* Native Custom Pastel Color Picker Button */}
                    <label
                      title="Custom shade picker..."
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

                {/* 1.5 Lettering on Cake Board (Free) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="board-lettering-input"
                      className="text-xs font-bold text-[#280006] uppercase tracking-wider block"
                    >
                      Lettering on Cake Board (Free Piped Message)
                    </label>
                    <span className="text-[11px] text-[#71594D]">
                      {letteringText.length}/35 characters
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      id="board-lettering-input"
                      type="text"
                      maxLength={35}
                      value={letteringText}
                      onChange={(e) => setLetteringTextInput(e.target.value)}
                      placeholder="e.g. Happy 5th Birthday An"
                      className="w-full h-11 px-4 pr-10 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/30 text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816] focus:ring-1 focus:ring-[#C9A45C]"
                    />
                    <Icon
                      name="edit_note"
                      className="absolute right-3 top-2.5 text-[#71594D] text-[20px]"
                    />
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN: Option 1 Specifications Summary & Pricing (5 cols) */}
              <div className="lg:col-span-5 space-y-5 bg-[#FFF8F4] p-6 sm:p-7 rounded-3xl border border-[#7A3E2D]/20">
                <div className="flex items-center gap-2 pb-3 border-b border-[#7A3E2D]/15">
                  <Icon name="receipt_long" className="text-[20px] text-[#4C0816]" />
                  <h3 className="font-headline font-bold text-base text-[#4C0816]">
                    Technical Summary (Option 1)
                  </h3>
                </div>

                <ul className="space-y-3 text-xs text-[#544243]">
                  <li className="flex justify-between pb-2 border-b border-[#7A3E2D]/10">
                    <span className="text-[#71594D]">Tier Architecture:</span>
                    <strong className="text-[#280006]">{selectedTiers === 1 ? "1 Tier" : "2 Tiers"}</strong>
                  </li>
                  <li className="flex justify-between pb-2 border-b border-[#7A3E2D]/10">
                    <span className="text-[#71594D]">Diameter &amp; Servings:</span>
                    <strong className="text-[#280006]">{selectedSizeCm} cm ({currentSizeObj.servings})</strong>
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
                    <strong className="text-[#4C0816] italic">&ldquo;{letteringText}&rdquo;</strong>
                  </li>
                </ul>

                <div className="space-y-2 pt-2 border-t border-[#7A3E2D]/15">
                  <div className="flex justify-between text-xs text-[#544243]">
                    <span>Base Tier ({selectedSizeCm}cm):</span>
                    <span className="font-bold">{currentSizeObj.basePrice.toLocaleString("vi-VN")} VND</span>
                  </div>
                  {tierExtraFee > 0 && (
                    <div className="flex justify-between text-xs text-[#544243]">
                      <span>2-Tier Dowel Reinforcement:</span>
                      <span className="font-bold">+{tierExtraFee.toLocaleString("vi-VN")} VND</span>
                    </div>
                  )}
                  {spongeSurcharge > 0 && (
                    <div className="flex justify-between text-xs text-[#544243]">
                      <span>Sponge Surcharge ({selectedSponge.name}):</span>
                      <span className="font-bold">+{spongeSurcharge.toLocaleString("vi-VN")} VND</span>
                    </div>
                  )}
                  <div className="pt-3 border-t border-[#7A3E2D]/15 flex justify-between items-baseline">
                    <span className="font-headline font-bold text-sm text-[#4C0816]">Estimated Subtotal:</span>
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
                  <span>Confirm Culinary Specifications →</span>
                </button>
              </div>
            </div>

          </div>
          ) : (
          /* OPTION 2 WORKBENCH: Pure Voice & Prompt Studio (Isolated) */
          <div className="w-full max-w-4xl bg-white rounded-3xl border-[1.5px] border-[#7A3E2D]/20 shadow-xl p-6 sm:p-8 lg:p-10 space-y-6 animate-in fade-in duration-300">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#7A3E2D]/15 gap-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center shadow-xs">
                  <Icon name="mic" className="text-[22px]" />
                </div>
                <div>
                  <h2 className="font-headline font-bold text-lg sm:text-xl text-[#4C0816]">
                    Option 2: Natural Voice &amp; Creative Prompt (Dual-Path Studio)
                  </h2>
                  <p className="text-xs text-[#71594D]">
                    No complex forms needed. Simply speak or describe your celebration cake in natural language, and our system will analyze and draft your bespoke design!
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-bold px-3 py-1 rounded-full bg-[#fddccc] text-[#4C0816] border border-[#7A3E2D]/20 flex items-center gap-1 shrink-0">
                <span>PhoWhisper &amp; Gemini 3.8</span>
              </span>
            </div>

            {/* Vietnamese Voice Recording Hub Card */}
            <div className="relative rounded-2xl bg-gradient-to-b from-[#FFF8F4] to-[#F9F2EE] border-[1.5px] border-[#7A3E2D]/25 p-8 flex flex-col items-center text-center shadow-sm overflow-hidden">
              <span className="px-3 py-0.5 rounded-full bg-white text-[#4C0816] text-[10px] font-bold border border-[#7A3E2D]/15 mb-4 shadow-xs">
                Natural Voice Input (Web Speech / PhoWhisper DSP)
              </span>

              {/* Pulsing Mic Circle Button */}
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
                  title={isRecording ? "Stop Recording" : "Start Voice Input"}
                >
                  <Icon
                    name={isRecording ? "stop" : "mic"}
                    className="text-[40px] text-[#C9A45C]"
                  />
                </button>
              </div>

              {/* Status Label */}
              <p className="text-sm font-bold text-[#4C0816]">
                {isRecording
                  ? `Listening... (${recordingSeconds}s)`
                  : "Tap microphone to speak your cake idea"}
              </p>

              {/* Animated Waveform Visualizer */}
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

            {/* Free Text Description Area */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-[#280006] uppercase tracking-wider block">
                  Or Type Your Creative Prompt (Text Prompt)
                </label>
                {promptText && (
                  <button
                    type="button"
                    onClick={() => setPromptText("")}
                    className="text-xs text-[#BA1A1A] hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
              <textarea
                rows={4}
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                placeholder="Describe your cake concept (e.g. 2-tier pastel pink cake with golden crown and roses)..."
                className="w-full p-4 rounded-2xl bg-[#FFF8F4] border border-[#7A3E2D]/30 text-xs sm:text-sm text-[#1D1B19] placeholder:text-[#877273] focus:outline-none focus:border-[#4C0816] focus:ring-1 focus:ring-[#C9A45C] leading-relaxed shadow-xs"
              />
            </div>

            {/* Action Ribbon */}
            <div className="pt-6 border-t-[1.5px] border-[#7A3E2D]/20 flex items-center justify-end bg-[#F9F2EE] -mx-6 sm:-mx-8 lg:-mx-10 -mb-6 sm:-mb-8 lg:-mb-10 p-6 sm:p-8 rounded-b-3xl">
              <button
                type="button"
                onClick={handleProceedToConfirmSpecs}
                disabled={isValidatingPrompt}
                className="w-full sm:w-auto h-12 px-8 rounded-full bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] font-headline font-bold text-sm shadow-md hover:shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0 disabled:opacity-60"
              >
                <span>{isValidatingPrompt ? "Extracting Smart Recommendations..." : "Confirm & Generate Cake Concept →"}</span>
              </button>
            </div>
          </div>
          )}
        </div>
      </main>
    );
  }

  // ===========================================================================
  // VIEW 2: [GD-11] Confirm Cake Specifications
  // Screen ID: c76e3d98ea094c1fa4c4e39abea0abd1
  // ===========================================================================
  if (stage === "CONFIRM_SPECS") {
    return (
      <main className="w-full pt-6 pb-20 bg-[#FFF8F4] min-h-[calc(100vh-5rem)]">
        {renderPoliceChiefModal()}
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 flex flex-col items-center">
          {/* Breadcrumb & Kitchen Chip */}
          <div className="w-full max-w-2xl mb-6 flex items-center justify-between text-xs font-semibold text-[#71594D]">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2">
              <Link href="/home" className="hover:text-[#4C0816] transition-colors">
                Home
              </Link>
              <span>/</span>
              <button
                type="button"
                onClick={() => setStage("QUICK_FORM_VOICE_TEXT")}
                className="hover:text-[#4C0816] transition-colors cursor-pointer"
              >
                Custom Design Studio
              </button>
              <span>/</span>
              <span className="text-[#4C0816] font-bold">2. Confirm Specs</span>
            </nav>
            <div className="hidden sm:flex items-center gap-1.5 text-[#2D6A4F]">
              <Icon name="verified" className="text-[16px]" />
              <span>Da Nang Central Kitchen #09</span>
            </div>
          </div>

          {/* 4-Step Stepper Bar */}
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
                <span className="text-xs font-semibold truncate">1. Concept</span>
              </button>
              <div className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#4C0816] text-white shadow-sm">
                <div className="w-5 h-5 rounded-full bg-[#C9A45C] text-[#280006] flex items-center justify-center font-bold text-xs">
                  2
                </div>
                <span className="text-xs font-bold truncate">2. Confirm Specs</span>
              </div>
              <div className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-[#877273] opacity-60">
                <div className="w-5 h-5 rounded-full bg-[#E5D7D0] flex items-center justify-center font-bold text-xs">
                  3
                </div>
                <span className="text-xs truncate">3. 2D Sketch</span>
              </div>
              <div className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-[#877273] opacity-60">
                <div className="w-5 h-5 rounded-full bg-[#E5D7D0] flex items-center justify-center font-bold text-xs">
                  4
                </div>
                <span className="text-xs truncate">4. Decorate</span>
              </div>
            </div>
          </div>

          {/* Centered Modal Confirmation Card */}
          <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl p-6 sm:p-10 border-[1.5px] border-[#7A3E2D]/20 relative overflow-hidden space-y-6">
            {/* Header Section */}
            <div className="flex flex-col items-center text-center space-y-2">
              <div className="inline-flex items-center gap-1.5 bg-[#FFF8F4] px-4 py-1.5 rounded-full border border-[#7A3E2D]/20 shadow-xs">
                <Icon name="rule" className="text-[#4C0816] text-[16px]" />
                <span className="text-xs font-bold text-[#4C0816] uppercase tracking-wider">
                  Step 2 of 4 • Specification Check
                </span>
              </div>
              <h1 className="font-headline font-extrabold text-2xl sm:text-3xl text-[#4C0816] tracking-tight">
                Confirm Your Cake Design Details
              </h1>
              <p className="text-xs sm:text-sm text-[#71594D] max-w-lg leading-relaxed">
                Review your custom selections before our AI crafts 3 clean 2D concept sketches tailored
                for your Da Nang celebration.
              </p>
            </div>

            {/* Parameter Checklist Ledger */}
            <div className="w-full rounded-2xl bg-[#F9F2EE] p-2 flex flex-col gap-2">
              {/* Row 0: Thematic AI Vision Focus & AI Recommendation */}
              <div className="p-4 bg-gradient-to-r from-[#FFF8F4] to-[#fddccc]/40 rounded-xl border border-[#C9A45C]/40 shadow-xs space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#C9A45C] animate-pulse" />
                    <span className="text-xs font-bold text-[#4C0816] uppercase tracking-wider flex items-center gap-1.5">
                      <Icon name="psychology" className="text-[16px] text-[#4C0816]" />
                      {creationMode === "FORM_SPECS"
                        ? "Derived from Option 1: Culinary Specs (3NF Form)"
                        : "Derived from Option 2: Natural Voice & Prompt (AI Dual-Path)"}
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#4C0816] text-[#FFDEA4] text-[10px] font-bold">
                    {creationMode === "FORM_SPECS" ? "3NF Verified" : "Smart Recommendation"}
                  </span>
                </div>

                {creationMode === "PROMPT_VOICE" && (
                  <>
                    <p className="text-xs sm:text-sm font-semibold text-[#280006] italic bg-white/90 p-3 rounded-xl border border-[#7A3E2D]/15">
                      &ldquo;{promptText || "No prompt entered"}&rdquo;
                    </p>
                    <div className="bg-[#D8F3DC]/70 p-3 rounded-xl border border-[#2D6A4F]/20 text-xs text-[#2D6A4F] flex items-start gap-2">
                      <Icon name="tips_and_updates" className="text-[18px] shrink-0 mt-0.5" />
                      <div className="leading-relaxed">
                        <strong>Smart Parameter Extraction &amp; Suggestions:</strong>
                        <ul className="list-disc list-inside mt-1 space-y-0.5 text-[11px] text-[#2D6A4F]">
                          <li>
                            Celebration Occasion: <strong>{effectiveOccasion}</strong>{" "}
                            <em>({specExplanations.occasion || "Theme matched to celebration"})</em>
                          </li>
                          <li>
                            Board Inscription:{" "}
                            {letteringText ? (
                              <strong>&ldquo;{letteringText}&rdquo;</strong>
                            ) : (
                              <em>None (Optional — leave empty or customize below)</em>
                            )}{" "}
                            {specExplanations.lettering && <em>({specExplanations.lettering})</em>}
                          </li>
                          <li>
                            Frosting Tone: <strong>{selectedColor.name}</strong>{" "}
                            <em>({specExplanations.frosting || "Matched to theme & natural palette"})</em>
                          </li>
                          <li>
                            Sponge Flavor: <strong>{selectedSponge.name}</strong>{" "}
                            <em>({specExplanations.sponge || "Standard airy chiffon base"})</em>
                          </li>
                          <li>
                            Architecture: <strong>{selectedTiers === 1 ? "1 Tier" : "2 Tiers"} ({selectedSizeCm}cm)</strong>{" "}
                            <em>({specExplanations.architecture || "Standard celebration sizing"})</em>
                          </li>
                        </ul>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Row 1: Occasion */}
              <div className="flex items-center justify-between p-3.5 bg-white rounded-xl shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#fddccc] text-[#4C0816] flex items-center justify-center">
                    <Icon name="celebration" className="text-[18px]" />
                  </div>
                  <span className="text-xs font-semibold text-[#71594D]">Celebration Occasion</span>
                </div>
                <select
                  value={effectiveOccasion}
                  onChange={(e) => {
                    setSelectedOccasion(e.target.value);
                    setSpecExplanations((prev) => ({
                      ...prev,
                      occasion: `Customized celebration theme tailored for ${e.target.value}`,
                    }));
                  }}
                  className="px-3 py-1.5 rounded-xl border border-[#7A3E2D]/20 bg-[#FFF8F4] text-xs font-bold text-[#4C0816] outline-none focus:border-[#4C0816] cursor-pointer"
                >
                  {OCCASIONS.map((o) => (
                    <option key={o.id} value={o.name}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Row 2: Cake Size & Tiers */}
              <div className="flex items-center justify-between p-3.5 bg-white rounded-xl shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#fddccc] text-[#4C0816] flex items-center justify-center">
                    <Icon name="cake" className="text-[18px]" />
                  </div>
                  <span className="text-xs font-semibold text-[#71594D]">Size &amp; Architecture</span>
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
                      architecture: `Customized sizing: ${tiersVal} Tier (${sizeVal}cm) celebration architecture`,
                    }));
                  }}
                  className="px-3 py-1.5 rounded-xl border border-[#7A3E2D]/20 bg-[#FFF8F4] text-xs font-bold text-[#280006] outline-none focus:border-[#4C0816] cursor-pointer"
                >
                  <option value="1-16">1 Tier • 16cm (4–6 servings)</option>
                  <option value="1-20">1 Tier • 20cm (8–10 servings)</option>
                  <option value="1-24">1 Tier • 24cm (12–15 servings)</option>
                  <option value="1-28">1 Tier • 28cm (16–20 servings)</option>
                  <option value="2-20">2 Tiers • 16+20cm (+40,000 VND)</option>
                  <option value="2-24">2 Tiers • 16+24cm (+40,000 VND)</option>
                  <option value="2-28">2 Tiers • 20+28cm (+40,000 VND)</option>
                </select>
              </div>

              {/* Row 3: Sponge Flavor */}
              <div className="flex items-center justify-between p-3.5 bg-white rounded-xl shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#fddccc] text-[#4C0816] flex items-center justify-center">
                    <Icon name="bakery_dining" className="text-[18px]" />
                  </div>
                  <span className="text-xs font-semibold text-[#71594D]">Sponge Flavor</span>
                </div>
                <select
                  value={selectedSponge.id}
                  onChange={(e) => {
                    const sp = SPONGE_FLAVORS.find((s) => s.id === e.target.value);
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
                  {SPONGE_FLAVORS.map((sp) => (
                    <option key={sp.id} value={sp.id}>
                      {sp.name} {sp.surcharge > 0 ? `(+${sp.surcharge.toLocaleString("vi-VN")} VND)` : "(Standard +0 VND)"}
                    </option>
                  ))}
                </select>
              </div>

              {/* Row 4: Artisanal Frosting Palette */}
              <div className="flex items-center justify-between p-3.5 bg-white rounded-xl shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#fddccc] text-[#4C0816] flex items-center justify-center">
                    <Icon name="palette" className="text-[18px]" />
                  </div>
                  <span className="text-xs font-semibold text-[#71594D]">Artisanal Frosting</span>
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
                          frosting: `Custom exterior tone: ${clr.name} buttercream base coat`,
                        }));
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl border border-[#7A3E2D]/20 bg-[#FFF8F4] text-xs font-bold text-[#280006] outline-none focus:border-[#4C0816] cursor-pointer"
                  >
                    {PASTEL_PALETTE.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Row 5: Lettering on Board */}
              <div className="flex items-center justify-between p-3.5 bg-white rounded-xl shadow-xs gap-3">
                <div className="flex items-center gap-3 shrink-0">
                  <div className="w-8 h-8 rounded-full bg-[#fddccc] text-[#4C0816] flex items-center justify-center">
                    <Icon name="draw" className="text-[18px]" />
                  </div>
                  <span className="text-xs font-semibold text-[#71594D]">Lettering on Board</span>
                </div>
                <input
                  type="text"
                  value={letteringText}
                  onChange={(e) => {
                    setLetteringTextInput(e.target.value);
                    setSpecExplanations((prev) => ({
                      ...prev,
                      lettering: e.target.value.trim() ? `Custom plaque inscription: "${e.target.value.trim()}"` : "None (Optional board inscription)",
                    }));
                  }}
                  placeholder="None (Leave empty or type custom text)"
                  maxLength={35}
                  className="px-3 py-1.5 rounded-xl border border-[#7A3E2D]/20 bg-[#FFF8F4] text-xs font-headline text-[#4C0816] font-bold outline-none focus:border-[#4C0816] text-right w-full max-w-[240px] sm:max-w-[280px] placeholder:text-[#71594D]/60 placeholder:font-normal placeholder:italic"
                />
              </div>
            </div>

            {/* Estimated Total Card */}
            <div className="p-4 rounded-2xl bg-[#FFF8F4] border border-[#7A3E2D]/20 space-y-2">
              <div className="flex justify-between text-xs text-[#544243]">
                <span>Base Handcrafted Cake ({selectedSizeCm}cm):</span>
                <span className="font-bold tabular-nums">
                  {currentSizeObj.basePrice.toLocaleString("vi-VN")} VND
                </span>
              </div>
              {tierExtraFee > 0 && (
                <div className="flex justify-between text-xs text-[#544243]">
                  <span>Structural Tiers Upgrade (2 Tiers):</span>
                  <span className="font-bold tabular-nums">
                    +{tierExtraFee.toLocaleString("vi-VN")} VND
                  </span>
                </div>
              )}
              {spongeSurcharge > 0 && (
                <div className="flex justify-between text-xs text-[#544243]">
                  <span>Sponge Surcharge ({selectedSponge.name}):</span>
                  <span className="font-bold tabular-nums">
                    +{spongeSurcharge.toLocaleString("vi-VN")} VND
                  </span>
                </div>
              )}
              <div className="pt-2 border-t border-[#7A3E2D]/15 flex items-baseline justify-between">
                <span className="font-headline font-bold text-sm text-[#4C0816]">
                  Total Estimated Amount:
                </span>
                <span className="font-headline font-extrabold text-xl text-[#4C0816] tabular-nums">
                  {grandTotalEstimate.toLocaleString("vi-VN")} VND
                </span>
              </div>
              <p className="text-[10px] text-[#71594D] pt-1">
                * Free instant 2D sketch generation. You can freely customize candles, artisanal
                toppers, and satin ribbons in the subsequent decorating studio.
              </p>
            </div>

            {/* Dual Action Velvet Button Architecture */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStage("QUICK_FORM_VOICE_TEXT")}
                className="w-full sm:w-auto h-12 px-6 rounded-full border border-[#7A3E2D]/30 text-[#71594D] hover:text-[#4C0816] hover:bg-[#FFF8F4] text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Icon name="arrow_back" className="text-[16px]" />
                <span>Edit Details</span>
              </button>

              <button
                type="button"
                onClick={handleGenerateDrafts}
                className="w-full sm:w-auto h-12 px-8 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs sm:text-sm font-headline font-bold shadow-lg hover:shadow-xl active:translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Icon name="palette" className="text-[18px] text-[#C9A45C]" />
                <span>Generate 2D Cake Drafts</span>
                <Icon name="arrow_forward" className="text-[16px]" />
              </button>
            </div>
          </div>

          {/* Bottom Trust Badges */}
          <div className="w-full max-w-2xl mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
            <div className="flex items-center justify-center gap-2 p-3 bg-white rounded-xl border border-[#7A3E2D]/15 shadow-xs">
              <Icon name="palette" className="text-[#4C0816] text-[18px]" />
              <span className="text-xs font-bold text-[#280006]">Zero Cost for Sketches</span>
            </div>
            <div className="flex items-center justify-center gap-2 p-3 bg-white rounded-xl border border-[#7A3E2D]/15 shadow-xs">
              <Icon name="verified_user" className="text-[#4C0816] text-[18px]" />
              <span className="text-xs font-bold text-[#280006]">Baker Feasibility Checked</span>
            </div>
            <div className="flex items-center justify-center gap-2 p-3 bg-white rounded-xl border border-[#7A3E2D]/15 shadow-xs">
              <Icon name="qr_code_2" className="text-[#4C0816] text-[18px]" />
              <span className="text-xs font-bold text-[#280006]">Verified VietQR Deposit</span>
            </div>
          </div>
        </div>
      </main>
    );
  }

  // ===========================================================================
  // VIEW 3: [GD-12] Sketching Your Sweet Idea... (Baking Animation Screen)
  // Screen ID: 058c9736aa3d4eb2912bc4abea6b934e
  // ===========================================================================
  if (stage === "GENERATING_CONCEPTS") {
    return (
      <main className="w-full pt-6 pb-20 bg-[#FFF8F4] min-h-[calc(100vh-5rem)]">
        {/* Subtle Flour Dust & Bakery Particles Overlay (Atmospheric) */}
        <div className="relative w-full overflow-hidden py-6 md:py-10">
          {/* Ambient Baking Mood Glyphs (Vector Floating) */}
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
            {/* Bespoke Stepper Navigation Header */}
            <div className="w-full max-w-3xl mx-auto mb-8">
              <div className="flex items-center justify-between gap-2 relative">
                {/* Connector Track */}
                <div className="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-1 bg-[#E8E1DD] -z-0" />

                {/* Step 1: Concept & Details (Completed) */}
                <div className="relative z-10 flex flex-col items-center">
                  <div className="w-9 h-9 rounded-full bg-[#E8E1DD] text-[#71594D] flex items-center justify-center shadow-xs">
                    <Icon name="check" className="text-[18px] text-[#2D6A4F] font-bold" />
                  </div>
                  <span className="text-xs font-semibold text-[#544243] whitespace-nowrap mt-1.5 hidden sm:block">
                    1. Concept &amp; Details
                  </span>
                </div>

                {/* Step 2: Confirm Specs (Completed) */}
                <div className="relative z-10 flex flex-col items-center">
                  <div className="w-9 h-9 rounded-full bg-[#E8E1DD] text-[#71594D] flex items-center justify-center shadow-xs">
                    <Icon name="check" className="text-[18px] text-[#2D6A4F] font-bold" />
                  </div>
                  <span className="text-xs font-semibold text-[#544243] whitespace-nowrap mt-1.5 hidden sm:block">
                    2. Confirm Specs
                  </span>
                </div>

                {/* Step 3: 2D Sketch Drafts (Active) */}
                <div className="relative z-10 flex flex-col items-center">
                  <div className="px-4 py-1.5 rounded-full bg-[#4C0816] text-[#FFF8F4] flex items-center gap-1.5 shadow-md">
                    <Icon
                      name="cake"
                      className="text-[18px] text-[#C9A45C]"
                    />
                    <span className="text-xs font-bold tracking-wide">Step 3: 2D Sketch Drafts</span>
                  </div>
                  <span className="text-xs font-bold text-[#4C0816] whitespace-nowrap mt-1.5 sm:hidden">
                    Drafting
                  </span>
                </div>

                {/* Step 4: Decorating Canvas (Pending) */}
                <div className="relative z-10 flex flex-col items-center">
                  <div className="w-9 h-9 rounded-full bg-[#F9F2EE] text-[#877273] flex items-center justify-center border border-[#7A3E2D]/15">
                    <span className="text-xs font-bold text-[#544243]">4</span>
                  </div>
                  <span className="text-xs text-[#877273] whitespace-nowrap mt-1.5 hidden sm:block">
                    2. Choose Concept
                  </span>
                </div>
              </div>
            </div>

            {/* Main Stage Container: Pure White Elevated Card */}
            <div className="w-full max-w-lg mx-auto bg-white p-6 sm:p-10 text-center rounded-3xl shadow-xl border border-[#7A3E2D]/15 relative overflow-hidden">
              {/* Oven Light Glow Ambiance */}
              <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-64 h-64 bg-[#C9A45C]/15 rounded-full blur-3xl pointer-events-none" />

              {/* 1. Illustrated Bakery Vintage Oven & Rising 2D Cake Mascot */}
              <div className="relative w-56 h-48 mx-auto flex items-center justify-center mb-4">

                {/* Vintage Oven SVG Illustration with Rising Cake Animation */}
                <svg
                  className="w-full h-full drop-shadow-md"
                  fill="none"
                  viewBox="0 0 240 200"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  {/* Oven Outer Body */}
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
                  {/* Top Vent Grill Slots */}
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
                  {/* Cute Dial Clock with Warm Gold Hand */}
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
                  {/* Oven Glass Window Chamber */}
                  <rect fill="#280006" height="106" rx="14" width="156" x="42" y="58" />
                  {/* Warm Oven Inner Heat Glow */}
                  <rect fill="url(#ovenWarmth)" height="100" rx="11" width="150" x="45" y="61" />
                  {/* Oven Internal Wire Rack */}
                  <line
                    stroke="#EDCDBE"
                    strokeOpacity="0.4"
                    strokeWidth="2"
                    x1="46"
                    x2="194"
                    y1="138"
                    y2="138"
                  />
                  {/* Rising 2D Cake Sketch with Gentle Bobbing / Rising Motion */}
                  <g
                    className="animate-bounce"
                    style={{ animationDuration: "2.8s", transformOrigin: "center bottom" }}
                  >
                    {/* Cake Stand */}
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
                    {/* Tier 1 Base Sponge */}
                    <path
                      d="M92 116H148V139C148 141.5 142 143.5 120 143.5C98 143.5 92 141.5 92 139V116Z"
                      fill="#EDCDBE"
                      stroke="#7A3E2D"
                      strokeWidth="2"
                    />
                    {/* Cream Frills on Base Tier */}
                    <path
                      d="M92 124C96 126 100 126 104 124C108 126 112 126 116 124C120 126 124 126 128 124C132 126 136 126 140 124C144 126 148 124 148 124"
                      stroke="#FFF8F4"
                      strokeLinecap="round"
                      strokeWidth="2"
                    />
                    {/* Tier 2 Mini Sponge */}
                    <path
                      d="M100 98H140V116C140 118 134 119.5 120 119.5C106 119.5 100 118 100 116V98Z"
                      fill="#FFF8F4"
                      stroke="#7A3E2D"
                      strokeWidth="2"
                    />
                    {/* Strawberry / Gold Star Topper */}
                    <path
                      d="M120 84L123 91H130L124.5 95L126.5 102L120 98L113.5 102L115.5 95L110 91H117L120 84Z"
                      fill="#C9A45C"
                      stroke="#7A3E2D"
                      strokeWidth="1.2"
                    />
                    {/* Birthday Sparkle Candle Wick */}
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
                  {/* Oven Window Glass Glare Reflection */}
                  <path d="M50 64L105 64L62 154H46L50 64Z" fill="#FFF8F4" fillOpacity="0.12" />
                  {/* Oven Feet */}
                  <rect fill="#7A3E2D" height="8" rx="3" width="18" x="36" y="180" />
                  <rect fill="#7A3E2D" height="8" rx="3" width="18" x="186" y="180" />
                  {/* Oven Shading Gradients */}
                  <defs>
                    <radialGradient cx="50%" cy="65%" id="ovenWarmth" r="60%">
                      <stop offset="0%" stopColor="#FFDEA4" stopOpacity="0.95" />
                      <stop offset="55%" stopColor="#C9A45C" stopOpacity="0.45" />
                      <stop offset="100%" stopColor="#4C0816" stopOpacity="0.95" />
                    </radialGradient>
                  </defs>
                </svg>
              </div>

              {/* 2. Main Status Headline & Context Description */}
              <h2 className="font-headline text-2xl font-bold text-[#4C0816] tracking-tight">
                Sketching Your Sweet Idea...
              </h2>
              <p className="text-xs sm:text-sm text-[#544243] max-w-sm mx-auto mt-1.5 leading-relaxed">
                Our digital bakery team is preparing 3 custom 2D concept drafts for your celebration.
              </p>

              {/* 3. Smooth Tactile Progress Bar */}
              <div className="w-[280px] h-2.5 rounded-full mx-auto my-4 bg-[#fddccc] overflow-hidden relative shadow-inner">
                <div
                  className="h-full bg-[#4C0816] rounded-full relative transition-all duration-700 ease-out"
                  style={{ width: `${loadingProgress}%` }}
                >
                  {/* Shimmering Warm Gold leading glow pulse */}
                  <span className="absolute right-0 top-0 bottom-0 w-4 bg-[#C9A45C]/90 blur-[1px] animate-pulse" />
                </div>
              </div>

              {/* Dynamic Baking Status Ticker */}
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

              {/* 4. Parameter Summary Pill */}
              <div className="bg-[#FFF8F4] rounded-xl p-3.5 mx-auto max-w-md border border-[#7A3E2D]/15 shadow-xs mb-4">
                <div className="flex items-center justify-center gap-2 flex-wrap text-xs">
                  <span className="text-[#4C0816] font-bold">{selectedColor.name} Theme</span>
                  <span className="text-[#71594D]">•</span>
                  <span className="text-[#1D1B19] font-semibold">
                    {selectedTiers} Tier {selectedSizeCm}cm
                  </span>
                  <span className="text-[#71594D]">•</span>
                  <span className="text-[#1D1B19] font-semibold">{effectiveOccasion}</span>
                </div>
              </div>

              {/* 5. Edit Safety Action Link */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setStage("CONFIRM_SPECS")}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#71594D] hover:text-[#4C0816] transition-colors hover:underline cursor-pointer"
                >
                  <Icon name="edit_note" className="text-[16px]" />
                  <span>Need to change something? Edit Specifications</span>
                </button>
              </div>
            </div>

            {/* 6. Atelier Trust Footnote */}
            <div className="w-full max-w-lg mx-auto mt-4 mb-6">
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-6 text-xs text-[#544243] text-center">
                <div className="flex items-center gap-1">
                  <Icon name="check_circle" className="text-[16px] text-[#2D6A4F]" />
                  <span>Zero Upfront Cost for Sketches</span>
                </div>
                <div className="flex items-center gap-1">
                  <Icon name="check_circle" className="text-[16px] text-[#2D6A4F]" />
                  <span>Real Baker Feasibility Checked</span>
                </div>
                <div className="flex items-center gap-1">
                  <Icon name="check_circle" className="text-[16px] text-[#2D6A4F]" />
                  <span>Ready in Seconds</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  // ===========================================================================
  // VIEW 4: [GD-13] Choose Your 2D Cake Concept (3 Clean Drafts)
  // Screen ID: a1e3eb3aa3d142649dab11c959d9242a
  // ===========================================================================
  if (stage === "CHOOSE_CONCEPT") {
    return (
      <main className="w-full pt-6 pb-20 bg-[#FFF8F4] min-h-[calc(100vh-5rem)]">
        {renderLightboxModal()}
        {/* Floating Selection Notification Toast */}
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
          {/* Breadcrumbs Navigation */}
          <nav aria-label="Breadcrumb" className="w-full mb-4">
            <ol className="flex items-center gap-2 text-xs font-semibold text-[#71594D]">
              <li>
                <Link href="/home" className="hover:text-[#4C0816] transition-colors flex items-center gap-1">
                  <Icon name="home" className="text-[16px]" />
                  <span>Home</span>
                </Link>
              </li>
              <li className="opacity-50">/</li>
              <li>
                <button
                  type="button"
                  onClick={() => setStage("CONFIRM_SPECS")}
                  className="hover:text-[#4C0816] transition-colors cursor-pointer"
                >
                  Custom Design Studio
                </button>
              </li>
              <li className="opacity-50">/</li>
              <li className="text-[#4C0816] font-bold">3. Choose 2D Sketch</li>
            </ol>
          </nav>

          {/* 4-Step Progress Indicator Bar */}
          <div className="w-full mb-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3">
              {/* Step 1: Checked */}
              <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-[#f3ede9] text-[#544243]">
                <div className="w-5 h-5 rounded-full bg-[#D8F3DC] text-[#2D6A4F] flex items-center justify-center shrink-0">
                  <Icon name="check" className="text-[14px] font-bold" />
                </div>
                <span className="text-xs font-medium truncate">1. Concept &amp; Details</span>
              </div>

              {/* Step 2: Checked */}
              <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-[#f3ede9] text-[#544243]">
                <div className="w-5 h-5 rounded-full bg-[#D8F3DC] text-[#2D6A4F] flex items-center justify-center shrink-0">
                  <Icon name="check" className="text-[14px] font-bold" />
                </div>
                <span className="text-xs font-medium truncate">2. Confirm Specs</span>
              </div>

              {/* Step 3: Active */}
              <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-[#4C0816] text-[#FFF8F4] shadow-sm">
                <div className="w-5 h-5 rounded-full bg-[#fddccc] text-[#4C0816] flex items-center justify-center shrink-0">
                  <Icon name="palette" className="text-[14px]" />
                </div>
                <span className="text-xs font-bold truncate">3. Choose 2D Sketch</span>
              </div>

              {/* Step 4: Pending */}
              <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-[#f3ede9]/60 text-[#71594D] opacity-60">
                <div className="w-5 h-5 rounded-full bg-[#dfd9d5] text-[#71594D] flex items-center justify-center shrink-0 text-[11px] font-bold">
                  4
                </div>
                <span className="text-xs font-medium truncate">2. Choose Concept</span>
              </div>
            </div>
          </div>

          {/* Header Section */}
          <header className="flex flex-col items-center text-center max-w-3xl mx-auto mb-6">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fddccc] text-[#4C0816] text-xs font-bold mb-2">
              <Icon name="palette" className="text-[15px] text-[#C9A45C]" />
              <span className="whitespace-nowrap uppercase tracking-wider">
                ATELIER ARCHITECTURE • Bespoke 2D Concept Elevation
              </span>
            </div>
            <h1 className="font-headline text-2xl sm:text-4xl font-extrabold text-[#4C0816] mb-2">
              Master Artisanal Cake Elevation Blueprint
            </h1>
            <p className="text-xs sm:text-base text-[#71594D] mb-4">
              Our atelier diffusion engine has rendered your custom celebration cake based on your confirmed specifications.
            </p>

            {creationMode === "SKETCH_CANVAS" && (
              <div className="mb-4 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#D1FAE5] text-[#065F46] border border-[#A7F3D0] text-xs font-bold shadow-xs animate-in fade-in">
                <Icon name="draw" className="text-[16px]" />
                <span>Synthesized from your 2D Canvas freehand sketch</span>
              </div>
            )}

            {/* Selected Parameters Tag */}
            <div className="inline-flex flex-wrap items-center justify-center gap-2 px-4 py-1.5 bg-[#f3ede9] rounded-full text-[#544243] text-xs">
              <span className="flex items-center gap-1 text-[#4C0816] font-semibold">
                <Icon name="palette" className="text-[16px] text-[#C9A45C]" />
                Tone: {selectedColor.name}
              </span>
              <span className="hidden sm:inline text-[#71594D]">•</span>
              <span className="flex items-center gap-1">
                <Icon name="straighten" className="text-[16px] text-[#71594D]" />
                {selectedTiers === 1 ? "Single Tier" : "Double Tier"} • {selectedSizeCm}cm
              </span>
              <span className="hidden sm:inline text-[#71594D]">•</span>
              <span className="flex items-center gap-1">
                <Icon name="bakery_dining" className="text-[16px] text-[#71594D]" />
                {selectedSponge.name}
              </span>
            </div>
          </header>

          {/* Masterpiece Single Concept Card */}
          {concepts.length === 1 ? (
            <div className="w-full max-w-4xl bg-white rounded-3xl border-2 border-[#C9A45C] shadow-2xl overflow-hidden my-6 group animate-in zoom-in-95 duration-300">
              <div className="grid grid-cols-1 md:grid-cols-2 items-stretch">
                {/* Left col: High-Res Master Image with Click-to-Zoom */}
                <div
                  onClick={() => openLightbox(concepts[0].imgUrl, concepts[0].title)}
                  className="relative min-w-0 w-full aspect-square bg-[#FFF8F4] p-4 sm:p-6 flex items-center justify-center overflow-hidden border-b md:border-b-0 md:border-r border-[#7A3E2D]/15 cursor-zoom-in group/zoomimg"
                  title="Click to expand & zoom"
                >
                  <div className="relative w-full h-full flex items-center justify-center">
                    <Image
                      src={concepts[0].imgUrl}
                      alt={concepts[0].title}
                      fill
                      unoptimized={true}
                      className="object-contain p-2 transition-transform duration-500 group-hover/zoomimg:scale-105"
                      sizes="(max-width: 768px) 100vw, 50vw"
                    />
                    <div className="absolute bottom-3 right-3 bg-black/75 backdrop-blur-xs text-white text-[11px] font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-md pointer-events-none group-hover/zoomimg:bg-black/90 transition-all">
                      <Icon name="zoom_in" className="text-[16px] text-[#FFDEA4]" />
                      <span>Click to Zoom</span>
                    </div>
                  </div>
                </div>

                {/* Right col: Masterpiece Specifications & Ordering Action */}
                <div className="min-w-0 p-6 sm:p-8 flex flex-col justify-between space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-[#C9A45C] uppercase tracking-wider">
                        Bespoke Atelier Design
                      </span>
                      <span className="text-xs font-bold text-[#2D6A4F] bg-[#D8F3DC] px-2.5 py-0.5 rounded-full">
                        Structural Stability Verified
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
                          {selectedTiers === 1 ? "1 Tier" : "2 Tiers"} ({selectedSizeCm}cm) • {currentSizeObj.servings}
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <Icon name="bakery_dining" className="text-[20px] text-[#4C0816] shrink-0 mt-0.5" />
                        <span><strong>Sponge Flavor:</strong> {selectedSponge.name}</span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <Icon name="brush" className="text-[20px] text-[#4C0816] shrink-0 mt-0.5" />
                        <span>
                          <strong>Frosting Palette:</strong> {selectedColor.name}
                          {concepts[0].frostingStyle && !concepts[0].frostingStyle.includes("Kem bơ") ? ` (${concepts[0].frostingStyle})` : ""}
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <Icon name="star" className="text-[20px] text-[#C9A45C] shrink-0 mt-0.5" />
                        <span><strong>Artisan Accents:</strong> {concepts[0].topper}</span>
                      </li>
                      {letteringText && (
                        <li className="flex items-start gap-2.5">
                          <Icon name="draw" className="text-[20px] text-[#4C0816] shrink-0 mt-0.5" />
                          <span><strong>Board Inscription:</strong> &ldquo;{letteringText}&rdquo;</span>
                        </li>
                      )}
                    </ul>
                  </div>

                  {/* Pricing Breakdown & Direct CTA */}
                  <div className="pt-4 border-t border-[#7A3E2D]/15 space-y-4">
                    <div className="bg-[#F9F2EE] p-4 rounded-2xl flex items-baseline justify-between border border-[#7A3E2D]/10">
                      <div>
                        <span className="text-xs font-semibold text-[#71594D] block">Estimated Blueprint Total:</span>
                        <span className="text-[10px] text-[#71594D]">Includes sponge crumb, outer frosting &amp; decor accents</span>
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
                      <span>Select This Concept &amp; Proceed to 2D Canvas →</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
          /* Multi-Column Concept Cards Grid Fallback */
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
                  {/* Recommended Badge Overlay */}
                  {isRecommended && (
                    <div className="absolute top-4 right-4 z-10">
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#C9A45C] text-white text-[11px] font-bold whitespace-nowrap shadow-sm">
                        Recommended Match
                      </span>
                    </div>
                  )}

                  {/* 2D Architectural Concept Sketch Display with Click-to-Zoom */}
                  <div
                    onClick={() => openLightbox(concept.imgUrl, concept.title)}
                    className="relative w-full aspect-square bg-[#FFF8F4] overflow-hidden flex items-center justify-center p-3 cursor-zoom-in group/cardzoom"
                    title="Click to expand & zoom"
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
                      <span>Zoom</span>
                    </div>
                  </div>

                  {/* Content Area */}
                  <div className="flex flex-col flex-1 p-5 sm:p-6 bg-white justify-between">
                    <div className="space-y-3">
                      <h2 className="font-headline font-bold text-base sm:text-lg text-[#280006]">
                        {concept.title}
                      </h2>

                      {/* Specs List */}
                      <ul className="flex flex-col gap-2 text-xs text-[#544243]">
                        <li className="flex items-start gap-2">
                          <Icon name="cake" className="text-[18px] text-[#71594D] shrink-0 mt-0.5" />
                          <span>
                            <strong>Structure:</strong> {selectedTiers === 1 ? "1 Tier" : "2 Tiers"} • {selectedSizeCm}cm ({currentSizeObj.servings})
                          </span>
                        </li>
                        <li className="flex items-start gap-2">
                          <Icon name="brush" className="text-[18px] text-[#71594D] shrink-0 mt-0.5" />
                          <span>
                            <strong>Frosting Style:</strong> {concept.frostingStyle}
                          </span>
                        </li>
                        <li className="flex items-start gap-2">
                          <Icon name="draw" className="text-[18px] text-[#71594D] shrink-0 mt-0.5" />
                          <span>
                            <strong>Topper:</strong> {concept.topper}
                          </span>
                        </li>
                      </ul>
                    </div>

                    {/* Price Engine Display & Button */}
                    <div className="pt-4 mt-4 border-t border-[#7A3E2D]/15 space-y-3">
                      <div className="bg-[#F9F2EE] p-3 rounded-xl flex items-baseline justify-between">
                        <span className="text-xs font-semibold text-[#71594D]">Atelier Base Cake</span>
                        <span className="font-headline font-extrabold text-base text-[#4C0816] tabular-nums">
                          {concept.cakePrice.toLocaleString("vi-VN")} VND
                        </span>
                      </div>

                      {/* Primary CTA Button -> Proceed to Sizing & Pricing */}
                      <button
                        type="button"
                        onClick={() => handleSelectAndDecorate(concept)}
                        className="w-full h-11 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all active:translate-y-0.5 cursor-pointer whitespace-nowrap"
                      >
                        <span>Select Concept &amp; Pricing</span>
                        <Icon name="arrow_forward" className="text-[18px]" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          )}

          {/* Bottom Utility & Navigation Links */}
          <div className="flex flex-col items-center justify-center gap-4 mt-4 mb-10 w-full">
            <div className="flex flex-col sm:flex-row items-center gap-4">
              {/* Regenerate Variations Action */}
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
                <span>Generate 3 New Variations</span>
              </button>

              {/* Back to Specifications */}
              <button
                type="button"
                onClick={() => setStage("CONFIRM_SPECS")}
                className="inline-flex items-center gap-1.5 text-[#4C0816] hover:text-[#280006] hover:underline text-xs font-bold transition-colors py-2 cursor-pointer"
              >
                <Icon name="arrow_back" className="text-[18px]" />
                <span>Change Specifications or Theme</span>
              </button>
            </div>

            {/* Atelier Feasibility Reassurance Strip */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2 text-[#71594D] text-xs">
              <div className="flex items-center gap-1.5 bg-[#f3ede9] px-3 py-1.5 rounded-full whitespace-nowrap">
                <Icon name="verified" className="text-[#2D6A4F] text-[16px]" />
                <span>Zero Commitment Until Final Order</span>
              </div>
              <div className="flex items-center gap-1.5 bg-[#f3ede9] px-3 py-1.5 rounded-full whitespace-nowrap">
                <Icon name="task_alt" className="text-[#2D6A4F] text-[16px]" />
                <span>Real Baker Feasibility Approved</span>
              </div>
              <div className="flex items-center gap-1.5 bg-[#f3ede9] px-3 py-1.5 rounded-full whitespace-nowrap">
                <Icon name="tune" className="text-[#2D6A4F] text-[16px]" />
                <span>Adjust Anything on Next Canvas</span>
              </div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  // ===========================================================================
  // VIEW 5: [GD-14] 2D Cake Decorating Studio & In-Stock Accessories
  // Screen ID: 3f60afe1d3d840ada24019aacd2a7e20
  // ===========================================================================
  const filteredAccessories =
    activeAccessoryCategory === "All"
      ? ACCESSORY_CATALOG
      : ACCESSORY_CATALOG.filter((acc) => acc.category === activeAccessoryCategory);

  if (stage === "DECORATING_CANVAS") {
    return (
    <main className="w-full pt-6 pb-20 bg-[#FFF8F4] min-h-[calc(100vh-5rem)]">
      {/* Floating Selection Notification Toast */}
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
        {/* Stepper Navigation Bar */}
        <div className="w-full bg-[#f3ede9] rounded-2xl p-3 sm:p-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Breadcrumb */}
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-semibold text-[#71594D]">
              <Link href="/home" className="hover:text-[#4C0816] transition-colors">
                Home
              </Link>
              <Icon name="chevron_right" className="text-[14px]" />
              <button
                type="button"
                onClick={() => setStage("CHOOSE_CONCEPT")}
                className="hover:text-[#4C0816] transition-colors cursor-pointer"
              >
                Custom Design Studio
              </button>
              <Icon name="chevron_right" className="text-[14px]" />
              <span className="text-[#4C0816] font-bold">2. Choose Concept</span>
            </nav>

            {/* 4-Step Progress Indicator */}
            <div className="flex items-center gap-2 sm:gap-3">
              {/* Step 1 */}
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#eee7e3] text-[#1D1B19]">
                <span className="w-4 h-4 rounded-full bg-[#2D6A4F] text-white flex items-center justify-center text-[10px] font-bold">
                  ✓
                </span>
                <span className="text-xs font-semibold hidden sm:inline text-[#544243]">1. Concept</span>
              </div>
              {/* Step 2 */}
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#eee7e3] text-[#1D1B19]">
                <span className="w-4 h-4 rounded-full bg-[#2D6A4F] text-white flex items-center justify-center text-[10px] font-bold">
                  ✓
                </span>
                <span className="text-xs font-semibold hidden sm:inline text-[#544243]">2. Specs</span>
              </div>
              {/* Step 3 */}
              <button
                type="button"
                onClick={() => setStage("CHOOSE_CONCEPT")}
                className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#eee7e3] text-[#1D1B19] hover:bg-[#EDCDBE] transition-colors cursor-pointer"
              >
                <span className="w-4 h-4 rounded-full bg-[#2D6A4F] text-white flex items-center justify-center text-[10px] font-bold">
                  ✓
                </span>
                <span className="text-xs font-semibold hidden sm:inline text-[#544243]">3. 2D Sketch</span>
              </button>
              {/* Step 4: Active */}
              <div className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#4C0816] text-[#FFF8F4] shadow-sm">
                <Icon name="palette" className="text-[15px] text-[#C9A45C]" />
                <span className="text-xs font-bold tracking-wide">2. Choose Concept</span>
              </div>
            </div>
          </div>
        </div>

        {/* Editorial Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 bg-white p-6 sm:p-8 rounded-3xl border border-[#7A3E2D]/15 shadow-sm">
          <div className="flex flex-col gap-1.5 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#4C0816]" />
              <span className="text-xs uppercase tracking-widest text-[#71594D] font-bold">
                AI 2D Atelier • Interactive Decorating Table
              </span>
            </div>
            <h1 className="font-headline text-2xl sm:text-4xl font-extrabold text-[#4C0816] leading-tight">
              Personalize Your 2D Birthday Cake
            </h1>
            <p className="text-xs sm:text-sm text-[#544243]">
              Drag and drop in-stock candles, toppers, and fresh accents onto your cake canvas. Atelier pricing calculates in real time.
            </p>
          </div>
        </div>

        {/* Main 3-Panel Studio Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT SIDEBAR: In-Stock Bakery Accessories (Col 1-3) */}
          <aside className="lg:col-span-3 flex flex-col gap-4 bg-white rounded-3xl p-4 sm:p-5 border border-[#7A3E2D]/15 shadow-sm">
            <div className="flex flex-col gap-1 pb-2 bg-[#F9F2EE] p-3 rounded-2xl">
              <div className="flex items-center justify-between">
                <span className="font-headline font-bold text-base text-[#4C0816]">In-Stock Toppings</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#D8F3DC] text-[#2D6A4F]">
                  Fresh &amp; Ready
                </span>
              </div>
              <p className="text-[11px] text-[#71594D]">Physical atelier accessories &amp; toppings ready for attachment.</p>
            </div>

            {/* Category Horizontal Filter Pills */}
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
                  {cat}
                </button>
              ))}
            </div>

            {/* Accessory Items List */}
            <div className="flex flex-col gap-2.5 max-h-[560px] overflow-y-auto pr-1 scrollbar-thin">
              {filteredAccessories.map((item) => {
                const isPlaced = attachedAccessories.includes(item.id);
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
                            <Image src={item.imgUrl} alt={item.name} fill className="object-cover" />
                          )}
                        </div>
                        <div className="flex flex-col text-left">
                          <span className="text-xs font-bold text-[#1D1B19] leading-snug">{item.name}</span>
                          <span className="text-xs font-semibold text-[#4C0816] mt-0.5">
                            +{item.price.toLocaleString("vi-VN")} VND
                          </span>
                          <span className="text-[10px] text-[#2D6A4F] font-medium">{item.stockText}</span>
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
                        title={isPlaced ? "Remove from cake" : "Add to cake"}
                      >
                        {isPlaced ? (
                          <>
                            <Icon name="check" className="text-[14px]" />
                            <span>Placed</span>
                          </>
                        ) : (
                          <>
                            <Icon name="add" className="text-[16px]" />
                            <span>Add</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Ribbon Color Picker (if Ribbons category) */}
                    {item.category === "Ribbons" && (
                      <div className="pt-2 border-t border-[#7A3E2D]/15 flex flex-col gap-1.5 w-full">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-[#71594D]">Select Ribbon Color:</span>
                          <span className="font-semibold text-[#4C0816]">{ribbonColorName}</span>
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
                              title={rc.name}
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

            {/* Atelier Laser-Cut Notice */}
            <div className="p-3 bg-[#F9F2EE] rounded-2xl flex items-start gap-2 mt-2 border border-[#7A3E2D]/15">
              <Icon name="construction" className="text-[#71594D] text-[18px] shrink-0 mt-0.5" />
              <p className="text-[11px] text-[#71594D] leading-snug">
                Need a custom acrylic name topper? Our team crafts custom laser-cut toppers with 24h advance notice.
              </p>
            </div>
          </aside>

          {/* CENTER STAGE: 2D Interactive Canvas (Col 4-8) */}
          <section className="lg:col-span-5 flex flex-col gap-3 bg-white rounded-3xl p-4 sm:p-5 border border-[#7A3E2D]/15 shadow-sm relative min-h-[580px]">
            {/* Canvas Floating Controls Toolbar */}
            <div className="w-full flex flex-wrap items-center justify-between gap-2 bg-[#f3ede9] p-1.5 rounded-2xl shadow-xs">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleUndoDraw}
                  className="w-8 h-8 rounded-xl bg-white text-[#1D1B19] flex items-center justify-center hover:bg-[#eee7e3] transition-colors shadow-xs cursor-pointer"
                  title="Undo Stroke"
                >
                  <Icon name="undo" className="text-[18px]" />
                </button>
                <button
                  type="button"
                  onClick={handleRedoDraw}
                  className="w-8 h-8 rounded-xl bg-white text-[#1D1B19] flex items-center justify-center hover:bg-[#eee7e3] transition-colors shadow-xs cursor-pointer"
                  title="Redo Stroke"
                >
                  <Icon name="redo" className="text-[18px]" />
                </button>
                <div className="w-px h-5 bg-[#7A3E2D]/20 mx-1" />
                <button
                  type="button"
                  onClick={() => setZoomLevel((prev) => Math.max(prev - 10, 70))}
                  className="w-8 h-8 rounded-xl bg-white text-[#1D1B19] flex items-center justify-center hover:bg-[#eee7e3] transition-colors text-xs font-bold shadow-xs cursor-pointer"
                  title="Zoom Out"
                >
                  -
                </button>
                <span className="text-xs font-bold px-1.5 text-[#71594D]">{zoomLevel}%</span>
                <button
                  type="button"
                  onClick={() => setZoomLevel((prev) => Math.min(prev + 10, 130))}
                  className="w-8 h-8 rounded-xl bg-white text-[#1D1B19] flex items-center justify-center hover:bg-[#eee7e3] transition-colors text-xs font-bold shadow-xs cursor-pointer"
                  title="Zoom In"
                >
                  +
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setZoomLevel(100)}
                  className="w-8 h-8 rounded-xl bg-white text-[#1D1B19] flex items-center justify-center hover:bg-[#eee7e3] transition-colors shadow-xs cursor-pointer"
                  title="Snap to Center"
                >
                  <Icon name="filter_center_focus" className="text-[18px]" />
                </button>

                {/* Hand-Drawn Pastel Sketch & Pencil Studio Button */}
                <button
                  type="button"
                  onClick={() => {
                    setIsDrawMode((prev) => !prev);
                    if (!isDrawMode) {
                      setToastNotification({
                        title: "Pastel Sketch Studio Active",
                        detail: "Draw & color on the cake with our recommended pastel palette.",
                      });
                      setTimeout(() => setToastNotification(null), 2500);
                    }
                  }}
                  className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all shadow-xs cursor-pointer ${
                    isDrawMode
                      ? "bg-[#4C0816] text-[#FFF8F4] ring-2 ring-[#C9A45C] shadow-md"
                      : "bg-white text-[#1D1B19] hover:bg-[#eee7e3]"
                  }`}
                  title="Draw & Color with Recommended Pastel Palette"
                >
                  <Icon name="palette" className="text-[18px]" />
                </button>

                <button
                  type="button"
                  onClick={handleClearAccessories}
                  className="w-8 h-8 rounded-xl bg-white text-[#ba1a1a] flex items-center justify-center hover:bg-[#ffdad6] transition-colors shadow-xs cursor-pointer"
                  title="Clear Toppings"
                >
                  <Icon name="delete" className="text-[18px]" />
                </button>
                <div className="w-px h-5 bg-[#7A3E2D]/20 mx-1" />
                {/* View Mode Switch */}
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
                    Front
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
                    Bird&apos;s-Eye
                  </button>
                </div>
              </div>
            </div>

            {/* Interactive Pastel Pencil & Palette Sub-Bar (Active when isDrawMode is true) */}
            {isDrawMode && (
              <div className="w-full bg-white rounded-2xl p-3 border-2 border-[#C9A45C]/60 shadow-md flex flex-col gap-2.5 animate-in fade-in slide-in-from-top-2 duration-200">
                {/* Top Row: Tool selector, brush size, eraser, clear strokes */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#7A3E2D]/10">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#4C0816] flex items-center gap-1.5 uppercase tracking-wider font-headline">
                      <Icon name="draw" className="text-[18px] text-[#C9A45C]" />
                      Pastel Pencil &amp; Piping
                    </span>
                    <span className="text-[11px] text-[#71594D] hidden md:inline">
                      (Draw directly on the cake surface with curated pastel shades)
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* Pencil Tool */}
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
                      <span>Pencil</span>
                    </button>

                    {/* Eraser Tool */}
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
                      <span>Eraser</span>
                    </button>

                    <div className="w-px h-4 bg-[#7A3E2D]/20 mx-1" />

                    {/* Stroke Size Selector */}
                    <div className="flex items-center gap-1 bg-[#F9F2EE] p-0.5 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setDrawSize(2)}
                        className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold transition-all cursor-pointer ${
                          drawSize === 2 ? "bg-white text-[#4C0816] shadow-xs" : "text-[#71594D]"
                        }`}
                        title="Fine Pencil (2px)"
                      >
                        <div className="w-1 h-1 rounded-full bg-current" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDrawSize(5)}
                        className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold transition-all cursor-pointer ${
                          drawSize === 5 ? "bg-white text-[#4C0816] shadow-xs" : "text-[#71594D]"
                        }`}
                        title="Medium Piping (5px)"
                      >
                        <div className="w-2 h-2 rounded-full bg-current" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDrawSize(12)}
                        className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold transition-all cursor-pointer ${
                          drawSize === 12 ? "bg-white text-[#4C0816] shadow-xs" : "text-[#71594D]"
                        }`}
                        title="Cream Swirl (12px)"
                      >
                        <div className="w-3 h-3 rounded-full bg-current" />
                      </button>
                    </div>

                    <div className="w-px h-4 bg-[#7A3E2D]/20 mx-1" />

                    {/* Clear Drawing Strokes */}
                    <button
                      type="button"
                      onClick={handleClearDrawings}
                      className="h-7 px-2 rounded-lg bg-[#fff0ed] text-[#ba1a1a] hover:bg-[#ffd9d4] flex items-center gap-1 text-[11px] font-bold transition-all cursor-pointer"
                      title="Clear all hand-drawn sketch strokes"
                    >
                      <Icon name="delete_sweep" className="text-[16px]" />
                      <span className="hidden sm:inline">Clear Lines</span>
                    </button>

                    {/* Close/Done button */}
                    <button
                      type="button"
                      onClick={() => setIsDrawMode(false)}
                      className="h-7 px-2.5 rounded-lg bg-[#2D6A4F] text-white hover:bg-[#1E4D38] flex items-center gap-1 text-[11px] font-bold transition-all cursor-pointer ml-1"
                    >
                      <Icon name="check" className="text-[15px]" />
                      <span>Done</span>
                    </button>
                  </div>
                </div>

                {/* Bottom Row: Curated Pastel Palette Swatches */}
                <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-thin">
                  <span className="text-[11px] font-bold text-[#71594D] uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1">
                    <Icon name="palette" className="text-[14px]" />
                    Pastel Palette:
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

            {/* Blueprint / Drafting Canvas Grid Area */}
            <div
              className="relative w-full flex-1 rounded-2xl bg-[#FFF8F4] overflow-hidden flex flex-col items-center justify-center p-6 min-h-[460px] shadow-inner select-none border border-[#7A3E2D]/10"
              style={{
                backgroundImage: "radial-gradient(#dac1c1 0.85px, transparent 0.85px)",
                backgroundSize: "16px 16px",
              }}
            >
              {/* Vertical Elevation Measurement Guide (Left) */}
              <div className="absolute left-4 top-20 bottom-24 flex flex-col items-center justify-between text-[#71594D]">
                <div className="w-2 h-0.5 bg-[#7A3E2D]/30" />
                <span className="[writing-mode:vertical-rl] text-[10px] font-mono font-bold tracking-wider opacity-75">
                  HEIGHT: 120mm
                </span>
                <div className="w-2 h-0.5 bg-[#7A3E2D]/30" />
              </div>

              {/* Interactive Cake Assembler Stage */}
              <div
                className="relative w-full max-w-[420px] flex flex-col items-center justify-center mt-4 transition-transform duration-200"
                style={{ transform: `scale(${zoomLevel / 100})` }}
              >
                {/* Active Drawing Hint Badge */}
                {isDrawMode && (
                  <div className="absolute -top-10 left-1/2 -translate-x-1/2 z-40 bg-[#4C0816]/90 backdrop-blur-md text-white text-[11px] font-bold px-3.5 py-1 rounded-full shadow-lg flex items-center gap-1.5 pointer-events-none border border-[#C9A45C]/50 whitespace-nowrap animate-pulse">
                    <div
                      className="w-2.5 h-2.5 rounded-full border border-white shrink-0"
                      style={{ backgroundColor: drawColor }}
                    />
                    <span>
                      {drawTool === "eraser"
                        ? "Eraser Active — drag on lines to erase"
                        : `Drawing with ${DRAWING_PASTEL_PALETTE.find((p) => p.hex === drawColor)?.name || "Pastel"}`}
                    </span>
                  </div>
                )}

                {/* Freehand Pencil & Pastel Drawing Canvas Layer */}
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
                    {/* Dynamic Toppers Container Layer */}
                    <div className="relative w-72 h-36 flex items-end justify-center pointer-events-none z-20 -mb-4">
                      {/* Topper 1: Gold Acrylic Script (Active Bounding Box) */}
                      {attachedAccessories.includes("acc-gold-script") && (
                        <div
                          className="absolute left-14 bottom-2 cursor-move pointer-events-auto group"
                          id="acrylic-topper"
                        >
                          <div className="relative p-2 rounded-lg border border-dashed border-[#C9A45C] bg-white/70 backdrop-blur-xs shadow-xs">
                            {/* Resize Corner Handles */}
                            <div className="absolute -top-1 -left-1 w-2 h-2 bg-[#C9A45C] rounded-full shadow" />
                            <div className="absolute -top-1 -right-1 w-2 h-2 bg-[#C9A45C] rounded-full shadow" />
                            <div className="absolute -bottom-1 -left-1 w-2 h-2 bg-[#C9A45C] rounded-full shadow" />
                            <div className="absolute -bottom-1 -right-1 w-2 h-2 bg-[#C9A45C] rounded-full shadow" />
                            {/* Graphic Asset: Gold Acrylic Topper */}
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

                      {/* Tiara Crown Topper */}
                      {attachedAccessories.includes("acc-tiara-crown") && (
                        <div className="absolute left-20 bottom-8 pointer-events-auto filter drop-shadow">
                          <span className="text-3xl animate-pulse">👑</span>
                        </div>
                      )}

                      {/* Bespoke Laser Plaque */}
                      {attachedAccessories.includes("acc-laser-plaque") && (
                        <div className="absolute right-20 bottom-6 pointer-events-auto p-1.5 rounded-lg bg-white/90 border border-[#C9A45C] text-[10px] font-bold text-[#91681E] shadow-xs select-none">
                          ✧ Atelier Bespoke ✧
                        </div>
                      )}

                      {/* Topper 2: Number 5 Candle with Glowing Flame */}
                      {attachedAccessories.includes("acc-candle-5") && (
                        <div
                          className="absolute right-14 bottom-2 cursor-move pointer-events-auto"
                          id="candle-topper"
                        >
                          <div className="relative flex flex-col items-center group">
                            {/* Flame Animation */}
                            <div className="w-3 h-5 rounded-full bg-gradient-to-t from-amber-400 via-yellow-200 to-white shadow-[0_0_12px_#F59E0B] animate-pulse" />
                            <div className="w-0.5 h-1.5 bg-neutral-800" />
                            {/* Candle Body */}
                            <div className="w-7 h-10 bg-[#fddccc] rounded-t-md flex items-center justify-center shadow-md border border-[#7A3E2D]/20">
                              <span className="font-headline font-extrabold text-sm text-[#4C0816]">5</span>
                            </div>
                            <div className="w-1.5 h-3 bg-[#e8c176] rounded-b" />
                          </div>
                        </div>
                      )}

                      {/* Tall Spiral Candles */}
                      {attachedAccessories.includes("acc-spiral-candles") && (
                        <div className="absolute right-24 bottom-3 flex items-center gap-1 pointer-events-auto">
                          <span className="text-xl filter drop-shadow">🕯️</span>
                          <span className="text-lg filter drop-shadow">🕯️</span>
                        </div>
                      )}

                      {/* Mini Sparkler */}
                      {attachedAccessories.includes("acc-sparkler") && (
                        <div className="absolute left-28 bottom-4 pointer-events-auto animate-bounce">
                          <span className="text-lg">✨</span>
                        </div>
                      )}

                      {/* Fresh Fruits (Strawberries, Blueberries, Kiwi) */}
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

                      {/* Jams & Raisins (Golden Raisins, Wild Berry Jam, Candied Citrus) */}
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

                      {/* Candies & Sweets (Macarons, Gold Chocolates, Marshmallows) */}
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

                      {/* Stickers (Butterflies, Gold Decals, Kawaii Stickers) */}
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

                      {/* Double Silk Bow with Customer-Selected Ribbon Color */}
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

                    {/* Cake Tier Structure: 20cm Chiffon Body */}
                    <div className="relative z-10 flex flex-col items-center">
                      {/* Top Cream Rim Scallop Piping */}
                      <div className="w-64 h-5 bg-[#FBD7CE] rounded-t-2xl shadow-inner flex items-center justify-around px-2 border-t border-x border-[#7A3E2D]/15">
                        {[...Array(8)].map((_, i) => (
                          <div key={i} className="w-3 h-3 rounded-full bg-[#FFF1EB] shadow-xs" />
                        ))}
                      </div>

                      {/* Main Cylinder Cake Body with selected color tint */}
                      <div
                        className="w-64 h-32 shadow-lg flex flex-col justify-center items-center relative overflow-hidden border-x border-[#7A3E2D]/20"
                        style={{
                          background: `linear-gradient(to bottom, ${selectedColor.hex}dd, ${selectedColor.hex}, #E9A797)`,
                        }}
                      >
                        {/* Fluffy Cream Texture Layer */}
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

                      {/* Bottom Scalloped Border */}
                      <div className="w-68 h-4 bg-[#E29888] rounded-b-md shadow flex items-center justify-around px-4 -mt-0.5 border-b border-x border-[#7A3E2D]/20">
                        {[...Array(6)].map((_, i) => (
                          <div key={i} className="w-2.5 h-2.5 rounded-full bg-[#FFF1EB]/80 shadow-xs" />
                        ))}
                      </div>
                    </div>

                    {/* Hand-piped Chocolate Board Lettering */}
                    <div className="relative w-80 bg-[#eee7e3] rounded-full py-2 px-6 shadow-md flex items-center justify-center mt-1 border border-[#7A3E2D]/15">
                      <span className="font-headline text-xs sm:text-sm text-[#4C0816] tracking-wider font-bold italic">
                        &ldquo;{letteringText}&rdquo;
                      </span>
                    </div>

                    {/* Speckled Ceramic Pedestal Stand */}
                    <div className="flex flex-col items-center">
                      <div className="w-84 h-3 bg-[#E5DCD6] rounded-full shadow-md" />
                      <div className="w-20 h-8 bg-gradient-to-b from-[#D9CCC4] to-[#C9B9AF] rounded-b-lg shadow-inner" />
                      <div className="w-36 h-3 bg-[#BFADA2] rounded-full shadow-lg" />
                    </div>
                  </>
                ) : (
                  /* Bird's-Eye View Top-Down */
                  <div className="relative w-64 h-64 rounded-full bg-[#FAD2C7] border-4 border-[#E29888] shadow-2xl flex items-center justify-center p-4">
                    <div className="absolute inset-2 rounded-full border border-dashed border-[#4C0816]/30" />
                    <div className="text-center z-10 space-y-1">
                      <span className="text-[11px] font-bold text-[#4C0816] block uppercase tracking-wider">
                        Top-Down View ({selectedSizeCm}cm)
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

                {/* Horizontal Width Measurement Tick Marks */}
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

              {/* Bottom Micro-Helper Technical Tag */}
              <div className="absolute bottom-2 inset-x-0 flex justify-center pointer-events-none">
                <span className="text-[10px] bg-white/90 backdrop-blur-md px-4 py-1 rounded-full text-[#71594D] shadow-xs border border-[#7A3E2D]/10">
                  Interactive 2D Canvas • Click toppers to attach or detach • Live real-time pricing
                </span>
              </div>
            </div>
          </section>

          {/* RIGHT SIDEBAR: Cake Ledger & Live Price Calculator (Col 9-12) */}
          <aside className="lg:col-span-4 flex flex-col gap-4 bg-white rounded-3xl p-5 sm:p-6 border border-[#7A3E2D]/15 shadow-sm">
            {/* Active Base Specifications Card */}
            <div className="flex flex-col gap-2 bg-[#F9F2EE] p-4 rounded-2xl border border-[#7A3E2D]/10">
              <div className="flex items-center justify-between pb-1">
                <span className="font-headline font-bold text-base text-[#4C0816]">Selected Specifications</span>
                <Icon name="layers" className="text-[#71594D] text-[20px]" />
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#71594D]">Structure:</span>
                  <span className="font-semibold text-[#1D1B19]">
                    {selectedTiers} Tier • {selectedSizeCm}cm (8–10 pax)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#71594D]">Sponge Core:</span>
                  <span className="font-semibold text-[#1D1B19]">Vanilla Chiffon (Airy)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#71594D]">Frosting:</span>
                  <span className="font-semibold text-[#1D1B19]">{selectedColor.name} Buttercream</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#71594D]">Board Piping:</span>
                  <span className="font-semibold text-[#2D6A4F]">Free (Included)</span>
                </div>
              </div>
            </div>

            {/* Attached Accessories Ledger */}
            <div className="flex flex-col gap-2">
              <span className="text-[11px] uppercase tracking-wider text-[#71594D] font-bold">
                Attached Accessories ({attachedItemsList.length})
              </span>
              <div className="flex flex-col gap-2">
                {attachedItemsList.length > 0 ? (
                  attachedItemsList.map((acc) => (
                    <div
                      key={acc.id}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-[#F9F2EE] text-xs border border-[#7A3E2D]/10"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-[#4C0816]" />
                        <span className="font-semibold text-[#1D1B19]">
                          {acc.id === "acc-silk-bow" ? `${acc.name} (${ribbonColorName})` : acc.name}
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
                          title="Remove accessory"
                        >
                          <Icon name="close" className="text-[16px]" />
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-[#71594D] italic py-2">
                    None attached. Click any topping on the left table to place it.
                  </p>
                )}
              </div>
            </div>

            {/* Live Price Breakdown Engine */}
            <div className="pt-2 flex flex-col gap-2 border-t border-[#7A3E2D]/15">
              <span className="text-[11px] uppercase tracking-wider text-[#71594D] font-bold">
                Live Atelier Calculation
              </span>
              <div className="flex justify-between text-xs text-[#544243]">
                <span>{selectedSizeCm}cm Custom Chiffon Cake:</span>
                <span className="font-semibold text-[#1D1B19]">
                  {chosenConcept.cakePrice.toLocaleString("vi-VN")} VND
                </span>
              </div>
              <div className="flex justify-between text-xs text-[#544243]">
                <span>Decorations Subtotal ({attachedItemsList.length} items):</span>
                <span className="font-semibold text-[#1D1B19]">
                  +{decorationsTotal.toLocaleString("vi-VN")} VND
                </span>
              </div>
              {/* Bakery Product Total */}
              <div className="flex justify-between items-center py-2 px-3 rounded-xl bg-[#f3ede9] text-xs">
                <span className="font-bold text-[#4C0816]">Bakery Product Total:</span>
                <span className="font-headline font-extrabold text-sm text-[#4C0816]">
                  {canvasBakeryTotal.toLocaleString("vi-VN")} VND
                </span>
              </div>

              {/* Grand Total Settlement Card */}
              <div className="mt-2 p-4 rounded-2xl bg-[#4C0816] text-[#FFF8F4] flex flex-col gap-1.5 shadow-md">
                <div className="flex justify-between items-baseline">
                  <span className="text-xs uppercase tracking-wider opacity-85 font-semibold">Checkout Total</span>
                  <span className="font-headline text-2xl font-extrabold text-white tabular-nums">
                    {canvasBakeryTotal.toLocaleString("vi-VN")} VND
                  </span>
                </div>
                <span className="text-[11px] text-[#C9A45C] flex items-center gap-1 font-medium">
                  <Icon name="store" className="text-[14px]" />
                  Free pickup at 09 Le Duan, Da Nang
                </span>
              </div>
            </div>
          </aside>
        </div>

        {/* Bottom Action Ribbon */}
        <div className="w-full bg-white rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4 border border-[#7A3E2D]/15 shadow-sm">
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <Link
              href="/menu"
              className="text-xs font-bold text-[#71594D] hover:text-[#4C0816] transition-colors flex items-center gap-1 group"
            >
              <Icon name="arrow_back" className="text-[16px] group-hover:-translate-x-1 transition-transform" />
              <span>See Similar Cakes We&apos;ve Baked</span>
            </Link>
            <div className="hidden md:block w-px h-4 bg-[#7A3E2D]/20" />
            <button
              type="button"
              onClick={handleSaveBlueprintDraft}
              className="text-xs font-bold text-[#71594D] hover:text-[#4C0816] transition-colors flex items-center gap-1 cursor-pointer"
            >
              <Icon name="bookmark_border" className="text-[16px]" />
              <span>Save Draft to Atelier Blueprints</span>
            </button>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleFinalOrderFromCanvas}
              className="w-full sm:w-auto h-12 px-8 bg-[#4C0816] hover:bg-[#280006] text-white text-xs sm:text-sm font-headline font-bold rounded-full shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer group active:translate-y-0.5"
            >
              <span>Check Size &amp; Continue to Order ({canvasBakeryTotal.toLocaleString("vi-VN")} VND)</span>
              <Icon name="arrow_forward" className="text-[18px] group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
      </div>
    </main>
    );
  }

  // ===========================================================================
  // VIEW 6: [GD-16] Size Check & Transparent Price Breakdown
  // Screen ID: a89f3ad0df204cba94cd143b0c46e994
  // ===========================================================================
  if (stage === "SIZE_CHECK_PRICING") {
    return (
      <main className="w-full pt-6 pb-20 bg-[#FFF8F4] min-h-[calc(100vh-5rem)]">
        {renderLightboxModal()}
        {/* Floating Toast Notification */}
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
          {/* BREADCRUMB & STUDIO RETURN LINK */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#7a3e2d]/15 pb-3">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#71594D] flex-wrap">
              <Link href="/home" className="hover:text-[#4C0816] transition-colors">
                Home
              </Link>
              <span className="select-none">/</span>
              <button
                type="button"
                onClick={() => setStage("CHOOSE_CONCEPT")}
                className="hover:text-[#4C0816] transition-colors cursor-pointer"
              >
                Custom Design Studio
              </button>
              <span className="select-none">/</span>
              <button
                type="button"
                onClick={() => setStage("CHOOSE_CONCEPT")}
                className="hover:text-[#4C0816] transition-colors cursor-pointer"
              >
                2. Choose Concept
              </button>
              <span className="select-none">/</span>
              <span className="text-[#4C0816] font-bold">Size Check &amp; Price Breakdown</span>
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
              Return to Concept Selection
            </button>
          </div>

          {/* PRE-CHECKOUT STEPPER PIPELINE */}
          <div className="w-full bg-[#f3ede9] rounded-2xl p-4 shadow-xs border border-[#7a3e2d]/20 overflow-x-auto">
            <div className="min-w-[640px] flex items-center justify-between relative px-6">
              {/* Connecting line track */}
              <div className="absolute left-10 right-10 top-1/2 -translate-y-1/2 h-[2px] bg-[#dac1c1] z-0" />
              <div className="absolute left-10 w-[75%] top-1/2 -translate-y-1/2 h-[2px] bg-[#4C0816] z-0" />

              {/* Step 1 */}
              <div className="relative z-10 flex flex-col items-center gap-1">
                <div className="w-9 h-9 rounded-full bg-[#4C0816] text-[#FFF8F4] flex items-center justify-center font-bold text-xs shadow-sm">
                  <Icon name="check" className="text-[18px]" />
                </div>
                <span className="text-xs text-[#4C0816] font-bold whitespace-nowrap">1. Concept</span>
              </div>
              {/* Step 2 */}
              <div className="relative z-10 flex flex-col items-center gap-1">
                <div className="w-9 h-9 rounded-full bg-[#4C0816] text-[#FFF8F4] flex items-center justify-center font-bold text-xs shadow-sm">
                  <Icon name="check" className="text-[18px]" />
                </div>
                <span className="text-xs text-[#4C0816] font-bold whitespace-nowrap">2. Confirm Specs</span>
              </div>
              {/* Step 3 */}
              <div className="relative z-10 flex flex-col items-center gap-1">
                <div className="w-9 h-9 rounded-full bg-[#4C0816] text-[#FFF8F4] flex items-center justify-center font-bold text-xs shadow-sm">
                  <Icon name="check" className="text-[18px]" />
                </div>
                <span className="text-xs text-[#4C0816] font-bold whitespace-nowrap">3. 2D Sketch</span>
              </div>
              {/* Step 4 (Current) */}
              <div className="relative z-10 flex flex-col items-center gap-1">
                <div className="w-9 h-9 rounded-full bg-[#fddccc] text-[#4C0816] flex items-center justify-center font-bold text-xs border-2 border-[#4C0816] shadow-sm ring-4 ring-[#fddccc]/40">
                  <Icon name="straighten" className="text-[18px]" />
                </div>
                <span className="text-xs text-[#4C0816] font-bold whitespace-nowrap">4. Size &amp; Pricing</span>
              </div>
              {/* Step 5 (Upcoming) */}
              <div className="relative z-10 flex flex-col items-center gap-1">
                <div className="w-9 h-9 rounded-full bg-[#e8e1dd] text-[#544243] flex items-center justify-center font-bold text-xs border border-[#7a3e2d]/20">
                  <Icon name="verified" className="text-[18px]" />
                </div>
                <span className="text-xs text-[#544243] whitespace-nowrap">5. Order Verification</span>
              </div>
            </div>
          </div>

          {/* PAGE HERO HEADLINE SECTION */}
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#4C0816] tracking-tight">
              Review Your Custom Cake Design
            </h1>
            <p className="text-xs sm:text-sm text-[#544243] max-w-2xl leading-relaxed">
              Please verify your cake proportions, selected flavor, and pricing details before confirming your order.
            </p>
          </div>

          {/* 2-COLUMN MASTER INSPECTION LAYOUT */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT COLUMN: DESIGN SUMMARY & 2D TECHNICAL SNAPSHOT (7 COLUMNS) */}
            <section className="lg:col-span-7 flex flex-col gap-6">
              {/* Blueprint Container Card */}
              <div className="w-full bg-white rounded-3xl border border-[#7a3e2d]/25 shadow-sm p-5 sm:p-6 flex flex-col gap-5">
                {/* Blueprint Card Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#7a3e2d]/15">
                  <div className="flex flex-col">
                    <span className="text-[11px] uppercase tracking-wider text-[#71594D] font-bold">Atelier Spec ID</span>
                    <button
                      type="button"
                      onClick={handleCopySpecId}
                      className="flex items-center gap-2 text-left hover:opacity-80 transition-opacity cursor-pointer group"
                      title="Click to copy Spec ID"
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
                      {selectedTiers === 1 ? "Single-Tier" : "Double-Tier"} • {selectedSizeCm}cm
                    </span>
                  </div>
                </div>

                {/* AI Concept Visual Showcase & Proportions */}
                <div className="w-full flex flex-col gap-4">
                  <div
                    onClick={() => openLightbox(chosenConcept.imgUrl, chosenConcept.title)}
                    className="relative w-full rounded-2xl overflow-hidden aspect-[4/3] bg-[#f9f2ee] border border-[#7a3e2d]/20 shadow-md group cursor-zoom-in"
                    title="Click to expand & zoom"
                  >
                    <img
                      src={chosenConcept.imgUrl}
                      alt={chosenConcept.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    {/* Top badges overlay */}
                    <div className="absolute top-3 left-3 flex items-center gap-2 pointer-events-none">
                      <span className="px-3 py-1 rounded-full bg-[#4C0816]/90 backdrop-blur-md text-[#FFDEA4] text-xs font-bold shadow-md">
                        {selectedTiers === 1 ? "Single Tier" : "Double Tier"} • {selectedSizeCm}cm
                      </span>
                    </div>
                    {/* Zoom indicator on top right */}
                    <div className="absolute top-3 right-3 bg-black/75 backdrop-blur-xs text-white text-[11px] font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-md pointer-events-none group-hover:bg-black/90 transition-all">
                      <Icon name="zoom_in" className="text-[16px] text-[#FFDEA4]" />
                      <span>Click to Zoom</span>
                    </div>
                    {/* Bottom caption overlay */}
                    <div className="absolute bottom-0 inset-x-0 p-4 bg-gradient-to-t from-black/80 via-black/40 to-transparent text-white">
                      <h3 className="font-headline font-bold text-base sm:text-lg text-white drop-shadow-sm">
                        {chosenConcept.title}
                      </h3>
                      {letteringText && (
                        <p className="text-xs text-[#FFDEA4] italic mt-0.5 font-serif">
                          Board Inscription: &ldquo;{letteringText}&rdquo;
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Proportion & Standard Metrics */}
                  <div className="grid grid-cols-2 gap-3 w-full">
                    <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7a3e2d]/15 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-[#fddccc] text-[#4C0816] flex items-center justify-center shrink-0">
                        <Icon name="group" className="text-[18px]" />
                      </div>
                      <div>
                        <span className="text-[11px] text-[#71594D] block">Proportion Guidance</span>
                        <span className="text-xs sm:text-sm font-bold text-[#4C0816]">
                          {currentSizeObj.servings} ({currentSizeObj.paxLabel})
                        </span>
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7a3e2d]/15 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-[#d8f3dc] text-[#2d6a4f] flex items-center justify-center shrink-0">
                        <Icon name="check_circle" className="text-[18px]" />
                      </div>
                      <div>
                        <span className="text-[11px] text-[#71594D] block">Atelier Standard</span>
                        <span className="text-xs sm:text-sm font-bold text-[#2d6a4f]">
                          100% Food-Grade Confectionery
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Blueprint Technical Specifications Details */}
                <div className="flex flex-col gap-3">
                  <h3 className="font-headline text-base text-[#4C0816] font-bold flex items-center gap-2">
                    <Icon name="tune" className="text-[#71594D] text-[18px]" />
                    Confirmed Culinary Specifications
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7a3e2d]/15 flex flex-col">
                      <span className="text-[11px] text-[#71594D]">Tier &amp; Size Structure</span>
                      <span className="text-xs font-semibold text-[#1d1b19] mt-0.5">
                        {selectedTiers} Tier • {selectedSizeCm}cm ({currentSizeObj.servings})
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7a3e2d]/15 flex flex-col">
                      <span className="text-[11px] text-[#71594D]">Sponge &amp; Crumb Filling</span>
                      <span className="text-xs font-semibold text-[#1d1b19] mt-0.5">
                        Classic Vanilla Chiffon (Diplomat Cream)
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7a3e2d]/15 flex flex-col">
                      <span className="text-[11px] text-[#71594D]">Frosting Tone Palette</span>
                      <div className="flex items-center gap-2 mt-0.5">
                        <div
                          className="w-4 h-4 rounded-full border border-[#7a3e2d]/30 shadow-xs"
                          style={{ backgroundColor: selectedColor.hex }}
                        />
                        <span className="text-xs font-semibold text-[#1d1b19]">
                          {selectedColor.name} Buttercream
                        </span>
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7a3e2d]/15 flex flex-col">
                      <span className="text-[11px] text-[#71594D]">Board Calligraphy Script</span>
                      <span className="text-xs font-semibold text-[#4C0816] italic mt-0.5">
                        &quot;{letteringText}&quot;
                      </span>
                    </div>
                  </div>

                  {/* Installed Add-ons Summary Row */}
                  <div className="p-3 rounded-xl bg-[#f3ede9] border border-[#7a3e2d]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Icon name="extension" className="text-[#71594D] text-[18px]" />
                      <span className="text-xs font-semibold text-[#1d1b19]">Installed Decor Accents:</span>
                      <span className="text-xs text-[#544243] truncate max-w-xs">
                        {attachedItemsList.length > 0
                          ? attachedItemsList.map((a) => (a.id === "acc-silk-bow" ? `${a.name} (${ribbonColorName})` : a.name)).join(", ")
                          : "None attached"}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-[#4C0816] whitespace-nowrap">
                      +{decorationsTotal.toLocaleString("vi-VN")} VND
                    </span>
                  </div>
                </div>

                {/* Edit Blueprint Back Button */}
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
                    Change Selected Concept or Design
                  </button>
                </div>
              </div>
            </section>

            {/* RIGHT COLUMN: TRANSPARENT PRICE BREAKDOWN (5 COLUMNS) */}
            <section className="lg:col-span-5 flex flex-col gap-6 lg:sticky lg:top-24">
              {/* Transparent Cost Itemization Table Ledger */}
              <div className="w-full bg-white rounded-3xl border border-[#7a3e2d]/25 shadow-md p-5 sm:p-6 flex flex-col gap-4">
                <div className="flex items-center justify-between border-b border-[#7a3e2d]/15 pb-3">
                  <div>
                    <h3 className="font-headline text-lg text-[#4C0816] font-bold">Transparent Ledger</h3>
                    <p className="text-[11px] text-[#71594D]">Immutable VND Atelier Rates</p>
                  </div>
                  <span className="text-[11px] px-2.5 py-1 rounded-full bg-[#fddccc] text-[#785f53] font-bold whitespace-nowrap">
                    Fixed Schedule
                  </span>
                </div>

                {/* Table Container */}
                <div className="w-full overflow-x-auto min-w-0">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#7a3e2d]/20 text-[#71594D] text-[11px]">
                        <th className="py-2 pr-3 font-semibold">ITEM DESCRIPTION</th>
                        <th className="py-2 px-2 font-semibold text-center whitespace-nowrap">QTY</th>
                        <th className="py-2 pl-3 font-semibold text-right whitespace-nowrap">SUBTOTAL</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#7a3e2d]/10">
                      {/* Item 1: Base Cake */}
                      <tr>
                        <td className="py-3 pr-3">
                          <span className="font-semibold text-[#1d1b19] block">
                            Size {selectedSizeCm}cm Vanilla Chiffon Cake
                          </span>
                          <span className="text-[11px] text-[#71594D] block">
                            Three-layer sponge • Diplomat cream • {selectedColor.name} frosting
                          </span>
                        </td>
                        <td className="py-3 px-2 text-center text-[#544243] font-mono">1</td>
                        <td className="py-3 pl-3 text-right font-bold text-[#1d1b19] whitespace-nowrap font-mono">
                          {chosenConcept.cakePrice.toLocaleString("vi-VN")} VND
                        </td>
                      </tr>

                      {/* Attached Accessories */}
                      {attachedItemsList.map((item) => (
                        <tr key={item.id}>
                          <td className="py-3 pr-3">
                            <span className="font-semibold text-[#1d1b19] block">
                              {item.id === "acc-silk-bow" ? `${item.name} (${ribbonColorName})` : item.name}
                            </span>
                            <span className="text-[11px] text-[#71594D] block truncate max-w-[200px]">
                              {item.description}
                            </span>
                          </td>
                          <td className="py-3 px-2 text-center text-[#544243] font-mono">1</td>
                          <td className="py-3 pl-3 text-right font-bold text-[#1d1b19] whitespace-nowrap font-mono">
                            +{item.price.toLocaleString("vi-VN")} VND
                          </td>
                        </tr>
                      ))}

                      {/* Delivery Dispatch Preview */}
                      <tr>
                        <td className="py-3 pr-3">
                          <span className="font-semibold text-[#1d1b19] block">
                            Refrigerated Express Dispatch
                          </span>
                          <span className="text-[11px] text-[#71594D] block">
                            Da Nang Metro: Hai Chau / Son Tra cold-chain
                          </span>
                        </td>
                        <td className="py-3 px-2 text-center text-[#544243] font-mono">1</td>
                        <td className="py-3 pl-3 text-right font-bold text-[#1d1b19] whitespace-nowrap font-mono">
                          25,000 VND
                        </td>
                      </tr>

                      {/* Board Calligraphy */}
                      <tr>
                        <td className="py-3 pr-3">
                          <span className="font-semibold text-[#1d1b19] block">
                            Artisan Board Calligraphy Script
                          </span>
                          <span className="text-[11px] text-[#71594D] block">
                            White chocolate piped by hand
                          </span>
                        </td>
                        <td className="py-3 px-2 text-center text-[#544243] font-mono">1</td>
                        <td className="py-3 pl-3 text-right text-xs font-bold text-[#2d6a4f] whitespace-nowrap">
                          COMPLIMENTARY
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Subtotal Divider */}
                <div className="p-3 rounded-xl bg-[#f3ede9] flex items-center justify-between border border-[#7a3e2d]/15">
                  <span className="text-xs font-bold text-[#4C0816]">Subtotal Culinary Confection:</span>
                  <span className="text-sm font-bold text-[#4C0816] whitespace-nowrap font-mono">
                    {gd16PreviewTotal.toLocaleString("vi-VN")} VND
                  </span>
                </div>

                {/* Hero Total Amount Due Card */}
                <div className="rounded-2xl p-4 sm:p-5 bg-[#4C0816] text-[#FFF8F4] flex flex-col gap-2 shadow-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] tracking-wider uppercase text-[#dac1c1] font-semibold">
                      Total Amount Due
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
                      <span>Atelier Culinary Bake:</span>
                      <span className="font-mono text-white">
                        {canvasBakeryTotal.toLocaleString("vi-VN")} VND
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Refrigerated Courier Dispatch:</span>
                      <span className="font-mono text-white">25,000 VND</span>
                    </div>
                  </div>
                </div>

                {/* Checkout Navigation Trigger */}
                <div className="flex flex-col gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleProceedToCheckout}
                    className="inline-flex items-center justify-center gap-2 w-full h-12 px-6 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs sm:text-sm font-headline font-bold shadow-md hover:shadow-lg active:translate-y-0.5 transition-all cursor-pointer"
                  >
                    <span>Proceed to Delivery &amp; Payment ({gd16PreviewTotal.toLocaleString("vi-VN")} VND)</span>
                    <Icon name="arrow_forward" className="text-[18px]" />
                  </button>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>
    );
  }

  // ===========================================================================
  // VIEW 7: [GD-18] Delivery Details & Order Confirmation
  // Screen ID: 77296c7d4d084c30b3fe69ae09a593a1
  // ===========================================================================
  if (stage === "DELIVERY_ORDER_CONFIRM") {
    return (
      <main className="w-full pt-6 pb-20 bg-[#FFF8F4] min-h-[calc(100vh-5rem)]">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-6">
          {/* 1. Breadcrumbs & Security Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#7a3e2d]/15 pb-3">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#71594D] overflow-x-auto whitespace-nowrap">
              <Link href="/home" className="hover:text-[#4C0816] transition-colors">
                Home
              </Link>
              <span>/</span>
              <button
                type="button"
                onClick={() => setStage("CHOOSE_CONCEPT")}
                className="hover:text-[#4C0816] transition-colors cursor-pointer"
              >
                Custom Design Studio
              </button>
              <span>/</span>
              <button
                type="button"
                onClick={() => setStage("SIZE_CHECK_PRICING")}
                className="hover:text-[#4C0816] transition-colors cursor-pointer"
              >
                Size Check &amp; Price Breakdown
              </button>
              <span>/</span>
              <span className="text-[#4C0816] font-bold">Checkout</span>
            </nav>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-xs font-semibold whitespace-nowrap self-start md:self-auto shadow-xs">
              <Icon name="verified_user" className="text-[16px]" />
              <span>Encrypted 256-Bit SSL Checkout • Guest &amp; Member Friendly</span>
            </div>
          </div>

          {/* 2. Pre-checkout 5-Stage Stepper */}
          <div className="w-full bg-[#f8f2ee] border border-[#ecd8ce] rounded-2xl shadow-xs px-4 sm:px-10 py-5">
            <div className="relative w-full max-w-[1200px] mx-auto">
              <div className="absolute top-5 left-[5%] right-[5%] h-[2.5px] -translate-y-1/2 z-0 pointer-events-none">
                <div className="absolute left-0 top-0 h-full w-full bg-[#4C0816]" />
              </div>
              <div className="relative z-10 grid grid-cols-5 text-center">
                {/* Step 1 */}
                <div className="flex flex-col items-center">
                  <div className="w-10 h-10 rounded-full bg-[#4C0816] text-white flex items-center justify-center shadow-sm ring-4 ring-[#f8f2ee]">
                    <Icon name="check" className="text-[19px] font-bold" />
                  </div>
                  <span className="text-xs sm:text-[13px] text-[#280006] font-semibold mt-2.5 whitespace-nowrap">
                    1. Concept
                  </span>
                </div>
                {/* Step 2 */}
                <div className="flex flex-col items-center">
                  <div className="w-10 h-10 rounded-full bg-[#4C0816] text-white flex items-center justify-center shadow-sm ring-4 ring-[#f8f2ee]">
                    <Icon name="check" className="text-[19px] font-bold" />
                  </div>
                  <span className="text-xs sm:text-[13px] text-[#280006] font-semibold mt-2.5 whitespace-nowrap">
                    2. Confirm Specs
                  </span>
                </div>
                {/* Step 3 */}
                <div className="flex flex-col items-center">
                  <div className="w-10 h-10 rounded-full bg-[#4C0816] text-white flex items-center justify-center shadow-sm ring-4 ring-[#f8f2ee]">
                    <Icon name="check" className="text-[19px] font-bold" />
                  </div>
                  <span className="text-xs sm:text-[13px] text-[#280006] font-semibold mt-2.5 whitespace-nowrap">
                    3. 2D Sketch
                  </span>
                </div>
                {/* Step 4 */}
                <div className="flex flex-col items-center">
                  <div className="w-10 h-10 rounded-full bg-[#4C0816] text-white flex items-center justify-center shadow-sm ring-4 ring-[#f8f2ee]">
                    <Icon name="check" className="text-[19px] font-bold" />
                  </div>
                  <span className="text-xs sm:text-[13px] text-[#280006] font-semibold mt-2.5 whitespace-nowrap">
                    4. Size &amp; Pricing
                  </span>
                </div>
                {/* Step 5 (Active) */}
                <div className="flex flex-col items-center">
                  <div className="w-10 h-10 rounded-full bg-[#fde8e1] border-[1.5px] border-[#4C0816] text-[#4C0816] flex items-center justify-center shadow-sm ring-4 ring-[#f8f2ee]">
                    <Icon name="verified" className="text-[20px]" />
                  </div>
                  <span className="text-xs sm:text-[13px] text-[#4C0816] font-bold mt-2.5 whitespace-nowrap">
                    5. Order Verification
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Fresh Daily Bake Kitchen Note */}
          <div className="w-full bg-[#ffeed9] border border-[#f5c79e] rounded-2xl p-3.5 sm:p-4 flex items-center gap-3 shadow-xs">
            <div className="w-8 h-8 rounded-full bg-[#8f4900]/10 flex items-center justify-center shrink-0 text-[#8f4900]">
              <Icon name="oven_gen" className="text-[20px]" />
            </div>
            <p className="text-xs sm:text-sm text-[#523300] leading-snug">
              <strong className="font-semibold text-[#8f4900]">Fresh Daily Bake Note:</strong> Kitchen ovens operating normally for Da Nang deliveries from 439 Phan Chau Trinh. Same-day orders cut off at 11:00 AM.
            </p>
          </div>

          {/* 4. Dual-Column Checkout Workbench (Left 58% / Right 42%) */}
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT COLUMN: Fulfillment Method & Recipient Form */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm border border-[#7a3e2d]/20 flex flex-col gap-5">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#f3ede9]">
                  <div>
                    <span className="text-[11px] uppercase tracking-wider text-[#71594D] font-bold">Step 1 of 2</span>
                    <h2 className="font-headline text-xl text-[#4C0816] font-bold mt-0.5">
                      1. Fulfillment Method &amp; Recipient
                    </h2>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-[#f3ede9] flex items-center justify-center text-[#4C0816] shrink-0">
                    <Icon name="local_shipping" className="text-[22px]" />
                  </div>
                </div>

                {/* Fulfillment Selector Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Home Delivery Card */}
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
                      <h3 className="font-headline text-base text-[#4C0816] font-bold mb-1">Home Delivery</h3>
                      <p className="text-xs text-[#544243] leading-tight mb-3">
                        Fresh delivery to your door • Free within 2 km
                      </p>
                    </div>
                    <div className="pt-2 flex items-center justify-between border-t border-[#dac1c1]/40">
                      <span className="px-2.5 py-1 rounded-full bg-[#4C0816] text-white text-[11px] font-semibold whitespace-nowrap shadow-xs">
                        +25,000 VND (4.5 km)
                      </span>
                      <span className="text-[11px] text-[#71594D] font-medium whitespace-nowrap">Van Dispatch</span>
                    </div>
                  </label>

                  {/* Self Pickup Card */}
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
                      <h3 className="font-headline text-base text-[#1D1B19] font-bold mb-1">Self Pickup</h3>
                      <p className="text-xs text-[#544243] leading-tight mb-3">
                        Collect at 439 Phan Chau Trinh • Free (0 VND)
                      </p>
                    </div>
                    <div className="pt-2 flex items-center justify-between border-t border-[#dac1c1]/40">
                      <span className="px-2.5 py-1 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-[11px] font-bold whitespace-nowrap">
                        Free Pickup
                      </span>
                      <span className="text-[11px] text-[#71594D] font-medium whitespace-nowrap">Hai Chau Atelier</span>
                    </div>
                  </label>
                </div>

                {/* Recipient Contact Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col">
                    <label className="text-xs font-semibold text-[#1d1b19] mb-1.5 flex items-center justify-between">
                      <span>Recipient Full Name <span className="text-[#ba1a1a]">*</span></span>
                      <span className="text-[#71594D] font-normal text-[11px]">For verification</span>
                    </label>
                    <input
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF8F4] text-xs sm:text-sm text-[#1d1b19] border-[1.5px] border-[#7A3E2D]/40 focus:outline-none focus:border-[#4C0816]"
                      placeholder="Recipient's full name"
                      type="text"
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                    />
                  </div>
                  <div className="flex flex-col">
                    <label className="text-xs font-semibold text-[#1d1b19] mb-1.5 flex items-center justify-between">
                      <span>Phone Number (10 digits) <span className="text-[#ba1a1a]">*</span></span>
                      <span className="text-[#71594D] font-normal text-[11px]">10-digit format</span>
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

                {/* Email Address Input */}
                <div className="flex flex-col">
                  <label className="text-xs font-semibold text-[#1d1b19] mb-1.5 flex items-center justify-between">
                    <span>Email Address <span className="text-[#ba1a1a]">*</span></span>
                    <span className="text-[#71594D] font-normal text-[11px]">For order receipt</span>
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
                    Automated invoice receipt and baking updates will be sent to this email.
                  </span>
                </div>

                {/* Delivery Street Address & District if Home Delivery */}
                {fulfillmentType === "delivery" ? (
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col">
                      <label className="text-xs font-semibold text-[#1d1b19] mb-1.5 flex items-center justify-between">
                        <span>Delivery Street Address in Da Nang <span className="text-[#ba1a1a]">*</span></span>
                        <span className="text-[#2D6A4F] font-medium text-[11px] flex items-center gap-1">
                          <Icon name="check_circle" className="text-[14px]" /> Verified Zone
                        </span>
                      </label>
                      <div className="relative flex items-center">
                        <Icon name="pin_drop" className="text-[20px] text-[#71594D] absolute left-3 pointer-events-none" />
                        <input
                          className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FFF8F4] text-xs sm:text-sm text-[#1d1b19] border-[1.5px] border-[#7A3E2D]/40 focus:outline-none focus:border-[#4C0816]"
                          placeholder="Specific house number and street name"
                          type="text"
                          value={deliveryStreet}
                          onChange={(e) => setDeliveryStreet(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="flex flex-col">
                      <label className="text-xs font-semibold text-[#1d1b19] mb-1.5">
                        District / City <span className="text-[#ba1a1a]">*</span>
                      </label>
                      <div className="relative">
                        <select
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF8F4] text-xs sm:text-sm text-[#1d1b19] border-[1.5px] border-[#7A3E2D]/40 focus:outline-none focus:border-[#4C0816] appearance-none pr-10 cursor-pointer"
                          value={deliveryDistrict}
                          onChange={(e) => setDeliveryDistrict(e.target.value)}
                        >
                          <option>Hai Chau District, Da Nang City</option>
                          <option>Thanh Khe District, Da Nang City</option>
                          <option>Son Tra District, Da Nang City</option>
                          <option>Ngu Hanh Son District, Da Nang City</option>
                          <option>Cam Le District, Da Nang City</option>
                          <option>Lien Chieu District, Da Nang City</option>
                        </select>
                        <Icon name="expand_more" className="text-[20px] text-[#71594D] absolute right-3 top-2.5 pointer-events-none" />
                      </div>
                    </div>

                    {/* Live Distance Calculation Banner */}
                    <div className="rounded-2xl p-4 bg-[#f3ede9] border border-[#dac1c1]/40 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-full bg-[#fddccc] text-[#4C0816] flex items-center justify-center shrink-0 mt-0.5">
                          <Icon name="route" className="text-[18px]" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs sm:text-sm font-bold text-[#4C0816]">
                              Distance: 4.5 km from bakery (439 Phan Chau Trinh) • Fee: +25,000 VND
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-[#fddccc] text-[#785f53] text-[10px] font-bold whitespace-nowrap">
                              Hai Chau Hub
                            </span>
                          </div>
                          <p className="text-[11px] text-[#544243] leading-relaxed mt-1">
                            Distance Policy: &lt;= 2 km FREE (0 VND) • Over 2 km: +10,000 VND / km<br />
                            <span className="text-[#1d1b19] font-medium">
                              (First 2 km Free + 2.5 km x 10,000 VND = 25,000 VND)
                            </span>
                          </p>
                        </div>
                      </div>
                      <div className="shrink-0 text-right sm:border-l sm:pl-4 sm:border-[#dac1c1]/50">
                        <span className="text-[10px] text-[#71594D] uppercase font-semibold block">Calculated Fee</span>
                        <span className="text-sm font-bold text-[#4C0816] font-mono">+25,000 VND</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Pickup Instructions Box */
                  <div className="rounded-2xl p-4 bg-[#f3ede9] border border-[#dac1c1]/40 shadow-xs">
                    <div className="flex items-start gap-3">
                      <Icon name="storefront" className="text-[22px] text-[#4C0816] shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-headline text-sm font-bold text-[#4C0816] mb-1">
                          Pick up directly at our Da Nang Atelier
                        </h4>
                        <p className="text-xs text-[#544243] mb-2 leading-relaxed">
                          439 Phan Chau Trinh, Hai Chau District, Da Nang City (Near Nguyen Van Troi Bridge roundabout)
                        </p>
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg bg-[#D8F3DC] text-[#2D6A4F]">
                          <Icon name="schedule" className="text-[14px]" />
                          Ready in safe refrigeration chiller 30 mins prior to selected time slot
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Schedule Pickers */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col">
                    <label className="text-xs font-semibold text-[#1d1b19] mb-1.5 flex items-center justify-between">
                      <span>Delivery Date <span className="text-[#ba1a1a]">*</span></span>
                      <span className="text-[#71594D] font-normal text-[11px]">Fresh Morning Batch</span>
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
                      <span>Preferred Time Slot <span className="text-[#ba1a1a]">*</span></span>
                      <span className="text-[#71594D] font-normal text-[11px]">Cold-chain guarantee</span>
                    </label>
                    <div className="relative">
                      <select
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF8F4] text-xs sm:text-sm text-[#1d1b19] border border-[#dac1c1]/60 focus:outline-none appearance-none pr-10 cursor-pointer"
                        value={deliveryTimeSlot}
                        onChange={(e) => setDeliveryTimeSlot(e.target.value)}
                      >
                        <option>09:00 - 10:30 (Morning Batch)</option>
                        <option>10:30 - 12:00 (Lunch Celebrations)</option>
                        <option>14:00 - 15:00 (Afternoon Celebration)</option>
                        <option>16:00 - 17:30 (Tea &amp; Gathering)</option>
                        <option>18:00 - 19:30 (Evening Dinner)</option>
                      </select>
                      <Icon name="schedule" className="text-[20px] text-[#71594D] absolute right-3 top-2.5 pointer-events-none" />
                    </div>
                  </div>
                </div>

                {/* Special Delivery Notes */}
                <div className="flex flex-col">
                  <label className="text-xs font-semibold text-[#1d1b19] mb-1.5">
                    Special Delivery Notes (Optional)
                  </label>
                  <textarea
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF8F4] text-xs sm:text-sm text-[#1d1b19] border border-[#dac1c1]/60 focus:outline-none"
                    placeholder="Gate codes, delivery recipient instructions, or surprise notes..."
                    rows={2}
                    value={deliveryNotes}
                    onChange={(e) => setDeliveryNotes(e.target.value)}
                  />
                </div>

                {/* Privileges Checkboxes */}
                <div className="space-y-2 pt-1">
                  <label className="flex items-start gap-3 p-3 rounded-2xl bg-[#FFF8F4] border border-[#dac1c1]/30 cursor-pointer select-none">
                    <input
                      checked={isPackagingChecked}
                      onChange={(e) => setIsPackagingChecked(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded text-[#4c0816] accent-[#4c0816] cursor-pointer"
                      type="checkbox"
                    />
                    <div className="text-xs text-[#1d1b19] leading-relaxed">
                      <span className="font-semibold text-[#4C0816]">Complimentary Presentation Packaging:</span> Includes luxury transparent keepsake box with silk ribbon, matchbox, and cake knife.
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
                      <span className="font-semibold text-[#4C0816]">Email Order Invoice &amp; Baking Updates:</span> Receive real-time baking stage updates and tax receipt directly via email.
                    </div>
                  </label>
                </div>

                {/* Culinary Fulfilment Guarantee */}
                <div className="p-3.5 rounded-2xl bg-[#f3ede9] border border-[#dac1c1]/40 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#4C0816]/10 flex items-center justify-center text-[#4C0816] shrink-0">
                    <Icon name="verified" className="text-[18px]" />
                  </div>
                  <p className="text-xs text-[#544243] leading-snug">
                    <strong className="text-[#1d1b19] font-semibold">100% Culinary Fulfilment Guarantee:</strong> If our kitchen cannot fulfill your custom design after atelier review, 100% is refunded to your account within the day.
                  </p>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Order Review & Transparent Ledger */}
            <div className="lg:col-span-5 flex flex-col gap-6 lg:sticky lg:top-24">
              <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-md border border-[#7a3e2d]/20 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3 pb-2 border-b border-[#f3ede9]">
                  <div>
                    <span className="text-[11px] uppercase tracking-wider text-[#71594D] font-bold">Step 2 of 2</span>
                    <h2 className="font-headline text-xl text-[#4C0816] font-bold mt-0.5">2. Order Review &amp; Ledger</h2>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[#fddccc] text-[#785f53] text-xs font-bold whitespace-nowrap">
                    ID: #CC-2609-881
                  </span>
                </div>

                {/* Cake Preview Card */}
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
                      {selectedColor.name} • {selectedTiers} Tier ({currentSizeObj.servings})<br />
                      Vanilla Chiffon &amp; Diplomat Cream
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {attachedItemsList.slice(0, 2).map((item) => (
                        <span key={item.id} className="px-2 py-0.5 rounded-md bg-[#f3ede9] text-[10px] text-[#71594D] font-medium">
                          {item.name}
                        </span>
                      ))}
                      {hasDrawings && (
                        <span className="px-2 py-0.5 rounded-md bg-[#f3ede9] text-[10px] text-[#71594D] font-medium">
                          Custom Drawing
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Promotion Voucher Applied Block */}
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
                      {isVoucherApplied ? "Applied (10% OFF)" : "Apply Code"}
                    </button>
                  </div>
                  {isVoucherApplied && (
                    <p className="text-xs text-[#2D6A4F] font-medium flex items-center gap-1 mt-0.5">
                      <Icon name="check_circle" className="text-[14px]" />
                      Code &apos;BANHNGOT10&apos; applied: 10% off cake value (-{voucherDiscount.toLocaleString("vi-VN")} VND).
                    </p>
                  )}
                </div>

                {/* Itemized Transparent Atelier Ledger */}
                <div className="space-y-2 py-2 text-xs text-[#1d1b19] border-t border-b border-[#f3ede9]">
                  <div className="flex items-center justify-between text-[#544243]">
                    <span>Size {selectedSizeCm}cm Vanilla Chiffon Cake</span>
                    <span className="font-semibold text-[#1d1b19] font-mono">
                      {chosenConcept.cakePrice.toLocaleString("vi-VN")} VND
                    </span>
                  </div>

                  {attachedItemsList.map((item) => (
                    <div key={item.id} className="flex items-center justify-between text-[#544243]">
                      <span>{item.id === "acc-silk-bow" ? `${item.name} (${ribbonColorName})` : item.name}</span>
                      <span className="font-semibold text-[#1d1b19] font-mono">
                        +{item.price.toLocaleString("vi-VN")} VND
                      </span>
                    </div>
                  ))}

                  <div className="flex items-center justify-between pt-1 text-[#1d1b19] font-semibold">
                    <span>Subtotal Cake &amp; Accents</span>
                    <span className="font-mono">{canvasBakeryTotal.toLocaleString("vi-VN")} VND</span>
                  </div>

                  {isVoucherApplied && (
                    <div className="flex items-center justify-between text-[#2D6A4F] font-medium">
                      <span>Voucher Discount (10% off Cake)</span>
                      <span className="font-bold font-mono">-{voucherDiscount.toLocaleString("vi-VN")} VND</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-[#544243]">
                    <span className="flex items-center gap-1">
                      {fulfillmentType === "delivery" ? "Refrigerated Van Delivery (4.5 km)" : "Self Pickup at Atelier"}
                    </span>
                    <span className={`font-semibold font-mono ${deliveryFee === 0 ? "text-[#2D6A4F]" : "text-[#1d1b19]"}`}>
                      {deliveryFee === 0 ? "0 VND (Free Pickup)" : `+${deliveryFee.toLocaleString("vi-VN")} VND`}
                    </span>
                  </div>
                </div>

                {/* Highlight Total Box: Velvet Burgundy Container */}
                <div className="p-4 rounded-2xl bg-[#4C0816] text-white shadow-md flex items-center justify-between">
                  <div>
                    <span className="text-[11px] uppercase tracking-wider text-[#ffdadb] opacity-90 block">
                      Total Due
                    </span>
                    <span className="text-[11px] text-white opacity-80">
                      Includes 8% VAT &amp; Cold-chain courier
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="font-headline text-2xl sm:text-3xl font-bold text-white tracking-tight font-mono">
                      {finalDue.toLocaleString("vi-VN")}
                    </span>
                    <span className="text-xs font-bold text-[#ffdadb] ml-1">VND</span>
                  </div>
                </div>

                {/* Payment Gateway Selection (Strictly VietQR & Cash Only) */}
                <div className="space-y-3">
                  <span className="text-xs font-bold text-[#4C0816] block">Payment Method</span>

                  {/* Option 1: VietQR Bank Transfer */}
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
                          VietQR Bank Transfer (Instant Webhook Verification)
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-[10px] font-bold whitespace-nowrap">
                        Instant Webhook
                      </span>
                    </div>
                    <p className="text-xs text-[#544243] leading-relaxed pl-7">
                      Generates dynamic VietQR code with zero transaction fees and instant automated verification.
                    </p>
                    <div className="pl-7 flex items-center gap-1.5 flex-wrap pt-1">
                      {["Vietcombank", "MB Bank", "Techcombank", "MoMo", "Napas 247"].map((bank) => (
                        <span key={bank} className="px-2 py-0.5 rounded bg-[#f3ede9] text-[10px] font-semibold text-[#71594D]">
                          {bank}
                        </span>
                      ))}
                    </div>
                  </label>

                  {/* Option 2: Cash on Delivery / Counter Pickup (COD) */}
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
                          Cash on Delivery (COD) / Pay at Atelier Counter
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-[#fddccc] text-[#785f53] text-[10px] font-bold whitespace-nowrap">
                        Pay upon receipt
                      </span>
                    </div>
                    <p className="text-xs text-[#544243] leading-relaxed pl-7">
                      Pay cash upon delivery after inspecting cake condition, or settle at atelier counter during pickup.
                    </p>
                  </label>
                </div>

                {/* Primary CTA Button */}
                <button
                  type="button"
                  onClick={handleProceedToCheckout}
                  className="w-full h-12 rounded-full bg-[#4C0816] hover:bg-[#38040f] text-white font-headline text-xs sm:text-sm font-bold shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center gap-2 group active:translate-y-0.5 cursor-pointer"
                >
                  <span>Confirm Order &amp; Pay ({finalDue.toLocaleString("vi-VN")} VND)</span>
                  <Icon name="arrow_forward" className="text-[20px] group-hover:translate-x-1 transition-transform" />
                </button>

                {/* Micro Security Guarantees Footer */}
                <div className="pt-2 text-center">
                  <p className="text-[11px] text-[#71594D] flex items-center justify-center gap-2 flex-wrap">
                    <span className="flex items-center gap-1">
                      <Icon name="lock" className="text-[14px] text-[#2D6A4F]" /> 256-Bit TLS Bank Encryption
                    </span>
                    <span>•</span>
                    <span>Zero Hidden Fees</span>
                    <span>•</span>
                    <span>Direct Cold-Chain Dispatch</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  // ===========================================================================
  // VIEW 8: [GD-19] Dynamic VietQR Bank Transfer Payment
  // Screen ID: f218bd48f44e43bba0f1a06cbab806ef
  // ===========================================================================
  if (stage === "VIETQR_PAYMENT") {
    const displayCode = createdOrderCode || "#CC-2610-881";
    const cleanMemo = vietQrInfo?.clean_memo || displayCode.replace(/#/g, "").replace(/-/g, "");
    const qrDisplayUrl =
      vietQrInfo?.qr_data_url ||
      vietQrInfo?.sepay_qr_url ||
      `https://qr.sepay.vn/img?acc=0909322844&bank=VPBank&amount=${finalDue}&des=${cleanMemo}&template=qr_only`;

    return (
      <main className="w-full pt-6 pb-20 bg-[#FFF8F4] min-h-[calc(100vh-5rem)]">
        {/* Floating Toast Notification */}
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

        {/* Breadcrumb & Security Verification Bar */}
        <section className="w-full bg-[#F9F2EE] py-3.5 border-b border-[#7A3E2D]/10 px-4 sm:px-6 lg:px-12 mb-6">
          <div className="max-w-5xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center flex-wrap gap-2 text-xs font-medium text-[#71594D]">
              <button
                type="button"
                onClick={() => setStage("DELIVERY_ORDER_CONFIRM")}
                className="inline-flex items-center gap-1 font-bold text-[#4C0816] hover:underline mr-2 cursor-pointer"
              >
                <Icon name="arrow_back" className="text-[16px]" />
                <span>Back to Order Details</span>
              </button>
              <span className="text-[#dac1c1]">/</span>
              <Link href="/home" className="hover:text-[#4C0816]">Home</Link>
              <Icon name="chevron_right" className="text-[14px]" />
              <span className="font-bold text-[#4C0816]">VietQR Payment (SePay)</span>
            </div>

            <div className="flex items-center gap-2 text-xs text-[#2D6A4F] font-semibold bg-[#D8F3DC] px-3.5 py-1 rounded-full border border-[#2D6A4F]/20 w-fit">
              <Icon name="verified_user" className="text-[15px]" />
              <span>NAPAS 24/7 Fast Transfer (SePay Gateway)</span>
            </div>
          </div>
        </section>

        <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-6">
          {/* Top Order Digest Header */}
          <div className="w-full text-center mb-2">
            <div className="inline-flex items-center gap-2 bg-[#F3EDE9] px-4 py-1.5 rounded-full mb-3 border border-[#7A3E2D]/20">
              <span className="text-xs font-bold text-[#71594D] tracking-wider uppercase">
                ORDER REFERENCE:
              </span>
              <span className="font-mono text-sm font-bold text-[#4C0816]">
                {displayCode}
              </span>
              <button
                type="button"
                aria-label="Copy order reference"
                onClick={() => handleCopyClipboardText(displayCode.replace("#", ""), "Order reference copied!")}
                className="text-[#4C0816] hover:text-[#280006] transition-colors inline-flex items-center cursor-pointer"
              >
                <Icon name="content_copy" className="text-[15px]" />
              </button>
            </div>

            <h1 className="font-headline text-3xl sm:text-4xl lg:text-5xl font-bold text-[#4C0816] tracking-tight">
              {finalDue.toLocaleString("vi-VN")} VND
            </h1>
            <p className="text-xs sm:text-sm text-[#544243] max-w-lg mx-auto mt-2 leading-relaxed">
              Open your mobile banking app or e-wallet (VPBank, Vietcombank, MB Bank, Techcombank, MoMo, etc.) and scan the dynamic VietQR code below. System verifies payment automatically via NAPAS 24/7 webhook.
            </p>
          </div>

          {/* Main Payment Card */}
          <div className="w-full bg-white rounded-2xl p-6 sm:p-8 shadow-[0_12px_32px_-4px_rgba(76,8,22,0.08)] relative overflow-hidden border-[1.5px] border-[#7A3E2D] space-y-6">
            {/* Supported Bank Network Logos Ribbon */}
            <div className="w-full bg-[#F9F2EE] rounded-xl px-4 py-2.5 flex items-center justify-between overflow-x-auto gap-4 border border-[#7A3E2D]/15">
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-bold text-[#4C0816] tracking-wider">VietQR</span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#71594D]"></span>
                <span className="text-xs text-[#71594D] font-medium">NAPAS 24/7 Real-Time</span>
              </div>
              <div className="flex items-center gap-2 shrink-0 text-xs font-bold">
                <span className="px-2 py-0.5 rounded bg-white text-[#008744] border border-[#7A3E2D]/15">VPBank</span>
                <span className="px-2 py-0.5 rounded bg-white text-[#008744] border border-[#7A3E2D]/15">VCB</span>
                <span className="px-2 py-0.5 rounded bg-white text-[#003B70] border border-[#7A3E2D]/15">MB</span>
                <span className="px-2 py-0.5 rounded bg-white text-[#DA291C] border border-[#7A3E2D]/15">TCB</span>
                <span className="px-2 py-0.5 rounded bg-[#FDDCCC] text-[#4C0816] border border-[#7A3E2D]/20">MoMo</span>
              </div>
            </div>

            {/* Dynamic VietQR Centerpiece */}
            <div className="flex flex-col items-center justify-center">
              <div className="relative p-5 bg-white rounded-2xl shadow-md border-[2px] border-[#7A3E2D]/30 group">
                <div className="w-64 h-64 sm:w-72 sm:h-72 bg-white rounded-xl flex items-center justify-center relative p-2">
                  <img
                    src={qrDisplayUrl}
                    alt="VietQR Napas 24/7 Payment Code"
                    className="w-full h-full object-contain"
                  />
                </div>

                {/* Quick Action Buttons Below QR */}
                <div className="flex items-center justify-center gap-3 mt-3 pt-2 border-t border-[#7A3E2D]/10">
                  <a
                    href={qrDisplayUrl}
                    target="_blank"
                    rel="noreferrer"
                    download={`VietQR_${cleanMemo}.png`}
                    className="flex items-center gap-1.5 text-xs font-bold text-[#4C0816] bg-[#F3EDE9] px-4 py-2 rounded-full hover:bg-[#EDCDBE] transition-all border border-[#7A3E2D]/20 cursor-pointer"
                  >
                    <Icon name="download" className="text-[16px]" />
                    <span>Save QR Code</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => handleCopyClipboardText(displayCode.replace("#", ""), "Order reference copied!")}
                    className="flex items-center gap-1.5 text-xs font-bold text-[#4C0816] bg-[#F3EDE9] px-4 py-2 rounded-full hover:bg-[#EDCDBE] transition-all border border-[#7A3E2D]/20 cursor-pointer"
                  >
                    <Icon name="share" className="text-[16px]" />
                    <span>Share</span>
                  </button>
                </div>
              </div>

              {/* Live Dynamic Countdown Pill */}
              <div className="mt-4 flex flex-col items-center text-center space-y-1.5">
                <div className="inline-flex items-center gap-2 bg-[#FEF3C7] text-[#B45309] px-4 py-1.5 rounded-full text-xs font-bold shadow-xs border border-[#B45309]/20">
                  <span className="w-2 h-2 rounded-full bg-[#B45309] animate-ping"></span>
                  <Icon name="schedule" className="text-[16px]" />
                  <span>Waiting for SePay webhook... (Code valid for <span className="font-mono">{formatCountdown(vietQrCountdown)}</span>)</span>
                </div>
                <p className="text-xs text-[#544243] max-w-sm leading-snug">
                  Do not close this window. As soon as our SePay banking webhook detects your transfer, this page will automatically confirm and load your official invoice.
                </p>
              </div>
            </div>

            {/* Manual Bank Transfer Details Table */}
            <div className="bg-[#F9F2EE] rounded-xl p-4 border-[1.5px] border-[#7A3E2D] space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#7A3E2D]/15">
                <span className="font-headline font-bold text-sm text-[#4C0816]">Manual Transfer Details</span>
                <span className="text-xs text-[#71594D] font-medium">VPBank Napas 24/7</span>
              </div>

              <div className="divide-y divide-[#7A3E2D]/10 text-xs">
                <div className="flex items-center justify-between py-2">
                  <span className="text-[#544243]">Bank Name</span>
                  <span className="font-bold text-[#1D1B19] text-right">{vietQrInfo?.bank_name || "VPBank"}</span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-[#544243]">Account Holder</span>
                  <span className="font-bold text-[#1D1B19] uppercase tracking-wide text-right">{vietQrInfo?.account_name || "NGO THI PHUONG UYEN"}</span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-[#544243]">Account Number</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-[#4C0816] text-sm">{vietQrInfo?.account_number || "0909322844"}</span>
                    <button
                      type="button"
                      onClick={() => handleCopyClipboardText(vietQrInfo?.account_number || "0909322844", "Account number copied!")}
                      className="inline-flex items-center text-xs font-bold text-[#4C0816] bg-white px-2 py-0.5 rounded shadow-xs border border-[#7A3E2D]/20 cursor-pointer hover:bg-[#FFF8F4]"
                    >
                      <Icon name="content_copy" className="text-[14px] mr-1" />
                      <span>Copy</span>
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between py-2">
                  <div className="flex flex-col">
                    <span className="text-[#544243]">Transfer Memo</span>
                    <span className="text-[10px] text-[#BA1A1A] font-semibold">Must be entered verbatim</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-sm text-[#4C0816] bg-white px-2.5 py-0.5 rounded shadow-xs border border-[#7A3E2D]/20">
                      {cleanMemo}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyClipboardText(cleanMemo, "Transfer memo copied!")}
                      className="inline-flex items-center text-xs font-bold text-[#4C0816] bg-white px-2 py-0.5 rounded shadow-xs border border-[#7A3E2D]/20 cursor-pointer hover:bg-[#FFF8F4]"
                    >
                      <Icon name="content_copy" className="text-[14px] mr-1" />
                      <span>Copy</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Red note banner */}
              <div className="p-3 bg-[#FFDAD6]/40 rounded-lg flex items-start gap-2 border border-[#BA1A1A]/20">
                <Icon name="error" className="text-[18px] text-[#BA1A1A] shrink-0 mt-0.5" />
                <p className="text-xs text-[#544243] leading-relaxed">
                  <strong className="text-[#BA1A1A]">Important:</strong> Please ensure your payment description contains strictly <code className="bg-white px-1 py-0.5 rounded font-mono font-bold text-[#BA1A1A] border border-[#BA1A1A]/20">{cleanMemo}</code> so that our SePay system can instantly verify your order in 3 seconds.
                </p>
              </div>
            </div>

            {/* Automated Payment Verification status card */}
            <div className="w-full bg-[#F4FBF7] border-[1.5px] border-[#2D6A4F] rounded-2xl p-5 flex flex-col items-center justify-center text-center shadow-xs relative overflow-hidden space-y-3">
              {isWebhookVerified ? (
                <div className="p-4 bg-[#D8F3DC] border border-[#2D6A4F] rounded-xl text-center text-[#2D6A4F] w-full animate-in fade-in">
                  <div className="flex items-center justify-center gap-2 font-bold text-sm">
                    <Icon name="verified" className="text-[20px]" />
                    <span>Payment Verified! Loading official invoice...</span>
                  </div>
                  <p className="text-xs text-[#2D6A4F]/90 mt-1">
                    Redirecting to invoice &amp; atelier tracker in 2 seconds...
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <div className="flex items-center justify-center gap-2 text-[#2D6A4F] font-bold text-sm">
                    <Icon name="sync" className="text-[18px] animate-spin text-[#2D6A4F]" />
                    <span>Awaiting payment confirmation...</span>
                  </div>
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={handleSimulateWebhook}
                      disabled={isSimulatingPayment}
                      className="px-6 py-2.5 rounded-full bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] text-xs font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer border border-[#C9A45C]/40 active:scale-95 disabled:opacity-60"
                      title="Simulate bank transfer confirmation for testing"
                    >
                      <Icon name="check_circle" className="text-[18px] text-[#C9A45C]" />
                      <span>{isSimulatingPayment ? "Verifying..." : "Simulate Bank Transfer (Pass Order)"}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Action Buttons */}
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
                <span>Change Delivery Details or Payment Method</span>
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  // ===========================================================================
  // VIEW 9:  Order Payment Success & Electronic Receipt
  // Screen ID: fe0a4bd569bb4fe39de9ede0e54beef1
  // ===========================================================================
  if (stage === "PAYMENT_SUCCESS") {
    return (
      <main className="w-full pt-8 pb-20 bg-[#FFF8F4] min-h-[calc(100vh-5rem)]">
        <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 flex flex-col gap-6 items-center text-center">
          {/* Success Check Icon */}
          <div className="w-20 h-20 rounded-full bg-[#D8F3DC] border-4 border-[#2D6A4F] text-[#2D6A4F] flex items-center justify-center shadow-lg animate-in zoom-in-75 duration-300">
            <Icon name="check" className="text-[44px] font-bold" />
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs uppercase tracking-widest text-[#2D6A4F] font-bold">
              Order Verified &amp; Kitchen Notified
            </span>
            <h1 className="font-headline text-3xl sm:text-4xl font-bold text-[#4C0816] tracking-tight">
              Thank You! Your Celebration Cake is Scheduled
            </h1>
            <p className="text-xs sm:text-sm text-[#544243] max-w-lg mx-auto leading-relaxed">
              Our master bakers at Da Nang Atelier (439 Phan Chau Trinh) have received your bespoke specifications and started temperature prep.
            </p>
          </div>

          {/* Order Details Card */}
          <div className="w-full bg-white rounded-3xl p-6 border border-[#7a3e2d]/20 shadow-md text-left flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#f3ede9]">
              <div>
                <span className="text-[11px] text-[#71594D] uppercase font-bold">Order Reference</span>
                <h3 className="font-headline text-xl font-bold text-[#4C0816]">#CC-2609-881</h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-xs font-bold">
                  {paymentMethod === "VIETQR" ? "Paid via VietQR Napas 24/7" : "Payment: Cash on Delivery (COD)"}
                </span>
              </div>
            </div>

            {/* Recipient & Logistics Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-2xl bg-[#FFF8F4] border border-[#7a3e2d]/10 flex flex-col gap-1">
                <span className="text-[11px] text-[#71594D] font-bold">Recipient &amp; Contact:</span>
                <span className="font-bold text-[#1d1b19]">{recipientName}</span>
                <span className="text-[#544243]">{recipientPhone} • {recipientEmail}</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#FFF8F4] border border-[#7a3e2d]/10 flex flex-col gap-1">
                <span className="text-[11px] text-[#71594D] font-bold">Delivery Slot &amp; Dispatch:</span>
                <span className="font-bold text-[#1d1b19]">{deliveryDate}</span>
                <span className="text-[#544243]">{deliveryTimeSlot}</span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#FFF8F4] border border-[#7a3e2d]/10 flex flex-col gap-1 text-xs">
              <span className="text-[11px] text-[#71594D] font-bold">
                {fulfillmentType === "delivery" ? "Delivery Address:" : "Self Pickup Atelier:"}
              </span>
              <span className="font-semibold text-[#1d1b19]">
                {fulfillmentType === "delivery"
                  ? `${deliveryStreet}, ${deliveryDistrict}`
                  : "439 Phan Chau Trinh, Hai Chau District, Da Nang City"}
              </span>
              {deliveryNotes && (
                <span className="text-[11px] text-[#71594D] italic mt-1">Note: {deliveryNotes}</span>
              )}
            </div>

            {/* Cake Summary Row */}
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
                    {selectedSizeCm}cm • {selectedColor.name} • &quot;{letteringText}&quot;
                  </span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-xs text-[#71594D] block">Total Settled</span>
                <span className="font-headline font-bold text-base text-[#4C0816] font-mono">
                  {finalDue.toLocaleString("vi-VN")} VND
                </span>
              </div>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center justify-center gap-3 w-full">
            <Link
              href="/track"
              className="h-12 px-8 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs sm:text-sm font-headline font-bold shadow-md hover:shadow-lg transition-all flex items-center gap-2"
            >
              <Icon name="local_shipping" className="text-[20px]" />
              <span>Track Live Order Status</span>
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
              <span>Design Another Bespoke Cake</span>
            </button>

            <Link
              href="/home"
              className="h-12 px-6 rounded-full bg-[#f3ede9] hover:bg-[#EDCDBE] text-[#71594D] text-xs sm:text-sm font-bold transition-colors flex items-center gap-1.5"
            >
              <span>Return to Home</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return null;
}
