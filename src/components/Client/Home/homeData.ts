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
    title: "Birthday Celebrations",
    desc: "Cute animal toppers & playful pastel palettes.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuCwI0hdsZ_es9kBSC9WZAi7wcliu0PkhOlVV85Jpn7NtT83zX5FKNnpJm8pnAqz1prIu9dWA5Qw0ICPAk7lf1oQUNMrbZfjjIJX7_NsFGrWxY_rhAGLVHy1BuXsaUjRMBphs3PCQVVyNB76USo9scQOIWjecyWkwCQcqgTO6tKyF7X6f6TKWriCIb72i2xEmNrW9s3Bydpao60fodJmQNeyBuB_gKunx8wZPtXmg9cjWNCiszuDGYU",
    alt: "Playful birthday cake adorned with miniature handcrafted sugar animal toppers, pastel sprinkles, and cheerful festive birthday colors",
    href: "/menu",
  },
  {
    title: "Romantic & Anniversary",
    desc: "Vintage piped buttercream roses & silk ribbon bows.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuARUJlJI7Fn5FeP5EKNv4AId7pXhK-J5QtiBaKh10-cRESFH6MaRiTEsyQcq2d1H0h0Mo57pcB61mrG84HKzgmMTpHAR-zi710V722Ujcf6UMqJwu-o3t9FHcCmVSf652UI3b1odOihZCCzRyz6V-1AEhqFon1PFXmNZnM8K09lkWL_XjCzRtgMRJ8kr6it60L_aZs81oXpl9eFZV24ScSEV-8RYXnuowVKp427CqTPafoZUfUe7pA",
    alt: "Romantic anniversary cake with vintage buttercream piped roses, soft dusty rose ribbon bows, and subtle edible pearl drops",
    href: "/menu",
  },
  {
    title: "Korean Vintage Minimalist",
    desc: "Clean pastel frosting & delicate cursive lettering.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuDUUKFSK5jbLdgYfKAeLiAH6bm1qS31h2tZHQ9bR10L7gZyuNwOESs4ylpJSgSM_n0mi_31qQpl7o7eKZ1KDSTjojNqt3WFQy62xAtoKIuORZBBf8YtFZm0vOzHGk3p7SR7vJ0YHQMAU2NkXxO2zmK-0k7vhObaAW35M6cX1F3OTcqERDBg__G9NKEGoI3TtcX8V4MZBJfjnCTMlgaoE266lBEzyPLueXrtYlTMxu7Upm0cAIzJIgg",
    alt: "Chic Korean minimalist bento cake with smooth pastel frosting, delicate cursive hand-lettering greeting, and minimalist clean aesthetic",
    href: "/menu",
  },
  {
    title: "Kids & Fantasy",
    desc: "Princess crowns, dinosaurs & vibrant joyful accents.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuBgEi64Mzer0_qIPD6l6dSR5OEDCJUlDOvxABqs5OZzMqrLsOwWlJ57sIGFe_dtDFABJkogIkjzINf5R9LfUoX7CDg7m4pXhL7ZVweGVCsC7r8AvxH2_ESGlKlOvOokuTP3-iIthHiPDYbJCC8C6SqYakgj-WFN7XHkVscZpcifC8cHS4XlFBgQJlygcfgfi560PNoEucrkdB0yvXwnJ3GAGf0Bm4GNaezcQoqE7TR2qjs1cnggopg",
    alt: "Vibrant fantasy theme birthday cake featuring a golden princess tiara, gentle dreamy clouds, and glittering star candies",
    href: "/menu",
  },
  {
    title: "Chocolate Lovers",
    desc: "Rich Belgian ganache & dark cocoa fudge.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuAosVT8nyNTDVvD8SoleSeUnID-UQGSxiVtm-xIEfwG7ZgAf8M9YXxhqj_tLdWzuCIhd8o95l_nwVmnwqbbNSxIRGwklAjTX5wTLPG-EcVuVXPpt9vX0NIdp5YcPOZMHtXZgvSn0iIcAgtaadHEUItlM_03ELg004Kha1zWj8vt62LU1yjwgkHB5wescj4-hVZpSuDKPzdkI1OAzLX0faPlbFySqWCSY5BxVaNVpBug2SqW40v64gQ",
    alt: "Decadent rich dark chocolate fudge cake topped with glossy Belgian chocolate truffles, cacao powder dusting, and dark chocolate flakes",
    href: "/menu",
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
    icon: "auto_awesome",
    title: "Choose from 3 AI 2D Concepts",
    desc: "Review 3 clean visual 2D sketches crafted specifically for your occasion. Every draft includes instant, 100% transparent pricing.",
    badgeIcon: "receipt_long",
    badgeText: "Real-time price calculation ledger",
  },
  {
    step: "03",
    icon: "palette",
    title: "Decorate on Canvas & Freshly Baked",
    desc: "Drag and drop real in-stock candles, toppers, and cash-roll surprises in our 2D Canvas. Approved by master bakers and delivered fresh in Da Nang.",
    badgeIcon: "local_shipping",
    badgeText: "Freshly baked morning of delivery",
  },
];

export const SIGNATURE_PRODUCTS: SignatureProductItem[] = [
  {
    id: "CAKE-002",
    name: "Strawberry Chiffon Cloud",
    size: "Size 16cm (4–6 servings)",
    price: "From 250,000 VND",
    badge: "Chef Pick",
    badgeBg: "bg-[#FFF8F4]/90 text-[#280006]",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuC0biZxYhtzYyZ5S7ZeTunSjdm57vxaifpM7v_H8ORBCL1FIIavRIhi2c4lo_KKd5L5U6Fqo-wQX2t3U46KFXoqJFY1yRAJbjzyfYLMTmoYjTdrKFSycc0O2kXWJIGhBVjzwHxqVt4K4Lq6xoHfKEotWG1FglFCvJBQENKdwNr5QdfZH8oUGcCbecI6DFuMZ1oX2UrFFrGhYKEjJBrSFFdxiRTiIgzCp-KmEhQHYTbMD_VdnlFdp8A",
    alt: "Signature Strawberry Chiffon Cloud cake with light organic sponge layers, whipped fresh cream, and ripe Da Lat strawberry crowns",
  },
  {
    id: "CAKE-001",
    name: "Belgian Chocolate Truffle Drip",
    size: "Size 20cm (8–10 servings)",
    price: "From 320,000 VND",
    badge: "Popular",
    badgeBg: "bg-[#fddccc] text-[#785f53]",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuAJuL-U-yg0sK9SarLY948ifPQmyoHtSDRgrI3SGZGpE8D-4617lLTQ4GJowPFRK-xBwaGhwgkDHzlzgE6D5otv0IEGwuU2ZtFNQIwazzDIxeX4_Z2S2FsVfbiYiO_qiwE14lFJ6j5IeABsinsirApOpPanQMadBfEOzgDEUdKuoLbLb5nKhIgkXHzujjRg4kqa1oYvKVAWuJezIM4vLlF3t7lQYB_a6T5ZYEKhRtUZ9ketDEUaM0Q",
    alt: "Belgian Chocolate Truffle Drip cake with thick chocolate ganache dripping over rich layers, cocoa dusting, and sea salt crystals",
  },
  {
    id: "CAKE-005",
    name: "Korean Vintage Buttercream Garden",
    size: "Size 16cm (4–6 servings)",
    price: "From 250,000 VND",
    badge: null,
    badgeBg: "",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuAj-js69BBkc54fg8OLYf366KliQIXHxc4s1L4kJCKU3cqHdWq0_GKT94lFB4ZWm9SQRJIysPJXeQsoIv5yHzoD-J-SG_EUqcdGeDpZ37KFsz7eT7r9XJeyV2IFYf5BxsbkClOgYGSWrvXZJcQHxV1LL1fHxM6lmcB70j3JKHB7Q_Z24ZXy3DWhj37udiV1zWaWN5nxuRrD4Rxs7sN21RsN8UBNVHXCyfVlWZ1jahRol-o5OYzkrEA",
    alt: "Korean Vintage Buttercream Garden cake decorated with handcrafted pastel buttercream flowers, tender leaf piping, and pearl sprinkles",
  },
  {
    id: "CAKE-004",
    name: "Royal Princess 2-Tier Crown Cake",
    size: "2 Tiers (16cm + 22cm)",
    price: "500,000 VND",
    badge: "Grand Celebration",
    badgeBg: "bg-[#ffdea4] text-[#261900]",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuCOJKxuq_ceZWfeBHbRMuj_Q31S-7xeQ2ktGzTCyev0s-y2AXxn9vW9a2yyaAU9gY-9t5_yA5gUMAtWDMUMChkNCGX-n-Z3gNTmH0zF-OcRcaP6Z_nHG4YrEGkkO0P9VM7s_8-9flfrNuWDAHiuoKVaE7DNjH3PXnMxWLj8zqOixTZoKrwVFOlfgc4NEymCO8ko_KbJks0NzR7bi0bCOG3fVazVV5cfa25-dvZKCyCkmp5QTyZeqLE",
    alt: "Grand Royal Princess 2-Tier Crown Cake featuring dual pastel tiers, edible gold flakes, delicate lace piping, and a golden princess tiara topper",
  },
];

export const TRUST_PILLARS: TrustPillarItem[] = [
  {
    icon: "oven_gen",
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
    desc: "Zero surprise fees. Cash-roll surprises are 100% passthrough money.",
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
