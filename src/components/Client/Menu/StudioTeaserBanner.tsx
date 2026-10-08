"use client";

import React from "react";
import Link from "next/link";
import Icon from "@/components/Common/Icon";

export default function StudioTeaserBanner() {
  return (
    <section className="w-full rounded-2xl bg-[#F3EDE9] p-6 sm:p-10 flex flex-col lg:flex-row items-center justify-between gap-6 relative overflow-hidden border-[1.5px] border-[#7A3E2D]/30 shadow-sm mt-12">
      <div className="flex flex-col gap-2 text-center lg:text-left max-w-2xl">
        <div className="inline-flex items-center gap-1.5 text-[#C9A45C] text-xs font-bold uppercase tracking-widest justify-center lg:justify-start">
          <Icon name="auto_fix_high" className="text-[18px]" />
          <span>Bespoke Confectionery Laboratory</span>
        </div>
        <h3 className="font-headline text-2xl sm:text-3xl font-bold text-[#4C0816]">
          Looking for something uniquely yours?
        </h3>
        <p className="text-sm text-[#544243] leading-relaxed">
          Design your bespoke cake in our 2D AI Studio with custom tiers, colors, candles, and artisan decorative toppers!
        </p>
      </div>

      <div className="flex-shrink-0">
        <Link
          href="/studio"
          className="h-12 px-8 rounded-full bg-[#4C0816] text-white font-bold text-sm shadow-[0_2px_0_#280006] hover:bg-[#280006] active:translate-y-0.5 transition-all flex items-center justify-center gap-2 group whitespace-nowrap"
        >
          <span>Design Bespoke Cake Now</span>
          <Icon
            name="arrow_forward"
            className="text-[18px] group-hover:translate-x-1 transition-transform"
          />
        </Link>
      </div>
    </section>
  );
}
