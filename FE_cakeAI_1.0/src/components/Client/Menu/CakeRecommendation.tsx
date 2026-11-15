"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/Common/Icon";
import { MenuCakeItem } from "./types";
import { RecommendedCakeItem } from "@/hooks/useCakeRecommendation";

export interface CakeRecommendationProps {
  readonly selectedCake?: MenuCakeItem | null;
  readonly recommendations: RecommendedCakeItem[];
  readonly isComputing?: boolean;
  readonly onSelectCake?: (cake: MenuCakeItem) => void;
  readonly onOrderCake?: (cake: MenuCakeItem) => void;
  readonly title?: string;
  readonly subtitle?: string;
}

export default function CakeRecommendation({
  selectedCake,
  recommendations,
  isComputing = false,
  onSelectCake,
  onOrderCake,
  title = "You May Also Like",
  subtitle,
}: CakeRecommendationProps) {
  const hasRecommendations = recommendations && recommendations.length > 0;

  const computedSubtitle =
    subtitle ||
    (selectedCake
      ? `Inspired by "${selectedCake.name}"`
      : "Top matches curated for you");

  return (
    <section className="w-full mt-10 pt-8 border-t border-[#7A3E2D]/20 animate-fade-in">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-5 bg-[#C9A45C] rounded-full inline-block" />
            <h2 className="font-headline text-xl sm:text-2xl font-bold text-[#4C0816] tracking-tight">
              {title}
            </h2>
            {hasRecommendations && (
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#F3EDE9] text-[#7A3E2D] border border-[#7A3E2D]/20">
                Top {recommendations.length}
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-[#71594D] mt-1 ml-4 line-clamp-1">
            {computedSubtitle}
          </p>
        </div>
      </div>

      {/* When NO similar items exist: Display clean user-facing English notice */}
      {!hasRecommendations ? (
        <div className="w-full py-8 px-6 bg-[#F3EDE9]/60 rounded-2xl border border-[#7A3E2D]/15 text-center flex flex-col items-center justify-center gap-2">
          <Icon name="info" className="text-2xl text-[#C9A45C]" />
          <p className="text-sm font-semibold text-[#4C0816]">
            No similar cake models found in this collection
          </p>
          <p className="text-xs text-[#71594D]">
            Explore our full artisan menu or custom design your cake in Custom Studio.
          </p>
        </div>
      ) : (
        /* Shopee-style Horizontal Scroll Strip / Responsive Grid */
        <div className="relative">
          <div className="flex gap-4 overflow-x-auto pb-4 pt-1 scrollbar-thin scrollbar-thumb-[#7A3E2D]/20 scrollbar-track-transparent">
            {recommendations.map((cake) => (
              <div
                key={cake.id}
                className="group flex-shrink-0 w-[200px] sm:w-[220px] bg-white rounded-2xl border border-[#7A3E2D]/15 overflow-hidden hover:shadow-lg hover:border-[#C9A45C] transition-all duration-300 flex flex-col"
              >
                {/* Cake Image Container */}
                <Link
                  href={`/menu/${cake.id}`}
                  onClick={() => onSelectCake?.(cake)}
                  className="relative w-full h-[140px] overflow-hidden bg-[#F3EDE9] block cursor-pointer"
                >
                  <Image
                    src={cake.img || "/images/cakes/vanilla_bean_fresh_cream.jpg"}
                    alt={cake.name}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                    sizes="(max-width: 640px) 200px, 220px"
                  />

                  {/* Main Category Pill */}
                  <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-white/90 backdrop-blur-xs text-[#4C0816] text-[10px] font-semibold">
                    {cake.mainCategory}
                  </div>
                </Link>

                {/* Cake Details */}
                <div className="p-3 flex-1 flex flex-col justify-between">
                  <div>
                    <Link
                      href={`/menu/${cake.id}`}
                      onClick={() => onSelectCake?.(cake)}
                      className="font-headline text-xs sm:text-sm font-bold text-[#4C0816] hover:text-[#C9A45C] line-clamp-2 transition-colors cursor-pointer"
                      title={cake.name}
                    >
                      {cake.name}
                    </Link>
                  </div>

                  <div className="mt-3 pt-2 border-t border-[#7A3E2D]/10 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-[#71594D] block">Price</span>
                      <span className="text-xs sm:text-sm font-extrabold text-[#4C0816]">
                        {cake.price ? `${Math.round(cake.price).toLocaleString("vi-VN")} đ` : cake.priceFormatted}
                      </span>
                    </div>

                    {onOrderCake && (
                      <button
                        type="button"
                        onClick={() => onOrderCake(cake)}
                        className="w-8 h-8 rounded-full bg-[#F3EDE9] text-[#4C0816] hover:bg-[#4C0816] hover:text-white transition-all flex items-center justify-center cursor-pointer shadow-xs active:scale-95"
                        title="Quick Order"
                      >
                        <Icon name="add_shopping_cart" className="text-[16px]" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
