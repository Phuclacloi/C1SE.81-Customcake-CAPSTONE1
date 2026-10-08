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
  autoDismissSeconds = 9,
}: IntroArrivalAnnouncementProps) {
  const [secondsRemaining, setSecondsRemaining] = useState(autoDismissSeconds);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setSecondsRemaining(autoDismissSeconds);
      return;
    }

    if (isHovered) return; // Freeze countdown while user is reading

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
      aria-label="Atelier Order Window and Delivery Radius Notice"
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-xs animate-in fade-in duration-300"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-lg bg-[#FFF8F4] rounded-3xl border-2 border-[#7A3E2D]/30 shadow-[0_24px_64px_rgba(76,8,22,0.28)] overflow-hidden relative animate-in zoom-in-95 duration-200"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Top Decorative Header Ribbon */}
        <div className="bg-[#4C0816] text-[#FFF8F4] px-6 py-4 flex items-center justify-between border-b border-[#C9A45C]/30 relative overflow-hidden">
          <div className="flex items-center gap-2.5 z-10">
            <div className="w-9 h-9 rounded-xl bg-[#C9A45C]/20 border border-[#C9A45C]/40 flex items-center justify-center text-[#FFD78A]">
              <Icon name="campaign" className="text-[20px]" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-[#FFD78A] block">
                Official Atelier Announcement
              </span>
              <h3 className="font-headline text-base sm:text-lg font-bold text-[#FFF8F4] leading-tight">
                Welcome to CustomCakeAI Atelier
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close announcement"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-[#FFF8F4] flex items-center justify-center transition-colors cursor-pointer z-10"
          >
            <Icon name="close" className="text-[18px]" />
          </button>

          {/* Background Ambient Glow */}
          <div className="absolute -right-8 -top-8 w-28 h-28 rounded-full bg-[#C9A45C]/15 blur-xl pointer-events-none" />
        </div>

        {/* Modal Main Content */}
        <div className="p-6 space-y-4">
          <p className="text-xs sm:text-sm text-[#544243] leading-relaxed">
            Welcome to Da Nang&apos;s premier bespoke cake studio! Before exploring our creations, please note our two primary operational guidelines:
          </p>

          {/* Guideline 1: Order Acceptance Window (Same-day & up to 1 month) */}
          <div className="p-4 rounded-2xl bg-white border border-[#7A3E2D]/20 shadow-xs flex items-start gap-3.5 group hover:border-[#4C0816] transition-colors">
            <div className="w-11 h-11 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 text-[#4C0816] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Icon name="calendar_month" className="text-[24px] text-[#C9A45C]" />
            </div>
            <div className="space-y-1 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase font-extrabold tracking-wider bg-[#F3EDE9] text-[#4C0816] px-2 py-0.5 rounded-full border border-[#7A3E2D]/15">
                  Order Window
                </span>
                <span className="text-xs font-extrabold text-[#2D6A4F] flex items-center gap-0.5">
                  <Icon name="check_circle" className="text-[14px]" />
                  <span>Now Active</span>
                </span>
              </div>
              <h4 className="font-headline font-bold text-sm sm:text-base text-[#4C0816]">
                Same-Day Orders &amp; Up to 1 Month in Advance
              </h4>
              <p className="text-xs text-[#544243] leading-relaxed">
                We accept <strong>same-day celebration cake orders</strong> (baked fresh within 4–6 hours) as well as advance bookings <strong>up to 30 days ahead</strong> for birthdays, anniversaries, and grand banquets.
              </p>
            </div>
          </div>

          {/* Guideline 2: Delivery Radius under 10 km */}
          <div className="p-4 rounded-2xl bg-white border border-[#7A3E2D]/20 shadow-xs flex items-start gap-3.5 group hover:border-[#4C0816] transition-colors">
            <div className="w-11 h-11 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 text-[#2D6A4F] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Icon name="local_shipping" className="text-[24px] text-[#2D6A4F]" />
            </div>
            <div className="space-y-1 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase font-extrabold tracking-wider bg-[#D8F3DC] text-[#2D6A4F] px-2 py-0.5 rounded-full border border-[#2D6A4F]/20">
                  Metro Delivery Radius
                </span>
                <span className="text-xs font-extrabold text-[#B45309] flex items-center gap-0.5">
                  <Icon name="straighten" className="text-[14px]" />
                  <span>Strictly &le; 10 km</span>
                </span>
              </div>
              <h4 className="font-headline font-bold text-sm sm:text-base text-[#4C0816]">
                Doorstep Courier Delivery within 10 km Radius
              </h4>
              <p className="text-xs text-[#544243] leading-relaxed">
                Courier delivery is <strong>exclusively available within 10 km</strong> from our central atelier (439 Phan Châu Trinh, Hải Châu) to preserve delicate cream layering and temperature stability. For farther distances, <strong>Self-Pickup is 100% complimentary</strong>!
              </p>
            </div>
          </div>

          {/* Live Marquee Notice Reminder */}
          <div className="p-2.5 rounded-xl bg-[#F3EDE9] border border-[#7A3E2D]/15 flex items-center justify-between gap-2 text-[11px] text-[#71594D]">
            <span className="flex items-center gap-1.5 font-medium">
              <Icon name="sync" className="text-[14px] text-[#C9A45C] animate-spin" />
              <span>This policy is continuously streaming on the top header ticker.</span>
            </span>
            <span className="font-bold text-[#4C0816]">24/7 Verified</span>
          </div>

          {/* Modal Action CTA */}
          <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:flex-1 h-11 rounded-full bg-[#4C0816] hover:bg-[#280006] text-[#FFF8F4] text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer active:scale-95"
            >
              <span>Understood, Let&apos;s Explore!</span>
              <Icon name="arrow_forward" className="text-[16px]" />
            </button>
            <Link
              href="/menu"
              onClick={onClose}
              className="w-full sm:w-auto px-5 h-11 rounded-full border border-[#7A3E2D]/30 hover:border-[#4C0816] text-[#4C0816] text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Icon name="cake" className="text-[16px]" />
              <span>Browse Menu</span>
            </Link>
          </div>
        </div>

        {/* Bottom Auto-Dismiss Progress Bar */}
        <div className="w-full h-1 bg-[#F3EDE9] overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#C9A45C] to-[#4C0816] transition-all duration-1000 ease-linear"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
      </div>
    </div>
  );
}
