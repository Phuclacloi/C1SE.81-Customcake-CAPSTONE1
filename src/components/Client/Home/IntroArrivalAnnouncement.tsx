"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Icon from "@/components/Common/Icon";

export interface IntroArrivalAnnouncementProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly autoDismissSeconds?: number;
}

export default function IntroArrivalAnnouncement({
  isOpen,
  onClose,
  autoDismissSeconds = 10,
}: IntroArrivalAnnouncementProps) {
  const [secondsRemaining, setSecondsRemaining] = useState(autoDismissSeconds);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setSecondsRemaining(autoDismissSeconds);
      return;
    }

    if (isHovered) return; // Pause countdown while reading

    const interval = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          onClose();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isOpen, isHovered, onClose, autoDismissSeconds]);

  if (!isOpen) return null;

  const progressPercentage = (secondsRemaining / autoDismissSeconds) * 100;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome Letter from CustomCakeAI Atelier"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/55 backdrop-blur-xs animate-in fade-in duration-300"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Stationery Parchment Letter Container */}
      <div
        className="w-full max-w-lg bg-[#FDFBF7] rounded-3xl border border-[#C9A45C]/45 shadow-[0_24px_70px_rgba(40,0,6,0.25)] relative overflow-hidden animate-in zoom-in-95 duration-200 select-none"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Subtle Decorative Inner Border (Luxury Stationery Frame) */}
        <div className="absolute inset-3 border border-[#7A3E2D]/15 rounded-2xl pointer-events-none" />

        {/* Delicate Corner Accents */}
        <div className="absolute top-4 left-4 w-2.5 h-2.5 border-t-2 border-l-2 border-[#C9A45C]/60 pointer-events-none" />
        <div className="absolute top-4 right-4 w-2.5 h-2.5 border-t-2 border-r-2 border-[#C9A45C]/60 pointer-events-none" />
        <div className="absolute bottom-4 left-4 w-2.5 h-2.5 border-b-2 border-l-2 border-[#C9A45C]/60 pointer-events-none" />
        <div className="absolute bottom-4 right-4 w-2.5 h-2.5 border-b-2 border-r-2 border-[#C9A45C]/60 pointer-events-none" />

        {/* Minimal Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close letter"
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-[#7A3E2D]/10 hover:bg-[#7A3E2D]/20 text-[#71594D] hover:text-[#4C0816] flex items-center justify-center transition-colors cursor-pointer z-20"
        >
          <Icon name="close" className="text-[16px]" />
        </button>

        {/* Letter Content Area */}
        <div className="p-7 sm:p-9 pt-8 sm:pt-9 space-y-5 text-left relative z-10">
          {/* Top Wax Seal & Header Crest */}
          <div className="flex flex-col items-center text-center space-y-2">
            {/* Embossed Gold Wax Seal */}
            <div className="relative">
              <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#E6C987] via-[#C9A45C] to-[#8C6926] shadow-md flex items-center justify-center border-2 border-[#FFFDF9] ring-2 ring-[#C9A45C]/35">
                <span className="material-symbols-outlined text-[#FFFDF9] text-[26px] drop-shadow-xs">
                  cake
                </span>
              </div>
              <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-4 h-2 bg-[#8C6926]/40 rounded-b-full blur-[1px]" />
            </div>

            {/* Atelier Crest Subtext */}
            <div className="space-y-0.5 pt-1">
              <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-[#C9A45C] block">
                Bespoke Atelier • Da Nang
              </span>
              <h2 className="font-headline text-2xl sm:text-[26px] font-extrabold text-[#280006] tracking-tight">
                Welcome to CustomCakeAI
              </h2>
            </div>
          </div>

          {/* Letter Body Opening */}
          <div className="space-y-3 pt-1">
            <p className="text-xs font-serif italic text-[#71594D]">
              Dearest Guest &amp; Celebration Patron,
            </p>
            <p className="text-xs sm:text-[13px] text-[#544243] leading-relaxed">
              We are delighted to welcome you to our artisanal cake studio. To ensure every handcrafted tier reaches your celebration in immaculate perfection, please take a moment with our two atelier service notes:
            </p>
          </div>

          {/* Clean Stationery Notes (Cream-toned, zero heavy red) */}
          <div className="space-y-2.5">
            {/* Note 1: Order Window */}
            <div className="p-3.5 rounded-xl bg-[#F7F2EB] border border-[#7A3E2D]/15 flex items-start gap-3">
              <span className="material-symbols-outlined text-[#C9A45C] text-[20px] shrink-0 mt-0.5">
                calendar_month
              </span>
              <div className="space-y-0.5">
                <h4 className="text-xs font-bold text-[#280006] font-headline">
                  Same-Day Bakes &amp; 30-Day Advance Booking
                </h4>
                <p className="text-[11px] text-[#544243] leading-snug">
                  Fresh celebration orders are baked within <strong>4–6 hours</strong>, and milestone bespoke designs may be reserved up to <strong>1 month ahead</strong>.
                </p>
              </div>
            </div>

            {/* Note 2: Delivery & Pickup */}
            <div className="p-3.5 rounded-xl bg-[#F7F2EB] border border-[#7A3E2D]/15 flex items-start gap-3">
              <span className="material-symbols-outlined text-[#2D6A4F] text-[20px] shrink-0 mt-0.5">
                local_shipping
              </span>
              <div className="space-y-0.5">
                <h4 className="text-xs font-bold text-[#280006] font-headline">
                  Temperature-Controlled Delivery (&le; 10 km)
                </h4>
                <p className="text-[11px] text-[#544243] leading-snug">
                  Doorstep courier transit is dedicated to addresses within <strong>10 km</strong> to safeguard delicate buttercream layers. Complimentary self-pickup is always welcomed at our counter.
                </p>
              </div>
            </div>
          </div>

          {/* Sign-off & Signature */}
          <div className="pt-2 flex items-center justify-between border-t border-[#7A3E2D]/15 text-[#71594D]">
            <div className="flex flex-col">
              <span className="text-[10px] text-[#71594D]/75">Handcrafted with care,</span>
              <span className="font-headline font-bold text-xs text-[#4C0816] italic">
                CustomCakeAI Atelier Team
              </span>
            </div>
            <span className="text-[10px] font-mono text-[#71594D]/70">
              Da Nang City
            </span>
          </div>

          {/* Letter Action CTA */}
          <div className="pt-1 flex flex-col sm:flex-row items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:flex-1 h-11 rounded-xl bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] text-xs font-bold tracking-wide transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer border border-[#C9A45C]/30 active:scale-95"
            >
              <span>Read &amp; Enter Atelier</span>
              <Icon name="arrow_forward" className="text-[15px]" />
            </button>
            <Link
              href="/menu"
              onClick={onClose}
              className="w-full sm:w-auto px-5 h-11 rounded-xl bg-white hover:bg-[#F7F2EB] border border-[#7A3E2D]/25 text-[#4C0816] text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Icon name="menu_book" className="text-[16px]" />
              <span>View Cake Menu</span>
            </Link>
          </div>
        </div>

        {/* Hairline Gold Leaf Countdown Progress */}
        <div className="w-full h-1 bg-[#F3EDE9] overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#E2C078] via-[#C9A45C] to-[#4C0816] transition-all duration-1000 ease-linear"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
      </div>
    </div>
  );
}
