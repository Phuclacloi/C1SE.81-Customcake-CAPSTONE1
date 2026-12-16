"use client";

import React from "react";
import Link from "next/link";
import Icon from "@/components/Common/Icon";
import { useClientTranslation } from "@/i18n/useClientTranslation";

export default function StorefrontFooter() {
  const { locale, t } = useClientTranslation();

  return (
    <footer className="w-full bg-[#F3EDE9] border-t-2 border-[#7A3E2D] pt-16 pb-8 px-6 md:px-12 mt-16">
      <div className="max-w-[1440px] mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 pb-12 border-b border-[#dac1c1]/50">
          {/* Col 1: Brand & Atelier Story */}
          <div className="space-y-4">
            <Link href="/home" className="flex items-center gap-2 group">
              <Icon name="cake" className="text-[#4C0816] text-[28px] group-hover:scale-105 transition-transform" />
              <span className="font-headline text-[22px] text-[#4C0816] font-bold tracking-tight">
                {t.common.brandName}
              </span>
            </Link>
            <p className="text-sm text-[#544243] leading-relaxed">
              {t.footer.storyTagline}
            </p>
            {/* Social & Concierge Action Icons */}
            <div className="flex items-center gap-3 pt-2 text-[#4C0816]">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t.footer.instagramAria}
                className="w-9 h-9 rounded-full bg-white flex items-center justify-center border border-[#7A3E2D]/20 hover:bg-[#4C0816] hover:text-white transition-all shadow-sm"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-4 h-4"
                  aria-hidden="true"
                >
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                </svg>
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t.footer.facebookAria}
                className="w-9 h-9 rounded-full bg-white flex items-center justify-center border border-[#7A3E2D]/20 hover:bg-[#4C0816] hover:text-white transition-all shadow-sm"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="w-4 h-4"
                  aria-hidden="true"
                >
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                </svg>
              </a>
              <a
                href="tel:0774568612"
                aria-label={t.footer.chatConciergeAria}
                className="w-9 h-9 rounded-full bg-white flex items-center justify-center border border-[#7A3E2D]/20 hover:bg-[#4C0816] hover:text-white transition-all shadow-sm"
              >
                <Icon name="chat" className="text-[18px]" />
              </a>
            </div>
          </div>

          {/* Col 2: Atelier & Kitchen Logistics */}
          <div className="space-y-3">
            <h4 className="font-headline text-[#4C0816] font-bold text-[16px]">
              {t.footer.atelierHeading}
            </h4>
            <div className="space-y-2.5 text-xs sm:text-[13px] text-[#544243]">
              <p className="flex items-start gap-2">
                <Icon name="location_on" className="text-[18px] text-[#7A3E2D] shrink-0 mt-0.5" />
                <span>{t.footer.address}</span>
              </p>
              <p className="flex items-center gap-2">
                <Icon name="schedule" className="text-[18px] text-[#7A3E2D] shrink-0" />
                <span>{t.footer.openDaily}</span>
              </p>
              <p className="flex items-center gap-2">
                <Icon name="call" className="text-[18px] text-[#7A3E2D] shrink-0" />
                <span>{t.footer.hotline}</span>
              </p>
            </div>
          </div>

          {/* Col 3: Quick Navigation Links */}
          <div className="space-y-3">
            <h4 className="font-headline text-[#4C0816] font-bold text-[16px]">
              {t.footer.quickLinksHeading}
            </h4>
            <ul className="space-y-2 text-xs sm:text-[13px] text-[#544243]">
              <li>
                <Link href="/home" className="hover:text-[#4C0816] transition-colors">
                  {t.footer.linkHome}
                </Link>
              </li>
              <li>
                <Link href="/menu" className="hover:text-[#4C0816] transition-colors">
                  {t.footer.linkMenu}
                </Link>
              </li>
              <li>
                <Link href="/studio" className="hover:text-[#4C0816] transition-colors">
                  {t.footer.linkStudio}
                </Link>
              </li>
              <li>
                <Link href="/track" className="hover:text-[#4C0816] transition-colors">
                  {t.footer.linkTrack}
                </Link>
              </li>
              <li>
                <Link href="/cart" className="hover:text-[#4C0816] transition-colors">
                  {t.footer.linkCart}
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Payment & Guarantee Badge */}
          <div className="space-y-3">
            <h4 className="font-headline text-[#4C0816] font-bold text-[16px]">
              {t.footer.paymentHeading}
            </h4>
            <p className="text-xs sm:text-[13px] text-[#544243] leading-relaxed">
              {t.footer.paymentDesc}
            </p>
            {/* Verified Artisan Safe Guarantee Card */}
            <div className="p-3 bg-white rounded-lg border border-[#7A3E2D]/20 flex items-center gap-3 shadow-sm">
              <Icon name="verified_user" className="text-[#4C0816] text-[22px] shrink-0" />
              <span className="text-xs font-semibold text-[#71594D]">
                {t.footer.verifiedGuarantee}
              </span>
            </div>


          </div>
        </div>

        {/* Legal & Policy Links + Copyright */}
        <div className="pt-8 flex flex-col items-center gap-3 text-center">
          <nav
            aria-label={locale === "vi" ? "Liên kết chính sách" : "Legal & Policy Links"}
            className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-[#544243]"
          >
            <Link href="/policies#privacy" className="hover:text-[#4C0816] hover:underline transition-colors">
              {locale === "vi" ? "Chính sách bảo mật" : "Privacy Policy"}
            </Link>
            <span className="text-[#7A3E2D]/35">•</span>
            <Link href="/policies#terms" className="hover:text-[#4C0816] hover:underline transition-colors">
              {locale === "vi" ? "Điều khoản dịch vụ" : "Terms of Service"}
            </Link>
            <span className="text-[#7A3E2D]/35">•</span>
            <Link href="/policies#refund" className="hover:text-[#4C0816] hover:underline transition-colors">
              {locale === "vi" ? "Hoàn tiền & Hủy đơn" : "Refund & Cancellation"}
            </Link>
            <span className="text-[#7A3E2D]/35">•</span>
            <Link href="/policies#delivery" className="hover:text-[#4C0816] hover:underline transition-colors">
              {locale === "vi" ? "Giao hàng & Nhận tại tiệm" : "Delivery & Pickup"}
            </Link>
            <span className="text-[#7A3E2D]/35">•</span>
            <Link href="/policies#ai-transparency" className="hover:text-[#4C0816] hover:underline transition-colors">
              {locale === "vi" ? "Minh bạch AI" : "AI Transparency"}
            </Link>
          </nav>
          <p className="text-xs text-[#71594D]">
            {t.footer.copyright}
          </p>
        </div>
      </div>
    </footer>
  );
}
