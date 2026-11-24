"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import Icon from "@/components/Common/Icon";
import { OccasionItem } from "./types";
import { waveStyle, riseStyle } from "./waveMotion";
import { useClientTranslation } from "@/i18n/useClientTranslation";

export interface OccasionCollectionsProps {
  readonly occasions: OccasionItem[];
  readonly className?: string;
  readonly variant?: "page" | "slide";
  readonly isActive?: boolean;
}

const VI_OCCASIONS: Record<string, { title: string; desc: string }> = {
  "/menu?category=birthday": {
    title: "Bánh Sinh Nhật",
    desc: "Phụ kiện trang trí xinh xắn, bộ nến lung linh & màu sắc rực rỡ.",
  },
  "/menu?category=wedding": {
    title: "Bánh Cưới Sang Trọng",
    desc: "Bánh nhiều tầng tinh tế, lá vàng thực phẩm & hoa kem thanh lịch.",
  },
  "/menu?category=anniversary": {
    title: "Bánh Kỷ Niệm",
    desc: "Hoa kem bơ cổ điển, ngọc trai đường & nơ ruy-băng dịu dàng.",
  },
  "/menu?category=snacks": {
    title: "Bánh Nhỏ & Bento",
    desc: "Bánh Bento xinh xắn, Macaron Pháp & bánh quy bơ thơm lừng.",
  },
  "/studio": {
    title: "Góc Tự Thiết Kế Bánh",
    desc: "Tự vẽ phác thảo, nói ý tưởng hoặc chọn vị bánh theo sở thích riêng.",
  },
};

export default function OccasionCollections({
  occasions,
  className = "",
  variant = "page",
  isActive = true,
}: OccasionCollectionsProps) {
  const { locale, t } = useClientTranslation();
  const isSlide = variant === "slide";

  return (
    <section
      className={`w-full bg-[#FFF8F4] px-6 md:px-12 ${
        isSlide ? "h-full flex items-center" : "py-16"
      } ${className}`}
    >
      <div className={`w-full max-w-[1440px] mx-auto ${isSlide ? "space-y-[clamp(20px,5vh,56px)]" : "space-y-12"}`}>
        {/* Section Header */}
        <div
          className="text-center max-w-2xl mx-auto space-y-2"
          style={isSlide ? riseStyle(isActive, 80) : undefined}
        >
          <span className="text-xs uppercase tracking-widest text-[#71594D] font-bold">
            {locale === "vi" ? "Bộ sưu tập thủ công" : "Handcrafted Collections"}
          </span>
          <h2 className="font-headline text-[32px] md:text-[40px] font-bold text-[#4C0816]">
            {locale === "vi" ? t.home.occasionsTitle : "Celebrate Every Sweet Moment"}
          </h2>
          <p className="text-sm md:text-base text-[#544243]">
            {t.home.occasionsSubtitle}
          </p>
        </div>

        {/* 5 Category Cards Grid — rising wave in slide mode */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 xl:gap-6">
          {occasions.map((occ, idx) => {
            const viOcc = locale === "vi" ? VI_OCCASIONS[occ.href] : undefined;
            return (
            <div key={occ.title} style={isSlide ? waveStyle(isActive, idx) : undefined} className="flex">
              <Link
                href={occ.href}
                className="group w-full bg-white rounded-[16px] border-[1.5px] border-[#7A3E2D] p-4 flex flex-col justify-between shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
              >
                <div className="space-y-4">
                  <div
                    className={`w-full rounded-xl overflow-hidden bg-[#F3EDE9] relative ${
                      isSlide ? "aspect-[4/3] max-h-[24vh]" : "aspect-[4/3]"
                    }`}
                  >
                    <Image
                      src={occ.img}
                      alt={occ.alt}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 20vw"
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-headline text-[17px] font-bold text-[#280006] group-hover:text-[#4C0816] transition-colors">
                      {viOcc?.title || occ.title}
                    </h3>
                    <p className="text-xs text-[#544243] leading-snug">{viOcc?.desc || occ.desc}</p>
                  </div>
                </div>
                <div className="pt-4 flex items-center justify-between text-[#71594D] group-hover:text-[#4C0816]">
                  <span className="text-xs font-semibold">
                    {locale === "vi" ? "Xem mẫu bánh" : "Explore Styles"}
                  </span>
                  <Icon
                    name="arrow_forward"
                    className="text-[18px] group-hover:translate-x-1 transition-transform"
                  />
                </div>
              </Link>
            </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
