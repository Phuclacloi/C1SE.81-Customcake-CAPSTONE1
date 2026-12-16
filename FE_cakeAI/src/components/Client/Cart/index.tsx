"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import Icon from "@/components/Common/Icon";
import { useCartStore } from "@/stores/cartStore";
import { useAuthStore } from "@/stores/authStore";
import { PlaceSuggestion } from "@/app/api/places/route";
import { useClientTranslation } from "@/i18n/useClientTranslation";
import { OrderItem } from "@/types/order";

function isCustomStudioCartItem(item: OrderItem): boolean {
  if (item.isCustomCake) return true;
  const idStr = String(item.id || "").toLowerCase();
  const cakeIdStr = String(item.cakeId || "").toLowerCase();
  const catStr = String(item.category || "").toLowerCase();
  return (
    idStr.startsWith("bespoke") ||
    idStr.startsWith("studio") ||
    cakeIdStr.startsWith("bespoke") ||
    cakeIdStr.startsWith("studio") ||
    catStr.includes("studio")
  );
}

export default function CartView() {
  const { locale, t } = useClientTranslation();
  const {
    items,
    appliedVoucher,
    deliveryInfo,
    setDeliveryInfo,
    setFulfillmentType,
    updateQuantity,
    removeItem,
    clearCart,
    applyVoucher,
    applyVoucherAsync,
    removeVoucher,
    getCakeSubtotal,
    getDiscountAmount,
    getTaxAmount,
    getShippingFee,
    getGrandTotal,
    isFreeShippingEligible,
    getFreeShippingRemaining,
    getFreeShippingProgress,
    getSnackBeverageDeliveryStatus,
  } = useCartStore();

  const [voucherInput, setVoucherInput] = useState("");
  const [voucherFeedback, setVoucherFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [addressSearchQuery, setAddressSearchQuery] = useState(deliveryInfo.streetAddress);
  const [isAutocompleteOpen, setIsAutocompleteOpen] = useState(false);
  const [placesList, setPlacesList] = useState<PlaceSuggestion[]>([]);
  const [isLoadingPlaces, setIsLoadingPlaces] = useState(false);
  const [previewItem, setPreviewItem] = useState<OrderItem | null>(null);
  const autocompleteRef = useRef<HTMLDivElement>(null);

  const user = useAuthStore((s) => s.user);
  const syncAccountOwner = useCartStore((s) => s.syncAccountOwner);

  useEffect(() => {
    const key = user?.email
      ? user.email.trim().toLowerCase()
      : user?.id
      ? String(user.id).trim().toLowerCase()
      : null;
    if (key) {
      syncAccountOwner(key);
    }
  }, [user?.email, user?.id, syncAccountOwner]);

  useEffect(() => {
    setAddressSearchQuery(deliveryInfo.streetAddress);
  }, [deliveryInfo.streetAddress]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        autocompleteRef.current &&
        !autocompleteRef.current.contains(e.target as Node)
      ) {
        setIsAutocompleteOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    let active = true;
    const fetchPlaces = async () => {
      setIsLoadingPlaces(true);
      try {
        const res = await fetch(
          `/api/places?q=${encodeURIComponent(addressSearchQuery.trim())}`
        );
        if (res.ok) {
          const data: PlaceSuggestion[] = await res.json();
          if (active) {
            setPlacesList(data);
          }
        }
      } catch (err) {
        console.error("Places API fetch error in Cart:", err);
      } finally {
        if (active) setIsLoadingPlaces(false);
      }
    };

    const timer = setTimeout(fetchPlaces, 120);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [addressSearchQuery]);

  const handleSelectLocation = (loc: PlaceSuggestion) => {
    setAddressSearchQuery(loc.fullAddress);
    setIsAutocompleteOpen(false);
    setDeliveryInfo({
      streetAddress: loc.fullAddress,
      district: loc.secondaryText,
      distanceKm: loc.distanceKm,
      lat: loc.lat,
      lng: loc.lng,
      placeId: loc.id,
      trafficCondition: loc.trafficCondition,
      trafficStatusText: loc.trafficStatusText,
      trafficSubtext: loc.trafficSubtext,
    });
  };

  const cakeSubtotal = getCakeSubtotal();
  const discountAmount = getDiscountAmount();
  const taxableBase = Math.max(0, cakeSubtotal - discountAmount);
  const taxAmount = getTaxAmount();
  const shippingFee = getShippingFee();
  const grandTotal = getGrandTotal();

  const isFreeShip = isFreeShippingEligible();
  const freeShipRemaining = getFreeShippingRemaining();
  const freeShipProgress = getFreeShippingProgress();
  const snackStatus = getSnackBeverageDeliveryStatus();

  const isDelivery = deliveryInfo.fulfillmentType === "delivery";
  const isOver10Km = isDelivery && deliveryInfo.distanceKm > 10.0;

  const handleApplyVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voucherInput.trim()) return;

    const res = await applyVoucherAsync(voucherInput);
    if (res.success) {
      setVoucherFeedback({ type: "success", message: res.message });
      setVoucherInput("");
    } else {
      setVoucherFeedback({ type: "error", message: res.message });
    }
  };

  const handleRemoveVoucher = () => {
    removeVoucher();
    setVoucherFeedback(null);
  };

  return (
    <div className="w-full bg-[#FFF8F4] min-h-screen py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        
        <div className="pb-4 border-b border-[#7A3E2D]/20 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-headline text-2xl sm:text-3xl font-extrabold text-[#4C0816]">
              {t.cart.pageTitle}
            </h1>
          </div>
          {items.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="text-xs font-semibold text-[#BA1A1A] hover:underline flex items-center gap-1 cursor-pointer w-fit"
            >
              <Icon name="delete_sweep" className="text-[16px]" />
              <span>{locale === "vi" ? "Xóa tất cả" : "Clear Cart"}</span>
            </button>
          )}
        </div>

        {items.length === 0 ? (
          
          <div className="bg-white rounded-3xl p-10 sm:p-14 text-center border-[1.5px] border-[#7A3E2D]/20 shadow-sm space-y-5">
            <div className="w-16 h-16 rounded-full bg-[#fddccc] text-[#4C0816] flex items-center justify-center mx-auto text-3xl">
              <Icon name="shopping_cart" className="text-3xl" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-headline text-xl font-bold text-[#4C0816]">
                {t.cart.emptyTitle}
              </h2>
              <p className="text-xs text-[#71594D] max-w-md mx-auto">
                {t.cart.emptyDesc}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-4 pt-2">
              <Link
                href="/menu"
                className="px-6 py-3 rounded-full bg-[#4C0816] text-white text-xs sm:text-sm font-bold hover:bg-[#280006] transition-all shadow-sm"
              >
                {t.cart.browseMenuBtn}
              </Link>
              <Link
                href="/studio"
                className="px-6 py-3 rounded-full bg-[#FFF8F4] border border-[#7A3E2D] text-[#4C0816] text-xs sm:text-sm font-bold hover:bg-[#F3EDE9] transition-all"
              >
                {locale === "vi" ? "Tự thiết kế bánh" : "Open 2D Studio"}
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            
            <div
              className={`p-4 sm:p-5 rounded-2xl border-[1.5px] transition-all shadow-sm ${
                isFreeShip
                  ? "bg-[#D8F3DC]/70 border-[#2D6A4F]/40 text-[#2D6A4F]"
                  : "bg-white border-[#7A3E2D]/25 text-[#1D1B19]"
              }`}
            >
              <div className="flex items-start sm:items-center justify-between gap-3 mb-2.5">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                      isFreeShip
                        ? "bg-[#2D6A4F] text-white"
                        : "bg-[#fddccc] text-[#4C0816]"
                    }`}
                  >
                    <Icon
                      name={isFreeShip ? "local_shipping" : "card_giftcard"}
                      className="text-[19px]"
                    />
                  </div>
                  <div>
                    <h3 className="font-headline font-bold text-xs sm:text-sm">
                      {isFreeShip
                        ? locale === "vi"
                          ? "Đã được miễn phí giao hàng! (Đơn từ 500K)"
                          : "Free Delivery Privilege Unlocked! (Order ≥ 500K)"
                        : locale === "vi"
                        ? "Miễn phí giao bánh cho đơn từ 500.000đ"
                        : "Free Delivery on Orders from 500,000 VND (500K)"}
                    </h3>
                    <p className="text-[11px] text-[#544243]">
                      {isFreeShip
                        ? locale === "vi"
                          ? "Đơn hàng của bạn được giao tận nhà miễn phí (trong bán kính 10 km)."
                          : "Your order qualifies for 100% complimentary doorstep courier delivery (within 10 km)."
                        : locale === "vi"
                        ? `Mua thêm ${freeShipRemaining.toLocaleString("vi-VN")} ₫ để được giao miễn phí nhé!`
                        : `Add ${freeShipRemaining.toLocaleString(
                            "vi-VN"
                          )} ₫ more to enjoy FREE citywide delivery!`}
                    </p>
                  </div>
                </div>
                {!isFreeShip && (
                  <Link
                    href="/menu"
                    className="text-[11px] font-bold text-[#4C0816] hover:underline shrink-0 hidden sm:inline"
                  >
                    {locale === "vi" ? "Chọn thêm bánh →" : "Add more cakes →"}
                  </Link>
                )}
              </div>

              
              <div className="w-full bg-[#E5D5CB]/40 rounded-full h-2 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 rounded-full ${
                    isFreeShip ? "bg-[#2D6A4F]" : "bg-[#4C0816]"
                  }`}
                  style={{ width: `${freeShipProgress}%` }}
                />
              </div>
            </div>

            
            {snackStatus.isUnderMinimum && (
              <div className="p-4 sm:p-5 rounded-2xl bg-[#FFF3E0] border-[1.5px] border-[#E65100]/50 shadow-sm flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-full bg-[#E65100] text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Icon name="info" className="text-[20px]" />
                </div>
                <div className="space-y-1 flex-1">
                  <h4 className="font-headline font-bold text-xs sm:text-sm text-[#BF360C]">
                    {locale === "vi"
                      ? "Lưu ý giao bánh nhỏ & đồ ăn nhẹ (Tối thiểu 100.000đ)"
                      : "Artisan Snacks Delivery Policy (Minimum 100,000 VND)"}
                  </h4>
                  <p className="text-xs text-[#544243] leading-relaxed">
                    {locale === "vi" ? (
                      <>
                        Bánh nhỏ làm tươi cần đơn tối thiểu <strong>100.000đ</strong> để giao tận nơi.
                        Hiện tại trong giỏ: <strong>{snackStatus.snackTotal.toLocaleString("vi-VN")}đ</strong> (chọn thêm{" "}
                        <strong>{snackStatus.remainingToMin.toLocaleString("vi-VN")}đ</strong> để đủ điều kiện giao).
                      </>
                    ) : (
                      <>
                        Fresh handcrafted snacks require a minimum order of <strong>100,000 VND</strong> for courier delivery.
                        Current cart: <strong>{snackStatus.snackTotal.toLocaleString("vi-VN")} VND</strong> (add{" "}
                        <strong>{snackStatus.remainingToMin.toLocaleString("vi-VN")} VND</strong> to qualify for delivery).
                      </>
                    )}
                  </p>
                  <p className="text-[11px] text-[#71594D]">
                    {locale === "vi" ? (
                      <>
                        Bạn có thể chọn thêm món hoặc chọn <strong>Nhận tại tiệm</strong> ở 439 Phan Châu Trinh (không giới hạn tối thiểu).
                      </>
                    ) : (
                      <>
                        You can add more items or choose <strong>Self Pickup</strong> at 439 Phan Châu Trinh with no minimum amount.
                      </>
                    )}
                  </p>
                  <div className="pt-1 flex gap-3">
                    <Link
                      href="/menu?category=snacks"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#BF360C] hover:underline"
                    >
                      <span>{locale === "vi" ? "Xem thêm bánh nhỏ & đồ ăn nhẹ" : "Browse More Artisan Snacks"}</span>
                      <Icon name="arrow_forward" className="text-[14px]" />
                    </Link>
                  </div>
                </div>
              </div>
            )}

            
            <div className="space-y-4">
              {items.map((item) => {
                const lineItemTotal = item.price * item.quantity;
                const isCustomItem = isCustomStudioCartItem(item);
                const menuHref =
                  !isCustomItem && item.cakeId
                    ? `/menu/${encodeURIComponent(item.cakeId)}`
                    : null;

                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl p-4 sm:p-5 border-[1.5px] border-[#7A3E2D]/20 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all hover:border-[#7A3E2D]/40"
                  >
                    <div className="flex items-start sm:items-center gap-4 w-full sm:w-auto">
                      {menuHref ? (
                        <Link
                          href={menuHref}
                          className="group relative w-20 h-20 sm:w-24 sm:h-24 rounded-xl bg-[#F3EDE9] overflow-hidden flex-shrink-0 border border-[#7A3E2D]/15 hover:border-[#4C0816]/50 transition-all"
                          title={locale === "vi" ? "Xem chi tiết bánh" : "View cake details"}
                        >
                          <Image
                            src={item.cakeImage}
                            alt={item.cakeName}
                            fill
                            sizes="96px"
                            className="object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPreviewItem(item)}
                          className="group relative w-20 h-20 sm:w-24 sm:h-24 rounded-xl bg-[#F3EDE9] overflow-hidden flex-shrink-0 border border-[#7A3E2D]/15 hover:border-[#4C0816]/50 transition-all cursor-pointer"
                          title={locale === "vi" ? "Xem chi tiết thiết kế" : "Preview custom design"}
                        >
                          <Image
                            src={item.cakeImage}
                            alt={item.cakeName}
                            fill
                            sizes="96px"
                            className="object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </button>
                      )}

                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          {menuHref ? (
                            <Link
                              href={menuHref}
                              className="font-headline font-bold text-sm sm:text-base text-[#280006] hover:text-[#4C0816] hover:underline transition-colors"
                            >
                              {item.cakeName}
                            </Link>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setPreviewItem(item)}
                              className="text-left font-headline font-bold text-sm sm:text-base text-[#280006] hover:text-[#4C0816] hover:underline transition-colors cursor-pointer"
                            >
                              {item.cakeName}
                            </button>
                          )}
                          {isCustomItem && (
                            <span className="px-2 py-0.5 rounded-full bg-[#F3EDE9] text-[#4C0816] text-[10px] font-bold">
                              {locale === "vi" ? "Thiết kế Studio" : "Custom Studio"}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#71594D]">
                          {item.customization?.size && (
                            <span className="px-2 py-0.5 rounded-md bg-[#FFF8F4] border border-[#7A3E2D]/20 font-semibold">
                              {item.customization.size}cm
                            </span>
                          )}
                          {item.customization?.tiers && item.customization.tiers > 1 && (
                            <span className="px-2 py-0.5 rounded-md bg-[#FFF8F4] border border-[#7A3E2D]/20 font-semibold">
                              {item.customization.tiers} {locale === "vi" ? "Tầng" : "Tiers"}
                            </span>
                          )}
                          {item.customization?.frostingColor && (
                            <span className="px-2 py-0.5 rounded-md bg-[#FFF8F4] border border-[#7A3E2D]/20">
                              {item.customization.frostingColor}
                            </span>
                          )}
                          <span className="text-xs font-semibold text-[#4C0816]">
                            {item.price.toLocaleString("vi-VN")} ₫ / {locale === "vi" ? "cái" : "each"}
                          </span>
                        </div>

                        {item.customization?.letteringText && (
                          <div className="text-[11px] text-[#544243] flex items-center gap-1 pt-0.5">
                            <Icon name="edit_note" className="text-[14px] text-[#C9A45C]" />
                            <span className="italic">
                              &ldquo;{item.customization.letteringText}&rdquo;
                            </span>
                          </div>
                        )}

                        <div className="pt-0.5">
                          {menuHref ? (
                            <Link
                              href={menuHref}
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#7A3E2D] hover:text-[#4C0816] hover:underline"
                            >
                              <span>{locale === "vi" ? "Xem / đổi tùy chọn bánh" : "View / edit cake"}</span>
                              <Icon name="arrow_forward" className="text-[12px]" />
                            </Link>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setPreviewItem(item)}
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#7A3E2D] hover:text-[#4C0816] hover:underline cursor-pointer"
                            >
                              <span>{locale === "vi" ? "Xem chi tiết thiết kế" : "View design details"}</span>
                              <Icon name="visibility" className="text-[13px]" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    
                    <div className="flex items-center justify-between sm:justify-end gap-5 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-[#7A3E2D]/10">
                      
                      <div className="inline-flex items-center border border-[#7A3E2D]/30 rounded-full bg-[#FFF8F4]">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, -1)}
                          className="w-8 h-8 rounded-full flex items-center justify-center text-[#4C0816] hover:bg-[#EDCDBE]/40 cursor-pointer"
                          title={locale === "vi" ? "Giảm số lượng" : "Decrease quantity"}
                        >
                          <Icon name="remove" className="text-[15px]" />
                        </button>
                        <span className="w-9 text-center text-xs font-bold text-[#280006] tabular-nums">
                          x {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, 1)}
                          className="w-8 h-8 rounded-full flex items-center justify-center text-[#4C0816] hover:bg-[#EDCDBE]/40 cursor-pointer"
                          title={locale === "vi" ? "Tăng số lượng" : "Increase quantity"}
                        >
                          <Icon name="add" className="text-[15px]" />
                        </button>
                      </div>

                      
                      <div className="text-right min-w-[110px]">
                        <span className="font-headline font-bold text-sm sm:text-base text-[#4C0816] tabular-nums block">
                          {lineItemTotal.toLocaleString("vi-VN")} ₫
                        </span>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          className="text-[11px] text-[#BA1A1A] hover:underline cursor-pointer"
                        >
                          {t.cart.removeItemBtn}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            
            <div className="bg-white rounded-2xl p-5 border-[1.5px] border-[#7A3E2D]/20 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Icon name="confirmation_number" className="text-[#C9A45C] text-[20px]" />
                  <span className="font-headline text-sm font-bold text-[#4C0816]">
                    {locale === "vi" ? "Mã ưu đãi" : "Atelier Privilege Voucher Code"}
                  </span>
                </div>
                <span className="text-[11px] text-[#71594D]">
                  {locale === "vi" ? "Thử ngay: " : "Try: "}
                  <strong className="text-[#4C0816]">ATELIER10</strong>{" "}
                  {locale === "vi" ? "hoặc " : "or "}
                  <strong className="text-[#4C0816]">SWEETAI</strong>
                </span>
              </div>

              {appliedVoucher ? (
                
                <div className="p-3 rounded-xl bg-[#2E7D32]/10 border border-[#2E7D32]/30 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Icon name="check_circle" className="text-[#2E7D32] text-[18px]" />
                    <div>
                      <span className="text-xs font-bold text-[#2E7D32]">
                        {locale === "vi" ? `Đã áp dụng ${appliedVoucher.code}` : `${appliedVoucher.code} Applied`}
                      </span>
                      <p className="text-[11px] text-[#1D1B19]">
                        {appliedVoucher.description}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveVoucher}
                    className="text-xs font-semibold text-[#BA1A1A] hover:underline cursor-pointer"
                  >
                    {t.cart.removeItemBtn}
                  </button>
                </div>
              ) : (
                
                <form onSubmit={handleApplyVoucher} className="flex gap-2">
                  <input
                    type="text"
                    value={voucherInput}
                    onChange={(e) => setVoucherInput(e.target.value)}
                    placeholder={t.cart.voucherPlaceholder}
                    className="flex-1 h-11 px-4 rounded-xl border border-[#7A3E2D]/25 text-xs text-[#1D1B19] uppercase placeholder:normal-case placeholder:text-[#877273] focus:outline-none focus:border-[#4C0816] focus:ring-1 focus:ring-[#C9A45C]"
                  />
                  <button
                    type="submit"
                    className="h-11 px-6 rounded-xl bg-[#4C0816] text-white text-xs font-bold hover:bg-[#280006] transition-all cursor-pointer shadow-sm whitespace-nowrap"
                  >
                    {t.cart.applyVoucherBtn}
                  </button>
                </form>
              )}

              {voucherFeedback && (
                <p
                  className={`text-xs ${
                    voucherFeedback.type === "success"
                      ? "text-[#2E7D32]"
                      : "text-[#BA1A1A]"
                  }`}
                >
                  {voucherFeedback.message}
                </p>
              )}
            </div>

            
            <div className="bg-white rounded-2xl p-5 border-[1.5px] border-[#7A3E2D]/20 shadow-sm space-y-3.5">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#7A3E2D]/15">
                <div className="flex items-center gap-2">
                  <Icon name="local_shipping" className="text-[20px] text-[#4C0816]" />
                  <h3 className="font-headline font-bold text-sm sm:text-base text-[#4C0816]">
                    {locale === "vi" ? "Giao hàng & Nhận tại tiệm" : "Delivery & Pickup"}
                  </h3>
                </div>
                <span className="text-[11px] text-[#71594D]">
                  439 Phan Chau Trinh, Da Nang
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setFulfillmentType("delivery")}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                    isDelivery
                      ? "border-2 border-[#4C0816] bg-[#FFF8F4] shadow-xs"
                      : "border-[#7A3E2D]/25 bg-white hover:border-[#7A3E2D]/40"
                  }`}
                >
                  <div className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${isDelivery ? "bg-[#4C0816]" : "bg-[#EDCDBE]"}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${isDelivery ? "bg-white" : "bg-transparent"}`} />
                  </div>
                  <div className="min-w-0">
                    <span className="font-bold text-xs text-[#1D1B19] block truncate">
                      {t.checkout.deliveryOption}
                    </span>
                    <span className="text-[10px] text-[#71594D]">
                      {locale === "vi" ? "Nội thành Đà Nẵng • ≤ 10 km" : "Da Nang Courier • ≤ 10 km"}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setFulfillmentType("pickup")}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                    !isDelivery
                      ? "border-2 border-[#4C0816] bg-[#FFF8F4] shadow-xs"
                      : "border-[#7A3E2D]/25 bg-white hover:border-[#7A3E2D]/40"
                  }`}
                >
                  <div className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${!isDelivery ? "bg-[#4C0816]" : "bg-[#EDCDBE]"}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${!isDelivery ? "bg-white" : "bg-transparent"}`} />
                  </div>
                  <div className="min-w-0">
                    <span className="font-bold text-xs text-[#1D1B19] block truncate">
                      {t.checkout.pickupOption}
                    </span>
                    <span className="text-[10px] text-[#2D6A4F] font-semibold">
                      {locale === "vi" ? "Miễn phí tại tiệm" : "Free at Bakery"}
                    </span>
                  </div>
                </button>
              </div>

              
              {isDelivery && (
                <div className="space-y-3 pt-1">
                  
                  <div className="relative" ref={autocompleteRef}>
                    <div className="relative flex items-center">
                      <Icon name="search" className="absolute left-3.5 text-[18px] text-[#71594D] pointer-events-none" />
                      <input
                        type="text"
                        value={addressSearchQuery}
                        onChange={(e) => {
                          setAddressSearchQuery(e.target.value);
                          setIsAutocompleteOpen(true);
                        }}
                        onFocus={() => setIsAutocompleteOpen(true)}
                        placeholder={
                          locale === "vi"
                            ? "Tìm địa chỉ ở Đà Nẵng (vd: Duy Tân, 123 Trần Phú, Bạch Đằng...)"
                            : "Search address in Da Nang (e.g. Duy Tan, 123 Tran Phu, Bach Dang...)"
                        }
                        className="w-full h-11 pl-11 pr-24 rounded-xl border border-[#7A3E2D]/25 text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816] focus:ring-1 focus:ring-[#C9A45C]"
                      />
                      {isLoadingPlaces && (
                        <div className="absolute right-3 flex items-center gap-1 text-[11px] text-[#71594D]">
                          <Icon name="sync" className="text-[14px] animate-spin text-[#4C0816]" />
                          <span>GPS...</span>
                        </div>
                      )}
                    </div>

                    
                    {isAutocompleteOpen && placesList.length > 0 && (
                      <div className="absolute left-0 right-0 top-full mt-1.5 bg-white rounded-xl shadow-xl border border-[#7A3E2D]/20 z-50 overflow-hidden divide-y divide-[#7A3E2D]/10 max-h-64 overflow-y-auto">
                        {placesList.map((place) => (
                          <button
                            key={place.id}
                            type="button"
                            onClick={() => handleSelectLocation(place)}
                            className="w-full p-3 text-left hover:bg-[#FFF8F4] transition-colors flex items-start gap-2.5 cursor-pointer"
                          >
                            <div className="w-7 h-7 rounded-lg bg-[#F3EDE9] text-[#4C0816] flex items-center justify-center shrink-0 mt-0.5">
                              <Icon
                                name={
                                  place.iconType === "history"
                                    ? "history"
                                    : place.iconType === "search"
                                    ? "search"
                                    : "location_on"
                                }
                                className="text-[16px]"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-xs text-[#1D1B19] truncate">
                                  {place.mainText}
                                </span>
                                <span className="text-[11px] font-mono font-bold text-[#4C0816] shrink-0">
                                  {place.distanceKm.toFixed(1)} km
                                </span>
                              </div>
                              <p className="text-[11px] text-[#544243] truncate">
                                {place.secondaryText}
                              </p>
                              <div className="flex items-center gap-1.5 pt-0.5">
                                <span
                                  className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                                    place.trafficCondition === "HEAVY"
                                      ? "bg-[#FFDAD6] text-[#BA1A1A]"
                                      : place.trafficCondition === "MODERATE"
                                      ? "bg-[#FFF3E0] text-[#E65100]"
                                      : "bg-[#D8F3DC] text-[#2D6A4F]"
                                  }`}
                                >
                                  {place.trafficStatusText}
                                </span>
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  
                  <div className="px-3.5 py-2.5 rounded-xl bg-[#F9F2EE] border border-[#7A3E2D]/15 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon name="place" className="text-[16px] text-[#C9A45C] shrink-0" />
                      <span className="font-semibold text-[#1D1B19] truncate">
                        {deliveryInfo.streetAddress}
                      </span>
                      <span className="font-mono font-bold text-[#4C0816] bg-white px-2 py-0.5 rounded-md border border-[#7A3E2D]/15 shrink-0 text-[11px]">
                        {deliveryInfo.distanceKm.toFixed(1)} km
                      </span>
                    </div>

                    <div className="shrink-0 text-right">
                      {isOver10Km ? (
                        <span className="px-2.5 py-1 rounded-full bg-[#BA1A1A] text-white font-bold text-[10px]">
                          {locale === "vi" ? "Quá 10 km" : "Over 10 km"}
                        </span>
                      ) : isFreeShip ? (
                        <span className="px-2.5 py-1 rounded-full bg-[#D8F3DC] text-[#2D6A4F] font-bold text-[10px]">
                          {locale === "vi" ? "Miễn phí (≥ 500k)" : "Free (≥ 500k)"}
                        </span>
                      ) : deliveryInfo.distanceKm <= 2.0 ? (
                        <span className="px-2.5 py-1 rounded-full bg-[#D8F3DC] text-[#2D6A4F] font-bold text-[10px]">
                          {locale === "vi" ? "Miễn phí (≤ 2 km)" : "Free (≤ 2 km)"}
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full bg-white text-[#4C0816] font-bold text-[11px] border border-[#7A3E2D]/20">
                          +{shippingFee.toLocaleString("vi-VN")} ₫
                        </span>
                      )}
                    </div>
                  </div>

                  {isOver10Km && (
                    <div className="p-3 rounded-xl bg-[#FFDAD6]/40 border border-[#BA1A1A]/30 flex items-center justify-between text-xs text-[#BA1A1A] gap-2">
                      <div className="flex items-center gap-1.5">
                        <Icon name="warning" className="text-[16px] shrink-0" />
                        <span>
                          {locale === "vi"
                            ? `Địa chỉ vượt quá bán kính giao 10 km (${deliveryInfo.distanceKm.toFixed(1)} km). Vui lòng chọn Nhận tại tiệm.`
                            : `Address exceeds 10 km service radius (${deliveryInfo.distanceKm.toFixed(1)} km). Please switch to In-Store Pickup (Self Pickup).`}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFulfillmentType("pickup")}
                        className="px-3 py-1 rounded-full bg-[#BA1A1A] text-white font-bold text-[10px] shrink-0 hover:bg-[#93000a] cursor-pointer"
                      >
                        {locale === "vi" ? "Đổi sang nhận tại tiệm" : "Switch to Pickup"}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            
            <div className="bg-white rounded-2xl p-6 border-[1.5px] border-[#7A3E2D]/20 shadow-sm space-y-4">
              <h2 className="font-headline text-sm font-bold text-[#4C0816] uppercase tracking-wider">
                {locale === "vi" ? "Chi tiết thanh toán minh bạch" : "Transparent Price Summary"}
              </h2>

              <div className="space-y-2 text-xs divide-y divide-[#7A3E2D]/10">
                
                <div className="flex justify-between py-1.5 text-[#1D1B19]">
                  <span>{t.cart.subtotalLabel}</span>
                  <span className="font-bold tabular-nums">
                    {cakeSubtotal.toLocaleString("vi-VN")} ₫
                  </span>
                </div>

                
                {discountAmount > 0 && (
                  <div className="flex justify-between py-1.5 text-[#2E7D32]">
                    <span className="flex items-center gap-1">
                      <Icon name="loyalty" className="text-[14px]" />
                      <span>
                        {t.cart.discountLabel} ({appliedVoucher?.code})
                      </span>
                    </span>
                    <span className="font-bold tabular-nums">
                      -{discountAmount.toLocaleString("vi-VN")} ₫
                    </span>
                  </div>
                )}

                
                {discountAmount > 0 && (
                  <div className="flex justify-between py-1.5 text-[#544243]">
                    <span>{locale === "vi" ? "Tạm tính sau giảm giá" : "Taxable Base Subtotal"}</span>
                    <span className="font-medium tabular-nums">
                      {taxableBase.toLocaleString("vi-VN")} ₫
                    </span>
                  </div>
                )}

                
                <div className="flex justify-between py-1.5 text-[#2D6A4F]">
                  <span className="flex items-center gap-1 font-semibold">
                    <Icon name="receipt_long" className="text-[14px]" />
                    <span>{locale === "vi" ? "Thuế GTGT (10% VAT đã gồm)" : "Value Added Tax (10% VAT Included)"}</span>
                  </span>
                  <span className="font-bold tabular-nums">
                    {locale === "vi"
                      ? `(Đã gồm: ${taxAmount.toLocaleString("vi-VN")} ₫)`
                      : `(Included: ${taxAmount.toLocaleString("vi-VN")} VND)`}
                  </span>
                </div>

                
                <div className="flex justify-between py-1.5 text-[#1D1B19]">
                  <div className="flex flex-col">
                    <span className="font-semibold flex items-center gap-1">
                      <Icon name="local_shipping" className="text-[14px] text-[#4C0816]" />
                      <span>
                        {isDelivery
                          ? locale === "vi"
                            ? `Giao tận nơi tại Đà Nẵng (${deliveryInfo.distanceKm.toFixed(1)} km)`
                            : `Da Nang Doorstep Delivery (${deliveryInfo.distanceKm.toFixed(1)} km)`
                          : locale === "vi"
                          ? "Nhận tại tiệm (439 Phan Châu Trinh)"
                          : "Self Pickup at Atelier (439 Phan Chau Trinh)"}
                      </span>
                    </span>
                    <span className="text-[10px] text-[#71594D]">
                      {isDelivery ? (
                        isFreeShip ? (
                          locale === "vi"
                            ? "✓ Miễn phí giao hàng (Đơn ≥ 500.000 ₫)"
                            : "✓ Free delivery unlocked (Order ≥ 500,000 ₫)"
                        ) : deliveryInfo.distanceKm <= 2.0 ? (
                          locale === "vi"
                            ? "✓ Miễn phí giao hàng (trong bán kính 2 km)"
                            : "✓ Free delivery (within 2 km radius)"
                        ) : isOver10Km ? (
                          <span className="text-[#BA1A1A] font-bold">
                            {locale === "vi" ? "Quá giới hạn giao 10 km" : "Exceeds 10 km delivery limit"}
                          </span>
                        ) : (
                          locale === "vi"
                            ? "Miễn phí ≤ 2.0 km hoặc đơn ≥ 500.000 ₫ • Phí đồng giá 15.000 ₫ trong 10 km"
                            : "Free within 2.0 km or orders ≥ 500,000 VND • Flat 15,000 VND within 10 km"
                        )
                      ) : (
                        locale === "vi"
                          ? "Nhận trực tiếp tại quầy — Miễn phí"
                          : "Pickup directly at atelier counter — Free"
                      )}
                    </span>
                  </div>
                  <span className="font-bold tabular-nums">
                    {!isDelivery ? (
                      <span className="text-[#2D6A4F] bg-[#D8F3DC] px-2 py-0.5 rounded font-bold text-[11px]">
                        {locale === "vi" ? "MIỄN PHÍ (Tại tiệm)" : "FREE (Pickup)"}
                      </span>
                    ) : isOver10Km ? (
                      <span className="text-[#BA1A1A] font-bold text-[11px]">
                        {locale === "vi" ? "QUÁ 10KM" : "EXCEEDS 10KM"}
                      </span>
                    ) : shippingFee === 0 ? (
                      <span className="text-[#2D6A4F] bg-[#D8F3DC] px-2 py-0.5 rounded font-bold text-[11px]">
                        {isFreeShip
                          ? locale === "vi"
                            ? "MIỄN PHÍ (Đơn ≥ 500k)"
                            : "FREE (Order ≥ 500k)"
                          : locale === "vi"
                          ? "MIỄN PHÍ (≤ 2 km)"
                          : "FREE (≤ 2 km)"}
                      </span>
                    ) : (
                      `+${shippingFee.toLocaleString("vi-VN")} ₫`
                    )}
                  </span>
                </div>

                
                <div className="flex justify-between py-3 text-base sm:text-lg font-extrabold text-[#4C0816]">
                  <span>{t.cart.totalLabel}</span>
                  <span className="font-headline tabular-nums">
                    {grandTotal.toLocaleString("vi-VN")} ₫
                  </span>
                </div>
              </div>

              
              {isOver10Km ? (
                <button
                  type="button"
                  onClick={() => setFulfillmentType("pickup")}
                  className="w-full py-4 rounded-full bg-[#BA1A1A] hover:bg-[#93000a] text-white text-xs sm:text-sm font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Icon name="storefront" className="text-[18px]" />
                  <span>
                    {locale === "vi"
                      ? "Quá 10 km — Đổi sang nhận tại tiệm"
                      : "Delivery Exceeds 10 km — Switch to Self Pickup"}
                  </span>
                </button>
              ) : snackStatus.isUnderMinimum ? (
                <button
                  type="button"
                  onClick={() => setFulfillmentType("pickup")}
                  className="w-full py-4 rounded-full bg-[#E65100] hover:bg-[#bf360c] text-white text-xs sm:text-sm font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Icon name="storefront" className="text-[18px]" />
                  <span>
                    {locale === "vi"
                      ? "Đơn bánh nhỏ dưới 100K — Đổi sang nhận tại tiệm"
                      : "Snacks Under 100K Minimum — Switch to Self Pickup"}
                  </span>
                </button>
              ) : (
                <Link
                  href="/checkout"
                  className="w-full py-4 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs sm:text-sm font-bold transition-all shadow-[0_2px_0_#280006] active:translate-y-0.5 flex items-center justify-center gap-2"
                >
                  <span>
                    {t.cart.proceedToCheckoutBtn} ({grandTotal.toLocaleString("vi-VN")} ₫)
                  </span>
                  <Icon name="arrow_forward" className="text-[18px]" />
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
      {/* Custom AI Studio Design Preview Modal */}
      {previewItem && (
        <div
          className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-[#7A3E2D]/20"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#7A3E2D]/15 bg-[#FFF8F4]">
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A3E2D] block">
                  {locale === "vi" ? "Bản thiết kế Custom Studio" : "Custom Studio Design"}
                </span>
                <h3 className="font-headline text-base font-bold text-[#4C0816] truncate">
                  {previewItem.cakeName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="w-8 h-8 rounded-full bg-white border border-[#7A3E2D]/20 text-[#71594D] hover:text-[#4C0816] flex items-center justify-center cursor-pointer"
                aria-label="Close"
              >
                <Icon name="close" className="text-[18px]" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="relative w-full aspect-square max-h-72 rounded-2xl overflow-hidden bg-[#F3EDE9] border border-[#7A3E2D]/15">
                <Image
                  src={previewItem.cakeImage}
                  alt={previewItem.cakeName}
                  fill
                  sizes="480px"
                  className="object-contain"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-2.5 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15">
                  <span className="text-[10px] uppercase font-bold text-[#71594D] block">
                    {locale === "vi" ? "Kích thước & Tầng" : "Size & Tiers"}
                  </span>
                  <span className="font-bold text-[#1D1B19]">
                    {previewItem.customization?.size || 16}cm •{" "}
                    {previewItem.customization?.tiers || 1}{" "}
                    {locale === "vi" ? "tầng" : (previewItem.customization?.tiers || 1) > 1 ? "tiers" : "tier"}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15">
                  <span className="text-[10px] uppercase font-bold text-[#71594D] block">
                    {locale === "vi" ? "Đơn giá" : "Unit Price"}
                  </span>
                  <span className="font-bold text-[#4C0816] font-mono">
                    {previewItem.price.toLocaleString("vi-VN")} ₫
                  </span>
                </div>
                {previewItem.customization?.spongeFlavor && (
                  <div className="p-2.5 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15">
                    <span className="text-[10px] uppercase font-bold text-[#71594D] block">
                      {locale === "vi" ? "Cốt bánh" : "Sponge Flavor"}
                    </span>
                    <span className="font-semibold text-[#1D1B19]">
                      {previewItem.customization.spongeFlavor}
                    </span>
                  </div>
                )}
                {previewItem.customization?.frostingColor && (
                  <div className="p-2.5 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15">
                    <span className="text-[10px] uppercase font-bold text-[#71594D] block">
                      {locale === "vi" ? "Màu kem" : "Frosting"}
                    </span>
                    <span className="font-semibold text-[#1D1B19]">
                      {previewItem.customization.frostingColor}
                    </span>
                  </div>
                )}
              </div>

              {previewItem.customization?.letteringText && (
                <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15 text-xs">
                  <span className="text-[10px] uppercase font-bold text-[#71594D] block mb-0.5">
                    {locale === "vi" ? "Chữ viết lên bánh" : "Board Inscription"}
                  </span>
                  <span className="italic font-semibold text-[#4C0816]">
                    &ldquo;{previewItem.customization.letteringText}&rdquo;
                  </span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#7A3E2D]/15">
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="h-10 px-4 rounded-full border border-[#7A3E2D]/25 text-xs font-bold text-[#71594D] hover:bg-[#FFF8F4] cursor-pointer"
                >
                  {locale === "vi" ? "Đóng" : "Close"}
                </button>
                <Link
                  href="/studio"
                  onClick={() => setPreviewItem(null)}
                  className="h-10 px-5 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <span>{locale === "vi" ? "Thiết kế mẫu mới ở Studio" : "Design New in Studio"}</span>
                  <Icon name="arrow_forward" className="text-[15px]" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
