"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const BAKING_STATUSES = [
  "Warming up the stone deck ovens...",
  "Whipping fresh artisanal strawberry cream...",
  "Lighting handcrafted birthday candles...",
  "Welcome to our sweet atelier in Da Nang!",
];

const TOTAL_DURATION_MS = 4000; // 4 seconds auto-redirect duration

export default function IntroSplashView() {
  const router = useRouter();
  const [elapsed, setElapsed] = useState(0);
  const [isEntering, setIsEntering] = useState(false);
  const navigatedRef = useRef(false);

  // Smooth 4-second auto-timer and progress calculator
  useEffect(() => {
    const startTime = Date.now();

    const interval = setInterval(() => {
      const now = Date.now();
      const currentElapsed = now - startTime;

      if (currentElapsed >= TOTAL_DURATION_MS) {
        setElapsed(TOTAL_DURATION_MS);
        clearInterval(interval);

        // Auto-navigate to /home at exactly 4s
        if (!navigatedRef.current) {
          navigatedRef.current = true;
          setIsEntering(true);
          setTimeout(() => {
            router.push("/home");
          }, 250);
        }
      } else {
        setElapsed(currentElapsed);
      }
    }, 40); // 25 FPS timer update for buttery-smooth progress bar

    return () => clearInterval(interval);
  }, [router]);

  // Compute status index (0 to 3) based on 4-second intervals
  const statusIndex = Math.min(
    Math.floor((elapsed / TOTAL_DURATION_MS) * BAKING_STATUSES.length),
    BAKING_STATUSES.length - 1
  );

  // Compute progress percentage: reaches 100% at ~3.5s so user sees 100% ready state
  const progress = Math.min(100, Math.round((elapsed / 3500) * 100));

  // Compute countdown in seconds: 4s -> 3s -> 2s -> 1s
  const secondsLeft = Math.max(1, Math.ceil((TOTAL_DURATION_MS - elapsed) / 1000));

  const handleEnterImmediate = () => {
    if (navigatedRef.current) return;
    navigatedRef.current = true;
    setIsEntering(true);
    setTimeout(() => {
      router.push("/home");
    }, 200);
  };

  return (
    <div
      className={`min-h-screen w-full relative overflow-hidden bg-[#FFF8F4] text-[#1D1B19] font-sans flex flex-col justify-between selection:bg-[#EDCDBE] selection:text-[#4C0816] transition-all duration-300 ${
        isEntering ? "opacity-30 scale-[0.99]" : "opacity-100 scale-100"
      }`}
    >
      {/* 1. Ambient Luxury Glow Backdrop */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden flex items-center justify-center z-0">
        <div className="w-[620px] h-[620px] rounded-full bg-gradient-to-tr from-[#EDCDBE]/30 via-[#C9A45C]/15 to-transparent blur-3xl"></div>
      </div>

      {/* 2. Floating Bakery Sparkles & Flour Accents */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 select-none">
        <div className="absolute top-16 left-12 lg:left-24 text-[#C9A45C]/40 text-2xl animate-pulse">✦</div>
        <div className="absolute top-24 right-1/4 text-[#EDCDBE] text-xl">♡</div>
        <div className="absolute top-1/2 right-12 lg:right-28 text-[#C9A45C]/35 text-xl animate-pulse">✧</div>
        <div className="absolute bottom-28 left-16 text-[#7A3E2D]/20 text-3xl">✦</div>
        <div className="absolute bottom-20 right-20 text-[#EDCDBE] text-lg">♡</div>
      </div>

      {/* 3. Top Header Bar */}
      <header className="relative z-10 w-full px-6 sm:px-12 pt-6 flex justify-between items-center max-w-7xl mx-auto">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#C9A45C] animate-ping"></span>
          <span className="text-xs font-semibold tracking-wider uppercase text-[#7A3E2D]/80">
            CustomCakeAI • Da Nang Atelier
          </span>
        </div>

        <button
          onClick={handleEnterImmediate}
          className="px-4 py-2 rounded-full border border-[#7A3E2D]/25 bg-white/80 hover:bg-white text-xs font-semibold text-[#4C0816] transition-all hover:shadow-sm flex items-center gap-1.5 active:scale-95 cursor-pointer"
        >
          <span>Skip to Storefront</span>
          <span>➔</span>
        </button>
      </header>

      {/* 4. Centerpiece Showcase */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-4 max-w-xl mx-auto my-auto py-8">
        {/* Animated Celebration Cake Illustration with Candle */}
        <div className="relative mb-6 flex items-center justify-center">
          <div className="w-40 h-40 sm:w-48 sm:h-48 relative flex items-center justify-center">
            <svg
              className="w-full h-full drop-shadow-md select-none transition-transform hover:scale-105 duration-300"
              viewBox="0 0 120 120"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Stand Plate */}
              <ellipse cx="60" cy="106" rx="46" ry="7" fill="#EDCDBE" opacity="0.65" />
              <path d="M55 106 L53 113 L67 113 L65 106 Z" fill="#7A3E2D" opacity="0.4" />
              <ellipse cx="60" cy="113" rx="14" ry="3" fill="#7A3E2D" opacity="0.4" />

              {/* Bottom Tier (Base Cake) */}
              <rect x="25" y="74" width="70" height="30" rx="6" fill="#F3EDE9" stroke="#7A3E2D" strokeWidth="1.5" />
              {/* Frosting Drippings on Base Tier */}
              <path
                d="M25 78 C30 84 35 76 40 82 C45 87 50 78 55 83 C60 88 65 79 70 84 C75 88 80 80 85 83 C90 86 93 80 95 78"
                fill="none"
                stroke="#4C0816"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {/* Top Tier */}
              <rect x="36" y="52" width="48" height="23" rx="5" fill="#FFFFFF" stroke="#7A3E2D" strokeWidth="1.5" />
              {/* Drip Details on Top Tier */}
              <path
                d="M36 56 C40 61 44 55 48 60 C52 64 56 57 60 61 C64 65 68 58 72 61 C76 64 80 58 84 56"
                fill="none"
                stroke="#C9A45C"
                strokeWidth="2"
                strokeLinecap="round"
              />

              {/* Strawberry Accent */}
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

              {/* Birthday Candle Stick */}
              <rect x="58" y="24" width="4" height="20" rx="1.5" fill="#C9A45C" stroke="#7A3E2D" strokeWidth="1.2" />
              <line x1="58.5" y1="28" x2="61.5" y2="30" stroke="#FFFFFF" strokeWidth="1" />
              <line x1="58.5" y1="34" x2="61.5" y2="36" stroke="#FFFFFF" strokeWidth="1" />

              {/* Candle Wick */}
              <line x1="60" y1="24" x2="60" y2="21" stroke="#4C0816" strokeWidth="1.2" strokeLinecap="round" />

              {/* Candle Flame with subtle pulsing */}
              <g className="animate-bounce">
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

              {/* Gold Sparkles */}
              <path d="M20 54 Q20 58 16 58 Q20 58 20 62 Q20 58 24 58 Q20 58 20 54 Z" fill="#C9A45C" />
              <path d="M98 48 Q98 51 95 51 Q98 51 98 54 Q98 51 101 51 Q98 51 98 48 Z" fill="#C9A45C" />
            </svg>
          </div>
        </div>

        {/* Brand Headline Typography */}
        <div className="space-y-3 mb-6">
          <span className="text-[11px] font-bold tracking-widest text-[#C9A45C] uppercase block">
            Haute Pâtisserie &amp; AI Intelligence
          </span>
          <h1 className="font-headline text-4xl sm:text-5xl lg:text-6xl font-bold text-[#4C0816] tracking-tight leading-tight">
            CustomCakeAI
          </h1>
          <p className="font-sans text-sm sm:text-base text-[#4C0816]/80 font-medium max-w-md mx-auto leading-relaxed">
            Where Bespoke 2D Art Meets French Pâtisserie. Baked fresh daily with love in Da Nang.
          </p>
        </div>

        {/* Rotating Oven Clock & Dynamic Status Ticker (Auto-4s Duration) */}
        <div className="flex flex-col items-center justify-center gap-3 w-full max-w-xs mx-auto bg-white/80 backdrop-blur-sm p-5 rounded-2xl border border-[#7A3E2D]/15 shadow-sm mb-6">
          <div className="flex items-center gap-3 w-full">
            {/* Clock Loader */}
            <div className="relative w-8 h-8 rounded-full bg-white border-2 border-[#C9A45C] shadow-inner flex items-center justify-center flex-shrink-0">
              <div className="w-1.5 h-1.5 rounded-full bg-[#4C0816] z-10"></div>
              {/* Spinning Minute Hand */}
              <div className="absolute w-full h-full flex items-center justify-center animate-spin pointer-events-none">
                <div className="w-0.5 h-2.5 bg-[#4C0816] rounded-full -translate-y-1"></div>
              </div>
            </div>

            {/* Dynamic Status Text */}
            <div className="text-left flex-1 min-w-0">
              <span className="text-[10px] text-[#71594D] uppercase font-bold tracking-wider block">
                Stone Oven Deck Status
              </span>
              <p className="text-xs font-bold text-[#7A3E2D] tracking-wide truncate transition-all duration-200">
                {BAKING_STATUSES[statusIndex]}
              </p>
            </div>
          </div>

          {/* Smooth Fast Progress Bar & Auto-redirect Countdown */}
          <div className="w-full space-y-1.5 pt-1">
            <div className="w-full h-2 bg-[#F3EDE9] rounded-full overflow-hidden border border-[#7A3E2D]/10">
              <div
                className="h-full bg-gradient-to-r from-[#C9A45C] to-[#4C0816] rounded-full transition-all duration-150 ease-out"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
            <div className="flex justify-between items-center text-[10px] text-[#71594D] font-mono font-medium">
              <span>{progress >= 100 ? "✓ 100% Ready!" : "Heating oven deck..."}</span>
              <span className="text-[#4C0816] font-bold">Auto-entering in {secondsLeft}s ({progress}%)</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full max-w-sm">
          <button
            onClick={handleEnterImmediate}
            className="w-full py-3.5 px-6 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2 group cursor-pointer"
          >
            <span>Enter Sweet Atelier</span>
            <span className="group-hover:translate-x-1 transition-transform">➔</span>
          </button>

          <Link
            href="/login"
            className="w-full py-3.5 px-6 rounded-full border border-[#7A3E2D]/30 bg-white hover:bg-[#F3EDE9] text-[#4C0816] font-bold text-sm transition-all shadow-sm active:scale-[0.98] text-center"
          >
            Sign In Member
          </Link>
        </div>
      </main>

      {/* 5. Bottom Quality Anchor */}
      <footer className="relative z-10 w-full px-6 py-6 text-center max-w-7xl mx-auto border-t border-[#7A3E2D]/10">
        <p className="text-xs text-[#4C0816]/75 font-medium tracking-wide">
          📍 439 Phan Châu Trinh, Hải Châu, Đà Nẵng • ☎ Hotline: 0774568612
        </p>
        <p className="text-[11px] text-[#7A3E2D]/50 mt-1">
          © 2026 CustomCakeAI Atelier. Crafted for Capstone C1SE.81 (Đại học Duy Tân).
        </p>
      </footer>
    </div>
  );
}
