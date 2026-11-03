"use client";

import React from "react";
import Icon from "@/components/Common/Icon";
import { TrustPillarItem } from "./types";

export interface ArtisanalTrustPillarsProps {
  readonly pillars: TrustPillarItem[];
  readonly className?: string;
}

export default function ArtisanalTrustPillars({
  pillars,
  className = "",
}: ArtisanalTrustPillarsProps) {
  return (
    <section className={`w-full bg-[#FFF8F4] px-6 md:px-12 py-6 mb-12 ${className}`}>
      <div className="max-w-[1440px] mx-auto bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-6 md:p-10 shadow-md">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {pillars.map((pil) => (
            <div key={pil.title} className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-[#fddccc] flex items-center justify-center text-[#280006]">
                <Icon name={pil.icon} className="text-[24px]" />
              </div>
              <h4 className="font-headline text-[17px] font-bold text-[#280006]">
                {pil.title}
              </h4>
              <p className="text-xs text-[#544243] leading-relaxed">
                {pil.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
