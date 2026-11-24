"use client";

import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Icon from "@/components/Common/Icon";
import { DynamicCategoryOption, MainCategoryType } from "./types";
import { useClientTranslation } from "@/i18n/useClientTranslation";

export interface FloatingCategoryRailProps {
  readonly categories: DynamicCategoryOption[];
  readonly selectedCategory: MainCategoryType;
  readonly onSelectCategory: (categoryValue: string) => void;
  readonly categoryBarRef: React.RefObject<HTMLDivElement>;
}

const PASTEL_CHIP_TINTS = [
  "bg-[#FFF0F3] text-[#9E3550] hover:bg-[#FDE0E7]",
  "bg-[#FFF3E8] text-[#8D4925] hover:bg-[#FCE5D2]",
  "bg-[#FDF2F8] text-[#8E3A59] hover:bg-[#F9DFEC]",
  "bg-[#F9F5EB] text-[#7A5B22] hover:bg-[#F1E8D1]",
  "bg-[#FDECEF] text-[#7A3E2D] hover:bg-[#FAD7DE]",
];

export default function FloatingCategoryRail({
  categories,
  selectedCategory,
  onSelectCategory,
  categoryBarRef,
}: FloatingCategoryRailProps) {
  const { t, formatCategoryLabel } = useClientTranslation();
  const [mounted, setMounted] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [hoveredTooltip, setHoveredTooltip] = useState<{
    option: DynamicCategoryOption;
    top: number;
  } | null>(null);
  const railRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    let isBarOutOfView = false;

    const updateVisibility = () => {
      const scrollPastFallback = window.scrollY > 220;
      setIsVisible(isBarOutOfView || scrollPastFallback);
    };

    const target = categoryBarRef.current;
    let observer: IntersectionObserver | null = null;

    if (target && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry) {
            isBarOutOfView =
              !entry.isIntersecting && entry.boundingClientRect.top < 140;
            updateVisibility();
          }
        },
        { threshold: 0, rootMargin: "-115px 0px 0px 0px" }
      );
      observer.observe(target);
    }

    const onScroll = () => {
      if (target) {
        const rect = target.getBoundingClientRect();
        isBarOutOfView = rect.bottom < 115;
      }
      updateVisibility();
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    return () => {
      if (observer) observer.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [categoryBarRef]);

  const handleMouseEnterItem = (
    option: DynamicCategoryOption,
    buttonEl: HTMLButtonElement
  ) => {
    if (!railRef.current) return;
    const railRect = railRef.current.getBoundingClientRect();
    const btnRect = buttonEl.getBoundingClientRect();
    setHoveredTooltip({
      option,
      top: btnRect.top - railRect.top + btnRect.height / 2,
    });
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (!mounted || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <>
      {/* Desktop Cute Floating Left Mini-Icon Dock */}
      <aside
        ref={railRef}
        aria-label="Quick category filter rail"
        onMouseLeave={() => setHoveredTooltip(null)}
        className={`fixed left-3 xl:left-4 top-1/2 -translate-y-1/2 z-40 hidden lg:flex flex-col items-center w-[62px] py-2.5 px-1.5 rounded-[30px] bg-[#FFFDFB]/95 backdrop-blur-md border-[1.5px] border-[#F2C6B8] shadow-[0_14px_34px_rgba(122,62,45,0.13)] transition-all duration-300 ${
          isVisible
            ? "opacity-100 translate-x-0"
            : "opacity-0 -translate-x-4 pointer-events-none"
        }`}
      >
        {/* Cute Atelier Header Pill */}
        <div className="flex flex-col items-center gap-0.5 pb-2 mb-1 border-b border-[#F2C6B8]/60 w-full">
          <div className="w-6 h-6 rounded-full bg-[#FDE8EC] flex items-center justify-center">
            <Icon name="favorite" className="text-[12px] text-[#C95D76]" />
          </div>
          <span className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-[#7A3E2D]">
            {t.menu.floatingRailHeader}
          </span>
        </div>

        {/* Scrollable Category Mini-Icon Stack */}
        <div
          onScroll={() => setHoveredTooltip(null)}
          className="max-h-[56vh] overflow-y-auto w-full flex flex-col items-center gap-1.5 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {categories.map((cat, idx) => {
            const isSelected =
              selectedCategory.toLowerCase() === cat.value.toLowerCase();
            const pastelTint =
              PASTEL_CHIP_TINTS[idx % PASTEL_CHIP_TINTS.length];
            const displayLabel = formatCategoryLabel(cat.label);

            return (
              <button
                key={cat.value}
                type="button"
                aria-label={displayLabel}
                aria-pressed={isSelected}
                onClick={() => onSelectCategory(cat.value)}
                onMouseEnter={(e) => handleMouseEnterItem(cat, e.currentTarget)}
                onFocus={(e) => handleMouseEnterItem(cat, e.currentTarget)}
                onBlur={() => setHoveredTooltip(null)}
                className={`relative w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all duration-200 cursor-pointer ${
                  isSelected
                    ? "bg-[#4C0816] text-[#FFDEA4] shadow-[0_4px_12px_rgba(76,8,22,0.28)] ring-2 ring-[#F2C6B8] scale-105"
                    : `${pastelTint} border border-[#F2C6B8]/50 hover:scale-105`
                }`}
              >
                <Icon name={cat.icon || "cake"} className="text-[18px]" />
              </button>
            );
          })}
        </div>

        {/* Subtle Divider & Back to Top Button */}
        <div className="pt-2 mt-1 border-t border-[#F2C6B8]/60 w-full flex justify-center">
          <button
            type="button"
            title={t.menu.floatingRailBackToTop}
            aria-label={t.menu.floatingRailBackToTop}
            onClick={scrollToTop}
            onMouseEnter={() => setHoveredTooltip(null)}
            className="w-9 h-9 rounded-full bg-[#FFF0F3] hover:bg-[#FDE8EC] text-[#4C0816] border border-[#F2C6B8]/70 flex items-center justify-center transition-all hover:-translate-y-0.5 cursor-pointer shadow-sm"
          >
            <Icon name="arrow_upward" className="text-[16px]" />
          </button>
        </div>

        {/* Non-clipped Floating Cute Hover Tooltip Pill */}
        {hoveredTooltip && isVisible && (
          <div
            style={{ top: hoveredTooltip.top }}
            className="pointer-events-none absolute left-[calc(100%+10px)] -translate-y-1/2 z-50 px-3.5 py-1.5 rounded-full bg-[#FFFDFB] border-[1.5px] border-[#F2C6B8] text-[#4C0816] shadow-[0_8px_20px_rgba(122,62,45,0.14)] text-xs font-bold whitespace-nowrap flex items-center gap-1.5 animate-fade-in"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#C95D76]" />
            <span>{formatCategoryLabel(hoveredTooltip.option.label)}</span>
            {typeof hoveredTooltip.option.count === "number" && (
              <span className="text-[11px] font-extrabold text-[#7A3E2D] bg-[#FDE8EC] px-1.5 py-0.2 rounded-full tabular-nums">
                {hoveredTooltip.option.count}
              </span>
            )}
          </div>
        )}
      </aside>

      {/* Mobile / Tablet Cute Floating Bottom Mini-Icon Strip */}
      <nav
        aria-label="Quick mobile category rail"
        className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-40 lg:hidden max-w-[92vw] px-2.5 py-1.5 rounded-full bg-[#FFFDFB]/95 backdrop-blur-md border-[1.5px] border-[#F2C6B8] shadow-[0_12px_28px_rgba(122,62,45,0.18)] flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden transition-all duration-300 ${
          isVisible
            ? "opacity-100 translate-y-0"
            : "opacity-0 translate-y-4 pointer-events-none"
        }`}
      >
        {categories.map((cat, idx) => {
          const isSelected =
            selectedCategory.toLowerCase() === cat.value.toLowerCase();
          const pastelTint = PASTEL_CHIP_TINTS[idx % PASTEL_CHIP_TINTS.length];
          const displayLabel = formatCategoryLabel(cat.label);
          return (
            <button
              key={cat.value}
              type="button"
              title={
                typeof cat.count === "number"
                  ? `${displayLabel} (${cat.count})`
                  : displayLabel
              }
              aria-label={displayLabel}
              aria-pressed={isSelected}
              onClick={() => onSelectCategory(cat.value)}
              className={`h-9 px-2.5 rounded-full flex items-center gap-1.5 shrink-0 transition-all cursor-pointer text-[11px] font-bold ${
                isSelected
                  ? "bg-[#4C0816] text-[#FFDEA4] shadow-sm px-3"
                  : `${pastelTint} border border-[#F2C6B8]/50`
              }`}
            >
              <Icon name={cat.icon || "cake"} className="text-[16px]" />
              {isSelected && (
                <span className="max-w-[110px] truncate">{displayLabel}</span>
              )}
            </button>
          );
        })}

        <div className="w-px h-5 bg-[#F2C6B8]/70 shrink-0 mx-0.5" />

        <button
          type="button"
          title={t.menu.floatingRailBackToTop}
          aria-label={t.menu.floatingRailBackToTop}
          onClick={scrollToTop}
          className="w-9 h-9 rounded-full bg-[#FFF0F3] text-[#4C0816] border border-[#F2C6B8]/70 flex items-center justify-center shrink-0 cursor-pointer"
        >
          <Icon name="arrow_upward" className="text-[16px]" />
        </button>
      </nav>
    </>,
    document.body
  );
}
