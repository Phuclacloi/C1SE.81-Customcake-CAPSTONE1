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
import { OccasionItem, SignatureProductItem } from "./types";

interface ApiCatalogCake {
  cake_id: string;
  cake_name: string;
  base_price: number;
  category_name?: string;
  image_url?: string;
  is_available?: boolean;
  is_bestseller?: boolean;
}

const BADGE_PRESETS: Array<{ badge: string | null; badgeBg: string }> = [
  { badge: "Chef Pick", badgeBg: "bg-[#FFF8F4]/90 text-[#280006]" },
  { badge: "Popular", badgeBg: "bg-[#fddccc] text-[#785f53]" },
  { badge: null, badgeBg: "" },
  { badge: "Grand Celebration", badgeBg: "bg-[#ffdea4] text-[#261900]" },
];

const PREFERRED_BESTSELLER_IDS = [
  "8578ad4c-f2c1-4e96-9365-027dd973a276", // Soft Pink Pearl Lettering Cake (Birthday)
  "c84ff4b3-47b4-4104-bc74-4f9f4606935a", // Blush First Anniversary Cake (Anniversary)
  "5833a4c5-e9b4-478d-b449-71e3bef17f9d", // Pure Vanilla Bean Fresh Cream Cake (Signature)
  "0955d2db-d3a4-4678-8fc0-e080a9e4d8a9", // White Gold 2-Tier Celebration Cake (Wedding)
];

function isCleanMenuImage(url?: string): boolean {
  if (!url) return false;
  if (url.includes("aida-public")) return false;
  return url.startsWith("/images/cakes/") || url.startsWith("http://") || url.startsWith("https://");
}

function formatVndPrice(price: number): string {
  return `From ${Math.round(price).toLocaleString("en-US")} VND`;
}

function inferSizeLabel(cake: ApiCatalogCake): string {
  const cat = (cake.category_name || "").toLowerCase();
  const name = (cake.cake_name || "").toLowerCase();
  if (cat.includes("wedding") || name.includes("2-tier") || name.includes("tier")) {
    return "2 Tiers (16cm + 22cm)";
  }
  if (cat.includes("bento") || cat.includes("snack") || name.includes("macaron") || name.includes("bento")) {
    return "Portion / Box";
  }
  return "Size 16cm (4–6 servings)";
}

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
  const [liveOccasions, setLiveOccasions] = useState<OccasionItem[]>(OCCASIONS);
  const [liveProducts, setLiveProducts] = useState<SignatureProductItem[]>(SIGNATURE_PRODUCTS);

  useEffect(() => {
    let active = true;
    const apiBase =
      process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000/api/v1";

    fetch(`${apiBase}/client/catalog/cakes`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (!active || !payload) return;
        const raw: ApiCatalogCake[] = Array.isArray(payload)
          ? payload
          : Array.isArray(payload.data)
            ? payload.data
            : [];

        const cleanCakes = raw.filter(
          (c) =>
            c.is_available !== false &&
            c.cake_name !== "PHUC" &&
            c.cake_name !== "QA Artisanal Pistachio Royale" &&
            isCleanMenuImage(c.image_url)
        );
        if (cleanCakes.length === 0) return;

        // Prioritize real local /images/cakes/ assets from the Menu catalog
        const localCakes = cleanCakes.filter((c) => c.image_url?.startsWith("/images/cakes/"));
        const pool = localCakes.length >= 4 ? localCakes : cleanCakes;

        // 1. Hydrate Signature Bestsellers with live PostgreSQL catalog records
        const picked: ApiCatalogCake[] = [];
        for (const prefId of PREFERRED_BESTSELLER_IDS) {
          const found = pool.find((c) => c.cake_id === prefId);
          if (found) picked.push(found);
        }
        for (const c of pool) {
          if (picked.length >= 4) break;
          if (!picked.some((p) => p.cake_id === c.cake_id)) {
            picked.push(c);
          }
        }

        if (picked.length > 0) {
          setLiveProducts(
            picked.slice(0, 4).map((c, idx) => ({
              id: String(c.cake_id),
              name: c.cake_name,
              size: inferSizeLabel(c),
              price: formatVndPrice(Number(c.base_price) || 120000),
              badge: BADGE_PRESETS[idx]?.badge ?? null,
              badgeBg: BADGE_PRESETS[idx]?.badgeBg ?? "",
              img: c.image_url as string,
              alt: c.cake_name,
            }))
          );
        }

        // 2. Sync Occasion Collection thumbnails with live Menu catalog images
        const findCategoryImg = (matcher: (cat: string, name: string) => boolean, fallback: string) => {
          const match = pool.find((c) =>
            matcher((c.category_name || "").toLowerCase(), (c.cake_name || "").toLowerCase())
          );
          return match?.image_url || fallback;
        };

        setLiveOccasions((prev) =>
          prev.map((occ) => {
            if (occ.href === "/menu?category=birthday") {
              const preferred = pool.find((c) => c.cake_id === PREFERRED_BESTSELLER_IDS[0]);
              return {
                ...occ,
                img: preferred?.image_url || findCategoryImg((cat) => cat.includes("birthday"), occ.img),
              };
            }
            if (occ.href === "/menu?category=wedding") {
              const preferred = pool.find((c) => c.cake_id === PREFERRED_BESTSELLER_IDS[3]);
              return {
                ...occ,
                img: preferred?.image_url || findCategoryImg((cat) => cat.includes("wedding"), occ.img),
              };
            }
            if (occ.href === "/menu?category=anniversary") {
              const preferred = pool.find((c) => c.cake_id === PREFERRED_BESTSELLER_IDS[1]);
              return {
                ...occ,
                img: preferred?.image_url || findCategoryImg((cat) => cat.includes("anniversary"), occ.img),
              };
            }
            if (occ.href === "/menu?category=snacks") {
              return {
                ...occ,
                img: findCategoryImg(
                  (cat, name) => name.includes("macaron") || cat.includes("bento") || cat.includes("snack"),
                  occ.img
                ),
              };
            }
            return occ;
          })
        );
      })
      .catch(() => {
        // Keep clean local /images/cakes/ defaults if API is unreachable
      });

    return () => {
      active = false;
    };
  }, []);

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
        <OccasionCollections occasions={liveOccasions} />
        <StudioWorkflowSteps steps={WORKFLOW_STEPS} />
        <SignatureBestsellersGrid products={liveProducts} />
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
          <OccasionCollections variant="slide" isActive={stageIndex === 1} occasions={liveOccasions} />
        </div>

        <div className="absolute inset-0" style={stageStyle(2)} aria-hidden={stageIndex !== 2}>
          <StudioWorkflowSteps variant="slide" isActive={stageIndex === 2} steps={WORKFLOW_STEPS} />
        </div>

        <div className="absolute inset-0" style={stageStyle(3)} aria-hidden={stageIndex !== 3}>
          <SignatureBestsellersGrid
            variant="slide"
            isActive={stageIndex === 3}
            products={liveProducts}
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
