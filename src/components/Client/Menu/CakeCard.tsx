"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Icon from "@/components/Common/Icon";
import { MenuCakeItem } from "./types";
import { useCartStore } from "@/stores/cartStore";
import { useClientTranslation } from "@/i18n/useClientTranslation";

export interface CakeCardProps {
  readonly cake: MenuCakeItem;
  readonly onOrderClick?: (cake: MenuCakeItem) => void;
}

const FALLBACK_CAKE_IMAGE =
  "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=1000&auto=format&fit=crop&q=80";

export default function CakeCard({ cake, onOrderClick }: CakeCardProps) {
  const router = useRouter();
  const startExpressCheckout = useCartStore((s) => s.startExpressCheckout);
  const { locale, t } = useClientTranslation();
  const [imgSrc, setImgSrc] = useState(cake.img);

  const handleInstantBuyNow = () => {
    const isRte = cake.fulfillmentType === "READY_TO_EAT";
    startExpressCheckout({
      id: `${cake.id}-16-${Date.now()}`,
      cakeId: cake.id,
      category: cake.mainCategory,
      cakeName:
        cake.mainCategory === "Snacks" || cake.mainCategory === "Snacks & Beverages" || isRte
          ? cake.name
          : `${cake.name} (Standard 16cm)`,
      cakeImage: cake.img,
      price: cake.price,
      quantity: 1,
      fulfillmentType: cake.fulfillmentType,
      customization: {
        size: 16,
        tiers: cake.mainCategory === "Wedding Cakes" ? 2 : 1,
        spongeFlavor: cake.flavor || "Artisanal Sponge & Chiffon",
        frostingColor: "Natural Cream",
        letteringText: "",
        letteringColor: "#4C0816",
        toppers: [],
        accessories: [],
      },
    });
    router.push("/checkout?mode=express");
  };

  useEffect(() => {
    setImgSrc(cake.img);
  }, [cake.img]);

  return (
    <article className="flex flex-col bg-white rounded-2xl border-[1.5px] border-[#7A3E2D]/20 shadow-sm overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl group">
      {/* 1. Cake Image with Badges (Clickable to Details) */}
      <Link
        href={`/menu/${cake.id}`}
        className="relative w-full aspect-[4/3] bg-[#F3EDE9] overflow-hidden block cursor-pointer"
        title={`View details for ${cake.name}`}
      >
        <Image
          src={imgSrc}
          alt={cake.alt}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
          onError={() => setImgSrc(FALLBACK_CAKE_IMAGE)}
        />

        {/* Floating Price Badge (Top Left) */}
        <div className="absolute top-3 left-3">
          <span className="px-3 py-1 rounded-full bg-white/95 backdrop-blur-sm text-[#4C0816] font-bold text-xs sm:text-[13px] shadow-sm tabular-nums border border-[#7A3E2D]/15">
            {locale === "vi"
              ? cake.priceFormatted.replace(/^From /i, `${t.common.fromPricePrefix} `)
              : cake.priceFormatted}
          </span>
        </div>

        {/* Floating Size Badge (Bottom Left) */}
        <div className="absolute bottom-3 left-3">
          <span className="px-3 py-1 rounded-full bg-[#F3EDE9]/95 text-[#1D1B19] font-semibold text-[11px] shadow-sm border border-[#7A3E2D]/10">
            {locale === "vi"
              ? cake.size
                  .replace("Size ", "Cỡ ")
                  .replace("servings", "người")
                  .replace("Portion / Box", "Phần / Hộp")
              : cake.size}
          </span>
        </div>

        {/* Floating Stock / Fulfillment Track Badge (Top Right) */}
        {cake.fulfillmentType === "READY_TO_EAT" ? (
          (cake.dailyStock ?? 0) > 0 ? (
            <div className="absolute top-3 right-3">
              <span className="px-2.5 py-1 rounded-full bg-[#FFF8F4]/95 backdrop-blur-xs text-[#4C0816] font-bold text-[10px] uppercase tracking-wider shadow-sm border border-[#7A3E2D]/30 flex items-center gap-1">
                <Icon name="bakery_dining" className="text-[12px] text-[#C9A45C]" />
                <span>
                  {locale === "vi"
                    ? `Có sẵn • Còn ${cake.dailyStock}`
                    : `Ready to Eat • ${cake.dailyStock} Left`}
                </span>
              </span>
            </div>
          ) : (
            <div className="absolute top-3 right-3">
              <span className="px-2.5 py-1 rounded-full bg-rose-50/95 backdrop-blur-xs text-rose-800 font-bold text-[10px] uppercase tracking-wider shadow-sm border border-rose-300">
                {t.common.soldOutToday}
              </span>
            </div>
          )
        ) : (
          <div className="absolute top-3 right-3 flex items-center gap-1">
            <span className="px-2.5 py-1 rounded-full bg-[#FFF8F4]/95 backdrop-blur-xs text-[#7A3E2D] font-bold text-[10px] uppercase tracking-wider shadow-sm border border-[#7A3E2D]/30 flex items-center gap-1">
              <Icon name="schedule" className="text-[12px] text-[#C9A45C]" />
              <span>{locale === "vi" ? "Đặt trước (4–24h)" : "Pre-order (4–24h)"}</span>
            </span>
          </div>
        )}
      </Link>

      {/* 2. Cake Details & Action */}
      <div className="p-5 flex flex-col flex-1 justify-between gap-4">
        <div className="space-y-1.5">
          {/* Cake Name (Clickable to Details) */}
          <Link
            href={`/menu/${cake.id}`}
            className="block group/title"
            title={`View details for ${cake.name}`}
          >
            <h2 className="font-headline text-lg sm:text-[19px] font-bold text-[#280006] leading-snug group-hover/title:text-[#4C0816] group-hover/title:underline transition-colors line-clamp-1">
              {cake.name}
            </h2>
          </Link>
          {cake.flavor && (
            <p className="text-[11px] font-semibold text-[#7A3E2D] flex items-center gap-1 line-clamp-1">
              <Icon name="bakery_dining" className="text-[13px] text-[#C9A45C] shrink-0" />
              <span className="truncate">{cake.flavor}</span>
            </p>
          )}
          <p className="text-xs sm:text-[13px] text-[#544243] leading-relaxed line-clamp-2">
            {cake.desc}
          </p>
        </div>

        <div className="pt-2">
          {/* Main Actions: Quick Configure / Add + Express Buy Now */}
          {cake.fulfillmentType === "READY_TO_EAT" && (cake.dailyStock ?? 0) <= 0 ? (
            <button
              type="button"
              disabled
              className="w-full h-11 px-4 rounded-full bg-[#E0E0E0] text-[#757575] font-bold text-xs sm:text-sm cursor-not-allowed flex items-center justify-center gap-2"
            >
              <span>{t.common.soldOutToday}</span>
              <Icon name="block" className="text-[18px]" />
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onOrderClick?.(cake)}
                className="h-11 px-3 rounded-full bg-[#FFF8F4] border-[1.5px] border-[#4C0816]/30 text-[#4C0816] font-bold text-xs hover:bg-[#F3EDE9] active:translate-y-0.5 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                title={
                  cake.fulfillmentType === "READY_TO_EAT"
                    ? locale === "vi"
                      ? `Thêm bánh có sẵn (còn ${cake.dailyStock ?? 0})`
                      : `Add showcase item (${cake.dailyStock ?? 0} available)`
                    : locale === "vi"
                      ? "Chọn kích thước, chữ viết & thêm vào giỏ"
                      : "Choose size, lettering & add to cart"
                }
              >
                <Icon name="shopping_cart" className="text-[16px] shrink-0" />
                <span className="truncate">
                  {cake.fulfillmentType === "READY_TO_EAT"
                    ? locale === "vi"
                      ? `Thêm (${cake.dailyStock ?? 0})`
                      : `Add (${cake.dailyStock ?? 0})`
                    : t.common.addToCart}
                </span>
              </button>
              <button
                type="button"
                onClick={handleInstantBuyNow}
                className="h-11 px-3 rounded-full bg-[#4C0816] text-white font-bold text-xs shadow-[0_2px_0_#280006] hover:bg-[#280006] active:translate-y-0.5 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>{t.common.buyNow}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
