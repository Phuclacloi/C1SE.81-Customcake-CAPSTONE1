"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Icon from "@/components/Common/Icon";
import { MenuCakeItem } from "./types";
import { MENU_CAKES, mapDbCategoryToMainCategory } from "./menuData";
import { useCartStore } from "@/stores/cartStore";
import CakeRecommendation from "./CakeRecommendation";
import { useCakeRecommendation } from "@/hooks/useCakeRecommendation";
import { useClientTranslation } from "@/i18n/useClientTranslation";
import { subscribeLiveSync } from "@/lib/liveSync";

export interface CakeDetailViewProps {
  readonly cakeId: string;
  readonly initialCake?: MenuCakeItem | null;
  readonly initialCatalog?: MenuCakeItem[];
}

interface SizeOption {
  id: string;
  cm: number;
  label: string;
  pax: string;
  weight: string;
  extraPrice: number;
  badge: string;
}

function getSizeMeta(cm: number, rawLabel?: string, rawServings?: string): { pax: string; weight: string; label: string } {
  const defaultMeta: Record<number, { pax: string; weight: string }> = {
    16: { pax: "4–6 servings", weight: "Standard 3-layer • 1.1 kg" },
    20: { pax: "8–10 servings", weight: "Large party tier • 1.6 kg" },
    24: { pax: "12–15 servings", weight: "Celebration feast • 2.3 kg" },
    28: { pax: "16–20 servings", weight: "Grand celebration • 3.0 kg" },
  };
  const meta = defaultMeta[cm] || {
    pax: rawServings || `${Math.max(2, Math.round(cm * 0.4))}–${Math.max(4, Math.round(cm * 0.6))} servings`,
    weight: "Artisanal 3-layer celebration cake",
  };
  const cleanRaw = (rawLabel || "").trim();
  const baseLabel = cleanRaw
    ? cleanRaw.includes(String(cm))
      ? cleanRaw
      : `${cleanRaw} (${cm}cm)`
    : `Size ${cm}cm`;
  const label = baseLabel.includes("serving") || baseLabel.includes("people") || baseLabel.includes("pax")
    ? baseLabel
    : `${baseLabel} (${meta.pax})`;
  return { pax: meta.pax, weight: meta.weight, label };
}

const DEFAULT_SIZE_OPTIONS: SizeOption[] = [
  {
    id: "size-16",
    cm: 16,
    label: "Size 16cm (4–6 servings)",
    pax: "4–6 servings",
    weight: "Standard 3-layer • 1.1 kg",
    extraPrice: 0,
    badge: "Base Tier",
  },
  {
    id: "size-20",
    cm: 20,
    label: "Size 20cm (8–10 servings)",
    pax: "8–10 servings",
    weight: "Large party tier • 1.6 kg",
    extraPrice: 20000,
    badge: "+20,000 VND",
  },
  {
    id: "size-24",
    cm: 24,
    label: "Size 24cm (12–15 servings)",
    pax: "12–15 servings",
    weight: "Celebration feast • 2.3 kg",
    extraPrice: 40000,
    badge: "+40,000 VND",
  },
  {
    id: "size-28",
    cm: 28,
    label: "Size 28cm (16–20 servings)",
    pax: "16–20 servings",
    weight: "Grand celebration • 3.0 kg",
    extraPrice: 60000,
    badge: "+60,000 VND",
  },
];

export default function CakeDetailView({
  cakeId,
  initialCake,
  initialCatalog,
}: CakeDetailViewProps) {
  const router = useRouter();
  const addItem = useCartStore((s) => s.addItem);
  const startExpressCheckout = useCartStore((s) => s.startExpressCheckout);
  const { locale, t, formatCategoryLabel } = useClientTranslation();

  const [allCakesList, setAllCakesList] = useState<MenuCakeItem[]>(
    initialCatalog && initialCatalog.length > 0 ? initialCatalog : MENU_CAKES
  );
  const [currentCake, setCurrentCake] = useState<MenuCakeItem>(() => {
    if (initialCake) return initialCake;
    const pool =
      initialCatalog && initialCatalog.length > 0 ? initialCatalog : MENU_CAKES;
    return (
      pool.find((c) => c.id.toLowerCase() === cakeId.toLowerCase()) ||
      MENU_CAKES.find((c) => c.id.toLowerCase() === cakeId.toLowerCase()) ||
      MENU_CAKES[0]
    );
  });

  const {
    recommendations,
    loading: recLoading,
    error: recError,
    activeReason,
  } = useCakeRecommendation(allCakesList, undefined, currentCake.id);

  const [liveCake, setLiveCake] = useState<Partial<MenuCakeItem> | null>(null);
  const [dynamicSizeOptions, setDynamicSizeOptions] = useState<SizeOption[]>(DEFAULT_SIZE_OPTIONS);
  const lastPricingJsonRef = useRef<string>("");
  const lastCatalogJsonRef = useRef<string>("");

  useEffect(() => {
    const apiBase =
      process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000/api/v1";

    const fetchPricingConfig = async () => {
      try {
        let res = await fetch(`${apiBase}/client/pricing-config`, { cache: "no-store" });
        if (!res.ok) {
          res = await fetch(`${apiBase}/pricing`, { cache: "no-store" });
        }
        const json = await res.json();
        const rawSizes = json.data?.sizes || json.data?.matrix?.sizes;
        if (json.status === 1 && Array.isArray(rawSizes)) {
          const serialized = JSON.stringify(rawSizes);
          if (serialized === lastPricingJsonRef.current) return;
          lastPricingJsonRef.current = serialized;

          const activeSizes = rawSizes
            .filter(
              (s: any) =>
                s &&
                s.active !== false &&
                s.active !== "false" &&
                Number(s.diameterCm) > 0 &&
                Number.isFinite(Number(s.basePrice))
            )
            .sort((a: any, b: any) => Number(a.diameterCm) - Number(b.diameterCm));

          if (activeSizes.length > 0) {
            const minBaseSizePrice = Math.min(
              ...activeSizes.map((s: any) => Number(s.basePrice))
            );
            setDynamicSizeOptions(
              activeSizes.map((s: any) => {
                const cm = Number(s.diameterCm);
                const extra = Math.max(0, Number(s.basePrice) - minBaseSizePrice);
                const meta = getSizeMeta(cm, s.label, s.servings);
                return {
                  id: String(s.id || `size-${cm}`),
                  cm,
                  label: meta.label,
                  pax: meta.pax,
                  weight: meta.weight,
                  extraPrice: extra,
                  badge: extra > 0 ? `+${extra.toLocaleString("vi-VN")} VND` : "Base Tier",
                };
              })
            );
          } else {
            setDynamicSizeOptions([]);
          }
        }
      } catch (err) {
        console.warn("Failed to fetch live pricing matrix for cake sizes:", err);
      }
    };

    const fetchLive = async () => {
      try {
        const res = await fetch(`${apiBase}/client/catalog/cakes`, { cache: "no-store" });
        const json = await res.json();
        if (json.status === 1 && Array.isArray(json.data) && json.data.length > 0) {
          const serialized = JSON.stringify(json.data);
          if (serialized === lastCatalogJsonRef.current) return;
          lastCatalogJsonRef.current = serialized;

          const liveCakes: MenuCakeItem[] = json.data
            .filter(
              (c: any) =>
                c.is_available &&
                c.cake_name !== "PHUC" &&
                c.cake_name !== "QA Artisanal Pistachio Royale"
            )
            .map((c: any) => {
              const matchedStatic = MENU_CAKES.find(
                (m) => m.name.toLowerCase() === String(c.cake_name).toLowerCase()
              );
              const isRte =
                (c.fulfillment_type ||
                  c.fulfillmentType ||
                  matchedStatic?.fulfillmentType ||
                  "PRE_ORDER") === "READY_TO_EAT";
              const rawCategoryName = String(
                c.category_name || c.categoryLabel || ""
              ).trim();
              const resolvedMainCategory =
                matchedStatic && matchedStatic.mainCategory !== "All"
                  ? matchedStatic.mainCategory === "Snacks & Beverages"
                    ? "Snacks"
                    : matchedStatic.mainCategory
                  : mapDbCategoryToMainCategory(rawCategoryName, isRte);
              return {
                id: String(c.cake_id),
                name: String(c.cake_name),
                price: Number(c.base_price ?? 0),
                priceFormatted: `From ${Math.round(Number(c.base_price ?? 0)).toLocaleString("vi-VN")} VND`,
                size:
                  matchedStatic?.size ||
                  (isRte ? "Portion / Box" : "Size 16cm (4–6 servings)"),
                desc:
                  c.description ||
                  matchedStatic?.desc ||
                  "Artisanal atelier recipe baked fresh daily with premium ingredients.",
                description:
                  c.description ||
                  matchedStatic?.desc ||
                  "Artisanal atelier recipe baked fresh daily with premium ingredients.",
                flavor: c.flavor ? String(c.flavor) : "Artisanal Sponge & Chiffon",
                mainCategory: resolvedMainCategory,
                categoryLabel:
                  resolvedMainCategory === "Snacks"
                    ? "Artisan Snacks & Treats"
                    : resolvedMainCategory,
                subCategory:
                  matchedStatic?.subCategory ||
                  (rawCategoryName ||
                    (isRte
                      ? "Artisan Showcase Delicacies"
                      : "Celebration Cake")),
                sizes: matchedStatic?.sizes || ["16cm / 4–6 pax", "20cm / 8–10 pax"],
                img:
                  c.image_url ||
                  matchedStatic?.img ||
                  "/images/cakes/vanilla_bean_fresh_cream.jpg",
                alt: String(c.cake_name),
                isBestseller: matchedStatic?.isBestseller || false,
                isNew: matchedStatic?.isNew || false,
                dailyStock:
                  c.daily_stock !== undefined ? Number(c.daily_stock) : 0,
                fulfillmentType: isRte ? "READY_TO_EAT" : "PRE_ORDER",
                prepTimeMinutes: Number(c.prep_time_minutes || 30),
                accessories: Array.isArray(c.accessories) ? c.accessories : [],
              };
            });

          const combined = [
            ...liveCakes,
            ...MENU_CAKES.filter(
              (m) =>
                !liveCakes.some(
                  (l) => l.name.toLowerCase() === m.name.toLowerCase()
                )
            ),
          ];
          setAllCakesList(combined);

          const found = combined.find(
            (c) =>
              c.id.toLowerCase() === cakeId.toLowerCase() ||
              c.name.toLowerCase() === cakeId.toLowerCase()
          );
          if (found) {
            setCurrentCake(found);
            setLiveCake({
              dailyStock: found.dailyStock,
              fulfillmentType: found.fulfillmentType,
              prepTimeMinutes: found.prepTimeMinutes,
            });
          }
        }
      } catch (err) {
        console.warn("Failed to fetch live cake details:", err);
      }
    };
    void fetchPricingConfig();
    void fetchLive();
    return subscribeLiveSync(
      ["pricing", "catalog"],
      (topic) => {
        if (!topic || topic === "pricing") void fetchPricingConfig();
        if (!topic || topic === "catalog") void fetchLive();
      },
      3000
    );
  }, [cakeId]);

  const cake = currentCake;

  const effectiveFulfillmentType = liveCake?.fulfillmentType || cake.fulfillmentType || "PRE_ORDER";
  const effectiveDailyStock = liveCake?.dailyStock ?? cake.dailyStock ?? 0;
  const isReadyToEat = effectiveFulfillmentType === "READY_TO_EAT";
  const isSoldOut = isReadyToEat && effectiveDailyStock <= 0;

  // Single primary real cake image (no dummy/hardcoded slice or box images)
  const FALLBACK_CAKE = "/images/cakes/vanilla_bean_fresh_cream.jpg";

  const galleryImages = [
    {
      src: cake.img || FALLBACK_CAKE,
      alt: `${cake.name} - Full artisan presentation`,
      label: "Full Cake",
    },
  ];

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [imgErrors, setImgErrors] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (initialCake) {
      setCurrentCake(initialCake);
      setLiveCake({
        dailyStock: initialCake.dailyStock,
        fulfillmentType: initialCake.fulfillmentType,
        prepTimeMinutes: initialCake.prepTimeMinutes,
      });
    } else {
      const localMatch = allCakesList.find(
        (c) => c.id.toLowerCase() === cakeId.toLowerCase()
      );
      if (localMatch) {
        setCurrentCake(localMatch);
      }
    }
    setActiveImageIndex(0);
    setImgErrors({});
  }, [cakeId, initialCake]);

  const getCurrentImageSrc = (idx: number) => {
    if (imgErrors[idx]) {
      return FALLBACK_CAKE;
    }
    return galleryImages[idx]?.src || FALLBACK_CAKE;
  };
  const [selectedSizeCm, setSelectedSizeCm] = useState<number>(16);
  const [lettering, setLettering] = useState("");

  useEffect(() => {
    if (
      dynamicSizeOptions.length > 0 &&
      !dynamicSizeOptions.some((s) => s.cm === selectedSizeCm)
    ) {
      setSelectedSizeCm(dynamicSizeOptions[0].cm);
    }
  }, [dynamicSizeOptions, selectedSizeCm]);
  const [quantity, setQuantity] = useState(1);
  const [isAddedSuccess, setIsAddedSuccess] = useState(false);

  // Full-screen Interactive Image Zoom Lightbox state
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [modalZoomScale, setModalZoomScale] = useState<number>(1);
  const [isModalPanning, setIsModalPanning] = useState(false);
  const [modalPanOffset, setModalPanOffset] = useState({ x: 0, y: 0 });
  const [modalDragStart, setModalDragStart] = useState({ x: 0, y: 0 });
  const lightboxStageRef = useRef<HTMLDivElement>(null);

  const openLightbox = () => {
    setIsLightboxOpen(true);
    setModalZoomScale(1);
    setModalPanOffset({ x: 0, y: 0 });
  };

  const closeLightbox = () => {
    setIsLightboxOpen(false);
    setModalZoomScale(1);
    setModalPanOffset({ x: 0, y: 0 });
  };

  const handleModalZoomIn = () => setModalZoomScale((z) => Math.min(3.5, Math.round((z + 0.25) * 100) / 100));
  const handleModalZoomOut = () => setModalZoomScale((z) => Math.max(0.5, Math.round((z - 0.25) * 100) / 100));
  const handleModalZoomReset = () => {
    setModalZoomScale(1);
    setModalPanOffset({ x: 0, y: 0 });
  };

  const handleModalMouseDown = (e: React.MouseEvent) => {
    if (modalZoomScale > 1) {
      e.preventDefault();
      setIsModalPanning(true);
      setModalDragStart({ x: e.clientX - modalPanOffset.x, y: e.clientY - modalPanOffset.y });
    }
  };

  const handleModalMouseMove = (e: React.MouseEvent) => {
    if (isModalPanning && modalZoomScale > 1) {
      setModalPanOffset({
        x: e.clientX - modalDragStart.x,
        y: e.clientY - modalDragStart.y,
      });
    }
  };

  const handleModalMouseUp = () => {
    setIsModalPanning(false);
  };

  useEffect(() => {
    if (!isLightboxOpen) return;

    // 1. Lock background page scrolling completely
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // 2. Intercept non-passive wheel events to prevent any background page scroll
    const stageEl = lightboxStageRef.current;
    const handleNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.deltaY < 0) {
        handleModalZoomIn();
      } else {
        handleModalZoomOut();
      }
    };

    if (stageEl) {
      stageEl.addEventListener("wheel", handleNativeWheel, { passive: false });
    }

    // 3. Keyboard shortcuts
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "+" || e.key === "=") handleModalZoomIn();
      if (e.key === "-") handleModalZoomOut();
      if (e.key === "0") handleModalZoomReset();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      if (stageEl) {
        stageEl.removeEventListener("wheel", handleNativeWheel);
      }
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isLightboxOpen]);

  const selectedSize =
    dynamicSizeOptions.find((s) => s.cm === selectedSizeCm) ||
    dynamicSizeOptions[0] ||
    DEFAULT_SIZE_OPTIONS[0];
  const unitPrice = isReadyToEat ? cake.price : cake.price + selectedSize.extraPrice;
  const totalPrice = unitPrice * quantity;

  const buildDetailOrderItem = () => {
    const itemSizeCm = isReadyToEat ? 16 : selectedSize.cm;
    const orderItemId = `${cake.id}-${isReadyToEat ? "rte" : itemSizeCm}-${Date.now()}`;
    const pairedAccessories =
      cake.accessories && cake.accessories.length > 0
        ? cake.accessories.map((a: any) => a.name)
        : [
            "Transparent Gift Box",
            "Burgundy Silk Ribbon Bow",
            "Stainless Cake Knife & 5 Candles",
          ];
    return {
      id: orderItemId,
      cakeId: cake.id,
      category: cake.mainCategory,
      cakeName: isReadyToEat ? cake.name : `${cake.name} (${selectedSize.cm}cm)`,
      cakeImage: cake.img,
      price: unitPrice,
      quantity,
      fulfillmentType: effectiveFulfillmentType,
      customization: {
        size: itemSizeCm,
        tiers: cake.mainCategory === "Wedding Cakes" ? 2 : 1,
        spongeFlavor: cake.flavor || "Artisanal Sponge & Chiffon",
        frostingColor: "",
        letteringText: isReadyToEat ? "" : lettering.trim(),
        letteringColor: "#4C0816",
        toppers: [],
        accessories: pairedAccessories,
      },
    };
  };

  const handleAddToCart = (redirectAfter = false) => {
    const configured = buildDetailOrderItem();
    if (redirectAfter) {
      startExpressCheckout(configured);
      router.push("/checkout?mode=express");
      return;
    }
    addItem(configured);
    setIsAddedSuccess(true);
    setTimeout(() => {
      setIsAddedSuccess(false);
    }, 1500);
  };

  return (
    <div className="w-full bg-[#FFF8F4] min-h-screen py-6 sm:py-10 px-4 sm:px-6 lg:px-12">
      {/* Full-screen Interactive Image Zoom Lightbox */}
      {isLightboxOpen && (
        <div
          className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-md flex flex-col items-center justify-between p-4 sm:p-6 animate-in fade-in duration-200 select-none"
          onClick={closeLightbox}
        >
          {/* Top Floating Control Bar */}
          <div
            className="w-full max-w-5xl flex items-center justify-between text-white z-20 pt-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-col">
              <h3 className="font-headline font-bold text-base sm:text-lg text-[#FFDEA4] drop-shadow-sm truncate max-w-xs sm:max-w-xl">
                {cake.name} — {galleryImages[activeImageIndex].label}
              </h3>
              <span className="text-[11px] text-white/70">
                Scroll wheel or buttons to zoom • Drag to pan when zoomed • Double-click to toggle 2x
              </span>
            </div>

            {/* Close Button */}
            <button
              type="button"
              onClick={closeLightbox}
              className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center transition-all cursor-pointer backdrop-blur-xs border border-white/20"
              title="Close viewer (ESC)"
            >
              <Icon name="close" className="text-[22px]" />
            </button>
          </div>

          {/* Center Interactive Image Stage */}
          <div
            ref={lightboxStageRef}
            className="relative flex-1 w-full flex items-center justify-center overflow-hidden my-3"
            onMouseDown={handleModalMouseDown}
            onMouseMove={handleModalMouseMove}
            onMouseUp={handleModalMouseUp}
            onMouseLeave={handleModalMouseUp}
            onClick={(e) => e.stopPropagation()}
            style={{ cursor: modalZoomScale > 1 ? (isModalPanning ? "grabbing" : "grab") : "zoom-in" }}
            onDoubleClick={() => (modalZoomScale === 1 ? setModalZoomScale(2) : handleModalZoomReset())}
          >
            <img
              src={getCurrentImageSrc(activeImageIndex)}
              alt={galleryImages[activeImageIndex].alt}
              className="max-w-[92vw] max-h-[76vh] object-contain rounded-2xl shadow-2xl transition-transform duration-75 ease-out pointer-events-none"
              style={{
                transform: `translate(${modalPanOffset.x}px, ${modalPanOffset.y}px) scale(${modalZoomScale})`,
              }}
              onError={() => setImgErrors((prev) => ({ ...prev, [activeImageIndex]: true }))}
            />
          </div>

          {/* Bottom Floating Zoom Toolbar */}
          <div
            className="z-20 bg-black/70 backdrop-blur-md border border-white/20 px-5 py-2 rounded-full shadow-2xl flex items-center gap-3 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={handleModalZoomOut}
              disabled={modalZoomScale <= 0.5}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40"
              title="Zoom Out (-)"
            >
              <Icon name="remove" className="text-[18px]" />
            </button>

            <span className="text-xs font-mono font-bold min-w-[55px] text-center text-[#FFDEA4]">
              {Math.round(modalZoomScale * 100)}%
            </span>

            <button
              type="button"
              onClick={handleModalZoomIn}
              disabled={modalZoomScale >= 3.5}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40"
              title="Zoom In (+)"
            >
              <Icon name="add" className="text-[18px]" />
            </button>

            <div className="w-[1px] h-5 bg-white/20 mx-1" />

            <button
              type="button"
              onClick={handleModalZoomReset}
              className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/25 text-xs font-medium transition-colors cursor-pointer flex items-center gap-1 text-white/90"
              title="Reset Zoom (0)"
            >
              <Icon name="restart_alt" className="text-[15px]" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      )}

      <div className="max-w-[1440px] mx-auto space-y-8">
        {/* 1. Breadcrumb Bar */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs sm:text-sm text-[#71594D] font-medium"
        >
          <Link href="/home" className="hover:text-[#4C0816] transition-colors">
            {t.header.navHome}
          </Link>
          <Icon name="chevron_right" className="text-[16px] text-[#dac1c1]" />
          <Link href="/menu" className="hover:text-[#4C0816] transition-colors">
            {t.header.navMenu}
          </Link>
          <Icon name="chevron_right" className="text-[16px] text-[#dac1c1]" />
          <span className="text-[#4C0816] font-bold truncate max-w-xs sm:max-w-md">
            {cake.name}
          </span>
        </nav>

        {/* 2. Main Card Container */}
        <div className="w-full bg-white rounded-3xl border-[1.5px] border-[#7A3E2D]/20 shadow-xl overflow-hidden p-6 sm:p-8 lg:p-12 space-y-10">
          {/* 2-Column Responsive Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left Column: Cake Gallery Showcase (7 Cols desktop) */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              {/* Primary Showcase Visual with Click-to-Zoom */}
              <div
                onClick={openLightbox}
                className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden bg-[#F3EDE9] shadow-md group cursor-zoom-in"
                title={locale === "vi" ? "Nhấn để phóng to ảnh" : "Click to view full-screen & zoom"}
              >
                <Image
                  src={getCurrentImageSrc(activeImageIndex)}
                  alt={galleryImages[activeImageIndex].alt}
                  fill
                  unoptimized={true}
                  sizes="(max-width: 1024px) 100vw, 60vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                  priority
                  onError={() => setImgErrors((prev) => ({ ...prev, [activeImageIndex]: true }))}
                />
                {/* Click to Zoom indicator */}
                <div className="absolute bottom-4 right-4 bg-black/75 backdrop-blur-xs text-white text-xs font-bold px-3.5 py-1.5 rounded-full flex items-center gap-1.5 shadow-md pointer-events-none group-hover:bg-black/90 transition-all">
                  <Icon name="zoom_in" className="text-[18px] text-[#FFDEA4]" />
                  <span>{locale === "vi" ? "Nhấn để phóng to" : "Click to Zoom"}</span>
                </div>
              </div>

              {/* Interactive Thumbnails (shown only when cake has multiple real images) */}
              {galleryImages.length > 1 && (
                <div className="grid grid-cols-3 gap-3 sm:gap-4">
                  {galleryImages.map((img, idx) => {
                    const isActive = activeImageIndex === idx;
                    return (
                      <button
                        key={img.label}
                        type="button"
                        onClick={() => setActiveImageIndex(idx)}
                        className={`relative aspect-[4/3] rounded-xl overflow-hidden bg-[#F3EDE9] transition-all cursor-pointer ${
                          isActive
                            ? "ring-2 ring-[#4C0816] shadow-md scale-[1.02]"
                            : "opacity-75 hover:opacity-100 border border-[#7A3E2D]/20"
                        }`}
                      >
                        <Image
                          src={getCurrentImageSrc(idx)}
                          alt={img.alt}
                          fill
                          unoptimized={true}
                          sizes="(max-width: 640px) 33vw, 160px"
                          className="object-cover"
                          onError={() => setImgErrors((prev) => ({ ...prev, [idx]: true }))}
                        />
                        <span className="absolute bottom-1.5 right-1.5 bg-[#280006]/85 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-sm">
                          {img.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Trust Pillars Mini-Bar */}
              <div className="bg-[#FFF8F4] rounded-2xl p-5 border border-[#7A3E2D]/15 space-y-3.5">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#fddccc] flex items-center justify-center shrink-0">
                    <Icon name="nest_clock_farsight_analog" className="text-[#4C0816] text-[18px]" />
                  </div>
                  <span className="text-xs sm:text-sm text-[#1D1B19] font-medium">
                    {locale === "vi"
                      ? "Nướng tươi vào sáng ngày nhận tại tiệm hoặc giao nhanh nội thành"
                      : "Baked fresh the morning of pickup or metro courier dispatch"}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#fddccc] flex items-center justify-center shrink-0">
                    <Icon name="verified" className="text-[#4C0816] text-[18px]" />
                  </div>
                  <span className="text-xs sm:text-sm text-[#1D1B19] font-medium">
                    {locale === "vi"
                      ? "Gửi 2 ảnh chụp bánh thật sắc nét trước khi xuất bếp giao hàng"
                      : "2 high-resolution studio QA photos sent to you before departure"}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#fddccc] flex items-center justify-center shrink-0">
                    <Icon name="celebration" className="text-[#4C0816] text-[18px]" />
                  </div>
                  <span className="text-xs sm:text-sm text-[#1D1B19] font-medium">
                    {locale === "vi"
                      ? "Tặng kèm bộ phụ kiện: dao cắt bánh, diêm và 5 cây nến vàng"
                      : "Free celebration bundle: stainless cake knife, matches, and 5 gold taper candles"}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: Specs, Size & Color Selection (5 Cols desktop) */}
            <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
              <div className="space-y-6">
                {/* Category & Title */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-[#71594D] tracking-widest uppercase">
                    {formatCategoryLabel(cake.rawCategoryName || cake.mainCategory).toUpperCase()} • {locale === "vi" ? "TIỆM BÁNH ĐÀ NẴNG" : "DA NANG ATELIER"}
                  </span>
                  <h1 className="font-headline text-2xl sm:text-3xl font-extrabold text-[#280006] leading-tight">
                    {cake.name}
                  </h1>

                  {/* Dynamic Price Block */}
                  <div className="flex items-baseline gap-2 pt-1">
                    <span className="font-headline text-2xl sm:text-3xl font-extrabold text-[#4C0816] tabular-nums">
                      {unitPrice.toLocaleString("vi-VN")} ₫
                    </span>
                    <span className="text-xs text-[#71594D]">
                      {locale === "vi"
                        ? "(Đã gồm hộp quà trong suốt & nơ lụa)"
                        : "(Includes transparent gift box & silk ribbon)"}
                    </span>
                  </div>

                  {/* Fulfillment Track & Stock Badge */}
                  <div className="pt-1">
                    {isReadyToEat ? (
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-300 text-xs font-bold">
                        <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span>
                        <span>{locale === "vi" ? "Có sẵn tại tủ bánh" : "Showcase Instant Takeaway"}</span>
                        <span className="text-[#71594D] font-normal">•</span>
                        <span className={effectiveDailyStock > 0 ? "text-emerald-800" : "text-rose-700"}>
                          {effectiveDailyStock > 0
                            ? `${effectiveDailyStock} ${t.common.inStockCount}`
                            : t.common.soldOutToday}
                        </span>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 text-purple-900 border border-purple-200 text-xs font-bold">
                        <Icon name="skillet" className="text-[14px] text-[#C9A45C]" />
                        <span>{t.common.preOrder}</span>
                      </div>
                    )}
                  </div>

                  {/* Flavor & Sensory Summary */}
                  {cake.flavor && (
                    <div className="pt-1">
                      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F3EDE9]/80 border border-[#7A3E2D]/15 text-xs font-semibold text-[#4C0816]">
                        <Icon name="bakery_dining" className="text-[14px] text-[#C9A45C] shrink-0" />
                        <span>
                          <strong className="text-[#7A3E2D]">
                            {locale === "vi" ? "Hương vị / Cốt bánh:" : "Flavor / Recipe:"}
                          </strong>{" "}
                          {cake.flavor}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Sensory Summary */}
                  <p className="text-xs sm:text-sm text-[#544243] leading-relaxed pt-1">
                    {cake.desc}
                  </p>
                </div>

                {/* Section 1: Showcase Portion (READY_TO_EAT) or Dynamic Size Selection (PRE_ORDER) */}
                {isReadyToEat ? (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-[#280006]">
                        1. Showcase Portion & Availability
                      </span>
                      <span className="text-[11px] font-bold text-[#71594D] uppercase tracking-wider">
                        Instant Takeaway
                      </span>
                    </div>

                    <div className="flex items-center justify-between p-4 rounded-2xl border border-[#7A3E2D] bg-[#fddccc]/60 shadow-sm">
                      <div className="flex items-center gap-3">
                        <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 bg-[#4C0816]">
                          <Icon name="check" className="text-[14px] text-white" />
                        </div>
                        <div>
                          <span className="font-bold text-sm text-[#280006] block">
                            Showcase Instant Takeaway Portion
                          </span>
                          <span className="text-xs text-[#71594D] block mt-0.5">
                            {cake.size && !cake.size.toLowerCase().includes("16cm")
                              ? cake.size
                              : "Ready-to-eat chilled showcase portion"}
                            {" • "}
                            <span className={effectiveDailyStock > 0 ? "text-emerald-800 font-semibold" : "text-rose-700 font-semibold"}>
                              {effectiveDailyStock > 0
                                ? `${effectiveDailyStock} available today`
                                : "Sold out today"}
                            </span>
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0 ml-3">
                        <span className="font-bold text-sm text-[#4C0816] tabular-nums block">
                          {cake.price.toLocaleString("vi-VN")} ₫
                        </span>
                        <span className="text-[10px] font-semibold text-[#71594D] uppercase block">
                          Fixed Price
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-[#280006]">
                        1. Select Cake Size
                      </span>
                      <span className="text-[11px] font-bold text-[#71594D] uppercase tracking-wider">
                        Atelier Scale
                      </span>
                    </div>

                    <div className="flex flex-col gap-2.5">
                      {dynamicSizeOptions.map((sz) => {
                        const isSelected = selectedSize.cm === sz.cm;
                        const szPrice = cake.price + sz.extraPrice;
                        return (
                          <button
                            key={sz.id || sz.cm}
                            type="button"
                            onClick={() => setSelectedSizeCm(sz.cm)}
                            className={`flex items-center justify-between p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                              isSelected
                                ? "bg-[#fddccc]/80 border-[#7A3E2D] shadow-sm"
                                : "bg-[#FFF8F4]/50 border-[#7A3E2D]/20 hover:border-[#4C0816]"
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div
                                className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                                  isSelected ? "bg-[#4C0816]" : "bg-[#EDCDBE]"
                                }`}
                              >
                                <Icon
                                  name="check"
                                  className={`text-[14px] ${
                                    isSelected ? "text-white" : "text-transparent"
                                  }`}
                                />
                              </div>
                              <div>
                                <span className="font-bold text-sm text-[#280006] block">
                                  {sz.label}
                                </span>
                                <span className="text-xs text-[#71594D] block mt-0.5">
                                  {sz.weight}
                                </span>
                              </div>
                            </div>

                            <div className="text-right shrink-0 ml-3">
                              <span className="font-bold text-sm text-[#4C0816] tabular-nums block">
                                {szPrice.toLocaleString("vi-VN")} ₫
                              </span>
                              <span className="text-[10px] font-semibold text-[#71594D] uppercase block">
                                {sz.badge}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <p className="text-xs text-[#71594D] flex items-center gap-1.5 pt-1">
                      <Icon name="info" className="text-[16px] text-[#C9A45C]" />
                      <span>
                        Recommended: Base {dynamicSizeOptions[0]?.cm || 16}cm is ideal for intimate family gatherings.
                      </span>
                    </p>
                  </div>
                )}

                {/* Section 2: Complimentary Board Lettering (Pre-Order only) */}
                {!isReadyToEat && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="cake-lettering-input"
                        className="text-sm font-bold text-[#280006]"
                      >
                        2. Board Lettering (Free)
                      </label>
                      <span className="text-[11px] font-bold text-[#C9A45C] uppercase tracking-wide">
                        Included
                      </span>
                    </div>
                    <input
                      id="cake-lettering-input"
                      type="text"
                      maxLength={35}
                      value={lettering}
                      onChange={(e) => setLettering(e.target.value)}
                      placeholder="e.g., Happy Birthday Minh"
                      className="w-full h-11 px-4 rounded-xl border border-[#7A3E2D]/25 text-xs text-[#1D1B19] placeholder:text-[#877273] focus:outline-none focus:border-[#4C0816] focus:ring-1 focus:ring-[#C9A45C]"
                    />
                    <div className="flex justify-between items-center text-[#71594D] text-[11px] px-1">
                      <span>Piped with white chocolate cream</span>
                      <span>{lettering.length}/35 characters</span>
                    </div>
                  </div>
                )}

                {/* Included Celebration Kit & Accessories */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#280006] block">
                      {isReadyToEat
                        ? "2. Celebration Kit & Accessories"
                        : "3. Celebration Kit & Accessories"}
                    </span>
                    <span className="text-[10px] font-bold text-[#C9A45C] bg-[#FFF8F4] px-2 py-0.5 rounded border border-[#7A3E2D]/20">
                      {cake.accessories && cake.accessories.length > 0 ? "Paired Selection" : "Complimentary"}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {cake.accessories && cake.accessories.length > 0 ? (
                      cake.accessories.map((acc, idx) => (
                        <span
                          key={acc.id || acc.accessory_id || idx}
                          className="px-3 py-1.5 rounded-full bg-[#FFF8F4] text-[#4C0816] text-xs font-semibold flex items-center gap-1.5 border border-[#7A3E2D]/20"
                        >
                          <Icon
                            name={
                              acc.category === "Fresh Fruits"
                                ? "nutrition"
                                : acc.category === "Candies & Sweets"
                                ? "cookie"
                                : acc.category === "Packaging & Ribbons"
                                ? "featured_seasonal_and_gifts"
                                : "redeem"
                            }
                            className="text-[16px] text-[#C9A45C]"
                          />
                          {acc.name}
                        </span>
                      ))
                    ) : (
                      <>
                        <span className="px-3 py-1.5 rounded-full bg-[#F3EDE9] text-[#280006] text-xs font-semibold flex items-center gap-1.5 border border-[#7A3E2D]/10">
                          <Icon name="inventory_2" className="text-[16px] text-[#71594D]" />
                          {locale === "vi" ? "1x Hộp quà trong suốt" : "1x Transparent Gift Box"}
                        </span>
                        <span className="px-3 py-1.5 rounded-full bg-[#F3EDE9] text-[#280006] text-xs font-semibold flex items-center gap-1.5 border border-[#7A3E2D]/10">
                          <Icon name="featured_seasonal_and_gifts" className="text-[16px] text-[#71594D]" />
                          {locale === "vi" ? "1x Nơ ruy-băng đỏ rượu" : "1x Burgundy Silk Ribbon Bow"}
                        </span>
                        <span className="px-3 py-1.5 rounded-full bg-[#F3EDE9] text-[#280006] text-xs font-semibold flex items-center gap-1.5 border border-[#7A3E2D]/10">
                          <Icon name="cake" className="text-[16px] text-[#71594D]" />
                          {locale === "vi" ? "1x Dao cắt bánh & 5 nến" : "1x Cake Knife & 5 Candles"}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Quantity selector & price summary */}
              <div className="pt-4 border-t border-[#7A3E2D]/15 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#71594D]">
                    {t.menu.quantityLabel}
                  </span>
                  <div className="inline-flex items-center border border-[#7A3E2D]/30 rounded-full bg-[#FFF8F4]">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1}
                      className="w-9 h-9 rounded-full flex items-center justify-center text-[#4C0816] hover:bg-[#EDCDBE]/40 disabled:opacity-30 cursor-pointer"
                    >
                      <Icon name="remove" className="text-[16px]" />
                    </button>
                    <span className="w-8 text-center text-xs font-bold text-[#280006] tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                      disabled={quantity >= 10}
                      className="w-9 h-9 rounded-full flex items-center justify-center text-[#4C0816] hover:bg-[#EDCDBE]/40 disabled:opacity-30 cursor-pointer"
                    >
                      <Icon name="add" className="text-[16px]" />
                    </button>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[10px] uppercase tracking-wider text-[#71594D] font-bold block">
                    {t.menu.calculatedTotal}
                  </span>
                  <span className="font-headline text-xl sm:text-2xl font-extrabold text-[#4C0816] tabular-nums block">
                    {totalPrice.toLocaleString("vi-VN")} ₫
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Sticky Bottom Action Ribbon & Price Bar */}
          <div className="w-full bg-[#FFF8F4] rounded-2xl p-5 sm:p-6 border border-[#7A3E2D]/20 flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-6 w-full md:w-auto">
              <Link
                href="/menu"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#71594D] hover:text-[#4C0816] transition-colors whitespace-nowrap"
              >
                <Icon name="arrow_back" className="text-[18px]" />
                <span>{t.menu.backToMenu}</span>
              </Link>
              <div className="hidden sm:block w-px h-6 bg-[#dac1c1]" />
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="text-[11px] font-bold text-[#71594D] uppercase tracking-wider">
                    {locale === "vi" ? "Tổng cộng:" : "Total Amount:"}
                  </span>
                  <span className="font-headline text-lg sm:text-xl font-extrabold text-[#4C0816] tabular-nums">
                    {totalPrice.toLocaleString("vi-VN")} ₫
                  </span>
                </div>
                <span className="text-xs text-[#71594D] block mt-0.5">
                  {locale === "vi"
                    ? "Giao nội thành: 25.000 VND • Hoặc nhận miễn phí tại tiệm"
                    : "Standard Metro Delivery: 25,000 VND • Or Free In-Store Pickup"}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="w-full md:w-auto flex items-center gap-3">
              {isSoldOut ? (
                <button
                  type="button"
                  disabled
                  className="h-12 px-8 rounded-full bg-[#E0E0E0] text-[#757575] font-bold text-xs sm:text-sm cursor-not-allowed flex items-center justify-center gap-2"
                >
                  <Icon name="block" className="text-[18px]" />
                  <span>
                    {locale === "vi"
                      ? "Hết hàng trong tủ bánh hôm nay"
                      : "Sold Out Today in Showcase"}
                  </span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => handleAddToCart(false)}
                    disabled={isAddedSuccess}
                    className={`h-12 px-6 rounded-full font-bold text-xs sm:text-sm border border-[#4C0816] transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      isAddedSuccess
                        ? "bg-[#2E7D32] border-[#2E7D32] text-white"
                        : "bg-white text-[#4C0816] hover:bg-[#FFF8F4]"
                    }`}
                  >
                    <Icon
                      name={isAddedSuccess ? "check_circle" : "shopping_cart"}
                      className="text-[18px]"
                    />
                    <span>
                      {isAddedSuccess
                        ? t.menu.addedToCartBtn
                        : isReadyToEat
                          ? t.menu.grabFromShowcaseBtn
                          : t.common.addToCart}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAddToCart(true)}
                    className="h-12 px-8 rounded-full bg-[#4C0816] text-white font-bold text-xs sm:text-sm shadow-[0_2px_0_#280006] hover:bg-[#280006] active:translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <span>{t.menu.expressCheckoutBtn}</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Similar Cake Recommendations */}
        <CakeRecommendation
          selectedCake={cake}
          recommendations={recommendations}
          loading={recLoading}
          error={recError}
          activeReason={activeReason}
          title={t.menu.youMayAlsoLike}
          subtitle={`${t.menu.inspiredByPrefix} "${cake.name}"`}
        />
      </div>
    </div>
  );
}
