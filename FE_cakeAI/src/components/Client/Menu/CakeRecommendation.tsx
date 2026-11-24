"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/Common/Icon";
import { MenuCakeItem } from "./types";
import { RecommendedCakeItem } from "@/hooks/useCakeRecommendation";
import { useClientTranslation } from "@/i18n/useClientTranslation";

const VI_REASON_MAP: Record<string, string> = {
  "Same theme & visual style": "Cùng chủ đề & phong cách",
  "Same category & style": "Cùng danh mục & kiểu dáng",
  "Similar visual design": "Kiểu dáng tương tự",
  "Similar visual style": "Phong cách tương tự",
  "Matches your search": "Phù hợp với tìm kiếm",
  "Popular in bakery": "Được yêu thích tại tiệm",
};

const LOCAL_FALLBACK_CAKE = "/images/cakes/vanilla_bean_fresh_cream.jpg";
const SVG_CAKE_FALLBACK =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 280'%3E%3Crect width='400' height='280' fill='%23F3EDE9'/%3E%3Ccircle cx='200' cy='140' r='54' fill='%23E5D5CC'/%3E%3Ctext x='200' y='148' text-anchor='middle' font-family='serif' font-size='16' fill='%234C0816'%3ECustomCakeAI%3C/text%3E%3C/svg%3E";

export interface CakeRecommendationProps {
  readonly selectedCake?: MenuCakeItem | null;
  readonly recommendations: RecommendedCakeItem[];
  readonly loading?: boolean;
  readonly error?: string | null;
  readonly activeReason?: string | null;
  readonly onSelectCake?: (cake: MenuCakeItem) => void;
  readonly onOrderCake?: (cake: MenuCakeItem) => void;
  readonly title?: string;
  readonly subtitle?: string;
}

interface RecommendationImageProps {
  readonly src: string;
  readonly alt: string;
}

function RecommendationImage({ src, alt }: RecommendationImageProps) {
  const [imgSrc, setImgSrc] = useState<string>(src || LOCAL_FALLBACK_CAKE);

  useEffect(() => {
    setImgSrc(src || LOCAL_FALLBACK_CAKE);
  }, [src]);

  const handleImageError = () => {
    if (imgSrc !== LOCAL_FALLBACK_CAKE && imgSrc !== SVG_CAKE_FALLBACK) {
      setImgSrc(LOCAL_FALLBACK_CAKE);
    } else if (imgSrc !== SVG_CAKE_FALLBACK) {
      setImgSrc(SVG_CAKE_FALLBACK);
    }
  };

  return (
    <Image
      src={imgSrc}
      alt={alt}
      fill
      unoptimized
      className="object-cover group-hover:scale-105 transition-transform duration-500"
      sizes="(max-width: 640px) 200px, 220px"
      onError={handleImageError}
    />
  );
}

export default function CakeRecommendation({
  selectedCake,
  recommendations,
  loading = false,
  error = null,
  activeReason = null,
  onSelectCake,
  onOrderCake,
  title,
  subtitle,
}: CakeRecommendationProps) {
  const { locale, t, formatCategoryLabel } = useClientTranslation();
  const hasRecommendations = recommendations && recommendations.length > 0;

  const translateReason = (rawReason: string | null | undefined) => {
    if (!rawReason) return "";
    if (locale !== "vi") return rawReason;
    return VI_REASON_MAP[rawReason] || rawReason;
  };

  const resolvedTitle = title || t.menu.recommendedForYou;
  const computedSubtitle =
    subtitle ||
    (selectedCake
      ? `${t.menu.inspiredByPrefix} "${selectedCake.name}"`
      : translateReason(activeReason) || t.menu.popularPicksSubtitle);

  return (
    <section className="w-full mt-10 pt-8 border-t border-[#7A3E2D]/20 animate-fade-in">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-5 bg-[#C9A45C] rounded-full inline-block" />
            <h2 className="font-headline text-xl sm:text-2xl font-bold text-[#4C0816] tracking-tight">
              {resolvedTitle}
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

      {/* Loading Skeleton */}
      {loading && !hasRecommendations ? (
        <div className="flex gap-4 overflow-x-auto pb-4 pt-1 [scrollbar-width:thin]">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="flex-shrink-0 w-[200px] sm:w-[220px] h-[250px] bg-[#F3EDE9]/70 rounded-2xl border border-[#7A3E2D]/10 animate-pulse"
            />
          ))}
        </div>
      ) : !hasRecommendations ? (
        /* Clean Empty / Fallback State */
        <div className="w-full py-8 px-6 bg-[#F3EDE9]/60 rounded-2xl border border-[#7A3E2D]/15 text-center flex flex-col items-center justify-center gap-2">
          <Icon name="info" className="text-2xl text-[#C9A45C]" />
          <p className="text-sm font-semibold text-[#4C0816]">
            {error
              ? t.menu.recommendationsUnavailable
              : t.menu.noRecommendationsTitle}
          </p>
          <p className="text-xs text-[#71594D]">
            {t.menu.noRecommendationsDesc}
          </p>
        </div>
      ) : (
        /* Horizontal Scroll Strip */
        <div className="relative">
          <div className="flex gap-4 overflow-x-auto pb-4 pt-1 [scrollbar-width:thin]">
            {recommendations.map((cake) => {
              const isReadyToEat = cake.fulfillmentType === "READY_TO_EAT";
              const isSoldOut = isReadyToEat && (cake.dailyStock ?? 0) <= 0;

              return (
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
                    <RecommendationImage
                      src={cake.img || LOCAL_FALLBACK_CAKE}
                      alt={cake.name}
                    />

                    {/* Main Category Pill */}
                    <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-white/90 backdrop-blur-sm text-[#4C0816] text-[10px] font-semibold shadow-sm">
                      {formatCategoryLabel(cake.rawCategoryName || cake.mainCategory)}
                    </div>
                  </Link>

                  {/* Cake Details */}
                  <div className="p-3 flex-1 flex flex-col justify-between">
                    <div>
                      <Link
                        href={`/menu/${cake.id}`}
                        onClick={() => onSelectCake?.(cake)}
                        className="font-headline text-xs sm:text-sm font-bold text-[#4C0816] hover:text-[#C9A45C] line-clamp-2 transition-colors cursor-pointer block"
                        title={cake.name}
                      >
                        {cake.name}
                      </Link>
                      {cake.reason && (
                        <p className="text-[11px] text-[#71594D] mt-1 line-clamp-1">
                          {translateReason(cake.reason)}
                        </p>
                      )}
                    </div>

                    <div className="mt-3 pt-2 border-t border-[#7A3E2D]/10 flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-[#71594D] block">
                          {t.menu.priceLabel}
                        </span>
                        <span className="text-xs sm:text-sm font-extrabold text-[#4C0816] tabular-nums">
                          {cake.price > 0
                            ? `${Math.round(cake.price).toLocaleString("vi-VN")} VND`
                            : cake.priceFormatted}
                        </span>
                      </div>

                      {isSoldOut ? (
                        <span className="text-[10px] font-bold uppercase text-rose-700 px-2 py-1 rounded-full bg-rose-50 border border-rose-200">
                          {t.menu.soldOutBadge}
                        </span>
                      ) : (
                        onOrderCake && (
                          <button
                            type="button"
                            onClick={() => onOrderCake(cake)}
                            className="w-8 h-8 rounded-full bg-[#F3EDE9] text-[#4C0816] hover:bg-[#4C0816] hover:text-white transition-all flex items-center justify-center cursor-pointer shadow-sm active:scale-95 shrink-0"
                            title={t.menu.quickOrderTitle}
                            aria-label={`${t.menu.quickOrderTitle} ${cake.name}`}
                          >
                            <Icon
                              name="add_shopping_cart"
                              className="text-[16px]"
                            />
                          </button>
                        )
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
