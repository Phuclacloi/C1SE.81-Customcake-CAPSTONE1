"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Icon from "@/components/Common/Icon";
import { SignatureProductItem } from "./types";
import QuickOrderModal from "@/components/Client/Menu/QuickOrderModal";
import { MenuCakeItem } from "@/components/Client/Menu/types";
import { useCartStore } from "@/stores/cartStore";
import { waveStyle, riseStyle } from "./waveMotion";

export interface SignatureBestsellersGridProps {
  readonly products: SignatureProductItem[];
  readonly className?: string;
  readonly variant?: "page" | "slide";
  readonly isActive?: boolean;
}

export default function SignatureBestsellersGrid({
  products,
  className = "",
  variant = "page",
  isActive = true,
}: SignatureBestsellersGridProps) {
  const isSlide = variant === "slide";
  const router = useRouter();
  const startExpressCheckout = useCartStore((s) => s.startExpressCheckout);
  const [selectedCakeForOrder, setSelectedCakeForOrder] = useState<MenuCakeItem | null>(null);

  const handleInstantBuyNow = (prod: SignatureProductItem) => {
    const numericPrice = parseInt(prod.price.replace(/[^\d]/g, ""), 10) || 250000;
    startExpressCheckout({
      id: `${prod.id}-16-${Date.now()}`,
      cakeId: prod.id,
      category: "Birthday Cakes",
      cakeName: `${prod.name} (Standard 16cm)`,
      cakeImage: prod.img,
      price: numericPrice,
      quantity: 1,
      fulfillmentType: "PRE_ORDER",
      customization: {
        size: 16,
        tiers: 1,
        spongeFlavor: "Signature Atelier Sponge",
        frostingColor: "Natural Cream",
        letteringText: "",
        letteringColor: "#4C0816",
        toppers: [],
        accessories: [],
      },
    });
    router.push("/checkout?mode=express");
  };

  const handleOpenOrder = (prod: SignatureProductItem) => {
    // Parse numeric price from e.g. "From 250,000 VND"
    const numericPrice =
      parseInt(prod.price.replace(/[^\d]/g, ""), 10) || 250000;

    const cakeItem: MenuCakeItem = {
      id: prod.id,
      name: prod.name,
      price: numericPrice,
      priceFormatted: prod.price,
      size: prod.size,
      desc: "Fresh morning bake crafted with pure French butter and seasonal Da Lat cream.",
      mainCategory: "Birthday Cakes",
      sizes: ["16cm / 4–6 pax", "20cm / 8–10 pax"],
      img: prod.img,
      alt: prod.alt,
      isBestseller: true,
    };

    setSelectedCakeForOrder(cakeItem);
  };

  return (
    <section
      className={`w-full bg-[#FFF8F4] px-6 md:px-12 ${
        isSlide ? "h-full flex items-center" : "py-16"
      } ${className}`}
    >
      <div className={`w-full max-w-[1440px] mx-auto ${isSlide ? "space-y-[clamp(16px,4vh,40px)]" : "space-y-12"}`}>
        {/* Section Header */}
        <div
          className="flex flex-col md:flex-row md:items-end justify-between gap-4"
          style={isSlide ? riseStyle(isActive, 80) : undefined}
        >
          <div className="space-y-2">
            <span className="text-xs uppercase tracking-widest text-[#71594D] font-bold">
              Daily Signature Menu
            </span>
            <h2 className="font-headline text-[32px] md:text-[40px] font-bold text-[#4C0816]">
              Our Signature Bestsellers
            </h2>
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 xl:gap-8">
          {products.map((prod, idx) => (
            <div
              key={prod.id}
              style={isSlide ? waveStyle(isActive, idx, 260, 140) : undefined}
              className="flex"
            >
            <div
              className="w-full bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] flex flex-col justify-between shadow-sm overflow-hidden hover:shadow-xl transition-shadow duration-300 group"
            >
              <div className="space-y-4">
                <Link
                  href={`/menu/${prod.id}`}
                  className={`relative w-full bg-[#F3EDE9] overflow-hidden block cursor-pointer ${
                    isSlide ? "aspect-[16/10] max-h-[28vh]" : "aspect-square"
                  }`}
                  title={`View details for ${prod.name}`}
                >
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
                </Link>
                <div className="p-4 space-y-1">
                  <Link
                    href={`/menu/${prod.id}`}
                    className="block group/title"
                    title={`View details for ${prod.name}`}
                  >
                    <h3 className="font-headline text-[18px] font-bold text-[#280006] group-hover/title:text-[#4C0816] group-hover/title:underline transition-colors line-clamp-1">
                      {prod.name}
                    </h3>
                  </Link>
                  <p className="text-xs text-[#544243]">{prod.size}</p>
                  <div className="pt-1">
                    <span className="text-[17px] font-bold text-[#4C0816] tabular-nums">
                      {prod.price}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-4 pt-0 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenOrder(prod)}
                  className="min-h-[44px] py-2 px-3 rounded-full bg-[#FFF8F4] border-[1.5px] border-[#4C0816]/30 text-[#4C0816] flex items-center justify-center gap-1.5 text-xs font-bold hover:bg-[#F3EDE9] active:translate-y-0.5 transition-all cursor-pointer"
                >
                  <Icon name="tune" className="text-[16px] shrink-0" />
                  <span>Customize</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleInstantBuyNow(prod)}
                  className="min-h-[44px] py-2 px-3 rounded-full bg-[#4C0816] text-white flex items-center justify-center gap-1.5 text-xs font-bold shadow-[0_2px_0_#280006] hover:bg-[#280006] active:translate-y-0.5 transition-all cursor-pointer"
                >
                  <span>Buy Now</span>
                </button>
              </div>
            </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Order Modal */}
      <QuickOrderModal
        cake={selectedCakeForOrder}
        isOpen={Boolean(selectedCakeForOrder)}
        onClose={() => setSelectedCakeForOrder(null)}
      />
    </section>
  );
}
