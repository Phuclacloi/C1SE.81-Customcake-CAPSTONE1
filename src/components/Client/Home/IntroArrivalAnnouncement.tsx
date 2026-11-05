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
  autoDismissSeconds = 14,
}: IntroArrivalAnnouncementProps) {
  // Animation state machine:
  // "sealed" (closed envelope) -> "unfolding" (flap flips open) -> "letter_extracted" (letter slides up out of envelope)
  const [animState, setAnimState] = useState<"sealed" | "unfolding" | "letter_extracted">("sealed");
  const [secondsRemaining, setSecondsRemaining] = useState(autoDismissSeconds);
  const [isHovered, setIsHovered] = useState(false);

  // Cinematic opening sequence when modal mounts
  useEffect(() => {
    if (!isOpen) {
      setAnimState("sealed");
      setSecondsRemaining(autoDismissSeconds);
      return;
    }

    // Phase 1: Sealed envelope presents on screen (starts at 0ms)
    // Phase 2: Top triangular flap breaks wax seal and flips open 180 degrees at 300ms
    const t1 = setTimeout(() => {
      setAnimState("unfolding");
    }, 300);

    // Phase 3: Letter physically glides UP out of the envelope pocket into reading position at 750ms
    const t2 = setTimeout(() => {
      setAnimState("letter_extracted");
    }, 750);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [isOpen, autoDismissSeconds]);

  // Countdown timer once the letter is extracted and readable
  useEffect(() => {
    if (!isOpen || animState !== "letter_extracted") return;
    if (isHovered) return; // Pause countdown while customer is reading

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
  }, [isOpen, animState, isHovered, onClose]);

  if (!isOpen) return null;

  const isFlapFlipped = animState === "unfolding" || animState === "letter_extracted";
  const isLetterRevealed = animState === "letter_extracted";
  const progressPercentage = (secondsRemaining / autoDismissSeconds) * 100;

  // Clicking directly on the sealed envelope triggers instant opening
  const handleEnvelopeClick = () => {
    if (animState === "sealed") {
      setAnimState("unfolding");
      setTimeout(() => setAnimState("letter_extracted"), 400);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome Letter from CustomCakeAI Atelier"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/65 backdrop-blur-xs animate-in fade-in duration-300"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* 3D Perspective Stage for Envelope & Sliding Letter */}
      <div
        className="relative w-full max-w-lg flex flex-col items-center justify-center select-none"
        style={{ perspective: "1400px" }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* ================================================================= */}
        {/* ENVELOPE SHELL: Pocket, Flaps & Wax Seal                          */}
        {/* ================================================================= */}
        <div
          onClick={handleEnvelopeClick}
          className={`relative w-full max-w-[480px] h-[300px] transition-all duration-700 ease-out cursor-pointer ${
            isLetterRevealed
              ? "translate-y-48 sm:translate-y-52 opacity-30 scale-95 pointer-events-none"
              : "translate-y-0 opacity-100 scale-100"
          }`}
        >
          {/* 1. Envelope Back Wall & Interior Lining */}
          <div className="absolute inset-0 bg-[#E8DED2] rounded-3xl border border-[#D1C3B2] shadow-2xl overflow-hidden">
            {/* Soft Warm Rose/Cream Lining inside pocket */}
            <div className="absolute inset-x-3 top-3 bottom-0 bg-[#F5EBE5] rounded-t-2xl border-t border-x border-[#DECFC4]" />
          </div>

          {/* 2. Top Triangular Flap (Folds down when sealed, flips up 180° when opened) */}
          <div
            className="absolute top-0 left-0 right-0 h-36 origin-top transition-transform duration-600 ease-in-out z-30"
            style={{
              transformStyle: "preserve-3d",
              transform: isFlapFlipped ? "rotateX(180deg)" : "rotateX(0deg)",
            }}
          >
            {/* Flap Outer (Front-facing when closed, with Gold Wax Seal) */}
            <div
              className="absolute inset-0 bg-[#E2D6C6] border-b border-[#C4B5A2] flex flex-col items-center justify-center shadow-sm"
              style={{
                clipPath: "polygon(0 0, 100% 0, 50% 100%)",
                backfaceVisibility: "hidden",
              }}
            >
              {/* Embossed Antique Gold Wax Seal */}
              <div className="w-13 h-13 rounded-full bg-gradient-to-br from-[#E6CA8A] via-[#C9A45C] to-[#8C6926] shadow-md flex items-center justify-center border-2 border-[#FAF4EC] mb-5 ring-2 ring-[#C9A45C]/30 animate-pulse">
                <span className="material-symbols-outlined text-[#FFFDF9] text-[22px] drop-shadow-xs">
                  cake
                </span>
              </div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-[#7A3E2D]/80 -mt-3 mb-2 font-mono">
                Click to Open
              </span>
            </div>

            {/* Flap Inner (Shown when flipped up) */}
            <div
              className="absolute inset-0 bg-[#F5EBE5] border-t border-[#DECFC4]"
              style={{
                clipPath: "polygon(0 0, 100% 0, 50% 100%)",
                backfaceVisibility: "hidden",
                transform: "rotateX(180deg)",
              }}
            />
          </div>

          {/* 3. Envelope Front Pocket (Lower triangular folds that hold the letter) */}
          <div
            className="absolute inset-x-0 bottom-0 h-44 z-20 pointer-events-none"
            style={{
              clipPath: "polygon(0 100%, 0 25%, 50% 0, 100% 25%, 100% 100%)",
              background: "linear-gradient(to top, #EDE4D8, #DFD3C3)",
              borderBottomLeftRadius: "24px",
              borderBottomRightRadius: "24px",
            }}
          >
            {/* Subtle pocket shadow */}
            <div className="w-full h-full border-t border-[#C4B5A2]/60 shadow-inner" />
          </div>
        </div>

        {/* ================================================================= */}
        {/* THE LETTER SHEET: Slides UP out of envelope into reading view     */}
        {/* ================================================================= */}
        <div
          className={`absolute top-0 w-full max-w-[490px] bg-[#FFFDF9] rounded-3xl border border-[#E6D7C8] shadow-[0_24px_70px_rgba(40,0,6,0.25)] overflow-hidden transition-all duration-700 ease-out z-40 ${
            isLetterRevealed
              ? "translate-y-0 opacity-100 scale-100 pointer-events-auto"
              : "translate-y-28 opacity-0 scale-90 pointer-events-none"
          }`}
        >
          {/* Delicate Stationery Double Hairline Frame */}
          <div className="absolute inset-3 border border-[#7A3E2D]/12 rounded-2xl pointer-events-none" />

          {/* Minimal Close Button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close letter"
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#7A3E2D]/10 hover:bg-[#7A3E2D]/20 text-[#71594D] hover:text-[#4C0816] flex items-center justify-center transition-colors cursor-pointer z-50"
          >
            <Icon name="close" className="text-[16px]" />
          </button>

          {/* Letter Body Container */}
          <div className="p-7 sm:p-9 pt-7 space-y-4 text-left relative z-10">
            {/* Letterhead Crest */}
            <div className="flex flex-col items-center text-center space-y-1.5 pb-2 border-b border-[#7A3E2D]/15">
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#F7F2EB] border border-[#7A3E2D]/15 text-[#C9A45C] text-[10px] font-bold uppercase tracking-[0.2em]">
                <span className="material-symbols-outlined text-[13px]">mail</span>
                <span>Atelier Service Letter</span>
              </div>
              <h2 className="font-headline text-2xl sm:text-[26px] font-bold text-[#280006] tracking-tight">
                Welcome to CustomCakeAI
              </h2>
            </div>

            {/* Salutation & Opening */}
            <div className="space-y-1.5">
              <p className="text-xs font-serif italic text-[#71594D]">
                Dear Valued Guest,
              </p>
              <p className="text-xs sm:text-[13px] text-[#544243] leading-relaxed">
                We are delighted to welcome you to our bespoke cake studio. Before designing your custom cake, please take note of our two primary operational guidelines:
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
                    Doorstep courier transit is dedicated within <strong>10 km</strong> from 439 Phan Chau Trinh. Self-pickup at our counter is always <strong>100% complimentary</strong>.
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
                439 Phan Chau Trinh, Da Nang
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
