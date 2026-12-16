"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Icon from "@/components/Common/Icon";
import { MenuCakeItem } from "./types";
import { useCartStore } from "@/stores/cartStore";
import { useClientTranslation } from "@/i18n/useClientTranslation";
import { subscribeLiveSync } from "@/lib/liveSync";

export interface QuickOrderModalProps {
  readonly cake: MenuCakeItem | null;
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

interface SizeConfig {
  id: string;
  label: string;
  pax: string;
  cm: number;
  extraPrice: number;
}

function deriveQuickPax(cm: number, servings?: string): string {
  if (servings) return servings;
  if (cm === 16) return "4–6 servings";
  if (cm === 20) return "8–10 servings";
  if (cm === 24) return "12–15 servings";
  if (cm === 28) return "16–20 servings";
  return `${Math.max(2, Math.round(cm * 0.4))}–${Math.max(4, Math.round(cm * 0.6))} servings`;
}

const DEFAULT_SIZE_CONFIGS: SizeConfig[] = [
  { id: "size-16", label: "Standard 16cm", pax: "4–6 servings", cm: 16, extraPrice: 0 },
  { id: "size-20", label: "Medium 20cm", pax: "8–10 servings", cm: 20, extraPrice: 20000 },
  { id: "size-24", label: "Grand 24cm", pax: "12–15 servings", cm: 24, extraPrice: 40000 },
  { id: "size-28", label: "Banquet 28cm", pax: "16–20 servings", cm: 28, extraPrice: 60000 },
];

export default function QuickOrderModal({
  cake,
  isOpen,
  onClose,
}: QuickOrderModalProps) {
  const router = useRouter();
  const addItem = useCartStore((s) => s.addItem);
  const startExpressCheckout = useCartStore((s) => s.startExpressCheckout);
  const { locale, t, formatCategoryLabel } = useClientTranslation();

  const [selectedSizeCm, setSelectedSizeCm] = useState<number>(16);
  const [quantity, setQuantity] = useState(1);
  const [lettering, setLettering] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [modalImgSrc, setModalImgSrc] = useState(cake?.img || "/images/cakes/vanilla_bean_fresh_cream.jpg");
  const [dynamicSizes, setDynamicSizes] = useState<SizeConfig[]>(DEFAULT_SIZE_CONFIGS);
  const lastPricingJsonRef = useRef<string>("");

  useEffect(() => {
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000/api/v1";
    const fetchMatrix = async () => {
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
            setDynamicSizes(
              activeSizes.map((s: any) => {
                const cm = Number(s.diameterCm);
                const extra = Math.max(0, Number(s.basePrice) - minBaseSizePrice);
                return {
                  id: String(s.id || `size-${cm}`),
                  label: s.label ? String(s.label) : `Size ${cm}cm`,
                  pax: deriveQuickPax(cm, s.servings),
                  cm,
                  extraPrice: extra,
                };
              })
            );
          } else {
            setDynamicSizes([]);
          }
        }
      } catch {}
    };

    void fetchMatrix();
    return subscribeLiveSync(["pricing", "catalog"], () => {
      void fetchMatrix();
    }, 3000);
  }, []);

  useEffect(() => {
    if (dynamicSizes.length > 0 && !dynamicSizes.some((s) => s.cm === selectedSizeCm)) {
      setSelectedSizeCm(dynamicSizes[0].cm);
    }
  }, [dynamicSizes, selectedSizeCm]);

  // Reset state when opening a new cake
  useEffect(() => {
    if (isOpen) {
      setSelectedSizeCm(dynamicSizes[0]?.cm || 16);
      setQuantity(1);
      setLettering("");
      setIsSuccess(false);
      setModalImgSrc(cake?.img || "/images/cakes/vanilla_bean_fresh_cream.jpg");
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen, cake, dynamicSizes]);

  // Handle escape key
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !cake) return null;

  const isReadyToEat = cake.fulfillmentType === "READY_TO_EAT";
  const availableStock = isReadyToEat ? (cake.dailyStock ?? 0) : 10;
  const isSoldOut = isReadyToEat && availableStock <= 0;

  const currentSize =
    dynamicSizes.find((s) => s.cm === selectedSizeCm) ||
    dynamicSizes[0] ||
    DEFAULT_SIZE_CONFIGS[0];
  const unitPrice = isReadyToEat ? cake.price : cake.price + currentSize.extraPrice;
  const totalPrice = unitPrice * quantity;

  const buildConfiguredItem = () => {
    const itemSizeCm = isReadyToEat ? 16 : currentSize.cm;
    const orderItemId = `${cake.id}-${isReadyToEat ? "rte" : itemSizeCm}-${Date.now()}`;
    const displayName = isReadyToEat
      ? cake.name
      : `${cake.name} (${currentSize.cm}cm)`;

    const pairedAccessories =
      cake.accessories && cake.accessories.length > 0
        ? cake.accessories.map((a: any) => a.name || a)
        : [];

    return {
      id: orderItemId,
      cakeId: cake.id,
      category: cake.mainCategory,
      cakeName: displayName,
      cakeImage: cake.img,
      price: unitPrice,
      quantity,
      fulfillmentType: cake.fulfillmentType,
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

  const handleAddToCart = () => {
    addItem(buildConfiguredItem());
    setIsSuccess(true);
  };

  const handleBuyNow = () => {
    startExpressCheckout(buildConfiguredItem());
    onClose();
    router.push("/checkout?mode=express");
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
    >
      {/* 1. Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#280006]/50 backdrop-blur-sm transition-opacity duration-300"
      />

      {/* 2. Modal Card */}
      <div className="relative w-full max-w-2xl bg-white rounded-3xl border-[1.5px] border-[#7A3E2D]/20 shadow-2xl overflow-hidden z-10 animate-in fade-in zoom-in-95 duration-200 flex flex-col md:flex-row">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-white/90 text-[#544243] hover:text-[#4C0816] hover:bg-[#F3EDE9] flex items-center justify-center transition-colors shadow-sm cursor-pointer"
        >
          <Icon name="close" className="text-[20px]" />
        </button>

        {/* Left Column: Cake Image */}
        <div className="relative w-full md:w-5/12 aspect-[4/3] md:aspect-auto bg-[#F3EDE9] min-h-[240px]">
          <Image
            src={modalImgSrc}
            alt={cake.alt}
            fill
            unoptimized={true}
            sizes="(max-width: 768px) 100vw, 300px"
            className="object-cover"
            onError={() => setModalImgSrc("/images/cakes/vanilla_bean_fresh_cream.jpg")}
          />
          <div className="absolute top-4 left-4">
            <span className="px-3 py-1 rounded-full bg-white/95 text-[#4C0816] font-bold text-xs shadow-sm border border-[#7A3E2D]/15">
              {formatCategoryLabel(cake.rawCategoryName || cake.mainCategory)}
            </span>
          </div>
        </div>

        {/* Right Column: Configuration Form */}
        <div className="p-6 md:p-7 flex-1 flex flex-col justify-between space-y-5 bg-white">
          <div className="space-y-4">
            {/* Header info */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="modal-title"
                  className="font-headline text-xl sm:text-2xl font-bold text-[#280006] leading-snug"
                >
                  {cake.name}
                </h2>
              </div>
              {cake.flavor && (
                <p className="text-[11px] font-semibold text-[#7A3E2D] flex items-center gap-1 mt-1">
                  <Icon name="bakery_dining" className="text-[13px] text-[#C9A45C] shrink-0" />
                  <span>{cake.flavor}</span>
                </p>
              )}
              <p className="text-xs text-[#544243] leading-relaxed mt-1 line-clamp-2">
                {cake.desc}
              </p>
              {isReadyToEat ? (
                <div className="mt-2.5 p-2 rounded-xl bg-amber-50/80 border border-amber-200 text-amber-950 flex items-center justify-between">
                  <span className="text-xs font-bold flex items-center gap-1.5 text-amber-900">
                    <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                    {locale === "vi" ? "Có sẵn tại tủ bánh" : "Showcase Instant Pickup"}
                  </span>
                  <span className={`text-[11px] font-mono font-bold ${availableStock > 0 ? "text-emerald-800" : "text-rose-700"}`}>
                    {availableStock > 0
                      ? `${availableStock} ${t.common.inStockCount}`
                      : t.common.soldOutToday}
                  </span>
                </div>
              ) : (
                <div className="mt-2.5 p-2 rounded-xl bg-purple-50/60 border border-purple-200/80 text-purple-900 flex items-center text-xs font-semibold">
                  <span className="flex items-center gap-1">
                    <Icon name="skillet" className="text-[14px] text-[#C9A45C]" />
                    {t.common.preOrder}
                  </span>
                </div>
              )}
            </div>

            {/* Size selector (PRE_ORDER only; READY_TO_EAT is fixed showcase portion) */}
            {!isReadyToEat && (
              <div className="space-y-2">
                <span className="text-xs font-bold text-[#71594D] uppercase tracking-wider block">
                  Select Cake Diameter & Servings:
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {dynamicSizes.map((sz) => {
                    const isSelected = currentSize.cm === sz.cm;
                    const optionPrice = cake.price + sz.extraPrice;
                    return (
                      <button
                        key={sz.id || sz.cm}
                        type="button"
                        onClick={() => setSelectedSizeCm(sz.cm)}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? "bg-[#fddccc]/80 border-[#7A3E2D] shadow-sm"
                            : "bg-[#FFF8F4]/50 border-[#7A3E2D]/20 hover:border-[#4C0816]"
                        }`}
                      >
                        <span className="font-bold text-xs text-[#280006] block">
                          {sz.cm}cm
                        </span>
                        <span className="text-[10px] text-[#71594D] block mt-0.5">
                          {sz.pax}
                        </span>
                        <span className="text-[10px] text-[#4C0816] font-semibold block mt-0.5 tabular-nums">
                          {optionPrice.toLocaleString("vi-VN")} ₫
                          {sz.extraPrice > 0 ? ` (+${sz.extraPrice.toLocaleString("vi-VN")})` : ""}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Lettering on Cake (PRE_ORDER only) */}
            {!isReadyToEat && (
              <div className="space-y-1.5">
                <label
                  htmlFor="lettering-input"
                  className="text-xs font-bold text-[#71594D] uppercase tracking-wider flex items-center justify-between"
                >
                  <span>
                    {locale === "vi"
                      ? "Chữ viết lên bánh (Tùy chọn):"
                      : "Piped Message on Cake (Optional):"}
                  </span>
                  <span className="text-[10px] font-normal text-[#71594D]/70">
                    {locale === "vi" ? "Tối đa 35 ký tự" : "Max 35 chars"}
                  </span>
                </label>
                <input
                  id="lettering-input"
                  type="text"
                  maxLength={35}
                  value={lettering}
                  onChange={(e) => setLettering(e.target.value)}
                  placeholder={
                    locale === "vi"
                      ? "VD: Chúc Mừng Sinh Nhật Minh"
                      : "e.g. Happy 20th Birthday Sarah!"
                  }
                  className="w-full h-10 px-3.5 rounded-xl border border-[#7A3E2D]/25 text-xs text-[#1D1B19] placeholder:text-[#877273] focus:outline-none focus:border-[#4C0816] focus:ring-1 focus:ring-[#C9A45C]"
                />
              </div>
            )}

            {/* Quantity Selector & Price Summary */}
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#71594D]">
                  {locale === "vi" ? "SL:" : "Qty:"}
                </span>
                <div className="inline-flex items-center border border-[#7A3E2D]/30 rounded-full bg-[#FFF8F4]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1 || isSoldOut}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[#4C0816] hover:bg-[#EDCDBE]/40 disabled:opacity-30 cursor-pointer"
                  >
                    <Icon name="remove" className="text-[16px]" />
                  </button>
                  <span className="w-8 text-center text-xs font-bold text-[#280006] tabular-nums">
                    {isSoldOut ? 0 : quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(isReadyToEat ? Math.max(1, availableStock) : 10, q + 1))}
                    disabled={quantity >= (isReadyToEat ? availableStock : 10) || isSoldOut}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[#4C0816] hover:bg-[#EDCDBE]/40 disabled:opacity-30 cursor-pointer"
                  >
                    <Icon name="add" className="text-[16px]" />
                  </button>
                </div>
              </div>

              <div className="text-right">
                <span className="text-[10px] uppercase tracking-wider text-[#71594D] font-bold block">
                  {locale === "vi" ? "Tạm tính" : "Total Amount"}
                </span>
                <span className="font-headline text-lg sm:text-xl font-extrabold text-[#4C0816] tabular-nums block">
                  {totalPrice.toLocaleString("vi-VN")} ₫
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-2 pt-2">
            {isSuccess ? (
              <div className="space-y-2.5 animate-in fade-in">
                <div className="w-full h-11 rounded-full bg-[#D8F3DC] text-[#2D6A4F] font-bold text-xs flex items-center justify-center gap-2 border border-[#2D6A4F]/30 shadow-xs">
                  <Icon name="check_circle" className="text-[18px]" />
                  <span>
                    {locale === "vi"
                      ? "Đã thêm vào giỏ bánh!"
                      : "Added to Atelier Shopping Cart!"}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="h-11 rounded-full bg-[#FFF8F4] border border-[#7A3E2D]/30 text-[#4C0816] font-bold text-xs hover:bg-[#F3EDE9] transition-all cursor-pointer"
                  >
                    {locale === "vi" ? "Xem thêm bánh" : "Continue Browsing"}
                  </button>
                  <Link
                    href="/cart"
                    onClick={onClose}
                    className="h-11 rounded-full bg-[#4C0816] text-white font-bold text-xs hover:bg-[#280006] transition-all flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <span>{locale === "vi" ? "Xem giỏ & Thanh toán" : "View Cart & Pay"}</span>
                    <Icon name="arrow_forward" className="text-[16px]" />
                  </Link>
                </div>
              </div>
            ) : isSoldOut ? (
              <button
                type="button"
                disabled
                className="w-full h-12 rounded-full font-bold text-sm bg-neutral-200 text-neutral-500 cursor-not-allowed flex items-center justify-center gap-2"
              >
                <Icon name="block" className="text-[18px]" />
                <span>
                  {locale === "vi"
                    ? "Hết hàng trong tủ bánh hôm nay"
                    : "Sold Out Today in Showcase"}
                </span>
              </button>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="h-12 px-4 rounded-full font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 cursor-pointer bg-[#FFF8F4] border-[1.5px] border-[#4C0816]/35 text-[#4C0816] hover:bg-[#F3EDE9] active:translate-y-0.5"
                >
                  <Icon name="shopping_cart" className="text-[17px]" />
                  <span>
                    {isReadyToEat
                      ? locale === "vi"
                        ? "Thêm vào túi"
                        : "Add to Bag"
                      : t.common.addToCart}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleBuyNow}
                  className="h-12 px-5 rounded-full font-bold text-xs sm:text-sm shadow-[0_2px_0_#280006] transition-all flex items-center justify-center gap-2 cursor-pointer bg-[#4C0816] hover:bg-[#280006] text-white active:translate-y-0.5"
                >
                  <span>{t.common.buyNow}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
