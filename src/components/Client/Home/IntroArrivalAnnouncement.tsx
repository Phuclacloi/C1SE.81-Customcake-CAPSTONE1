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
  autoDismissSeconds = 12,
}: IntroArrivalAnnouncementProps) {
  // Animation stages: "sealed" -> "opening" -> "opened"
  const [stage, setStage] = useState<"sealed" | "opening" | "opened">("sealed");
  const [secondsRemaining, setSecondsRemaining] = useState(autoDismissSeconds);
  const [isHovered, setIsHovered] = useState(false);

  // Smooth opening sequence when modal mounts
  useEffect(() => {
    if (!isOpen) {
      setStage("sealed");
      setSecondsRemaining(autoDismissSeconds);
      return;
    }

    // Step 1: Envelope flap begins to open smoothly at 250ms
    const t1 = setTimeout(() => {
      setStage("opening");
    }, 250);

    // Step 2: Letter slides up out of the envelope pocket into clear reading view at 650ms
    const t2 = setTimeout(() => {
      setStage("opened");
    }, 650);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [isOpen, autoDismissSeconds]);

  // Countdown timer (only active once letter is opened)
  useEffect(() => {
    if (!isOpen || stage !== "opened") return;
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
  }, [isOpen, stage, isHovered, onClose]);

  if (!isOpen) return null;

  const isFlapOpen = stage === "opening" || stage === "opened";
  const isLetterOut = stage === "opened";
  const progressPercentage = (secondsRemaining / autoDismissSeconds) * 100;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome Letter from CustomCakeAI Atelier"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-xs animate-in fade-in duration-300"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* 3D Perspective Container for Envelope Unfolding & Letter Slide */}
      <div
        className="relative w-full max-w-lg flex flex-col items-center justify-center"
        style={{ perspective: "1200px" }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* ================================================================= */}
        {/* 1. ENVELOPE SHELL (Behind the letter, based on user reference)     */}
        {/* ================================================================= */}
        <div
          className={`absolute bottom-0 w-full max-w-[460px] h-60 bg-[#EAE2D5] rounded-3xl border border-[#D5C7B7] shadow-2xl transition-all duration-700 ease-out pointer-events-none ${
            isLetterOut ? "translate-y-20 opacity-35 scale-95" : "translate-y-0 opacity-100 scale-100"
          }`}
        >
          {/* Envelope Pocket Interior Lining (Soft Rose Tint) */}
          <div className="absolute inset-x-4 top-2 h-24 bg-[#F6EEE8] rounded-t-2xl border-t border-x border-[#DECFC4]/60" />

          {/* Envelope Top Flap (Flips open 180 degrees) */}
          <div
            className="absolute -top-px left-0 right-0 h-28 origin-top transition-transform duration-500 ease-in-out z-10"
            style={{
              transformStyle: "preserve-3d",
              transform: isFlapOpen ? "rotateX(180deg)" : "rotateX(0deg)",
            }}
          >
            {/* Flap Outer Face with Wax Seal */}
            <div
              className="absolute inset-0 bg-[#E2D8CA] border-b border-[#C8BBAA] flex items-center justify-center"
              style={{
                clipPath: "polygon(0 0, 100% 0, 50% 100%)",
                backfaceVisibility: "hidden",
              }}
            >
              <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#E2C078] via-[#C9A45C] to-[#8C6926] shadow-md flex items-center justify-center border-2 border-[#FAF4EC] mb-3">
                <span className="material-symbols-outlined text-[#FFFDF9] text-[20px]">
                  cake
                </span>
              </div>
            </div>

            {/* Flap Inner Face (Shown when opened) */}
            <div
              className="absolute inset-0 bg-[#F6EEE8] border-t border-[#DECFC4]"
              style={{
                clipPath: "polygon(0 0, 100% 0, 50% 100%)",
                backfaceVisibility: "hidden",
                transform: "rotateX(180deg)",
              }}
            />
          </div>
        </div>

        {/* ================================================================= */}
        {/* 2. THE LETTER SHEET (Slides up out of envelope into reading view)  */}
        {/* ================================================================= */}
        <div
          className={`relative z-20 w-full bg-[#FFFDF9] rounded-3xl border border-[#E6D7C8] shadow-[0_24px_70px_rgba(40,0,6,0.22)] overflow-hidden transition-all duration-700 ease-out ${
            isLetterOut
              ? "translate-y-0 opacity-100 scale-100 pointer-events-auto"
              : "translate-y-16 opacity-30 scale-95 pointer-events-none"
          }`}
        >
          {/* Delicate Stationery Double Hairline Frame */}
          <div className="absolute inset-3 border border-[#7A3E2D]/12 rounded-2xl pointer-events-none" />

          {/* Minimal Close Button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close letter"
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#7A3E2D]/10 hover:bg-[#7A3E2D]/20 text-[#71594D] hover:text-[#4C0816] flex items-center justify-center transition-colors cursor-pointer z-30"
          >
            <Icon name="close" className="text-[16px]" />
          </button>

          {/* Letter Body Container */}
          <div className="p-7 sm:p-9 pt-7 space-y-4 text-left relative z-10">
            {/* Letterhead Crest */}
            <div className="flex flex-col items-center text-center space-y-1.5 pb-2 border-b border-[#7A3E2D]/15">
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#F7F2EB] border border-[#7A3E2D]/15 text-[#C9A45C] text-[10px] font-bold uppercase tracking-[0.2em]">
                <span className="material-symbols-outlined text-[14px]">mail</span>
                <span>Atelier Service Letter</span>
              </div>
              <h2 className="font-headline text-2xl sm:text-[26px] font-bold text-[#280006] tracking-tight">
                Welcome to CustomCakeAI
              </h2>
            </div>

            {/* Salutation & Opening Paragraph */}
            <div className="space-y-1.5">
              <p className="text-xs font-serif italic text-[#71594D]">
                Dear Valued Guest,
              </p>
              <p className="text-xs sm:text-[13px] text-[#544243] leading-relaxed">
                We are delighted to welcome you to our bespoke cake studio. Before you begin designing your custom creation, please take note of our two primary operational guidelines:
              </p>
            </div>

            {/* Clean Letter Notes (Warm cream paper aesthetic, zero heavy colors) */}
            <div className="space-y-2.5 pt-1">
              {/* Note 1: Baking Window */}
              <div className="p-3.5 rounded-xl bg-[#F7F2EB] border border-[#7A3E2D]/12 flex items-start gap-3">
                <span className="material-symbols-outlined text-[#92400E] text-[20px] shrink-0 mt-0.5">
                  calendar_month
                </span>
                <div className="space-y-0.5">
                  <h4 className="text-xs font-bold text-[#280006] font-headline">
                    Same-Day Fresh Bakes &amp; 30-Day Advance Booking
                  </h4>
                  <p className="text-[11px] text-[#544243] leading-snug">
                    Fresh orders are baked within <strong>4–6 hours</strong>. Milestone celebrations can be scheduled up to <strong>1 month in advance</strong>.
                  </p>
                </div>
              </div>

              {/* Note 2: Delivery & Pickup */}
              <div className="p-3.5 rounded-xl bg-[#F7F2EB] border border-[#7A3E2D]/12 flex items-start gap-3">
                <span className="material-symbols-outlined text-[#2D6A4F] text-[20px] shrink-0 mt-0.5">
                  local_shipping
                </span>
                <div className="space-y-0.5">
                  <h4 className="text-xs font-bold text-[#280006] font-headline">
                    Dedicated Courier Delivery within 10 km
                  </h4>
                  <p className="text-[11px] text-[#544243] leading-snug">
                    Doorstep courier transit is dedicated within <strong>10 km</strong> from 439 Phan Châu Trinh. Self-pickup at our counter is always <strong>100% complimentary</strong>.
                  </p>
                </div>
              </div>
            </div>

            {/* Valediction & Signature */}
            <div className="pt-2 flex items-center justify-between border-t border-[#7A3E2D]/12 text-[#71594D]">
              <div className="flex flex-col">
                <span className="text-[10px] text-[#71594D]/75">Warmly from the atelier,</span>
                <span className="font-headline font-bold text-xs text-[#4C0816] italic">
                  CustomCakeAI Team
                </span>
              </div>
              <span className="text-[10px] font-mono text-[#71594D]/70">
                439 Phan Châu Trinh, Đà Nẵng
              </span>
            </div>

            {/* Action CTA Buttons */}
            <div className="pt-1 flex flex-col sm:flex-row items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:flex-1 h-11 rounded-xl bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] text-xs font-bold tracking-wide transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer border border-[#C9A45C]/30 active:scale-95"
              >
                <span>Open Atelier &amp; Explore</span>
                <Icon name="arrow_forward" className="text-[15px]" />
              </button>
              <Link
                href="/menu"
                onClick={onClose}
                className="w-full sm:w-auto px-5 h-11 rounded-xl bg-white hover:bg-[#F7F2EB] border border-[#7A3E2D]/25 text-[#4C0816] text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Icon name="menu_book" className="text-[16px]" />
                <span>Browse Menu</span>
              </Link>
            </div>
          </div>

          {/* Hairline Gold Progress Tracker */}
          <div className="w-full h-1 bg-[#F3EDE9] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#E2C078] via-[#C9A45C] to-[#4C0816] transition-all duration-1000 ease-linear"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
