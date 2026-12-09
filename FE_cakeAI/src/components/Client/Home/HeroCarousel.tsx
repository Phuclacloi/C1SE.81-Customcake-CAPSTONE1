"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import Icon from "@/components/Common/Icon";
import { HeroSlideData } from "./types";
import { SOCIAL_PROOF_AVATARS } from "./homeData";
import { useClientTranslation } from "@/i18n/useClientTranslation";

export interface HeroCarouselProps {
  readonly slides: HeroSlideData[];
  readonly currentSlide: number;
  readonly onRotate: (delta: number) => void;
  readonly onSetSlide: (index: number) => void;
  readonly className?: string;
  readonly fitStage?: boolean;
}

const VI_SLIDE_COPY: Record<
  number,
  { eyebrow: string; heading: string; subheading: string; price: string }
> = {
  0: {
    eyebrow: "TIỆM BÁNH THỦ CÔNG • ĐÀ NẴNG",
    heading: "BÁNH SINH NHẬT TƯƠI MỖI NGÀY",
    subheading:
      "Tự tay thiết kế chiếc bánh mơ ước trên góc vẽ 2D, hoặc chọn ngay các mẫu bánh thủ công nướng tươi mỗi sáng.",
    price: "Từ 250.000 VND",
  },
  1: {
    eyebrow: "SÔ-CÔ-LA BỈ THỦ CÔNG • ĐÀ NẴNG",
    heading: "BÁNH SINH NHẬT TƯƠI MỖI NGÀY",
    subheading:
      "Tự tay thiết kế chiếc bánh mơ ước trên góc vẽ 2D, hoặc chọn ngay các mẫu bánh thủ công nướng tươi mỗi sáng.",
    price: "Từ 320.000 VND",
  },
  2: {
    eyebrow: "PHONG CÁCH HÀN QUỐC • ĐÀ NẴNG",
    heading: "BÁNH SINH NHẬT TƯƠI MỖI NGÀY",
    subheading:
      "Tự tay thiết kế chiếc bánh mơ ước trên góc vẽ 2D, hoặc chọn ngay các mẫu bánh thủ công nướng tươi mỗi sáng.",
    price: "Từ 250.000 VND",
  },
};

export default function HeroCarousel({
  slides,
  currentSlide,
  onRotate,
  onSetSlide,
  className = "",
  fitStage = false,
}: HeroCarouselProps) {
  const { locale, t } = useClientTranslation();
  const activeSlide = slides[currentSlide];
  const viCopy = locale === "vi" ? VI_SLIDE_COPY[activeSlide.id] : undefined;
  const isLight = activeSlide.mode === "light";
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  return (
    <section
      id="heroSection"
      style={{ backgroundColor: activeSlide.bg }}
      className={`relative w-full transition-colors duration-700 ease-out overflow-hidden flex flex-col justify-between ${
        fitStage
          ? "h-full min-h-0 py-[clamp(12px,2.5vh,40px)]"
          : "min-h-[720px] lg:min-h-[780px] py-10 lg:py-14"
      } ${className}`}
    >
      {/* 1. Scattered Hand-Drawn SVG Bakery Doodles in Negative Space */}
      <div className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0" aria-hidden="true">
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

        {/* Dynamic Sparkles */}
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

      {/* 2. Central Hero Stage */}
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
              {viCopy?.eyebrow || activeSlide.eyebrow}
            </span>
          </div>

          {/* Main Headline */}
          <h1
            className={`font-headline text-[34px] md:text-[44px] xl:text-[56px] leading-[1.08] font-bold tracking-tight transition-colors duration-500 ${
              isLight ? "text-[#4C0816]" : "text-white"
            }`}
          >
            {viCopy?.heading || activeSlide.heading}
          </h1>

          {/* Subheadline */}
          <p
            className={`text-base md:text-[18px] leading-relaxed max-w-xl transition-colors duration-500 ${
              isLight ? "text-[#544243]" : "text-white/90"
            }`}
          >
            {viCopy?.subheading || activeSlide.subheading}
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
              <span>{locale === "vi" ? "Tự thiết kế bánh ngay" : "Design Your Cake Now"}</span>
              <Icon name="arrow_forward" className="text-[18px]" />
            </Link>

            <Link
              href="/menu"
              className={`inline-flex items-center justify-center font-bold px-8 py-3.5 rounded-full border-2 transition-all duration-200 ${
                isLight
                  ? "border-[#4C0816] text-[#4C0816] hover:bg-[#4C0816]/10"
                  : "border-white text-white hover:bg-white/20"
              }`}
            >
              {t.home.heroExploreMenu}
            </Link>
          </div>

          {/* Social Proof Trust Stack (Strictly Zero Star Reviews) */}
          <div className="pt-4 flex items-center gap-4">
            <div className="flex -space-x-3">
              {SOCIAL_PROOF_AVATARS.map((avatar, idx) => (
                <Image
                  key={idx}
                  className="w-10 h-10 rounded-full object-cover shadow-sm bg-white border-2 border-white/50"
                  alt={avatar.alt}
                  src={avatar.img}
                  width={40}
                  height={40}
                  loading="lazy"
                />
              ))}
            </div>
            <p
              className={`text-sm font-medium transition-colors duration-500 ${
                isLight ? "text-[#4C0816]" : "text-white/90"
              }`}
            >
              {locale === "vi"
                ? "Hơn 3.000 chiếc bánh kỷ niệm đã được làm & giao tận tay tại Đà Nẵng"
                : "3,000+ sweet celebrations handcrafted & delivered in Da Nang"}
            </p>
          </div>
        </div>

        {/* Right Column: 3D Parallax Cake Stage */}
        <div
          className={`lg:col-span-6 flex items-center justify-center relative ${fitStage ? "min-h-0" : "min-h-[380px] md:min-h-[460px]"}`}
          style={{ perspective: "1400px" }}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const px = (e.clientX - rect.left) / rect.width - 0.5;
            const py = (e.clientY - rect.top) / rect.height - 0.5;
            setTilt({ x: px, y: py });
          }}
          onMouseLeave={() => setTilt({ x: 0, y: 0 })}
        >
          <style>{`
            @keyframes heroFloatA { 0%,100% { transform: translate3d(0,0,70px); } 50% { transform: translate3d(0,-12px,70px); } }
            @keyframes heroFloatB { 0%,100% { transform: translate3d(0,0,90px); } 50% { transform: translate3d(0,10px,90px); } }
            @keyframes heroSpin { to { transform: rotate(360deg); } }
            @keyframes heroSpinRev { to { transform: rotate(-360deg); } }
          `}</style>

          {/* Tilting 3D scene */}
          <div
            className={`relative aspect-square select-none ${fitStage ? "h-[min(540px,50svh)]" : "w-full max-w-[540px]"}`}
            style={{
              transformStyle: "preserve-3d",
              transform: `rotateY(${tilt.x * 14}deg) rotateX(${-tilt.y * 12}deg)`,
              transition: "transform 220ms ease-out",
            }}
          >
            {/* Back orbit rings */}
            <div
              className={`absolute -inset-[7%] rounded-full border-2 border-dashed ${isLight ? "border-[#4C0816]/25" : "border-white/30"}`}
              style={{ transform: "translateZ(-60px)", animation: "heroSpin 60s linear infinite" }}
            />
            <div
              className={`absolute -inset-[15%] rounded-full border ${isLight ? "border-[#4C0816]/15" : "border-white/20"}`}
              style={{ transform: "translateZ(-90px)", animation: "heroSpinRev 90s linear infinite" }}
            />

            {/* Soft glow behind the plate */}
            <div
              className="absolute inset-[-4%] rounded-full blur-2xl"
              style={{
                transform: "translateZ(-40px)",
                background: isLight
                  ? "radial-gradient(circle, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0) 70%)"
                  : "radial-gradient(circle, rgba(255,255,255,0.35) 0%, rgba(255,255,255,0) 70%)",
              }}
            />

            {/* Plate disc with crossfading cakes */}
            <div
              className={`absolute inset-0 rounded-full overflow-hidden border-[6px] ${
                isLight ? "border-white" : "border-white/90"
              } shadow-[0_40px_80px_-10px_rgba(0,0,0,0.45),inset_0_0_40px_rgba(0,0,0,0.08)]`}
              style={{
                transform: "translateZ(30px)",
                background: "radial-gradient(circle at 35% 30%, #ffffff 0%, #f6ece6 100%)",
              }}
            >
              {slides.map((slide, index) => {
                const isActive = index === currentSlide;
                return (
                  <Image
                    key={slide.id}
                    src={slide.img}
                    alt={slide.alt}
                    fill
                    sizes="(max-width: 768px) 100vw, 1080px"
                    quality={95}
                    className={`object-cover transition-opacity duration-700 ease-in-out ${
                      isActive ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
                    }`}
                    priority={index === 0}
                  />
                );
              })}
              {/* Glass highlight */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    "linear-gradient(135deg, rgba(255,255,255,0.35) 0%, rgba(255,255,255,0) 38%)",
                }}
              />
            </div>

            {/* Floating badge: top */}
            <div
              className={`absolute top-[6%] -right-[4%] z-20 text-xs px-3.5 py-1.5 rounded-full border-2 shadow-xl font-semibold flex items-center gap-1.5 backdrop-blur-md ${
                isLight
                  ? "bg-white/85 text-[#4C0816] border-[#7A3E2D]"
                  : "bg-white/25 text-white border-white"
              }`}
              style={{ animation: "heroFloatA 5s ease-in-out infinite" }}
            >
              <Icon name="eco" className="text-[16px] text-[#ffdea4]" />
              <span>{locale === "vi" ? "Làm mới mỗi ngày tại Đà Nẵng" : "Handcrafted Daily in Da Nang"}</span>
            </div>

            {/* Floating badge: price */}
            <div
              className={`absolute bottom-[8%] -left-[3%] z-20 font-bold text-sm px-5 py-2 rounded-full shadow-xl tabular-nums ${
                isLight ? "bg-[#4C0816] text-white" : "bg-white text-[#4C0816]"
              }`}
              style={{ animation: "heroFloatB 6s ease-in-out infinite" }}
            >
              {viCopy?.price || activeSlide.price}
            </div>
          </div>

          {/* Ground shadow */}
          <div
            className="absolute bottom-[2%] left-1/2 -translate-x-1/2 w-[60%] h-6 rounded-full bg-black/35 blur-xl pointer-events-none"
            style={{ transform: `translateX(calc(-50% + ${tilt.x * 24}px))` }}
          />
        </div>
      </div>

      {/* 3. External Carousel Navigation Controls Pill */}
      <div className={`relative z-20 w-full max-w-[1440px] mx-auto px-6 md:px-12 flex items-center justify-center pb-2 ${fitStage ? "pt-2" : "pt-6"}`}>
        <div
          className={`inline-flex items-center gap-4 backdrop-blur-md px-6 py-2.5 rounded-full shadow-lg transition-all duration-500 ${
            isLight ? "bg-[#4C0816]/10" : "bg-white/20"
          }`}
        >
          {/* Prev Button */}
          <button
            type="button"
            aria-label={locale === "vi" ? "Xem mẫu bánh trước" : "Previous cake showcase"}
            onClick={() => onRotate(-1)}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-all active:scale-90 ${
              isLight
                ? "text-[#4C0816] bg-[#4C0816]/15 hover:bg-[#4C0816]/25"
                : "text-white bg-white/20 hover:bg-white/40"
            }`}
          >
            <Icon name="chevron_left" className="text-[20px]" />
          </button>

          {/* Pagination Indicators */}
          <div className="flex items-center gap-2 px-2">
            {slides.map((slide, idx) => {
              const isActive = idx === currentSlide;
              return (
                <button
                  key={slide.id}
                  type="button"
                  aria-label={`Slide ${idx + 1}: ${slide.name}`}
                  onClick={() => onSetSlide(idx)}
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
            aria-label={locale === "vi" ? "Xem mẫu bánh tiếp theo" : "Next cake showcase"}
            onClick={() => onRotate(1)}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-all active:scale-90 ${
              isLight
                ? "text-[#4C0816] bg-[#4C0816]/15 hover:bg-[#4C0816]/25"
                : "text-white bg-white/20 hover:bg-white/40"
            }`}
          >
            <Icon name="chevron_right" className="text-[20px]" />
          </button>
        </div>
      </div>
    </section>
  );
}