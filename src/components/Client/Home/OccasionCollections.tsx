"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import Icon from "@/components/Common/Icon";
import { OccasionItem } from "./types";

export interface OccasionCollectionsProps {
  readonly occasions: OccasionItem[];
  readonly className?: string;
}

export default function OccasionCollections({
  occasions,
  className = "",
}: OccasionCollectionsProps) {
  return (
    <section className={`w-full bg-[#FFF8F4] py-16 px-6 md:px-12 ${className}`}>
      <div className="max-w-[1440px] mx-auto space-y-12">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs uppercase tracking-widest text-[#71594D] font-bold">
            Handcrafted Collections
          </span>
          <h2 className="font-headline text-[32px] md:text-[36px] font-bold text-[#4C0816]">
            Celebrate Every Sweet Moment
          </h2>
          <p className="text-sm md:text-base text-[#544243]">
            Choose a celebration style to begin your personalized cake journey.
          </p>
        </div>

        {/* 5 Category Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
          {occasions.map((occ) => (
            <Link
              key={occ.title}
              href={occ.href}
              className="group bg-white rounded-[16px] border-[1.5px] border-[#7A3E2D] p-4 flex flex-col justify-between shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
            >
              <div className="space-y-4">
                <div className="w-full aspect-[4/3] rounded-xl overflow-hidden bg-[#F3EDE9] relative">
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
                    {occ.title}
                  </h3>
                  <p className="text-xs text-[#544243] leading-snug">{occ.desc}</p>
                </div>
              </div>
              <div className="pt-4 flex items-center justify-between text-[#71594D] group-hover:text-[#4C0816]">
                <span className="text-xs font-semibold">Explore Styles</span>
                <Icon
                  name="arrow_forward"
                  className="text-[18px] group-hover:translate-x-1 transition-transform"
                />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
