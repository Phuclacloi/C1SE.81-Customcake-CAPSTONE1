"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useClientTranslation } from "@/i18n/useClientTranslation";

const BAKING_STATUSES_EN = [
  "Warming up the ovens...",
  "Whipping fresh strawberry cream...",
  "Lighting birthday candles...",
  "Welcome to our bakery!",
];

const BAKING_STATUSES_VI = [
  "Đang làm nóng lò nướng...",
  "Đang đánh bông kem dâu tươi...",
  "Đang thắp nến sinh nhật...",
  "Chào mừng đến tiệm bánh!",
];

const TOTAL_DURATION_MS = 2000; // 2 seconds fast snappy duration as requested
const STEP_MS = 500; // 500ms per status step

export default function IntroSplashView() {
  const router = useRouter();
  const { locale } = useClientTranslation();
  const bakingStatuses = locale === "vi" ? BAKING_STATUSES_VI : BAKING_STATUSES_EN;
  const [statusIndex, setStatusIndex] = useState(0);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const navigatedRef = useRef(false);

  useEffect(() => {
    // 1. Cycle through the 4 baking statuses every 500ms
    const interval = setInterval(() => {
      setStatusIndex((prev) => {
        if (prev < BAKING_STATUSES_EN.length - 1) {
          return prev + 1;
        }
        return prev;
      });
    }, STEP_MS);

    // 2. Snappy auto-redirect to /home at exactly 2000ms
    const timer = setTimeout(() => {
      if (!navigatedRef.current) {
        navigatedRef.current = true;
        setIsFadingOut(true);
        setTimeout(() => {
          router.push("/home");
        }, 200);
      }
    }, TOTAL_DURATION_MS);

    return () => {
      clearInterval(interval);
      clearTimeout(timer);
    };
  }, [router]);

  const handleSkip = (e: React.MouseEvent) => {
    e.preventDefault();
    if (navigatedRef.current) return;
    navigatedRef.current = true;
    setIsFadingOut(true);
    setTimeout(() => {
      router.push("/home");
    }, 150);
  };

  return (
    <div
      className={`fixed inset-0 w-screen h-screen overflow-hidden bg-[#FFF8F4] text-[#1D1B19] font-sans flex flex-col justify-between selection:bg-[#EDCDBE] selection:text-[#4C0816] antialiased select-none z-50 transition-opacity duration-300 ${
        isFadingOut ? "opacity-30" : "opacity-100"
      }`}
      style={{
        backgroundColor: "#FFF8F4",
        color: "#1D1B19",
        height: "100vh",
        width: "100vw",
        overflow: "hidden",
      }}
    >
      {/* Animation Styles from Stitch GD-00 */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @keyframes flameFlicker {
              0%, 100% {
                transform: scale(1) rotate(-1deg);
                filter: drop-shadow(0 0 8px rgba(201, 164, 92, 0.8));
              }
              25% {
                transform: scale(1.08, 0.95) rotate(2deg);
                filter: drop-shadow(0 0 12px rgba(201, 164, 92, 0.95));
              }
              50% {
                transform: scale(0.96, 1.05) rotate(-2deg);
                filter: drop-shadow(0 0 7px rgba(201, 164, 92, 0.7));
              }
              75% {
                transform: scale(1.04, 1.02) rotate(1deg);
                filter: drop-shadow(0 0 11px rgba(201, 164, 92, 0.9));
              }
            }

            @keyframes gentleBreath {
              0%, 100% {
                transform: scale(1);
              }
              50% {
                transform: scale(1.035);
              }
            }

            @keyframes spinClockHands {
              0% {
                transform: rotate(0deg);
              }
              100% {
                transform: rotate(360deg);
              }
            }

            @keyframes floatParticle {
              0%, 100% {
                transform: translateY(0px) rotate(0deg);
                opacity: 0.35;
              }
              50% {
                transform: translateY(-8px) rotate(6deg);
                opacity: 0.7;
              }
            }

            .animate-flame {
              animation: flameFlicker 1.8s infinite ease-in-out;
              transform-origin: bottom center;
            }

            .animate-breathe {
              animation: gentleBreath 4.5s infinite ease-in-out;
            }

            .animate-spin-clock {
              animation: spinClockHands 2.5s infinite linear;
              transform-origin: center;
            }

            .animate-spin-fast {
              animation: spinClockHands 1.2s infinite linear;
              transform-origin: center;
            }

            .animate-float-slow {
              animation: floatParticle 5s infinite ease-in-out;
            }

            .animate-float-mid {
              animation: floatParticle 4s infinite ease-in-out 1s;
            }
          `,
        }}
      />

      {/* 1. Ambient Luxury Glow Backdrop (Radial Studio Glow) */}
      <div
        className="fixed inset-0 pointer-events-none overflow-hidden flex items-center justify-center z-0"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, rgba(201, 164, 92, 0.15) 0%, rgba(237, 205, 190, 0.22) 35%, transparent 70%)",
        }}
      >
        <div className="w-[600px] h-[600px] rounded-full bg-gradient-to-tr from-[#EDCDBE]/30 via-[#C9A45C]/15 to-transparent blur-3xl"></div>
      </div>

      {/* 2. Delicate Floating Bakery Doodles (Tone-on-tone Cream & Gold) */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 select-none" aria-hidden="true">
        <div className="absolute top-16 left-12 lg:left-24 text-[#C9A45C]/40 text-2xl animate-float-slow">✦</div>
        <div className="absolute top-24 right-1/4 text-[#EDCDBE] text-xl animate-float-mid">♡</div>
        <div className="absolute top-1/2 right-12 lg:right-28 text-[#C9A45C]/35 text-xl animate-float-slow">✧</div>
        <div className="absolute bottom-28 left-16 text-[#7A3E2D]/20 text-3xl animate-float-mid">✦</div>
        <div className="absolute bottom-20 right-20 text-[#EDCDBE] text-lg animate-float-slow">♡</div>
      </div>

      {/* 3. Top Utility Bar */}
      <header className="relative z-10 w-full px-6 sm:px-12 pt-6 flex justify-between items-center max-w-5xl mx-auto">
        {/* Subtle Atelier Location Pill */}
        <div
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/80 border border-[#7A3E2D]/20 text-[11px] uppercase tracking-widest text-[#4C0816] font-semibold shadow-sm backdrop-blur-sm"
          style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full bg-[#C9A45C] animate-ping"
            style={{ backgroundColor: "#C9A45C" }}
          ></span>
          {locale === "vi" ? "Tiệm Bánh Đà Nẵng • Từ 2026" : "Da Nang Atelier • Est. 2026"}
        </div>

        {/* Discreet Skip Link */}
        <Link
          href="/home"
          onClick={handleSkip}
          className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#4C0816]/80 hover:text-[#4C0816] transition-all py-1.5 px-4 rounded-full bg-white/60 hover:bg-white border border-[#7A3E2D]/15 shadow-sm cursor-pointer"
          style={{ textDecoration: "none" }}
        >
          <span>{locale === "vi" ? "Bỏ qua" : "Skip"}</span>
          <span className="group-hover:translate-x-0.5 transition-transform duration-200">›</span>
        </Link>
      </header>

      {/* 3. Main Center Stage: Pure Centering with Generous Negative Space (Per Stitch GD-00) */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-4 text-center max-w-xl mx-auto my-auto">
        {/* Artisan Cake Emblem with Soft Ambient Aura */}
        <div className="relative mb-6 flex items-center justify-center animate-breathe">
          {/* Ambient Golden Halo */}
          <div
            className="absolute rounded-full blur-xl"
            style={{
              width: "140px",
              height: "140px",
              backgroundColor: "rgba(201, 164, 92, 0.25)",
            }}
          ></div>

          {/* 2D Minimalist Handcrafted Birthday Cake SVG Icon (Strictly bounded) */}
          <div
            className="relative flex items-center justify-center p-2"
            style={{ width: "128px", height: "128px" }}
          >
            <svg
              width="120"
              height="120"
              viewBox="0 0 120 120"
              className="drop-shadow-md overflow-visible select-none"
              style={{ width: "120px", height: "120px", display: "block" }}
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Plate / Stand Base */}
              <ellipse cx="60" cy="106" rx="46" ry="7" fill="#F3EDE9" stroke="#7A3E2D" strokeWidth="2" />
              <path d="M50 106 L53 113 L67 113 L70 106 Z" fill="#EDCDBE" stroke="#7A3E2D" strokeWidth="1.8" />

              {/* Cake Bottom Tier */}
              <rect x="24" y="68" width="72" height="34" rx="6" fill="#FFFFFF" stroke="#7A3E2D" strokeWidth="2" />

              {/* Cake Bottom Filling Layer (Pastel Pink) */}
              <path
                d="M25 84 C34 87 40 82 50 85 C60 88 66 83 75 85 C84 87 90 83 95 84"
                stroke="#EDCDBE"
                strokeWidth="4"
                strokeLinecap="round"
              />

              {/* Buttercream Scallop Drippings */}
              <path
                d="M24 73 C27 76 30 76 33 73 C36 70 39 70 42 73 C45 76 48 76 51 73 C54 70 57 70 60 73 C63 76 66 76 69 73 C72 70 75 70 78 73 C81 76 84 76 87 73 C90 70 93 70 96 73"
                fill="none"
                stroke="#4C0816"
                strokeWidth="2"
                strokeLinecap="round"
              />

              {/* Cake Top Tier (Cute Mini Tier) */}
              <rect x="36" y="44" width="48" height="25" rx="5" fill="#FFF8F4" stroke="#7A3E2D" strokeWidth="2" />
              <path
                d="M37 56 C44 58 50 54 58 56 C66 58 72 55 83 56"
                stroke="#EDCDBE"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Glossy Red Strawberry with Fresh Green Leaves */}
              <path d="M60 41 C56 38 52 39 50 41 C54 42 57 43 60 41 Z" fill="#2D6A4F" />
              <path d="M60 41 C64 38 68 39 70 41 C66 42 63 43 60 41 Z" fill="#2D6A4F" />
              <path
                d="M54 44 C53 49 57 53 60 54 C63 53 67 49 66 44 C65 41 55 41 54 44 Z"
                fill="#8B1528"
                stroke="#4C0816"
                strokeWidth="1.2"
              />
              <circle cx="58" cy="46" r="0.7" fill="#C9A45C" />
              <circle cx="62" cy="47" r="0.7" fill="#C9A45C" />
              <circle cx="60" cy="50" r="0.7" fill="#C9A45C" />

              {/* Birthday Candle Stick (Golden Stripe) */}
              <rect x="58" y="24" width="4" height="20" rx="1.5" fill="#C9A45C" stroke="#7A3E2D" strokeWidth="1.2" />
              <line x1="58.5" y1="28" x2="61.5" y2="30" stroke="#FFFFFF" strokeWidth="1" />
              <line x1="58.5" y1="34" x2="61.5" y2="36" stroke="#FFFFFF" strokeWidth="1" />

              {/* Candle Wick */}
              <line x1="60" y1="24" x2="60" y2="21" stroke="#4C0816" strokeWidth="1.2" strokeLinecap="round" />

              {/* Animated Flickering Candle Flame in Warm Gold */}
              <g className="animate-flame">
                <path
                  d="M60 6 C56 12 55 16 57 19 C58.5 21 61.5 21 63 19 C65 16 64 12 60 6 Z"
                  fill="#C9A45C"
                  opacity="0.95"
                />
                <path
                  d="M60 10 C58 13.5 58 16 59 18 C59.5 19 60.5 19 61 18 C62 16 62 13.5 60 10 Z"
                  fill="#FFF8F4"
                />
              </g>

              {/* Golden Accent Accoutrements Around Cake */}
              <path d="M20 54 Q20 58 16 58 Q20 58 20 62 Q20 58 24 58 Q20 58 20 54 Z" fill="#C9A45C" />
              <path d="M98 48 Q98 51 95 51 Q98 51 98 54 Q98 51 101 51 Q98 51 98 48 Z" fill="#C9A45C" />
            </svg>
          </div>
        </div>

        {/* Brand Typography Section */}
        <div className="space-y-2 mb-8">
          <h1 className="font-headline text-4xl sm:text-5xl lg:text-[52px] font-bold text-[#4C0816] tracking-tight leading-tight">
            CustomCakeAI
          </h1>
          <p className="font-sans text-sm sm:text-base text-[#4C0816]/80 font-medium tracking-wide">
            {locale === "vi"
              ? "Bánh Sinh Nhật Thủ Công Làm Mới Mỗi Ngày"
              : "Bespoke Birthday Cakes Made Fresh With Love"}
          </p>
        </div>

        {/* Rotating Clock & Status Ticker with Indicator Dots (Per Stitch GD-00) */}
        <div className="flex flex-col items-center justify-center gap-3">
          {/* Delicate Circular Bakery Clock / Rotating Whisk Loader (36px) */}
          <div
            className="relative rounded-full bg-white border-[1.5px] border-[#C9A45C] shadow-sm flex items-center justify-center"
            style={{ width: "36px", height: "36px" }}
          >
            {/* Clock Face Ticks */}
            <div className="absolute inset-0 flex items-start justify-center pt-0.5">
              <div className="w-0.5 h-1 bg-[#C9A45C]/60 rounded-full"></div>
            </div>
            <div className="absolute inset-0 flex items-end justify-center pb-0.5">
              <div className="w-0.5 h-1 bg-[#C9A45C]/60 rounded-full"></div>
            </div>
            <div className="absolute inset-0 flex items-center justify-start pl-0.5">
              <div className="h-0.5 w-1 bg-[#C9A45C]/60 rounded-full"></div>
            </div>
            <div className="absolute inset-0 flex items-center justify-end pr-0.5">
              <div className="h-0.5 w-1 bg-[#C9A45C]/60 rounded-full"></div>
            </div>

            {/* Center Pivot Dot */}
            <div className="w-1.5 h-1.5 rounded-full bg-[#4C0816] z-10" style={{ backgroundColor: "#4C0816" }}></div>

            {/* Clock Minute Hand (Smooth Rotating) */}
            <div className="absolute w-full h-full flex items-center justify-center animate-spin-fast pointer-events-none">
              <div className="w-0.5 h-3 bg-[#4C0816] rounded-full -translate-y-1.5" style={{ backgroundColor: "#4C0816" }}></div>
            </div>

            {/* Clock Hour Hand */}
            <div className="absolute w-full h-full flex items-center justify-center animate-spin-clock pointer-events-none">
              <div className="w-[1px] h-2 bg-[#C9A45C] rounded-full -translate-y-1" style={{ backgroundColor: "#C9A45C" }}></div>
            </div>
          </div>

          {/* Friendly Bakery Status Texts Cycling Smoothly */}
          <div className="h-6 flex items-center justify-center">
            <p
              className="font-sans text-xs sm:text-[13px] font-semibold text-[#7A3E2D] tracking-wide transition-all duration-300"
              style={{ color: "#7A3E2D", fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            >
              {bakingStatuses[statusIndex]}
            </p>
          </div>

          {/* Micro Progress Indicator Dot Ribbon */}
          <div className="flex items-center gap-1.5">
            {bakingStatuses.map((_, idx) => (
              <span
                key={idx}
                className={`rounded-full transition-all duration-300 ${
                  idx === statusIndex
                    ? "w-2.5 h-1.5 bg-[#4C0816]"
                    : "w-1.5 h-1.5 bg-[#EDCDBE]"
                }`}
                style={{
                  backgroundColor: idx === statusIndex ? "#4C0816" : "#EDCDBE",
                  width: idx === statusIndex ? "10px" : "6px",
                  height: "6px",
                  display: "inline-block",
                }}
              />
            ))}
          </div>
        </div>
      </main>

      {/* 5. Bottom Utility & Quality Anchor (Per Stitch GD-00) */}
      <footer className="relative z-10 w-full px-6 py-6 text-center max-w-7xl mx-auto">
        <p className="text-xs text-[#4C0816]/60 font-medium tracking-wide">
          {locale === "vi"
            ? "Nướng tươi mỗi ngày tại Đà Nẵng • Chất lượng thủ công"
            : "Baked Fresh Daily in Da Nang • Handcrafted Quality"}
        </p>
        <p className="text-[11px] text-[#7A3E2D]/50 mt-1">
          {locale === "vi"
            ? "© 2026 CustomCakeAI Atelier. Bảo lưu mọi quyền."
            : "© 2026 CustomCakeAI Atelier. All rights reserved."}
        </p>
      </footer>
    </div>
  );
}
