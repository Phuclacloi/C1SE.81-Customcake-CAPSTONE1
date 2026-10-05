"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";

interface SlideData {
  id: number;
  name: string;
  bg: string;
  mode: "dark" | "light";
  price: string;
  eyebrow: string;
  heading: string;
  subheading: string;
  img: string;
  alt: string;
}

const HERO_SLIDES: SlideData[] = [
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

const OCCASIONS = [
  {
    title: "Birthday Celebrations",
    desc: "Cute animal toppers & playful pastel palettes.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuCwI0hdsZ_es9kBSC9WZAi7wcliu0PkhOlVV85Jpn7NtT83zX5FKNnpJm8pnAqz1prIu9dWA5Qw0ICPAk7lf1oQUNMrbZfjjIJX7_NsFGrWxY_rhAGLVHy1BuXsaUjRMBphs3PCQVVyNB76USo9scQOIWjecyWkwCQcqgTO6tKyF7X6f6TKWriCIb72i2xEmNrW9s3Bydpao60fodJmQNeyBuB_gKunx8wZPtXmg9cjWNCiszuDGYU",
    alt: "Playful birthday cake adorned with miniature handcrafted sugar animal toppers, pastel sprinkles, and cheerful festive birthday colors",
  },
  {
    title: "Romantic & Anniversary",
    desc: "Vintage piped buttercream roses & silk ribbon bows.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuARUJlJI7Fn5FeP5EKNv4AId7pXhK-J5QtiBaKh10-cRESFH6MaRiTEsyQcq2d1H0h0Mo57pcB61mrG84HKzgmMTpHAR-zi710V722Ujcf6UMqJwu-o3t9FHcCmVSf652UI3b1odOihZCCzRyz6V-1AEhqFon1PFXmNZnM8K09lkWL_XjCzRtgMRJ8kr6it60L_aZs81oXpl9eFZV24ScSEV-8RYXnuowVKp427CqTPafoZUfUe7pA",
    alt: "Romantic anniversary cake with vintage buttercream piped roses, soft dusty rose ribbon bows, and subtle edible pearl drops",
  },
  {
    title: "Korean Vintage Minimalist",
    desc: "Clean pastel frosting & delicate cursive lettering.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuDUUKFSK5jbLdgYfKAeLiAH6bm1qS31h2tZHQ9bR10L7gZyuNwOESs4ylpJSgSM_n0mi_31qQpl7o7eKZ1KDSTjojNqt3WFQy62xAtoKIuORZBBf8YtFZm0vOzHGk3p7SR7vJ0YHQMAU2NkXxO2zmK-0k7vhObaAW35M6cX1F3OTcqERDBg__G9NKEGoI3TtcX8V4MZBJfjnCTMlgaoE266lBEzyPLueXrtYlTMxu7Upm0cAIzJIgg",
    alt: "Chic Korean minimalist bento cake with smooth pastel frosting, delicate cursive hand-lettering greeting, and minimalist clean aesthetic",
  },
  {
    title: "Kids & Fantasy",
    desc: "Princess crowns, dinosaurs & vibrant joyful accents.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuBgEi64Mzer0_qIPD6l6dSR5OEDCJUlDOvxABqs5OZzMqrLsOwWlJ57sIGFe_dtDFABJkogIkjzINf5R9LfUoX7CDg7m4pXhL7ZVweGVCsC7r8AvxH2_ESGlKlOvOokuTP3-iIthHiPDYbJCC8C6SqYakgj-WFN7XHkVscZpcifC8cHS4XlFBgQJlygcfgfi560PNoEucrkdB0yvXwnJ3GAGf0Bm4GNaezcQoqE7TR2qjs1cnggopg",
    alt: "Vibrant fantasy theme birthday cake featuring a golden princess tiara, gentle dreamy clouds, and glittering star candies",
  },
  {
    title: "Chocolate Lovers",
    desc: "Rich Belgian ganache & dark cocoa fudge.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuAosVT8nyNTDVvD8SoleSeUnID-UQGSxiVtm-xIEfwG7ZgAf8M9YXxhqj_tLdWzuCIhd8o95l_nwVmnwqbbNSxIRGwklAjTX5wTLPG-EcVuVXPpt9vX0NIdp5YcPOZMHtXZgvSn0iIcAgtaadHEUItlM_03ELg004Kha1zWj8vt62LU1yjwgkHB5wescj4-hVZpSuDKPzdkI1OAzLX0faPlbFySqWCSY5BxVaNVpBug2SqW40v64gQ",
    alt: "Decadent rich dark chocolate fudge cake topped with glossy Belgian chocolate truffles, cacao powder dusting, and dark chocolate flakes",
  },
];

const SIGNATURE_PRODUCTS = [
  {
    id: "CAKE-002",
    name: "Strawberry Chiffon Cloud",
    size: "Size 16cm (4–6 servings)",
    price: "From 250,000 VND",
    badge: "Chef Pick",
    badgeBg: "bg-surface/90 text-primary",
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

export default function HomeView() {
  const [showCapacityAlert, setShowCapacityAlert] = useState(true);
  const [currentSlide, setCurrentSlide] = useState(0);

  const activeSlide = HERO_SLIDES[currentSlide];
  const isLight = activeSlide.mode === "light";

  const rotateSlide = useCallback(
    (delta: number) => {
      setCurrentSlide((prev) => (prev + delta + HERO_SLIDES.length) % HERO_SLIDES.length);
    },
    []
  );

  useEffect(() => {
    const timer = setInterval(() => {
      rotateSlide(1);
    }, 7000);
    return () => clearInterval(timer);
  }, [rotateSlide]);

  return (
    <div className="w-full flex flex-col bg-[#FFF8F4]">
      {/* 1. Store Capacity Alert Banner (Dismissible) */}
      {showCapacityAlert && (
        <div
          id="capacityBanner"
          className="w-full bg-[#fddccc] text-[#785f53] px-4 md:px-8 py-2.5 transition-all duration-300 border-b border-[#dac1c1]/40"
        >
          <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-3 text-center md:text-left">
            <div className="flex items-center gap-2 mx-auto md:mx-0">
              <span
                className="material-symbols-outlined text-[18px] text-[#280006]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                info
              </span>
              <p className="text-[13px] md:text-sm font-medium text-[#544243]">
                Our ovens are at full capacity for today. Please select tomorrow or later for cake delivery!
              </p>
            </div>
            <button
              type="button"
              aria-label="Dismiss alert"
              onClick={() => setShowCapacityAlert(false)}
              className="text-[#785f53] hover:text-[#280006] p-1 flex items-center justify-center transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>
        </div>
      )}

      {/* 2. Dynamic Hero Carousel Section (Pure Unboxed Hero Presentation) */}
      <section
        id="heroSection"
        style={{ backgroundColor: activeSlide.bg }}
        className="relative w-full min-h-[720px] lg:min-h-[780px] transition-colors duration-700 ease-out overflow-hidden flex flex-col justify-between py-10 lg:py-14"
      >
        {/* Scattered SVG Bakery Doodles in Negative Space */}
        <div className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0">
          {/* Top-Left Cute Tiered Cake */}
          <svg
            className={`absolute top-8 left-10 w-24 h-24 fill-none transition-colors duration-700 ${
              isLight ? "stroke-[#4C0816]/20" : "stroke-white/20"
            }`}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
            viewBox="0 0 100 100"
          >
            <rect height="30" rx="4" width="50" x="25" y="55" />
            <rect height="23" rx="3" width="30" x="35" y="32" />
            <path d="M 25 65 Q 35 72 45 65 T 65 65 T 75 65" />
            <path d="M 35 42 Q 42 47 50 42 T 65 42" />
            <line x1="50" x2="50" y1="20" y2="32" />
            <circle className={isLight ? "fill-[#4C0816]/25" : "fill-white/25"} cx="50" cy="16" r="3" />
          </svg>

          {/* Top-Center Floating Hearts */}
          <svg
            className={`absolute top-12 left-1/3 w-12 h-12 fill-none transition-colors duration-700 ${
              isLight ? "stroke-[#4C0816]/20" : "stroke-white/20"
            }`}
            strokeWidth="1.6"
            viewBox="0 0 50 50"
          >
            <path d="M25 39 C 12 28 8 20 8 14 C 8 7 14 3 20 3 C 23 3 25 5 25 5 C 25 5 27 3 30 3 C 36 3 42 7 42 14 C 42 20 38 28 25 39 Z" />
          </svg>

          {/* Mid-Left Delicate Cake Slice */}
          <svg
            className={`absolute top-1/2 left-8 w-20 h-20 fill-none -rotate-12 transition-colors duration-700 ${
              isLight ? "stroke-[#4C0816]/20" : "stroke-white/20"
            }`}
            strokeWidth="1.8"
            viewBox="0 0 80 80"
          >
            <polygon points="15,55 65,30 65,65 15,65" />
            <path d="M 15 55 L 40 20 L 65 30" />
            <circle className={isLight ? "fill-[#4C0816]/20" : "fill-white/20"} cx="40" cy="18" r="4" />
            <line x1="28" x2="55" y1="58" y2="45" />
          </svg>

          {/* Bottom-Left Croissant Doodle */}
          <svg
            className={`absolute bottom-16 left-16 w-20 h-16 fill-none rotate-12 transition-colors duration-700 ${
              isLight ? "stroke-[#4C0816]/20" : "stroke-white/20"
            }`}
            strokeWidth="1.8"
            viewBox="0 0 70 50"
          >
            <path d="M 10 35 C 15 15, 55 15, 60 35 C 50 45, 20 45, 10 35 Z" />
            <path d="M 22 28 C 28 20, 42 20, 48 28" />
            <path d="M 30 32 C 33 24, 37 24, 40 32" />
          </svg>

          {/* Right Floating Whisk */}
          <svg
            className={`absolute top-20 right-1/4 w-16 h-28 fill-none rotate-45 transition-colors duration-700 ${
              isLight ? "stroke-[#4C0816]/20" : "stroke-white/20"
            }`}
            strokeWidth="1.6"
            viewBox="0 0 40 80"
          >
            <ellipse cx="20" cy="28" rx="14" ry="22" />
            <ellipse cx="20" cy="28" rx="8" ry="22" />
            <line x1="20" x2="20" y1="6" y2="50" />
            <rect height="24" rx="2" width="6" x="17" y="50" />
          </svg>

          {/* Bottom-Right Rolling Pin */}
          <svg
            className={`absolute bottom-12 right-16 w-32 h-16 fill-none -rotate-12 transition-colors duration-700 ${
              isLight ? "stroke-[#4C0816]/20" : "stroke-white/20"
            }`}
            strokeWidth="1.8"
            viewBox="0 0 100 50"
          >
            <rect height="14" rx="3" width="50" x="25" y="18" />
            <line strokeLinecap="round" strokeWidth="4" x1="10" x2="25" y1="25" y2="25" />
            <line strokeLinecap="round" strokeWidth="4" x1="75" x2="90" y1="25" y2="25" />
          </svg>

          {/* Sparkles */}
          <span
            className={`absolute top-1/4 right-1/3 text-[26px] transition-colors duration-700 ${
              isLight ? "text-[#4C0816]/30" : "text-white/30"
            }`}
          >
            ✦
          </span>
          <span
            className={`absolute top-2/3 right-1/2 text-[20px] transition-colors duration-700 ${
              isLight ? "text-[#4C0816]/25" : "text-white/25"
            }`}
          >
            ✧
          </span>
          <span
            className={`absolute bottom-1/3 right-20 text-[28px] transition-colors duration-700 ${
              isLight ? "text-[#4C0816]/30" : "text-white/30"
            }`}
          >
            ✦
          </span>
          <span
            className={`absolute top-16 right-12 text-[18px] transition-colors duration-700 ${
              isLight ? "text-[#4C0816]/20" : "text-white/20"
            }`}
          >
            ✧
          </span>
        </div>

        {/* Central Hero Stage */}
        <div className="relative z-10 w-full max-w-[1440px] mx-auto px-6 md:px-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center my-auto">
          {/* Left Column: Hero Editorial Typography & Actions */}
          <div className="lg:col-span-6 space-y-6 flex flex-col justify-center">
            {/* Eyebrow Badge */}
            <div className="inline-flex items-center">
              <span
                className={`text-xs tracking-wider uppercase px-4 py-1.5 rounded-full font-semibold transition-all duration-500 ${
                  isLight
                    ? "border-2 border-[#4C0816] bg-[#4C0816]/10 text-[#4C0816]"
                    : "border-2 border-white bg-white/10 text-white"
                }`}
              >
                {activeSlide.eyebrow}
              </span>
            </div>

            {/* Main Headline */}
            <h1
              className={`font-headline text-[38px] md:text-[56px] leading-[1.08] font-bold tracking-tight transition-colors duration-500 ${
                isLight ? "text-[#4C0816]" : "text-white"
              }`}
            >
              {activeSlide.heading}
            </h1>

            {/* Subheadline */}
            <p
              className={`text-base md:text-[18px] leading-relaxed max-w-xl transition-colors duration-500 ${
                isLight ? "text-[#544243]" : "text-white/90"
              }`}
            >
              {activeSlide.subheading}
            </p>

            {/* Dual Action Pill Buttons */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/studio"
                className={`inline-flex items-center justify-center gap-2 font-bold px-8 py-3.5 rounded-full shadow-md hover:scale-105 active:scale-95 transition-all duration-200 ${
                  isLight
                    ? "bg-[#4C0816] text-white hover:bg-[#280006]"
                    : "bg-white text-[#4C0816] hover:bg-[#FFF8F4]"
                }`}
              >
                <span>Design Your Cake Now</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </Link>

              <Link
                href="/menu"
                className={`inline-flex items-center justify-center font-bold px-8 py-3.5 rounded-full border-2 transition-all duration-200 ${
                  isLight
                    ? "border-[#4C0816] text-[#4C0816] hover:bg-[#4C0816]/10"
                    : "border-white text-white hover:bg-white/20"
                }`}
              >
                Explore Cake Menu
              </Link>
            </div>

            {/* Social Proof Trust Stack (Strictly No Star Reviews) */}
            <div className="pt-4 flex items-center gap-4">
              <div className="flex -space-x-3">
                <img
                  className="w-10 h-10 rounded-full object-cover shadow-sm bg-white border-2 border-white/50"
                  alt="Customer portrait celebrating with cake"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuBQX_o-fdT1TQfhhWMyYYYHNhp5H4FAirUbXixViEvKjShGq9LzZwmkzaDwVNlsCw3QbXZMKOn_2KfJKzQHm1vdomK8Cup9N3ezMlTn5mwQE7ThYowxBy-UiDbOfJo_W29e726v63Xaf-JBWOuZxA0erNAT8ZlKc2OE_2T3RgHd7HUqPhehSlmjtL4Ht-bGJtkqDL7Ex3tOZ0_0odElghzwpJ6bXiuH3Z8xOlENgkk1FZU9me1xBfI"
                />
                <img
                  className="w-10 h-10 rounded-full object-cover shadow-sm bg-white border-2 border-white/50"
                  alt="Customer portrait holding chocolate cake"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuD6dN8ym8mU2KNHGtYrbIN-DgVMt3BqnaWkWqzFHUjkowahXuHZja_9IkN8wLKwM4kTr_ExBNr4DR0mfZlyW7r2CaoX__YnsAlIuSIl7eETXiQAX8yojwsh_etPiLGkvATqqHWTKj8N_k9Re04YVGQusi649SyhW44cT1joUoFsObtwiazDV9_LGGHOcTs3xp-U-FAtRp3XrCB0ZCXx5F8acmxnUE2TZ8Jhjb-9nhQp0uBN03nUf9E"
                />
                <img
                  className="w-10 h-10 rounded-full object-cover shadow-sm bg-white border-2 border-white/50"
                  alt="Couple celebrating anniversary"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuDbDFjjO0sU8m1wMrcRn6JgQPY27bp8wDAWrPIUuL9hKXnuYvx77dSM_YsBkZOElHg9wjRhuknlqvd8vTxnyPrKIPuZGJ1ZlCSrgpkFy-U_pC7aEKzubBEPsp2tWHb0y4ocEQhxYji_n58GQFAJBZ2ijciG-DmevwxdRgwP6Y2BXLqxefR9OEavQRChQSTF-zqafKHbBY5IEfY20UG4P1-GPoafjELrZerisRh-Htj38Ru3VKOqk2c"
                />
              </div>
              <p
                className={`text-sm font-medium transition-colors duration-500 ${
                  isLight ? "text-[#4C0816]" : "text-white/90"
                }`}
              >
                3,000+ sweet celebrations handcrafted & delivered in Da Nang
              </p>
            </div>
          </div>

          {/* Right Column: Pure Dominant Unboxed Hero Cake Showcase */}
          <div className="lg:col-span-6 flex items-center justify-center relative min-h-[380px] md:min-h-[460px]">
            {/* Top Floating Micro-Badge */}
            <div
              className={`absolute top-2 right-4 md:top-6 md:right-10 z-20 text-xs px-3.5 py-1.5 rounded-full border-2 shadow-lg font-semibold transition-all duration-500 flex items-center gap-1.5 backdrop-blur-md ${
                isLight
                  ? "bg-white/80 text-[#4C0816] border-[#7A3E2D]"
                  : "bg-white/20 text-white border-white"
              }`}
            >
              <span className="material-symbols-outlined text-[16px] text-[#ffdea4]">eco</span>
              <span>Handcrafted Daily in Da Nang</span>
            </div>

            {/* Bottom Floating Price Badge */}
            <div
              className={`absolute bottom-4 left-4 md:bottom-8 md:left-8 z-20 font-bold text-sm px-4 py-1.5 rounded-full shadow-md transition-all duration-500 tabular-nums ${
                isLight
                  ? "bg-[#4C0816] text-white"
                  : "bg-white text-[#4C0816]"
              }`}
            >
              {activeSlide.price}
            </div>

            {/* Dynamic Cake Images (Stacked for Crossfade Transitions) */}
            <div className="relative w-full max-w-[540px] aspect-square flex items-center justify-center select-none">
              {HERO_SLIDES.map((slide, index) => {
                const isActive = index === currentSlide;
                return (
                  <img
                    key={slide.id}
                    src={slide.img}
                    alt={slide.alt}
                    className={`absolute inset-0 w-full h-full object-contain filter drop-shadow-[0_30px_45px_rgba(0,0,0,0.38)] transition-all duration-700 ease-in-out ${
                      isActive
                        ? "opacity-100 scale-100 pointer-events-auto"
                        : "opacity-0 scale-95 pointer-events-none"
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Carousel Navigation Controls Pill */}
        <div className="relative z-20 w-full max-w-[1440px] mx-auto px-6 md:px-12 flex items-center justify-center pb-2 pt-6">
          <div
            className={`inline-flex items-center gap-4 backdrop-blur-md px-6 py-2.5 rounded-full shadow-lg transition-all duration-500 ${
              isLight ? "bg-[#4C0816]/10" : "bg-white/20"
            }`}
          >
            {/* Prev Button */}
            <button
              type="button"
              aria-label="Previous cake showcase"
              onClick={() => rotateSlide(-1)}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-all active:scale-90 ${
                isLight
                  ? "text-[#4C0816] bg-[#4C0816]/15 hover:bg-[#4C0816]/25"
                  : "text-white bg-white/20 hover:bg-white/40"
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">chevron_left</span>
            </button>

            {/* Pagination Indicators */}
            <div className="flex items-center gap-2 px-2">
              {HERO_SLIDES.map((slide, idx) => {
                const isActive = idx === currentSlide;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    aria-label={`Slide ${idx + 1}: ${slide.name}`}
                    onClick={() => setCurrentSlide(idx)}
                    className={`h-2.5 rounded-full transition-all duration-300 ${
                      isActive
                        ? `w-8 ${isLight ? "bg-[#4C0816]" : "bg-white"}`
                        : `w-2.5 ${isLight ? "bg-[#4C0816]/30 hover:bg-[#4C0816]/50" : "bg-white/40 hover:bg-white/70"}`
                    }`}
                  />
                );
              })}
            </div>

            {/* Next Button */}
            <button
              type="button"
              aria-label="Next cake showcase"
              onClick={() => rotateSlide(1)}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-all active:scale-90 ${
                isLight
                  ? "text-[#4C0816] bg-[#4C0816]/15 hover:bg-[#4C0816]/25"
                  : "text-white bg-white/20 hover:bg-white/40"
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">chevron_right</span>
            </button>
          </div>
        </div>
      </section>

      {/* 3. Occasion Category Quick-Picks Section */}
      <section className="w-full bg-[#FFF8F4] py-16 px-6 md:px-12">
        <div className="max-w-[1440px] mx-auto space-y-12">
          {/* Section Header */}
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs uppercase tracking-widest text-[#71594D] font-bold">
              Handcrafted Collections
            </span>
            <h2 className="font-headline text-[32px] md:text-[36px] font-bold text-[#4C0816]">
              Celebrate Every Sweet Moment
            </h2>
            <p className="text-sm md:text-base text-[#544243]">
              Choose a celebration style to begin your personalized cake journey.
            </p>
          </div>

          {/* 5 Category Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
            {OCCASIONS.map((occ) => (
              <Link
                key={occ.title}
                href="/menu"
                className="group bg-white rounded-[16px] border-[1.5px] border-[#7A3E2D] p-4 flex flex-col justify-between shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
              >
                <div className="space-y-4">
                  <div className="w-full aspect-[4/3] rounded-xl overflow-hidden bg-[#F3EDE9]">
                    <img
                      src={occ.img}
                      alt={occ.alt}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-headline text-[17px] font-bold text-[#280006] group-hover:text-[#4C0816] transition-colors">
                      {occ.title}
                    </h3>
                    <p className="text-xs text-[#544243] leading-snug">{occ.desc}</p>
                  </div>
                </div>
                <div className="pt-4 flex items-center justify-between text-[#71594D] group-hover:text-[#4C0816]">
                  <span className="text-xs font-semibold">Explore Styles</span>
                  <span className="material-symbols-outlined text-[18px] group-hover:translate-x-1 transition-transform">
                    arrow_forward
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. 3-Step Bespoke AI Studio Journey ("How It Works") */}
      <section className="w-full bg-[#FFF8F4] px-6 md:px-12 py-8">
        <div className="max-w-[1440px] mx-auto bg-[#F3EDE9] rounded-3xl p-8 md:p-14 border-[1.5px] border-[#7A3E2D] shadow-inner">
          {/* Section Header */}
          <div className="text-center max-w-2xl mx-auto space-y-2 mb-12">
            <span className="text-xs uppercase tracking-widest text-[#71594D] font-bold">
              Studio Workflow
            </span>
            <h2 className="font-headline text-[30px] md:text-[38px] font-bold text-[#4C0816]">
              Bespoke Cake Design in 3 Simple Steps
            </h2>
            <p className="text-sm md:text-base text-[#544243]">
              Turn your sweetest imagination into a handcrafted reality with our 2D studio.
            </p>
          </div>

          {/* 3 Architectural Step Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Step 01 */}
            <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-8 relative flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow">
              <div className="space-y-4">
                <div className="flex items-baseline justify-between">
                  <span className="font-headline text-[44px] text-[#C9A45C] leading-none font-bold">
                    01
                  </span>
                  <span className="material-symbols-outlined text-[#71594D] text-[28px]">mic</span>
                </div>
                <div className="space-y-2">
                  <h3 className="font-headline text-[19px] font-bold text-[#280006]">
                    Speak or Type Your Dream Cake
                  </h3>
                  <p className="text-sm text-[#544243] leading-relaxed">
                    Tell us your celebration theme using natural Vietnamese voice or text. Our smart AI extracts flavors, size, tiers, and custom messages instantly.
                  </p>
                </div>
              </div>
              <div className="mt-6 pt-3 bg-[#FFF8F4] p-3 rounded-lg flex items-center gap-2 text-[#71594D] text-xs font-semibold border border-[#7A3E2D]/10">
                <span className="material-symbols-outlined text-[16px]">record_voice_over</span>
                <span>Supports Vietnamese natural voice prompts</span>
              </div>
            </div>

            {/* Step 02 */}
            <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-8 relative flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow">
              <div className="space-y-4">
                <div className="flex items-baseline justify-between">
                  <span className="font-headline text-[44px] text-[#C9A45C] leading-none font-bold">
                    02
                  </span>
                  <span className="material-symbols-outlined text-[#71594D] text-[28px]">auto_awesome</span>
                </div>
                <div className="space-y-2">
                  <h3 className="font-headline text-[19px] font-bold text-[#280006]">
                    Choose from 3 AI 2D Concepts
                  </h3>
                  <p className="text-sm text-[#544243] leading-relaxed">
                    Review 3 clean visual 2D sketches crafted specifically for your occasion. Every draft includes instant, 100% transparent pricing.
                  </p>
                </div>
              </div>
              <div className="mt-6 pt-3 bg-[#FFF8F4] p-3 rounded-lg flex items-center gap-2 text-[#71594D] text-xs font-semibold border border-[#7A3E2D]/10">
                <span className="material-symbols-outlined text-[16px]">receipt_long</span>
                <span>Real-time price calculation ledger</span>
              </div>
            </div>

            {/* Step 03 */}
            <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-8 relative flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow">
              <div className="space-y-4">
                <div className="flex items-baseline justify-between">
                  <span className="font-headline text-[44px] text-[#C9A45C] leading-none font-bold">
                    03
                  </span>
                  <span className="material-symbols-outlined text-[#71594D] text-[28px]">palette</span>
                </div>
                <div className="space-y-2">
                  <h3 className="font-headline text-[19px] font-bold text-[#280006]">
                    Decorate on Canvas & Freshly Baked
                  </h3>
                  <p className="text-sm text-[#544243] leading-relaxed">
                    Drag and drop real in-stock candles, toppers, and cash-roll surprises in our 2D Canvas. Approved by master bakers and delivered fresh in Da Nang.
                  </p>
                </div>
              </div>
              <div className="mt-6 pt-3 bg-[#FFF8F4] p-3 rounded-lg flex items-center gap-2 text-[#71594D] text-xs font-semibold border border-[#7A3E2D]/10">
                <span className="material-symbols-outlined text-[16px]">local_shipping</span>
                <span>Freshly baked morning of delivery</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Chef's Daily Bestsellers Showcase */}
      <section className="w-full bg-[#FFF8F4] py-16 px-6 md:px-12">
        <div className="max-w-[1440px] mx-auto space-y-12">
          {/* Section Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="text-xs uppercase tracking-widest text-[#71594D] font-bold">
                Daily Signature Menu
              </span>
              <h2 className="font-headline text-[32px] md:text-[40px] font-bold text-[#4C0816]">
                Our Signature Bestsellers
              </h2>
              <p className="text-sm md:text-base text-[#544243]">
                Freshly baked handcrafted creations available for direct daily ordering in Da Nang.
              </p>
            </div>
            <Link
              href="/menu"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#280006] hover:text-[#4C0816] transition-colors"
            >
              <span>View Complete Catalog</span>
              <span className="material-symbols-outlined text-[18px]">east</span>
            </Link>
          </div>

          {/* 4-Column Product Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {SIGNATURE_PRODUCTS.map((prod) => (
              <div
                key={prod.id}
                className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] flex flex-col justify-between shadow-sm overflow-hidden hover:shadow-xl transition-all duration-300"
              >
                <div className="space-y-4">
                  <div className="relative w-full aspect-square bg-[#F3EDE9] overflow-hidden">
                    <img
                      src={prod.img}
                      alt={prod.alt}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                    />
                    {prod.badge && (
                      <span
                        className={`absolute top-3 left-3 ${prod.badgeBg} text-[11px] px-3 py-1 rounded-full uppercase tracking-wider font-bold shadow-sm backdrop-blur-sm`}
                      >
                        {prod.badge}
                      </span>
                    )}
                  </div>
                  <div className="p-4 space-y-1">
                    <h3 className="font-headline text-[18px] font-bold text-[#280006]">
                      {prod.name}
                    </h3>
                    <p className="text-xs text-[#544243]">{prod.size}</p>
                    <div className="pt-1">
                      <span className="text-[17px] font-bold text-[#4C0816] tabular-nums">
                        {prod.price}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-4 pt-0">
                  <Link
                    href={`/menu/${prod.id}`}
                    className="w-full h-[44px] rounded-full bg-[#4C0816] text-white flex items-center justify-center gap-2 text-sm font-bold shadow-md hover:bg-[#280006] active:translate-y-0.5 transition-all"
                  >
                    <span>Choose Size & Order Now</span>
                    <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Artisanal Quality & Trust Pillars (4 Guarantees) */}
      <section className="w-full bg-[#FFF8F4] px-6 md:px-12 py-6 mb-12">
        <div className="max-w-[1440px] mx-auto bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-6 md:p-10 shadow-md">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {/* Pillar 1 */}
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-[#fddccc] flex items-center justify-center text-[#280006]">
                <span className="material-symbols-outlined text-[24px]">oven_gen</span>
              </div>
              <h4 className="font-headline text-[17px] font-bold text-[#280006]">
                Baked Morning of Delivery
              </h4>
              <p className="text-xs text-[#544243] leading-relaxed">
                Never frozen. Every cake is baked fresh within hours of your delivery time.
              </p>
            </div>

            {/* Pillar 2 */}
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-[#fddccc] flex items-center justify-center text-[#280006]">
                <span className="material-symbols-outlined text-[24px]">photo_camera</span>
              </div>
              <h4 className="font-headline text-[17px] font-bold text-[#280006]">
                2 Real QA Photos Guarantee
              </h4>
              <p className="text-xs text-[#544243] leading-relaxed">
                Decorators send you 2 inspection photos (turntable & boxed) before dispatch.
              </p>
            </div>

            {/* Pillar 3 */}
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-[#fddccc] flex items-center justify-center text-[#280006]">
                <span className="material-symbols-outlined text-[24px]">verified</span>
              </div>
              <h4 className="font-headline text-[17px] font-bold text-[#280006]">
                100% Transparent Pricing
              </h4>
              <p className="text-xs text-[#544243] leading-relaxed">
                Zero surprise fees. Cash-roll surprises are 100% passthrough money.
              </p>
            </div>

            {/* Pillar 4 */}
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-[#fddccc] flex items-center justify-center text-[#280006]">
                <span className="material-symbols-outlined text-[24px]">qr_code_2</span>
              </div>
              <h4 className="font-headline text-[17px] font-bold text-[#280006]">
                Instant Dynamic VietQR
              </h4>
              <p className="text-xs text-[#544243] leading-relaxed">
                Fast, fee-free bank transfer verified automatically via banking webhook.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
