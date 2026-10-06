"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import Icon from "@/components/Common/Icon";
import { SignatureProductItem } from "./types";

export interface SignatureBestsellersGridProps {
  readonly products: SignatureProductItem[];
  readonly className?: string;
}

export default function SignatureBestsellersGrid({
  products,
  className = "",
}: SignatureBestsellersGridProps) {
  return (
    <section className={`w-full bg-[#FFF8F4] py-16 px-6 md:px-12 ${className}`}>
      <div className="max-w-[1440px] mx-auto space-y-12">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="text-xs uppercase tracking-widest text-[#71594D] font-bold">
              Daily Signature Menu
            </span>
            <h2 className="font-headline text-[32px] md:text-[40px] font-bold text-[#4C0816]">
              Our Signature Bestsellers
            </h2>
            <p className="text-sm md:text-base text-[#544243]">
              Freshly baked handcrafted creations available for direct daily ordering in Da Nang.
            </p>
          </div>
          <Link
            href="/menu"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#280006] hover:text-[#4C0816] transition-colors group"
          >
            <span>View Complete Catalog</span>
            <Icon
              name="east"
              className="text-[18px] group-hover:translate-x-1 transition-transform"
            />
          </Link>
        </div>

        {/* 4-Column Product Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {products.map((prod) => (
            <div
              key={prod.id}
              className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] flex flex-col justify-between shadow-sm overflow-hidden hover:shadow-xl transition-all duration-300 group"
            >
              <div className="space-y-4">
                <div className="relative w-full aspect-square bg-[#F3EDE9] overflow-hidden">
                  <Image
                    src={prod.img}
                    alt={prod.alt}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  {prod.badge && (
                    <span
                      className={`absolute top-3 left-3 ${prod.badgeBg} text-[11px] px-3 py-1 rounded-full uppercase tracking-wider font-bold shadow-sm backdrop-blur-sm`}
                    >
                      {prod.badge}
                    </span>
                  )}
                </div>
                <div className="p-4 space-y-1">
                  <h3 className="font-headline text-[18px] font-bold text-[#280006] group-hover:text-[#4C0816] transition-colors">
                    {prod.name}
                  </h3>
                  <p className="text-xs text-[#544243]">{prod.size}</p>
                  <div className="pt-1">
                    <span className="text-[17px] font-bold text-[#4C0816] tabular-nums">
                      {prod.price}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-4 pt-0">
                <Link
                  href={`/menu/${prod.id}`}
                  className="w-full min-h-[44px] py-2.5 px-4 rounded-full bg-[#4C0816] text-white flex items-center justify-center gap-2 text-xs sm:text-sm font-bold shadow-md hover:bg-[#280006] active:translate-y-0.5 transition-all text-center leading-tight"
                >
                  <span>Choose Size & Order Now</span>
                  <Icon name="arrow_forward" className="text-[18px] shrink-0" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
