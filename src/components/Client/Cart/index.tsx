"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import Icon from "@/components/Common/Icon";
import { useCartStore } from "@/stores/cartStore";
import { PlaceSuggestion } from "@/app/api/places/route";

export default function CartView() {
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

  // Google Maps Places API Address state for Cart
  const [addressSearchQuery, setAddressSearchQuery] = useState(deliveryInfo.streetAddress);
  const [isAutocompleteOpen, setIsAutocompleteOpen] = useState(false);
  const [placesList, setPlacesList] = useState<PlaceSuggestion[]>([]);
  const [isLoadingPlaces, setIsLoadingPlaces] = useState(false);
  const autocompleteRef = useRef<HTMLDivElement>(null);

  // Sync address input when deliveryInfo changes from external sources
  useEffect(() => {
    setAddressSearchQuery(deliveryInfo.streetAddress);
  }, [deliveryInfo.streetAddress]);

  // Click outside listener for Google Maps autocomplete dropdown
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

  // Fetch places from Next.js Places API route /api/places?q=...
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

  const handleApplyVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!voucherInput.trim()) return;

    const res = applyVoucher(voucherInput);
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
        {/* Page Header */}
        <div className="pb-4 border-b border-[#7A3E2D]/20 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-headline text-2xl sm:text-3xl font-extrabold text-[#4C0816]">
              Your Atelier Shopping Cart
            </h1>
            <p className="text-xs sm:text-sm text-[#71594D] mt-1">
              Review your customized celebration cakes and transparent pricing breakdown.
            </p>
          </div>
          {items.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="text-xs font-semibold text-[#BA1A1A] hover:underline flex items-center gap-1 cursor-pointer w-fit"
            >
              <Icon name="delete_sweep" className="text-[16px]" />
              <span>Clear Cart</span>
            </button>
          )}
        </div>

        {items.length === 0 ? (
          /* Empty State */
          <div className="bg-white rounded-3xl p-10 sm:p-14 text-center border-[1.5px] border-[#7A3E2D]/20 shadow-sm space-y-5">
            <div className="w-16 h-16 rounded-full bg-[#fddccc] text-[#4C0816] flex items-center justify-center mx-auto text-3xl">
              <Icon name="shopping_cart" className="text-3xl" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-headline text-xl font-bold text-[#4C0816]">
                Your cart is currently empty
              </h2>
              <p className="text-xs sm:text-sm text-[#71594D] max-w-sm mx-auto">
                Explore our ready-made signature catalog or design your dream cake in 2D Studio AI.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-4 pt-2">
              <Link
                href="/menu"
                className="px-6 py-3 rounded-full bg-[#4C0816] text-white text-xs sm:text-sm font-bold hover:bg-[#280006] transition-all shadow-sm"
              >
                Browse Cake Menu
              </Link>
              <Link
                href="/studio"
                className="px-6 py-3 rounded-full bg-[#FFF8F4] border border-[#7A3E2D] text-[#4C0816] text-xs sm:text-sm font-bold hover:bg-[#F3EDE9] transition-all"
              >
                Open 2D Studio
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Free Shipping 500K Progress Banner */}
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
                        ? "Free Delivery Privilege Unlocked! (Order ≥ 500K)"
                        : "Free Delivery on Orders from 500,000 VND (500K)"}
                    </h3>
                    <p className="text-[11px] text-[#544243]">
                      {isFreeShip
                        ? "Your order qualifies for 100% complimentary doorstep courier delivery (within 10 km)."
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
                    Add more cakes &rarr;
                  </Link>
                )}
              </div>

              {/* Progress bar */}
              <div className="w-full bg-[#E5D5CB]/40 rounded-full h-2 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 rounded-full ${
                    isFreeShip ? "bg-[#2D6A4F]" : "bg-[#4C0816]"
                  }`}
                  style={{ width: `${freeShipProgress}%` }}
                />
              </div>
            </div>

            {/* Artisan Snacks Delivery Policy Alert (if under 100K minimum) */}
            {snackStatus.isUnderMinimum && (
              <div className="p-4 sm:p-5 rounded-2xl bg-[#FFF3E0] border-[1.5px] border-[#E65100]/50 shadow-sm flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-full bg-[#E65100] text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Icon name="info" className="text-[20px]" />
                </div>
                <div className="space-y-1 flex-1">
                  <h4 className="font-headline font-bold text-xs sm:text-sm text-[#BF360C]">
                    Artisan Snacks Delivery Policy (Đơn tối thiểu 100K)
                  </h4>
                  <p className="text-xs text-[#544243] leading-relaxed">
                    Bánh ăn vặt nướng thủ công chỉ nhận giao hàng tận nơi từ đơn hàng <strong>100.000 VNĐ</strong> trở lên.
                    Hiện tại giỏ hàng: <strong>{snackStatus.snackTotal.toLocaleString("vi-VN")} ₫</strong> (cần thêm{" "}
                    <strong>{snackStatus.remainingToMin.toLocaleString("vi-VN")} ₫</strong> để ship tận nơi).
                  </p>
                  <p className="text-[11px] text-[#71594D]">
                    Quý khách có thể mua thêm bánh hoặc chọn <strong>Self Pickup</strong> (nhận trực tiếp tại tiệm 439 Phan Châu Trinh) không giới hạn số tiền.
                  </p>
                  <div className="pt-1 flex gap-3">
                    <Link
                      href="/menu?category=snacks"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#BF360C] hover:underline"
                    >
                      <span>Browse More Artisan Snacks</span>
                      <Icon name="arrow_forward" className="text-[14px]" />
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {/* 1. Stacked Cart Item Cards */}
            <div className="space-y-4">
              {items.map((item) => {
                const lineItemTotal = item.price * item.quantity;

                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl p-4 sm:p-5 border-[1.5px] border-[#7A3E2D]/20 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all hover:border-[#7A3E2D]/40"
                  >
                    {/* Left: Thumbnail & Specs */}
                    <div className="flex items-start sm:items-center gap-4 w-full sm:w-auto">
                      <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-xl bg-[#F3EDE9] overflow-hidden flex-shrink-0 border border-[#7A3E2D]/15">
                        <Image
                          src={item.cakeImage}
                          alt={item.cakeName}
                          fill
                          sizes="96px"
                          className="object-cover"
                        />
                      </div>
                      <div className="space-y-1 flex-1">
                        <h3 className="font-headline font-bold text-sm sm:text-base text-[#280006]">
                          {item.cakeName}
                        </h3>

                        {/* Configuration badges */}
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#71594D]">
                          {item.customization?.size && (
                            <span className="px-2 py-0.5 rounded-md bg-[#FFF8F4] border border-[#7A3E2D]/20 font-semibold">
                              {item.customization.size}cm
                            </span>
                          )}
                          {item.customization?.frostingColor && (
                            <span className="px-2 py-0.5 rounded-md bg-[#FFF8F4] border border-[#7A3E2D]/20">
                              {item.customization.frostingColor}
                            </span>
                          )}
                          <span className="text-xs font-semibold text-[#4C0816]">
                            {item.price.toLocaleString("vi-VN")} ₫ / each
                          </span>
                        </div>

                        {/* Lettering on cake */}
                        {item.customization?.letteringText && (
                          <div className="text-[11px] text-[#544243] flex items-center gap-1 pt-0.5">
                            <Icon name="edit_note" className="text-[14px] text-[#C9A45C]" />
                            <span className="italic">
                              &ldquo;{item.customization.letteringText}&rdquo;
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right: Quantity Stepper & Line Price */}
                    <div className="flex items-center justify-between sm:justify-end gap-5 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-[#7A3E2D]/10">
                      {/* Quantity Stepper with 'x' count */}
                      <div className="inline-flex items-center border border-[#7A3E2D]/30 rounded-full bg-[#FFF8F4]">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, -1)}
                          className="w-8 h-8 rounded-full flex items-center justify-center text-[#4C0816] hover:bg-[#EDCDBE]/40 cursor-pointer"
                          title="Decrease quantity"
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
                          title="Increase quantity"
                        >
                          <Icon name="add" className="text-[15px]" />
                        </button>
                      </div>

                      {/* Total line item price */}
                      <div className="text-right min-w-[110px]">
                        <span className="font-headline font-bold text-sm sm:text-base text-[#4C0816] tabular-nums block">
                          {lineItemTotal.toLocaleString("vi-VN")} ₫
                        </span>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          className="text-[11px] text-[#BA1A1A] hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 2. Atelier Voucher Code Box */}
            <div className="bg-white rounded-2xl p-5 border-[1.5px] border-[#7A3E2D]/20 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Icon name="confirmation_number" className="text-[#C9A45C] text-[20px]" />
                  <span className="font-headline text-sm font-bold text-[#4C0816]">
                    Atelier Privilege Voucher Code
                  </span>
                </div>
                <span className="text-[11px] text-[#71594D]">
                  Try: <strong className="text-[#4C0816]">ATELIER10</strong> or{" "}
                  <strong className="text-[#4C0816]">SWEETAI</strong>
                </span>
              </div>

              {appliedVoucher ? (
                /* Applied state */
                <div className="p-3 rounded-xl bg-[#2E7D32]/10 border border-[#2E7D32]/30 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Icon name="check_circle" className="text-[#2E7D32] text-[18px]" />
                    <div>
                      <span className="text-xs font-bold text-[#2E7D32]">
                        {appliedVoucher.code} Applied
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
                    Remove
                  </button>
                </div>
              ) : (
                /* Input form */
                <form onSubmit={handleApplyVoucher} className="flex gap-2">
                  <input
                    type="text"
                    value={voucherInput}
                    onChange={(e) => setVoucherInput(e.target.value)}
                    placeholder="Enter voucher code (e.g. ATELIER10)"
                    className="flex-1 h-11 px-4 rounded-xl border border-[#7A3E2D]/25 text-xs text-[#1D1B19] uppercase placeholder:normal-case placeholder:text-[#877273] focus:outline-none focus:border-[#4C0816] focus:ring-1 focus:ring-[#C9A45C]"
                  />
                  <button
                    type="submit"
                    className="h-11 px-6 rounded-xl bg-[#4C0816] text-white text-xs font-bold hover:bg-[#280006] transition-all cursor-pointer shadow-sm whitespace-nowrap"
                  >
                    Apply Voucher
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

            {/* 2.5 Da Nang Metro Delivery & Google Maps GPS Estimator */}
            <div className="bg-white rounded-2xl p-5 sm:p-6 border-[1.5px] border-[#7A3E2D]/20 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-[#7A3E2D]/15 gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-[#F3EDE9] text-[#4C0816] flex items-center justify-center shrink-0">
                    <Icon name="local_shipping" className="text-[20px]" />
                  </div>
                  <div>
                    <h3 className="font-headline font-bold text-sm sm:text-base text-[#4C0816]">
                      Da Nang Delivery Destination &amp; Google Maps GPS
                    </h3>
                    <p className="text-[11px] text-[#71594D]">
                      Bakery origin: 439 Phan Châu Trinh, Hải Châu • Real-time distance &amp; traffic calculation
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-[#D8F3DC] text-[#2D6A4F] border border-[#2D6A4F]/20 w-fit">
                  Google Maps API Synced
                </span>
              </div>

              {/* Fulfillment Type Selector */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setFulfillmentType("delivery")}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                    isDelivery
                      ? "border-2 border-[#4C0816] bg-[#FFF8F4] shadow-xs"
                      : "border-[#7A3E2D]/25 bg-white hover:border-[#7A3E2D]/40"
                  }`}
                >
                  <div className={`w-4 h-4 rounded-full flex items-center justify-center ${isDelivery ? "bg-[#4C0816]" : "bg-[#EDCDBE]"}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${isDelivery ? "bg-white" : "bg-transparent"}`} />
                  </div>
                  <div>
                    <span className="font-bold text-xs text-[#1D1B19] block">Doorstep Delivery</span>
                    <span className="text-[10px] text-[#71594D]">Refrigerated Van • &le; 10 km</span>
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
                  <div className={`w-4 h-4 rounded-full flex items-center justify-center ${!isDelivery ? "bg-[#4C0816]" : "bg-[#EDCDBE]"}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${!isDelivery ? "bg-white" : "bg-transparent"}`} />
                  </div>
                  <div>
                    <span className="font-bold text-xs text-[#1D1B19] block">Self Pickup at Atelier</span>
                    <span className="text-[10px] text-[#2D6A4F] font-semibold">Free • 439 Phan Châu Trinh</span>
                  </div>
                </button>
              </div>

              {/* If Delivery: Google Maps Search and Info Card */}
              {isDelivery && (
                <div className="space-y-3 pt-1">
                  {/* Autocomplete Input */}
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
                        placeholder="Search address in Da Nang (e.g. Duy Tân, 123 Trần Phú, Bạch Đằng...)"
                        className="w-full h-11 pl-10 pr-24 rounded-xl border border-[#7A3E2D]/25 text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816] focus:ring-1 focus:ring-[#C9A45C]"
                      />
                      {isLoadingPlaces && (
                        <div className="absolute right-3 flex items-center gap-1 text-[11px] text-[#71594D]">
                          <Icon name="sync" className="text-[14px] animate-spin text-[#4C0816]" />
                          <span>GPS...</span>
                        </div>
                      )}
                    </div>

                    {/* Suggestions Dropdown */}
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

                  {/* Selected Location Card */}
                  <div className="p-3.5 rounded-xl bg-[#F9F2EE] border border-[#7A3E2D]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-[#4C0816]">
                        <Icon name="place" className="text-[16px] text-[#C9A45C]" />
                        <span>{deliveryInfo.streetAddress}</span>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap text-[11px] text-[#71594D]">
                        <span>District: <strong className="text-[#1D1B19]">{deliveryInfo.district}</strong></span>
                        <span>•</span>
                        <span className="font-mono font-bold text-[#4C0816]">
                          {deliveryInfo.distanceKm.toFixed(1)} km from atelier
                        </span>
                        <span>•</span>
                        <span className="text-[#2D6A4F]">{deliveryInfo.trafficStatusText || "Traffic OK"}</span>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      {isOver10Km ? (
                        <span className="px-2.5 py-1 rounded-full bg-[#BA1A1A] text-white font-bold text-[10px]">
                          Exceeds 10 km limit
                        </span>
                      ) : isFreeShip ? (
                        <span className="px-2.5 py-1 rounded-full bg-[#D8F3DC] text-[#2D6A4F] font-bold text-[10px]">
                          FREE (Order ≥ 500k)
                        </span>
                      ) : deliveryInfo.distanceKm <= 2.0 ? (
                        <span className="px-2.5 py-1 rounded-full bg-[#D8F3DC] text-[#2D6A4F] font-bold text-[10px]">
                          FREE (≤ 2.0 km)
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full bg-[#FFF8F4] text-[#4C0816] font-bold text-[11px] border border-[#7A3E2D]/20">
                          +{shippingFee.toLocaleString("vi-VN")} ₫ Delivery Fee
                        </span>
                      )}
                    </div>
                  </div>

                  {isOver10Km && (
                    <div className="p-3 rounded-xl bg-[#FFDAD6]/40 border border-[#BA1A1A]/30 flex items-center justify-between text-xs text-[#BA1A1A] gap-2">
                      <div className="flex items-center gap-1.5">
                        <Icon name="warning" className="text-[16px] shrink-0" />
                        <span>Địa chỉ vượt quá bán kính 10 km ({deliveryInfo.distanceKm.toFixed(1)} km). Vui lòng chuyển sang Nhận tại tiệm (Self Pickup).</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFulfillmentType("pickup")}
                        className="px-3 py-1 rounded-full bg-[#BA1A1A] text-white font-bold text-[10px] shrink-0 hover:bg-[#93000a] cursor-pointer"
                      >
                        Chuyển Pickup
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 3. Transparent Price Summary with 10% VAT */}
            <div className="bg-white rounded-2xl p-6 border-[1.5px] border-[#7A3E2D]/20 shadow-sm space-y-4">
              <h2 className="font-headline text-sm font-bold text-[#4C0816] uppercase tracking-wider">
                Transparent Price Summary
              </h2>

              <div className="space-y-2 text-xs divide-y divide-[#7A3E2D]/10">
                {/* Net Bakery Subtotal */}
                <div className="flex justify-between py-1.5 text-[#1D1B19]">
                  <span>Net Bakery Cake Subtotal</span>
                  <span className="font-bold tabular-nums">
                    {cakeSubtotal.toLocaleString("vi-VN")} ₫
                  </span>
                </div>

                {/* Voucher Discount */}
                {discountAmount > 0 && (
                  <div className="flex justify-between py-1.5 text-[#2E7D32]">
                    <span className="flex items-center gap-1">
                      <Icon name="loyalty" className="text-[14px]" />
                      <span>Privilege Discount ({appliedVoucher?.code})</span>
                    </span>
                    <span className="font-bold tabular-nums">
                      -{discountAmount.toLocaleString("vi-VN")} ₫
                    </span>
                  </div>
                )}

                {/* Taxable Base (if discount was applied) */}
                {discountAmount > 0 && (
                  <div className="flex justify-between py-1.5 text-[#544243]">
                    <span>Taxable Base Subtotal</span>
                    <span className="font-medium tabular-nums">
                      {taxableBase.toLocaleString("vi-VN")} ₫
                    </span>
                  </div>
                )}

                {/* 10% VAT */}
                <div className="flex justify-between py-1.5 text-[#4C0816]">
                  <span className="flex items-center gap-1 font-semibold">
                    <Icon name="receipt_long" className="text-[14px]" />
                    <span>Value Added Tax (10% VAT)</span>
                  </span>
                  <span className="font-bold tabular-nums">
                    +{taxAmount.toLocaleString("vi-VN")} ₫
                  </span>
                </div>

                {/* Shipping Fee */}
                <div className="flex justify-between py-1.5 text-[#1D1B19]">
                  <div className="flex flex-col">
                    <span className="font-semibold flex items-center gap-1">
                      <Icon name="local_shipping" className="text-[14px] text-[#4C0816]" />
                      <span>
                        {isDelivery
                          ? `Da Nang Doorstep Delivery (${deliveryInfo.distanceKm.toFixed(1)} km)`
                          : "Self Pickup at Atelier (439 Phan Châu Trinh)"}
                      </span>
                    </span>
                    <span className="text-[10px] text-[#71594D]">
                      {isDelivery ? (
                        isFreeShip ? (
                          "✓ Free delivery unlocked (Order ≥ 500,000 ₫)"
                        ) : deliveryInfo.distanceKm <= 2.0 ? (
                          "✓ Free delivery (within 2 km radius)"
                        ) : isOver10Km ? (
                          <span className="text-[#BA1A1A] font-bold">Exceeds 10 km delivery limit</span>
                        ) : (
                          "Standard distance rate: (distance - 2km) * 10k/km"
                        )
                      ) : (
                        "Pickup directly at atelier counter — Free"
                      )}
                    </span>
                  </div>
                  <span className="font-bold tabular-nums">
                    {!isDelivery ? (
                      <span className="text-[#2D6A4F] bg-[#D8F3DC] px-2 py-0.5 rounded font-bold text-[11px]">
                        FREE (Pickup)
                      </span>
                    ) : isOver10Km ? (
                      <span className="text-[#BA1A1A] font-bold text-[11px]">
                        EXCEEDS 10KM
                      </span>
                    ) : shippingFee === 0 ? (
                      <span className="text-[#2D6A4F] bg-[#D8F3DC] px-2 py-0.5 rounded font-bold text-[11px]">
                        {isFreeShip ? "FREE (Order ≥ 500k)" : "FREE (≤ 2 km)"}
                      </span>
                    ) : (
                      `+${shippingFee.toLocaleString("vi-VN")} ₫`
                    )}
                  </span>
                </div>

                {/* Grand Total */}
                <div className="flex justify-between py-3 text-base sm:text-lg font-extrabold text-[#4C0816]">
                  <span>Total Payment via VietQR</span>
                  <span className="font-headline tabular-nums">
                    {grandTotal.toLocaleString("vi-VN")} ₫
                  </span>
                </div>
              </div>

              {/* Checkout CTA */}
              {isOver10Km ? (
                <button
                  type="button"
                  onClick={() => setFulfillmentType("pickup")}
                  className="w-full py-4 rounded-full bg-[#BA1A1A] hover:bg-[#93000a] text-white text-xs sm:text-sm font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Icon name="storefront" className="text-[18px]" />
                  <span>Delivery Exceeds 10 km — Switch to Self Pickup</span>
                </button>
              ) : snackStatus.isUnderMinimum ? (
                <button
                  type="button"
                  onClick={() => setFulfillmentType("pickup")}
                  className="w-full py-4 rounded-full bg-[#E65100] hover:bg-[#bf360c] text-white text-xs sm:text-sm font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Icon name="storefront" className="text-[18px]" />
                  <span>Snacks Under 100K Minimum — Switch to Self Pickup</span>
                </button>
              ) : (
                <Link
                  href="/checkout"
                  className="w-full py-4 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs sm:text-sm font-bold transition-all shadow-[0_2px_0_#280006] active:translate-y-0.5 flex items-center justify-center gap-2"
                >
                  <span>Proceed to Checkout ({grandTotal.toLocaleString("vi-VN")} ₫)</span>
                  <Icon name="arrow_forward" className="text-[18px]" />
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
