"use client";

import React from "react";
import Link from "next/link";
import Icon from "@/components/Common/Icon";

export default function StorefrontFooter() {
  return (
    <footer className="w-full bg-[#F3EDE9] border-t-2 border-[#7A3E2D] pt-16 pb-8 px-6 md:px-12 mt-16">
      <div className="max-w-[1440px] mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 pb-12 border-b border-[#dac1c1]/50">
          {/* Col 1: Brand & Atelier Story */}
          <div className="space-y-4">
            <Link href="/home" className="flex items-center gap-2 group">
              <Icon name="cake" className="text-[#4C0816] text-[28px] group-hover:scale-105 transition-transform" />
              <span className="font-headline text-[22px] text-[#4C0816] font-bold tracking-tight">
                CustomCakeAI
              </span>
            </Link>
            <p className="text-sm text-[#544243] leading-relaxed">
              Bespoke Birthday Cakes Made Fresh With Love. Handcrafted daily in Da Nang with fine French and Vietnamese ingredients.
            </p>
            {/* Social & Concierge Action Icons */}
            <div className="flex items-center gap-3 pt-2 text-[#4C0816]">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-9 h-9 rounded-full bg-white flex items-center justify-center border border-[#7A3E2D]/20 hover:bg-[#4C0816] hover:text-white transition-all shadow-sm"
              >
                <Icon name="photo_camera" className="text-[18px]" />
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="w-9 h-9 rounded-full bg-white flex items-center justify-center border border-[#7A3E2D]/20 hover:bg-[#4C0816] hover:text-white transition-all shadow-sm"
              >
                <Icon name="public" className="text-[18px]" />
              </a>
              <a
                href="tel:0774568612"
                aria-label="Chat Concierge"
                className="w-9 h-9 rounded-full bg-white flex items-center justify-center border border-[#7A3E2D]/20 hover:bg-[#4C0816] hover:text-white transition-all shadow-sm"
              >
                <Icon name="chat" className="text-[18px]" />
              </a>
            </div>
          </div>

          {/* Col 2: Atelier & Kitchen Logistics */}
          <div className="space-y-3">
            <h4 className="font-headline text-[#4C0816] font-bold text-[16px]">
              Atelier &amp; Kitchen
            </h4>
            <div className="space-y-2.5 text-xs sm:text-[13px] text-[#544243]">
              <p className="flex items-start gap-2">
                <Icon name="location_on" className="text-[18px] text-[#7A3E2D] shrink-0 mt-0.5" />
                <span>439 Phan Châu Trinh, Hải Châu District, Da Nang</span>
              </p>
              <p className="flex items-center gap-2">
                <Icon name="schedule" className="text-[18px] text-[#7A3E2D] shrink-0" />
                <span>Open daily 07:30 – 21:00</span>
              </p>
              <p className="flex items-center gap-2">
                <Icon name="call" className="text-[18px] text-[#7A3E2D] shrink-0" />
                <span>Hotline: 0774568612</span>
              </p>
            </div>
          </div>

          {/* Col 3: Quick Navigation Links */}
          <div className="space-y-3">
            <h4 className="font-headline text-[#4C0816] font-bold text-[16px]">
              Quick Links
            </h4>
            <ul className="space-y-2 text-xs sm:text-[13px] text-[#544243]">
              <li>
                <Link href="/home" className="hover:text-[#4C0816] transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/menu" className="hover:text-[#4C0816] transition-colors">
                  Cake Menu
                </Link>
              </li>
              <li>
                <Link href="/studio" className="hover:text-[#4C0816] transition-colors">
                  Design Cake
                </Link>
              </li>
              <li>
                <Link href="/track" className="hover:text-[#4C0816] transition-colors">
                  Track Order
                </Link>
              </li>
              <li>
                <Link href="/cart" className="hover:text-[#4C0816] transition-colors">
                  Shopping Cart
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Payment & Guarantee Badge */}
          <div className="space-y-3">
            <h4 className="font-headline text-[#4C0816] font-bold text-[16px]">
              Payment &amp; Guarantee
            </h4>
            <p className="text-xs sm:text-[13px] text-[#544243] leading-relaxed">
              Dynamic VietQR &amp; Cash COD. 100% same-day refund if order is rejected.
            </p>
            {/* Verified Artisan Safe Guarantee Card */}
            <div className="p-3 bg-white rounded-lg border border-[#7A3E2D]/20 flex items-center gap-3 shadow-sm">
              <Icon name="verified_user" className="text-[#4C0816] text-[22px] shrink-0" />
              <span className="text-xs font-semibold text-[#71594D]">
                Verified Artisan Safe Guarantee
              </span>
            </div>

            {/* Internal Operation Staff Shortcuts */}
            <div className="pt-2 flex items-center gap-2 text-[11px] text-[#71594D]">
              <span className="opacity-60">Staff:</span>
              <Link href="/sales/dashboard" className="hover:text-[#4C0816] underline">
                Sales
              </Link>
              <span>•</span>
              <Link href="/kitchen/board" className="hover:text-[#4C0816] underline">
                Kitchen
              </Link>
              <span>•</span>
              <Link href="/decorator/board" className="hover:text-[#4C0816] underline">
                Decor
              </Link>
              <span>•</span>
              <Link href="/admin/dashboard" className="hover:text-[#4C0816] underline">
                Admin
              </Link>
            </div>
          </div>
        </div>

        {/* Centered Atelier Copyright */}
        <div className="pt-8 text-center">
          <p className="text-xs text-[#71594D]">
            © 2026 CustomCakeAI Atelier. All rights reserved. Capstone Project C1SE.81 (Đại học Duy Tân).
          </p>
        </div>
      </div>
    </footer>
  );
}
