import {
  MenuCakeItem,
  MainCategoryType,
  DynamicCategoryOption,
  CakeSizeOption,
} from "./types";

export const MAIN_CATEGORIES: DynamicCategoryOption[] = [
  { label: "View All", value: "All", icon: "grid_view" },
  { label: "Birthday Cakes", value: "Birthday Cakes", icon: "cake" },
  { label: "Wedding Cakes", value: "Wedding Cakes", icon: "celebration" },
  { label: "Anniversary Cakes", value: "Anniversary Cakes", icon: "favorite" },
  { label: "Artisan Snacks & Treats", value: "Snacks", icon: "cookie" },
];

export type CanonicalCakeCategory =
  | "Birthday Cakes"
  | "Wedding Cakes"
  | "Anniversary Cakes"
  | "Snacks";

/**
 * Maps a backend database category name (and optional ready-to-eat flag)
 * to one of the 4 canonical storefront & POS menu categories.
 */
export function mapDbCategoryToMainCategory(
  categoryName?: string | null,
  isRte?: boolean
): CanonicalCakeCategory {
  const raw = (categoryName || "").toLowerCase();
  if (
    isRte ||
    raw.includes("snack") ||
    raw.includes("petite") ||
    raw.includes("bento")
  ) {
    return "Snacks";
  }
  if (raw.includes("wed") || raw.includes("multitier")) {
    return "Wedding Cakes";
  }
  if (raw.includes("annivers")) {
    return "Anniversary Cakes";
  }
  return "Birthday Cakes";
}

export const SIZE_OPTIONS: CakeSizeOption[] = [
  "16cm / 4–6 pax",
  "20cm / 8–10 pax",
  "24cm / 12–15 pax",
  "2 Tiers Special",
  "3 Tiers Grand",
];

export const MENU_CAKES: MenuCakeItem[] = [
  // --- 1. BIRTHDAY CAKES ---
  // Sub 1: Fresh Milk Cream Cake
  {
    id: "BC-001",
    name: "Classic Strawberry Fresh Milk Cream Cake",
    price: 110000,
    priceFormatted: "From 110,000 VND",
    size: "Size 16cm (4–6 servings)",
    desc: "Light vanilla chiffon layered with pure fresh dairy milk cream and fresh Da Lat strawberries.",
    mainCategory: "Birthday Cakes",
    subCategory: "Fresh Milk Cream Cake",
    sizes: ["16cm / 4–6 pax", "20cm / 8–10 pax"],
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuDbLU9CAKZjDFxMnIb4D9eQlsMvj_HO3dowJS1aoKGx88K1aCbZxr4FzcE55JOvpFzecfH9j5FsDdLcpIucx5CK-6LqVKitFR-FSP4Ad5n4vbPDFaAPzG90SwDeG3IWWaZ7ukorOT7Ecm9emOlDV7G5KuZCsOG7ttnQtR3MYgCMJ7oHPf5zyy_stuwpMdAO0hKxfUe4vdtraiw3RXihb7i1_--h5G26KYsmFdIpflPDgm5vjsOsLuM",
    alt: "Classic Strawberry Fresh Milk Cream Cake with vanilla chiffon and fresh cream",
    isBestseller: true,
  },
  {
    id: "BC-002",
    name: "Pure Vanilla Bean Fresh Cream Cake",
    price: 95000,
    priceFormatted: "From 95,000 VND",
    size: "Size 16cm (4–6 servings)",
    desc: "Airy sponge cake frosted with 100% fresh dairy milk cream infused with Madagascar vanilla bean.",
    mainCategory: "Birthday Cakes",
    subCategory: "Fresh Milk Cream Cake",
    sizes: ["16cm / 4–6 pax", "20cm / 8–10 pax"],
    img: "/images/cakes/vanilla_bean_fresh_cream.jpg",
    alt: "Pure Vanilla Bean Fresh Cream Cake with delicate cream piping",
  },

  // Sub 2: Salted Egg Sponge Cake
  {
    id: "BC-003",
    name: "Artisan Salted Egg Pork Floss Sponge Cake",
    price: 120000,
    priceFormatted: "From 120,000 VND",
    size: "Size 18cm (6–8 servings)",
    desc: "Soft sponge cake covered in signature salted egg yolk glaze, savory shredded pork floss, and creamy cheese.",
    mainCategory: "Birthday Cakes",
    subCategory: "Salted Egg Sponge Cake",
    sizes: ["16cm / 4–6 pax", "20cm / 8–10 pax"],
    img: "https://images.unsplash.com/photo-1586985289688-ca3cf47d3e6e?w=1000&auto=format&fit=crop&q=80",
    alt: "Artisan Salted Egg Pork Floss Sponge Cake with savory cheese lava",
    isBestseller: true,
  },
  {
    id: "BC-004",
    name: "Double Cheese Lava Salted Egg Sponge",
    price: 125000,
    priceFormatted: "From 125,000 VND",
    size: "Size 20cm (8–10 servings)",
    desc: "Warm melted cream cheese lava with baked cured egg yolks and artisanal pork floss garnish.",
    mainCategory: "Birthday Cakes",
    subCategory: "Salted Egg Sponge Cake",
    sizes: ["20cm / 8–10 pax", "24cm / 12–15 pax"],
    img: "https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?w=1000&auto=format&fit=crop&q=80",
    alt: "Double Cheese Lava Salted Egg Sponge Cake",
  },

  // Sub 3: Mousse Cake
  {
    id: "BC-005",
    name: "Kyoto Uji Matcha Chiffon Mousse Cake",
    price: 115000,
    priceFormatted: "From 115,000 VND",
    size: "Size 16cm (4–6 servings)",
    desc: "Velvety Japanese Uji matcha mousse layered with light sponge and white chocolate flakes.",
    mainCategory: "Birthday Cakes",
    subCategory: "Mousse Cake",
    sizes: ["16cm / 4–6 pax", "20cm / 8–10 pax"],
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuBZW3BNzInzfakrxGG55s3FcNjelZT5FD1bCQJDdwwSXcj4ypmGXCKVgS8cCv1ynZ0FBhgQY3eWjP9XUOE3NiuLx4kiKDNbzyYc0fxYaqVhFfS3iK-GoZFESdLkaL6eGIQCnLNdOCYQEakByiZwyeoBctoRuwYAB3t4VU1fjYH_1MQCt4q3cQkyEBru_n9FI_Kd4NfXIbi0sdtkvUrmCk6rsD81enFS99IHIDv285nLnEmzDvDhbFY",
    alt: "Kyoto Uji Matcha Chiffon Mousse Cake dusted with jade green tea powder",
    isNew: true,
  },
  {
    id: "BC-006",
    name: "Triple Belgian Dark Chocolate Mousse",
    price: 130000,
    priceFormatted: "From 130,000 VND",
    size: "Size 20cm (8–10 servings)",
    desc: "Three layers of silky 70% dark Belgian chocolate mousse, milk chocolate cream, and cocoa glaze.",
    mainCategory: "Birthday Cakes",
    subCategory: "Mousse Cake",
    sizes: ["20cm / 8–10 pax", "24cm / 12–15 pax"],
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuAlgxO__GLXufytajR3JhiwcW3_4sfBTB4LbNjdIsVatu0RMDUSNcYU3x5omdDHJnVVpNfX1117Lbl5T82bHQmCYQ-Kd3W_SQR13uGatl7rxDjRqEfQHGnfLdxxF0rBxP1dzjjaBGNHO2GGQEXuMfU892jQ32zT5L5lPHBLh-qLrDgpR5ZNHjn3muguoD1BLwry7CbjsEglhwhQdK1XPRPc7D8gQB3rri8-s4XzP7X-sn_A3bGTJso",
    alt: "Triple Belgian Dark Chocolate Mousse with glossy mirror glaze",
    isBestseller: true,
  },

  // Sub 4: Kids Birthday Cake
  {
    id: "BC-014",
    name: "Royal Princess Crown Pastel Cake",
    price: 140000,
    priceFormatted: "From 140,000 VND",
    size: "Size 18cm (6–8 servings)",
    desc: "Dreamy pastel pink tiers adorned with edible sugar pearls and a golden princess crown topper.",
    mainCategory: "Birthday Cakes",
    subCategory: "Kids Birthday Cake",
    sizes: ["16cm / 4–6 pax", "20cm / 8–10 pax"],
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuDenazyBzPQ_o2XaQRmc5MC0Numqr-Xztae_BqR_by1HiuVhn38g6WJQyzTu73KkvXUNcJICTcNCEivfZ70NnnkN0qDHKU1Rgs7D-lYQP8hQ5KU90yqyIl2jrjxHabJESMC7xW12JE1_xBfwswWdZsYEHddSy6UWCY-PmhRehzxpPqjINpPLTvV-qTaosr6-HZcBXU8LxXWxSEVaPN9bxxs0hwOhxJKUTZ7mAYA_skdp6fr4PG3mzk",
    alt: "Royal Princess Crown Pastel Cake with edible gold pearls",
    isBestseller: true,
  },
  {
    id: "BC-015",
    name: "Teddy Bear Cloud Fantasy Birthday Cake",
    price: 135000,
    priceFormatted: "From 135,000 VND",
    size: "Size 16cm (4–6 servings)",
    desc: "Charming handcrafted sugar teddy bear resting on marshmallow clouds with colorful pastel balloon piping.",
    mainCategory: "Birthday Cakes",
    subCategory: "Kids Birthday Cake",
    sizes: ["16cm / 4–6 pax", "20cm / 8–10 pax"],
    img: "https://images.unsplash.com/photo-1621303837174-89787a7d4729?w=1000&auto=format&fit=crop&q=80",
    alt: "Teddy Bear Cloud Fantasy Birthday Cake with pastel balloons",
    isNew: true,
  },

  // --- 2. WEDDING CAKES ---
  {
    id: "WC-001",
    name: "Bridal Ivory Silk 1-Tier Wedding Cake",
    price: 150000,
    priceFormatted: "From 150,000 VND",
    size: "Size 20cm (8–10 servings)",
    desc: "Minimalist bridal single tier adorned with pearl piping, champagne luster dust, and delicate baby breath blooms.",
    mainCategory: "Wedding Cakes",
    sizes: ["20cm / 8–10 pax"],
    img: "https://images.unsplash.com/photo-1542826438-bd32f43d626f?w=1000&auto=format&fit=crop&q=80",
    alt: "Bridal Ivory Silk 1-Tier Wedding Cake with delicate sugar pearls",
  },
  {
    id: "WC-003",
    name: "Royal Princess 2-Tier Banquet Cake",
    price: 180000,
    priceFormatted: "From 180,000 VND",
    size: "2 Tiers (16cm + 22cm)",
    desc: "Majestic two-tier banquet centerpiece with dusty rose velvet buttercream and delicate sugar lace.",
    mainCategory: "Wedding Cakes",
    sizes: ["2 Tiers Special"],
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuDenazyBzPQ_o2XaQRmc5MC0Numqr-Xztae_BqR_by1HiuVhn38g6WJQyzTu73KkvXUNcJICTcNCEivfZ70NnnkN0qDHKU1Rgs7D-lYQP8hQ5KU90yqyIl2jrjxHabJESMC7xW12JE1_xBfwswWdZsYEHddSy6UWCY-PmhRehzxpPqjINpPLTvV-qTaosr6-HZcBXU8LxXWxSEVaPN9bxxs0hwOhxJKUTZ7mAYA_skdp6fr4PG3mzk",
    alt: "Royal Princess 2-Tier Banquet Cake with gold crown centerpiece",
    isBestseller: true,
  },
  {
    id: "WC-004",
    name: "Ivory White Pearl 2-Tier Wedding Cake",
    price: 195000,
    priceFormatted: "From 195,000 VND",
    size: "2 Tiers (18cm + 24cm)",
    desc: "Timeless ivory tiers adorned with edible pearls, fresh white roses, and shimmering champagne dust.",
    mainCategory: "Wedding Cakes",
    sizes: ["2 Tiers Special"],
    img: "https://images.unsplash.com/photo-1535254973040-607b474cb50d?w=1000&auto=format&fit=crop&q=80",
    alt: "Ivory White Pearl 2-Tier Wedding Cake with fresh white roses",
  },
  {
    id: "WC-005",
    name: "Grand Imperial 3-Tier Golden Wedding Cake",
    price: 220000,
    priceFormatted: "From 220,000 VND",
    size: "3 Tiers (16cm + 22cm + 28cm)",
    desc: "A breathtaking grand wedding masterpiece featuring cascading 24K edible gold leaves and hand-sculpted sugar peonies.",
    mainCategory: "Wedding Cakes",
    sizes: ["3 Tiers Grand"],
    img: "https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?w=1000&auto=format&fit=crop&q=80",
    alt: "Grand Imperial 3-Tier Golden Wedding Cake with edible gold leaves",
    isNew: true,
  },

  // --- 3. ANNIVERSARY CAKES ---
  {
    id: "AC-001",
    name: "Korean Vintage Pastel Rose Anniversary Cake",
    price: 120000,
    priceFormatted: "From 120,000 VND",
    size: "Size 16cm (4–6 servings)",
    desc: "Intimate celebration anniversary cake with delicate vintage piped buttercream floral garlands and romantic pastel roses.",
    mainCategory: "Anniversary Cakes",
    sizes: ["16cm / 4–6 pax", "20cm / 8–10 pax"],
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuDPduitiZjlAeRmFjXdL0qJ_9PoNR1lHGp38fwgJtrnMAHQvsTJ75wfBc23xssxTufPTHEbX6fmvua2yt_6fFgXsMYWPa5-n3X-WkIrRmvaPRBdTD8hUgH0gDOkvbFJyN5kTExTN3uEz_2m2CvMthQKtzhqSFhRztuOM8WLLXZCWt01wioKwG2RwJGQqYvS80SlL80O8PSD75bZqgAiEgZbTpoK50V8l3mftp0Xx4yu-e4cMTYPIDM",
    alt: "Korean Vintage Pastel Rose Anniversary Cake with ruffled borders",
    isBestseller: true,
  },
  {
    id: "AC-002",
    name: "Botanical Floral Garden Anniversary Cake",
    price: 125000,
    priceFormatted: "From 125,000 VND",
    size: "Size 18cm (6–8 servings)",
    desc: "Pressed edible organic pansies and lavender flowers on smooth ivory Swiss meringue buttercream, perfect for vows & milestones.",
    mainCategory: "Anniversary Cakes",
    sizes: ["16cm / 4–6 pax", "20cm / 8–10 pax"],
    img: "https://images.unsplash.com/photo-1542826438-bd32f43d626f?w=1000&auto=format&fit=crop&q=80",
    alt: "Botanical Floral Garden Anniversary Cake with pressed organic flowers",
  },
  {
    id: "AC-003",
    name: "Raspberry Heart Velvet Anniversary Cake",
    price: 135000,
    priceFormatted: "From 135,000 VND",
    size: "Size 18cm (6–8 servings)",
    desc: "Romantic heart-shaped velvet cake layered with French raspberry compote, white chocolate mousse, and edible rose petals.",
    mainCategory: "Anniversary Cakes",
    sizes: ["16cm / 4–6 pax", "20cm / 8–10 pax"],
    img: "https://images.unsplash.com/photo-1518047601542-79f18c655718?w=1000&auto=format&fit=crop&q=80",
    alt: "Romantic heart-shaped velvet anniversary cake with fresh berries and edible petals",
    isBestseller: true,
  },


  // --- 4. ARTISAN SNACKS & CHILLED SHOWCASE TREATS (READY TO EAT) ---
  {
    id: "SB-004",
    name: "Italian Espresso Cocoa Tiramisu Cake",
    price: 130000,
    priceFormatted: "From 130,000 VND",
    size: "Size 20cm (8–10 servings)",
    desc: "Authentic Italian recipe with Savoiardi ladyfingers soaked in robust espresso, layered with mascarpone.",
    mainCategory: "Snacks",
    subCategory: "Artisan Showcase Delicacies",
    sizes: ["16cm / 4–6 pax", "20cm / 8–10 pax"],
    img: "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=1000&auto=format&fit=crop&q=80",
    alt: "Italian Espresso Cocoa Tiramisu Cake dusted with bitter cocoa",
    isBestseller: true,
    fulfillmentType: "READY_TO_EAT",
    dailyStock: 13,
  },
  {
    id: "SB-005",
    name: "San Sebastian Basque Burnt Cheesecake",
    price: 125000,
    priceFormatted: "From 125,000 VND",
    size: "Size 18cm (6–8 servings)",
    desc: "Caramelized deeply burnt exterior concealing an ultra-creamy, custard-like molten cheese center.",
    mainCategory: "Snacks",
    subCategory: "Artisan Showcase Delicacies",
    sizes: ["16cm / 4–6 pax", "20cm / 8–10 pax"],
    img: "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=1000&auto=format&fit=crop&q=80",
    alt: "San Sebastian Basque Burnt Cheesecake with golden caramelized crust",
    isBestseller: true,
    fulfillmentType: "READY_TO_EAT",
    dailyStock: 8,
  },
  {
    id: "SB-006",
    name: "New York Baked Raspberry Cheesecake",
    price: 135000,
    priceFormatted: "From 135,000 VND",
    size: "Size 20cm (8–10 servings)",
    desc: "Dense, rich New York baked cream cheese over a buttery graham crust, topped with fresh raspberry glaze.",
    mainCategory: "Snacks",
    subCategory: "Artisan Showcase Delicacies",
    sizes: ["20cm / 8–10 pax"],
    img: "https://images.unsplash.com/photo-1524351199678-941a58a3df50?w=1000&auto=format&fit=crop&q=80",
    alt: "New York Baked Raspberry Cheesecake with berry coulis",
    fulfillmentType: "READY_TO_EAT",
    dailyStock: 6,
  },
  {
    id: "SB-007",
    name: "Wild Berry Coulis Panna Cotta Cake",
    price: 105000,
    priceFormatted: "From 105,000 VND",
    size: "Size 16cm (4–6 servings)",
    desc: "Silky smooth Italian cooked cream infused with vanilla bean and topped with shimmering wild berry coulis.",
    mainCategory: "Snacks",
    subCategory: "Artisan Showcase Delicacies",
    sizes: ["16cm / 4–6 pax", "20cm / 8–10 pax"],
    img: "https://images.unsplash.com/photo-1488477181946-6428a0291777?w=1000&auto=format&fit=crop&q=80",
    alt: "Wild Berry Coulis Panna Cotta Cake with shimmering ruby glaze",
    isNew: true,
    fulfillmentType: "READY_TO_EAT",
    dailyStock: 10,
  },
  {
    id: "SB-008",
    name: "Tropical Mango Passionfruit Panna Cotta Cake",
    price: 115000,
    priceFormatted: "From 115,000 VND",
    size: "Size 16cm (4–6 servings)",
    desc: "Velvety panna cotta crowned with sweet tropical mango purée and fragrant highland passionfruit seeds.",
    mainCategory: "Snacks",
    subCategory: "Artisan Showcase Delicacies",
    sizes: ["16cm / 4–6 pax"],
    img: "https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=1000&auto=format&fit=crop&q=80",
    alt: "Tropical Mango Passionfruit Panna Cotta Cake",
    fulfillmentType: "READY_TO_EAT",
    dailyStock: 10,
  },
  {
    id: "SB-001",
    name: "French Butter Macaron Gift Box (12 Pcs)",
    price: 75000,
    priceFormatted: "75,000 VND",
    size: "Box of 12",
    desc: "Delicate Parisian macarons filled with dark ganache, pistachio cream, salted caramel, and raspberry coulis.",
    mainCategory: "Snacks",
    subCategory: "Petite Pastries",
    sizes: ["16cm / 4–6 pax"],
    img: "/images/cakes/french_butter_macaron.jpg",
    alt: "French Butter Macaron Gift Box in assorted vibrant colors",
    isBestseller: true,
    fulfillmentType: "READY_TO_EAT",
    dailyStock: 15,
  },
  {
    id: "SB-002",
    name: "Parisian Almond Financiers Box (8 Pcs)",
    price: 65000,
    priceFormatted: "65,000 VND",
    size: "Box of 8",
    desc: "Traditional French golden almond tea cakes baked with browned Normandy butter and toasted almond flakes.",
    mainCategory: "Snacks",
    subCategory: "Petite Pastries",
    sizes: ["16cm / 4–6 pax"],
    img: "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=1000&auto=format&fit=crop&q=80",
    alt: "Parisian Almond Financiers freshly baked in atelier",
    isNew: true,
    fulfillmentType: "READY_TO_EAT",
    dailyStock: 12,
  },
  {
    id: "SB-003",
    name: "Artisan Chocolate Sable Cookies Jar",
    price: 55000,
    priceFormatted: "55,000 VND",
    size: "Glass Jar 250g",
    desc: "Crumbly French butter sables with Valrhona dark chocolate chunks and a pinch of fleur de sel.",
    mainCategory: "Snacks",
    subCategory: "Petite Pastries",
    sizes: ["16cm / 4–6 pax"],
    img: "https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=1000&auto=format&fit=crop&q=80",
    alt: "Artisan Chocolate Sable Cookies in glass jar",
    fulfillmentType: "READY_TO_EAT",
    dailyStock: 20,
  },
];
