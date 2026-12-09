import { HeroSlideData, OccasionItem, SignatureProductItem, WorkflowStepItem, TrustPillarItem } from "./types";

export const HERO_SLIDES: HeroSlideData[] = [
  {
    id: 0,
    name: "Strawberry Rose Cream Cake",
    bg: "#8B1528", // Deep Raspberry Rose / Velvet Burgundy
    mode: "dark",
    price: "From 250,000 VND",
    eyebrow: "ARTISANAL CONFECTIONERY STUDIO • DA NANG",
    heading: "FRESH BIRTHDAY CAKES BAKED DAILY",
    subheading:
      "Design your dream celebration cake with smart 2D studio tools, or order delicious handcrafted cakes baked fresh every morning.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuBlMLMCBiFgq5_KIOrTft_iHg2D7nqLSw4_qWX4Cg4MROtvZgyB7-mgZTrtTxMcoBrM34WhXuCuIVfIurWdc6MXRjI_iMGo-JBJRsBBwdxeKMMmlmUvuNFUT0zpPrMchDBNjHujrV5O_rDHn5dS4mm19jKGwlaPSbhwFwd7RuMJZaAJyte9pW5pGKqkBYXPSE2kAtQ6ZRV_Okd1x52syWcnpPNfBCGzoJt3j7Djz8ndLYzUm-9Xr_U",
    alt: "Magnificent unboxed artisanal strawberry rose cream cake on a white pedestal, surrounded by fresh glistening Da Lat strawberries, glossy blush glaze, and organic rose petal garnishes.",
  },
  {
    id: 1,
    name: "Belgian Chocolate Ganache Fudge Cake",
    bg: "#8B3D14", // Cinnamon Chocolate Brown
    mode: "dark",
    price: "From 320,000 VND",
    eyebrow: "BELGIAN COCOA ATELIER • DA NANG",
    heading: "FRESH BIRTHDAY CAKES BAKED DAILY",
    subheading:
      "Design your dream celebration cake with smart 2D studio tools, or order delicious handcrafted cakes baked fresh every morning.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuDB1QzF4haVFSdk4LvfYns7dgdobXUTn5dcNBOkGHiipnNpQwVoqrbdsCL2E95nzTq1DomU_hUosnUKBE-xNguijjIZkyPEBl7TQjYgrTpjw7O0fymsqQd5jirGy5VBdV8Op2YhR849OOqbr-tKzVxgyvXzYD57XOGjRmXArt1LXFbQ5jtNmc5MxKwQChRpBtJ5UyDD4gEuvLnalYEBt11Gz8G2mXR-Jpf7JhDuh_Yas862fTWFhT0",
    alt: "Luxurious dark Belgian chocolate ganache drip cake with rich cocoa layers, glossy molten chocolate swirls, artisan chocolate curls and flaked Maldon sea salt crystals on a slate serving platter.",
  },
  {
    id: 2,
    name: "Korean Vintage Pastel Floral Cake",
    bg: "#F5EBE1", // Soft Warm Vanilla Buttercream Cream
    mode: "light",
    price: "From 250,000 VND",
    eyebrow: "KOREAN VINTAGE STUDIO • DA NANG",
    heading: "FRESH BIRTHDAY CAKES BAKED DAILY",
    subheading:
      "Design your dream celebration cake with smart 2D studio tools, or order delicious handcrafted cakes baked fresh every morning.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuC44kbgbZNvki-sSrU9K4nuLwWNA-XMMzk5usno6qahJeKaegiJYXatfWWj2u3etEm7xNkibcmrJ3s861hQGZhZT4jMecy-QjyJfb8rvahXOIAs3WFzzoUGECLLScm_b3fIClwfRXmvAURssUUj6tGNuk_4aKvx1hCNcHutMHFLj8iGaxmUne6a8yRzyLaVIWip_Ofziuve05tXTInPJCOmEJCm2Fhf81LI9qfz_hFpGMzcxzkA6Yk",
    alt: "Delicate Korean aesthetic vintage buttercream white cake with intricately piped pastel blossom wreaths, soft blush details, and elegant cursive calligraphy on smooth ivory icing.",
  },
];

export const OCCASIONS: OccasionItem[] = [
  {
    title: "Birthday Celebration Cakes",
    desc: "Playful toppers, candle sets & cheerful celebration palettes.",
    img: "/images/cakes/bday_soft_pink_pearl.jpg",
    alt: "Soft Pink Pearl Lettering Birthday Cake from our live menu",
    href: "/menu?category=birthday",
  },
  {
    title: "Wedding Banquet Cakes",
    desc: "Grand multi-tier architectures, edible gold & bridal floral lace.",
    img: "/images/cakes/wedding_white_gold_twotier.jpg",
    alt: "White Gold 2-Tier Celebration Wedding Cake from our live menu",
    href: "/menu?category=wedding",
  },
  {
    title: "Anniversary Celebration Cakes",
    desc: "Vintage piped buttercream roses, pearl drops & silk ribbon bows.",
    img: "/images/cakes/anniv_blush_first_anniversary.jpg",
    alt: "Blush First Anniversary Cake from our live menu",
    href: "/menu?category=anniversary",
  },
  {
    title: "Artisan Snacks & Confections",
    desc: "French butter macarons, Valrhona chocolate sable cookies & almond financiers.",
    img: "/images/cakes/french_butter_macaron.jpg",
    alt: "French Butter Macaron Gift Box from our live menu",
    href: "/menu?category=snacks",
  },
  {
    title: "Custom 2D AI Studio",
    desc: "Design your personalized dream celebration cake with smart 2D AI generation tools.",
    img: "/images/cakes/bento_lavender_daisy.jpg",
    alt: "Lavender Daisy handcrafted custom cake design preview",
    href: "/studio",
  },
];

export const WORKFLOW_STEPS: WorkflowStepItem[] = [
  {
    step: "01",
    icon: "mic",
    title: "Speak or Type Your Dream Cake",
    desc: "Tell us your celebration theme using natural Vietnamese voice or text. Our smart AI extracts flavors, size, tiers, and custom messages instantly.",
    badgeIcon: "record_voice_over",
    badgeText: "Supports Vietnamese natural voice prompts",
  },
  {
    step: "02",
    icon: "brush",
    title: "Choose from 3 2D Cake Concepts",
    desc: "Review 3 clean visual 2D sketches crafted specifically for your occasion. Every draft includes instant, 100% transparent pricing.",
    badgeIcon: "receipt_long",
    badgeText: "Real-time price calculation ledger",
  },
  {
    step: "03",
    icon: "palette",
    title: "Decorate on Canvas & Freshly Baked",
    desc: "Drag and drop real in-stock candles, decorative toppers, and custom lettering in our 2D Canvas. Approved by master bakers and delivered fresh in Da Nang.",
    badgeIcon: "local_shipping",
    badgeText: "Freshly baked morning of delivery",
  },
];

export const SIGNATURE_PRODUCTS: SignatureProductItem[] = [
  {
    id: "8578ad4c-f2c1-4e96-9365-027dd973a276",
    name: "Soft Pink Pearl Lettering Cake",
    size: "Size 16cm (4–6 servings)",
    price: "From 110,000 VND",
    badge: "Chef Pick",
    badgeBg: "bg-[#FFF8F4]/90 text-[#280006]",
    img: "/images/cakes/bday_soft_pink_pearl.jpg",
    alt: "Soft Pink Pearl Lettering Cake",
  },
  {
    id: "c84ff4b3-47b4-4104-bc74-4f9f4606935a",
    name: "Blush First Anniversary Cake",
    size: "Size 16cm (4–6 servings)",
    price: "From 120,000 VND",
    badge: "Popular",
    badgeBg: "bg-[#fddccc] text-[#785f53]",
    img: "/images/cakes/anniv_blush_first_anniversary.jpg",
    alt: "Blush First Anniversary Cake",
  },
  {
    id: "5833a4c5-e9b4-478d-b449-71e3bef17f9d",
    name: "Pure Vanilla Bean Fresh Cream Cake",
    size: "Size 16cm (4–6 servings)",
    price: "From 95,000 VND",
    badge: null,
    badgeBg: "",
    img: "/images/cakes/vanilla_bean_fresh_cream.jpg",
    alt: "Pure Vanilla Bean Fresh Cream Cake",
  },
  {
    id: "0955d2db-d3a4-4678-8fc0-e080a9e4d8a9",
    name: "White Gold 2-Tier Celebration Cake",
    size: "2 Tiers (16cm + 22cm)",
    price: "From 165,000 VND",
    badge: "Grand Celebration",
    badgeBg: "bg-[#ffdea4] text-[#261900]",
    img: "/images/cakes/wedding_white_gold_twotier.jpg",
    alt: "White Gold 2-Tier Celebration Cake",
  },
];

export const TRUST_PILLARS: TrustPillarItem[] = [
  {
    icon: "bakery_dining",
    title: "Baked Morning of Delivery",
    desc: "Never frozen. Every cake is baked fresh within hours of your delivery time.",
  },
  {
    icon: "photo_camera",
    title: "2 Real QA Photos Guarantee",
    desc: "Decorators send you 2 inspection photos (turntable & boxed) before dispatch.",
  },
  {
    icon: "verified",
    title: "100% Transparent Pricing",
    desc: "Zero surprise fees. Complete itemized transparency with real-time VAT and courier delivery calculation.",
  },
  {
    icon: "qr_code_2",
    title: "Instant Dynamic VietQR",
    desc: "Fast, fee-free bank transfer verified automatically via banking webhook.",
  },
];

export const SOCIAL_PROOF_AVATARS = [
  {
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuBQX_o-fdT1TQfhhWMyYYYHNhp5H4FAirUbXixViEvKjShGq9LzZwmkzaDwVNlsCw3QbXZMKOn_2KfJKzQHm1vdomK8Cup9N3ezMlTn5mwQE7ThYowxBy-UiDbOfJo_W29e726v63Xaf-JBWOuZxA0erNAT8ZlKc2OE_2T3RgHd7HUqPhehSlmjtL4Ht-bGJtkqDL7Ex3tOZ0_0odElghzwpJ6bXiuH3Z8xOlENgkk1FZU9me1xBfI",
    alt: "Joyous customer celebrating with cake",
  },
  {
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuD6dN8ym8mU2KNHGtYrbIN-DgVMt3BqnaWkWqzFHUjkowahXuHZja_9IkN8wLKwM4kTr_ExBNr4DR0mfZlyW7r2CaoX__YnsAlIuSIl7eETXiQAX8yojwsh_etPiLGkvATqqHWTKj8N_k9Re04YVGQusi649SyhW44cT1joUoFsObtwiazDV9_LGGHOcTs3xp-U-FAtRp3XrCB0ZCXx5F8acmxnUE2TZ8Jhjb-9nhQp0uBN03nUf9E",
    alt: "Customer presenting handcrafted chocolate cake",
  },
  {
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuDbDFjjO0sU8m1wMrcRn6JgQPY27bp8wDAWrPIUuL9hKXnuYvx77dSM_YsBkZOElHg9wjRhuknlqvd8vTxnyPrKIPuZGJ1ZlCSrgpkFy-U_pC7aEKzubBEPsp2tWHb0y4ocEQhxYji_n58GQFAJBZ2ijciG-DmevwxdRgwP6Y2BXLqxefR9OEavQRChQSTF-zqafKHbBY5IEfY20UG4P1-GPoafjELrZerisRh-Htj38Ru3VKOqk2c",
    alt: "Smiling couple celebrating anniversary",
  },
];
