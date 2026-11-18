"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import HeroCarousel from "./HeroCarousel";
import OccasionCollections from "./OccasionCollections";
import StudioWorkflowSteps from "./StudioWorkflowSteps";
import SignatureBestsellersGrid from "./SignatureBestsellersGrid";
import { useClientTranslation } from "@/i18n/useClientTranslation";
import {
  HERO_SLIDES,
  OCCASIONS,
  WORKFLOW_STEPS,
  SIGNATURE_PRODUCTS,
} from "./homeData";

export interface HomeViewProps {
  readonly className?: string;
}

const LAST_STAGE = 3;
const TRANSITION_LOCK_MS = 950;
const SLIDE_MODE_QUERY = "(min-width: 1024px) and (min-height: 520px)";

export default function HomeView({ className = "" }: HomeViewProps) {
  const { locale } = useClientTranslation();
  const stageLabels =
    locale === "vi"
      ? (["Chào mừng", "Bộ sưu tập", "Tự thiết kế", "Bán chạy"] as const)
      : (["Welcome", "Collections", "Studio", "Bestsellers"] as const);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [stageIndex, setStageIndex] = useState(0);
  const [isSlideMode, setIsSlideMode] = useState(true);
  const [stageHeight, setStageHeight] = useState<number | null>(null);
  const [isScrolledPastStage, setIsScrolledPastStage] = useState(false);

  const stageIndexRef = useRef(0);
  const lockUntilRef = useRef(0);
  const lastNativeScrollRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);

  const rotateSlide = useCallback((delta: number) => {
    setCurrentSlide((prev) => (prev + delta + HERO_SLIDES.length) % HERO_SLIDES.length);
  }, []);

  const setSlide = useCallback((index: number) => {
    setCurrentSlide(index);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      rotateSlide(1);
    }, 7000);
    return () => clearInterval(timer);
  }, [rotateSlide]);

  const goToStage = useCallback((next: number) => {
    const clamped = Math.max(0, Math.min(LAST_STAGE, next));
    if (clamped === stageIndexRef.current) return;
    stageIndexRef.current = clamped;
    lockUntilRef.current = Date.now() + TRANSITION_LOCK_MS;
    setStageIndex(clamped);
  }, []);

  // Responsive: slide stage on desktop / landscape; classic stacked page elsewhere.
  useEffect(() => {
    const mq = window.matchMedia(SLIDE_MODE_QUERY);
    const sync = () => setIsSlideMode(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Stage height = viewport minus the sticky storefront header, so shot 1 fits at any zoom.
  useEffect(() => {
    if (!isSlideMode) return;
    const measure = () => {
      const header = document.querySelector("header");
      const headerHeight = header ? header.getBoundingClientRect().height : 0;
      setStageHeight(Math.max(520, Math.round(window.innerHeight - headerHeight)));
    };
    measure();
    window.addEventListener("resize", measure);
    const settle = window.setTimeout(measure, 400);
    return () => {
      window.removeEventListener("resize", measure);
      window.clearTimeout(settle);
    };
  }, [isSlideMode]);

  // Wheel / keyboard / touch navigation between shots.
  useEffect(() => {
    if (!isSlideMode) return;

    const isInsideOverlay = (target: EventTarget | null) =>
      target instanceof HTMLElement &&
      Boolean(target.closest('[role="dialog"], [aria-modal="true"], [data-no-slide-nav]'));

    const onScroll = () => {
      if (window.scrollY > 2) lastNativeScrollRef.current = Date.now();
      setIsScrolledPastStage(window.scrollY > 80);
    };

    const onWheel = (e: WheelEvent) => {
      if (isInsideOverlay(e.target)) return;
      if (Math.abs(e.deltaY) < 6) return;
      if (window.scrollY > 2) return; // native scroll over trust pillars & footer

      const index = stageIndexRef.current;
      const goingDown = e.deltaY > 0;

      if (goingDown) {
        if (index < LAST_STAGE) {
          e.preventDefault();
          if (Date.now() >= lockUntilRef.current) goToStage(index + 1);
        }
        return; // last shot: let the page scroll on
      }

      if (index > 0) {
        e.preventDefault();
        const justScrolledNatively = Date.now() - lastNativeScrollRef.current < 450;
        if (Date.now() >= lockUntilRef.current && !justScrolledNatively) goToStage(index - 1);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      if (target?.isContentEditable || isInsideOverlay(target)) return;
      if (window.scrollY > 2) return;
      const index = stageIndexRef.current;
      if (e.key === "ArrowDown" || e.key === "PageDown") {
        if (index < LAST_STAGE) {
          e.preventDefault();
          if (Date.now() >= lockUntilRef.current) goToStage(index + 1);
        }
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        if (index > 0) {
          e.preventDefault();
          if (Date.now() >= lockUntilRef.current) goToStage(index - 1);
        }
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      touchStartYRef.current = e.touches[0]?.clientY ?? null;
    };
    const onTouchEnd = (e: TouchEvent) => {
      const startY = touchStartYRef.current;
      touchStartYRef.current = null;
      if (startY === null || isInsideOverlay(e.target) || window.scrollY > 2) return;
      const delta = startY - (e.changedTouches[0]?.clientY ?? startY);
      if (Math.abs(delta) < 56 || Date.now() < lockUntilRef.current) return;
      goToStage(stageIndexRef.current + (delta > 0 ? 1 : -1));
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [isSlideMode, goToStage]);

  // Classic stacked layout (mobile / short viewports).
  if (!isSlideMode) {
    return (
      <div className={`w-full flex flex-col bg-[#FFF8F4] ${className}`}>
        <HeroCarousel
          slides={HERO_SLIDES}
          currentSlide={currentSlide}
          onRotate={rotateSlide}
          onSetSlide={setSlide}
        />
        <OccasionCollections occasions={OCCASIONS} />
        <StudioWorkflowSteps steps={WORKFLOW_STEPS} />
        <SignatureBestsellersGrid products={SIGNATURE_PRODUCTS} />
      </div>
    );
  }

  const stageStyle = (index: number): React.CSSProperties => {
    const isActive = index === stageIndex;
    const isBefore = index < stageIndex;
    return {
      opacity: isActive ? 1 : 0,
      transform: isActive
        ? "translate3d(0, 0, 0) scale(1)"
        : `translate3d(0, ${isBefore ? "-48px" : "48px"}, 0) scale(0.985)`,
      transition:
        "opacity 800ms cubic-bezier(0.65, 0, 0.35, 1), transform 900ms cubic-bezier(0.65, 0, 0.35, 1)",
      pointerEvents: isActive ? "auto" : "none",
      visibility: isActive || Math.abs(index - stageIndex) === 1 ? "visible" : "hidden",
    };
  };

  return (
    <div className={`w-full flex flex-col bg-[#FFF8F4] ${className}`}>
      {/* Slide stage: one shot at a time, always fitted to the viewport */}
      <div
        className="relative w-full overflow-hidden"
        style={{ height: stageHeight ? `${stageHeight}px` : "calc(100svh - 112px)" }}
      >
        <div className="absolute inset-0" style={stageStyle(0)} aria-hidden={stageIndex !== 0}>
          <HeroCarousel
            fitStage
            slides={HERO_SLIDES}
            currentSlide={currentSlide}
            onRotate={rotateSlide}
            onSetSlide={setSlide}
          />
        </div>

        <div className="absolute inset-0" style={stageStyle(1)} aria-hidden={stageIndex !== 1}>
          <OccasionCollections variant="slide" isActive={stageIndex === 1} occasions={OCCASIONS} />
        </div>

        <div className="absolute inset-0" style={stageStyle(2)} aria-hidden={stageIndex !== 2}>
          <StudioWorkflowSteps variant="slide" isActive={stageIndex === 2} steps={WORKFLOW_STEPS} />
        </div>

        <div className="absolute inset-0" style={stageStyle(3)} aria-hidden={stageIndex !== 3}>
          <SignatureBestsellersGrid
            variant="slide"
            isActive={stageIndex === 3}
            products={SIGNATURE_PRODUCTS}
          />
        </div>
      </div>

      {/* Shot progress rail */}
      <nav
        aria-label={locale === "vi" ? "Các mục trang chủ" : "Home sections"}
        className={`fixed right-4 xl:right-6 top-1/2 -translate-y-1/2 z-30 flex flex-col items-end gap-3 transition-opacity duration-300 ${
          isScrolledPastStage ? "opacity-0 pointer-events-none" : "opacity-100"
        }`}
      >
        {stageLabels.map((label, idx) => {
          const active = idx === stageIndex;
          return (
            <button
              key={label}
              type="button"
              aria-label={locale === "vi" ? `Đi tới ${label}` : `Go to ${label}`}
              aria-current={active}
              onClick={() => goToStage(idx)}
              className="group flex items-center gap-2.5 cursor-pointer"
            >
              <span
                className={`text-[11px] font-bold tracking-wide px-2.5 py-1 rounded-full bg-[#4C0816] text-white shadow-md transition-all duration-300 ${
                  active
                    ? "opacity-100 translate-x-0"
                    : "opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0"
                }`}
              >
                {label}
              </span>
              <span
                className={`block rounded-full transition-all duration-500 ${
                  active
                    ? "w-2.5 h-8 bg-[#4C0816]"
                    : "w-2.5 h-2.5 bg-[#4C0816]/30 group-hover:bg-[#4C0816]/60"
                }`}
              />
            </button>
          );
        })}
      </nav>
    </div>
  );
}
