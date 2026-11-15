"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Icon from "@/components/Common/Icon";
import { MenuCakeItem } from "./types";
import { MENU_CAKES } from "./menuData";
import { useCartStore } from "@/stores/cartStore";
import CakeRecommendation from "./CakeRecommendation";
import { useCakeRecommendation } from "@/hooks/useCakeRecommendation";

export interface CakeDetailViewProps {
  readonly cakeId: string;
  readonly initialCake?: MenuCakeItem | null;
  readonly initialCatalog?: MenuCakeItem[];
}

interface SizeOption {
  cm: number;
  label: string;
  pax: string;
  weight: string;
  extraPrice: number;
  badge?: string;
}

const SIZE_OPTIONS: SizeOption[] = [
  {
    cm: 16,
    label: "Size 16cm (4–6 people)",
    pax: "4–6 servings",
    weight: "Standard 3-layer • 1.1 kg",
    extraPrice: 0,
    badge: "Base Tier",
  },
  {
    cm: 20,
    label: "Size 20cm (8–10 people)",
    pax: "8–10 servings",
    weight: "Large party tier • 1.6 kg",
    extraPrice: 70000,
    badge: "+70,000 VND",
  },
  {
    cm: 24,
    label: "Size 24cm (12–15 people)",
    pax: "12–15 servings",
    weight: "Celebration feast • 2.3 kg",
    extraPrice: 170000,
    badge: "+170,000 VND",
  },
];

interface FrostingOption {
  name: string;
  label: string;
  hex: string;
  textColor?: string;
}

const FROSTING_OPTIONS: FrostingOption[] = [
  { name: "Classic Cream White", label: "Cream White", hex: "#FCFBF7" },
  { name: "Pastel Blush Pink", label: "Blush Pink", hex: "#F5D7D8" },
  { name: "Rich Chocolate Ganache", label: "Rich Ganache", hex: "#3B1E12", textColor: "#ffffff" },
];

export default function CakeDetailView({
  cakeId,
  initialCake,
  initialCatalog,
}: CakeDetailViewProps) {
  const router = useRouter();
  const addItem = useCartStore((s) => s.addItem);
  const startExpressCheckout = useCartStore((s) => s.startExpressCheckout);

  // Maintain full catalog including backend live database cakes
  const [allCakesList, setAllCakesList] = useState<MenuCakeItem[]>(
    initialCatalog && initialCatalog.length > 0 ? initialCatalog : MENU_CAKES
  );
  const [currentCake, setCurrentCake] = useState<MenuCakeItem>(() => {
    if (initialCake) return initialCake;
    const pool = initialCatalog && initialCatalog.length > 0 ? initialCatalog : MENU_CAKES;
    return (
      pool.find((c) => c.id.toLowerCase() === cakeId.toLowerCase()) ||
      MENU_CAKES.find((c) => c.id.toLowerCase() === cakeId.toLowerCase()) ||
      MENU_CAKES[0]
    );
  });

  const { recommendations } = useCakeRecommendation(allCakesList, undefined, currentCake.id);
  const [liveCake, setLiveCake] = useState<Partial<MenuCakeItem> | null>(null);

  useEffect(() => {
    const fetchLive = async () => {
      try {
        const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000/api/v1";
        const res = await fetch(`${apiBase}/client/catalog/cakes`);
        const json = await res.json();
        if (json.status === 1 && Array.isArray(json.data) && json.data.length > 0) {
          const liveCakes: MenuCakeItem[] = json.data
            .filter((c: any) => c.is_available && c.cake_name !== "PHUC" && c.cake_name !== "QA Artisanal Pistachio Royale")
            .map((c: any) => {
              const matchedStatic = MENU_CAKES.find(
                (m) => m.name.toLowerCase() === c.cake_name.toLowerCase()
              );
              const isRte = ((c.fulfillment_type || c.fulfillmentType || matchedStatic?.fulfillmentType || "PRE_ORDER") === "READY_TO_EAT");
              return {
                id: c.cake_id,
                name: c.cake_name,
                price: c.base_price,
                priceFormatted: `From ${Math.round(c.base_price).toLocaleString("vi-VN")} VND`,
                size: matchedStatic?.size || (isRte ? "Portion / Box" : "Size 16cm (4–6 servings)"),
                desc: matchedStatic?.desc || "Artisanal atelier recipe baked fresh daily with premium ingredients.",
                mainCategory: matchedStatic?.mainCategory || (isRte ? "Snacks" : "Birthday Cakes"),
                subCategory: matchedStatic?.subCategory || (isRte ? "Artisan Showcase Delicacies" : "Celebration Cake"),
                sizes: matchedStatic?.sizes || ["16cm / 4–6 pax", "20cm / 8–10 pax"],
                img: c.image_url || matchedStatic?.img || "/images/cakes/vanilla_bean_fresh_cream.jpg",
                alt: c.cake_name,
                isBestseller: matchedStatic?.isBestseller || false,
                isNew: matchedStatic?.isNew || false,
                dailyStock: c.daily_stock !== undefined ? Number(c.daily_stock) : 0,
                fulfillmentType: isRte ? "READY_TO_EAT" : "PRE_ORDER",
                prepTimeMinutes: Number(c.prep_time_minutes || 30),
              };
            });

          const combined = [
            ...liveCakes,
            ...MENU_CAKES.filter(
              (m) => !liveCakes.some((l) => l.name.toLowerCase() === m.name.toLowerCase())
            ),
          ];
          setAllCakesList(combined);

          // Find exact match from combined catalog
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
    fetchLive();
  }, [cakeId]);

  const cake = currentCake;

  const effectiveFulfillmentType = liveCake?.fulfillmentType || cake.fulfillmentType || "PRE_ORDER";
  const effectiveDailyStock = liveCake?.dailyStock ?? cake.dailyStock ?? 0;
  const isReadyToEat = effectiveFulfillmentType === "READY_TO_EAT";
  const isSoldOut = isReadyToEat && effectiveDailyStock <= 0;

  // Gallery images: main cake, slice cross-section, luxury packaging
  const DEFAULT_SLICE = "/images/cakes/cake_layer_slice_cross_section.jpg";
  const DEFAULT_BOX = "/images/cakes/cake_luxury_gift_packaging_box.jpg";
  const FALLBACK_CAKE = "/images/cakes/vanilla_bean_fresh_cream.jpg";

  const galleryImages = [
    {
      src: cake.img || FALLBACK_CAKE,
      alt: `${cake.name} - Full artisan presentation`,
      label: "Full Cake",
    },
    {
      src: DEFAULT_SLICE,
      alt: `${cake.name} - Luscious layered slice cross section`,
      label: "Layer Slice",
    },
    {
      src: DEFAULT_BOX,
      alt: `${cake.name} - Luxury transparent gift presentation box`,
      label: "Gift Packaging",
    },
  ];

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [imgErrors, setImgErrors] = useState<Record<number, boolean>>({});

  const getCurrentImageSrc = (idx: number) => {
    if (imgErrors[idx]) {
      return idx === 1 ? DEFAULT_SLICE : idx === 2 ? DEFAULT_BOX : FALLBACK_CAKE;
    }
    return galleryImages[idx]?.src || FALLBACK_CAKE;
  };
  const [selectedSizeIndex, setSelectedSizeIndex] = useState(0);
  const [selectedFrosting, setSelectedFrosting] = useState<FrostingOption>(FROSTING_OPTIONS[2]);
  const [lettering, setLettering] = useState("");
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

  const selectedSize = SIZE_OPTIONS[selectedSizeIndex];
  const unitPrice = cake.price + selectedSize.extraPrice;
  const totalPrice = unitPrice * quantity;

  const buildDetailOrderItem = () => {
    const orderItemId = `${cake.id}-${selectedSize.cm}-${Date.now()}`;
    return {
      id: orderItemId,
      cakeId: cake.id,
      category: cake.mainCategory,
      cakeName: `${cake.name} (${selectedSize.cm}cm)`,
      cakeImage: cake.img,
      price: unitPrice,
      quantity,
      fulfillmentType: effectiveFulfillmentType,
      customization: {
        size: selectedSize.cm,
        tiers: cake.mainCategory === "Wedding Cakes" ? 2 : 1,
        spongeFlavor: "Signature Atelier Sponge",
        frostingColor: selectedFrosting.name,
        letteringText: lettering.trim(),
        letteringColor: "#4C0816",
        toppers: [],
        accessories: [
          "Transparent Gift Box",
          "Burgundy Silk Ribbon Bow",
          "Stainless Cake Knife & 5 Candles",
        ],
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
            Home
          </Link>
          <Icon name="chevron_right" className="text-[16px] text-[#dac1c1]" />
          <Link href="/menu" className="hover:text-[#4C0816] transition-colors">
            Cake Menu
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
                title="Click to view full-screen & zoom"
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
                  <span>Click to Zoom</span>
                </div>
              </div>

              {/* Interactive 3-Angle Thumbnails */}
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

              {/* Trust Pillars Mini-Bar */}
              <div className="bg-[#FFF8F4] rounded-2xl p-5 border border-[#7A3E2D]/15 space-y-3.5">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#fddccc] flex items-center justify-center shrink-0">
                    <Icon name="nest_clock_farsight_analog" className="text-[#4C0816] text-[18px]" />
                  </div>
                  <span className="text-xs sm:text-sm text-[#1D1B19] font-medium">
                    Baked fresh the morning of pickup or metro courier dispatch
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#fddccc] flex items-center justify-center shrink-0">
                    <Icon name="verified" className="text-[#4C0816] text-[18px]" />
                  </div>
                  <span className="text-xs sm:text-sm text-[#1D1B19] font-medium">
                    2 high-resolution studio QA photos sent to you before departure
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#fddccc] flex items-center justify-center shrink-0">
                    <Icon name="celebration" className="text-[#4C0816] text-[18px]" />
                  </div>
                  <span className="text-xs sm:text-sm text-[#1D1B19] font-medium">
                    Free celebration bundle: stainless cake knife, matches, and 5 gold taper candles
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
                    {cake.mainCategory.toUpperCase()} • DA NANG ATELIER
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
                      (Includes transparent gift box &amp; silk ribbon)
                    </span>
                  </div>

                  {/* Fulfillment Track & Stock Badge */}
                  <div className="pt-1">
                    {isReadyToEat ? (
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-300 text-xs font-bold">
                        <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span>
                        <span>Showcase Instant Takeaway</span>
                        <span className="text-[#71594D] font-normal">•</span>
                        <span className={effectiveDailyStock > 0 ? "text-emerald-800" : "text-rose-700"}>
                          {effectiveDailyStock > 0 ? `${effectiveDailyStock} in stock today` : "Sold Out Today"}
                        </span>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 text-purple-900 border border-purple-200 text-xs font-bold">
                        <Icon name="skillet" className="text-[14px] text-[#C9A45C]" />
                        <span>Pre-order</span>
                      </div>
                    )}
                  </div>

                  {/* Sensory Summary */}
                  <p className="text-xs sm:text-sm text-[#544243] leading-relaxed pt-1">
                    {cake.desc}
                  </p>
                </div>

                {/* Section 1: Choose Size & Servings */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#280006]">1. Select Cake Size</span>
                    <span className="text-[11px] font-bold text-[#71594D] uppercase tracking-wider">
                      Atelier Scale
                    </span>
                  </div>

                  <div className="flex flex-col gap-2.5">
                    {SIZE_OPTIONS.map((sz, idx) => {
                      const isSelected = selectedSizeIndex === idx;
                      const szPrice = cake.price + sz.extraPrice;
                      return (
                        <button
                          key={sz.cm}
                          type="button"
                          onClick={() => setSelectedSizeIndex(idx)}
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

                          <div className="text-right">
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
                      Recommended: Size 16cm is ideal for intimate family gatherings of 4 to 6 people.
                    </span>
                  </p>
                </div>

                {/* Section 2: Frosting Color Tone */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm font-bold text-[#280006] block">
                        2. Frosting Color Tone
                      </span>
                      <span className="text-[11px] text-[#71594D] block">
                        Choose artisanal outer cream aesthetic
                      </span>
                    </div>
                    <span className="text-xs font-bold text-[#4C0816]">
                      {selectedFrosting.name}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    {FROSTING_OPTIONS.map((f) => {
                      const isSelected = selectedFrosting.name === f.name;
                      return (
                        <button
                          key={f.name}
                          type="button"
                          onClick={() => setSelectedFrosting(f)}
                          className={`flex flex-col items-center gap-2 p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                            isSelected
                              ? "bg-[#fddccc]/80 border-[#7A3E2D] shadow-sm"
                              : "bg-[#FFF8F4]/50 border-[#7A3E2D]/20 hover:border-[#4C0816]"
                          }`}
                        >
                          <div
                            className="w-8 h-8 rounded-full shadow-sm flex items-center justify-center border border-[#7A3E2D]/20"
                            style={{ backgroundColor: f.hex }}
                          >
                            {isSelected && (
                              <Icon
                                name="done"
                                className={`text-[16px] ${
                                  f.textColor === "#ffffff" ? "text-white" : "text-[#4C0816]"
                                }`}
                              />
                            )}
                          </div>
                          <span className="text-xs font-bold text-[#280006] leading-tight">
                            {f.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Section 3: Complimentary Board Lettering */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="cake-lettering-input"
                      className="text-sm font-bold text-[#280006]"
                    >
                      3. Board Lettering (Free)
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

                {/* Section 4: Included Celebration Kit */}
                <div className="space-y-2 pt-1">
                  <span className="text-sm font-bold text-[#280006] block">
                    4. Celebration Kit Included
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <span className="px-3 py-1.5 rounded-full bg-[#F3EDE9] text-[#280006] text-xs font-semibold flex items-center gap-1.5 border border-[#7A3E2D]/10">
                      <Icon name="inventory_2" className="text-[16px] text-[#71594D]" />
                      1x Transparent Gift Box
                    </span>
                    <span className="px-3 py-1.5 rounded-full bg-[#F3EDE9] text-[#280006] text-xs font-semibold flex items-center gap-1.5 border border-[#7A3E2D]/10">
                      <Icon name="featured_seasonal_and_gifts" className="text-[16px] text-[#71594D]" />
                      1x Burgundy Silk Ribbon Bow
                    </span>
                    <span className="px-3 py-1.5 rounded-full bg-[#F3EDE9] text-[#280006] text-xs font-semibold flex items-center gap-1.5 border border-[#7A3E2D]/10">
                      <Icon name="cake" className="text-[16px] text-[#71594D]" />
                      1x Cake Knife &amp; 5 Candles
                    </span>
                  </div>
                </div>
              </div>

              {/* Quantity selector & price summary */}
              <div className="pt-4 border-t border-[#7A3E2D]/15 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#71594D]">Quantity:</span>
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
                    Calculated Total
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
                <span>Back to Cake Menu</span>
              </Link>
              <div className="hidden sm:block w-px h-6 bg-[#dac1c1]" />
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="text-[11px] font-bold text-[#71594D] uppercase tracking-wider">
                    Total Amount:
                  </span>
                  <span className="font-headline text-lg sm:text-xl font-extrabold text-[#4C0816] tabular-nums">
                    {totalPrice.toLocaleString("vi-VN")} ₫
                  </span>
                </div>
                <span className="text-xs text-[#71594D] block mt-0.5">
                  Standard Metro Delivery: 25,000 VND • Or Free In-Store Pickup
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
                  <span>Sold Out Today in Showcase</span>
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
                    <span>{isAddedSuccess ? "Added to Cart!" : isReadyToEat ? "Grab from Showcase" : "Add to Cart"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAddToCart(true)}
                    className="h-12 px-8 rounded-full bg-[#4C0816] text-white font-bold text-xs sm:text-sm shadow-[0_2px_0_#280006] hover:bg-[#280006] active:translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <span>Buy Now — Express Checkout</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Shopee-style "You May Also Like" Recommendation Strip */}
        <CakeRecommendation
          selectedCake={cake}
          recommendations={recommendations}
          title="You May Also Like"
          subtitle={`Similar cakes inspired by "${cake.name}"`}
          onSelectCake={(selected) => router.push(`/menu/${selected.id}`)}
        />
      </div>
    </div>
  );
}
