"use client";

import React from "react";
import Link from "next/link";
import { useCartStore } from "@/stores/cartStore";

export default function CartView() {
  const { items, removeItem, getCakeTotal, getCashGiftTotal, getGrandTotal } = useCartStore();

  const cakeTotal = getCakeTotal();
  const cashGiftTotal = getCashGiftTotal();
  const grandTotal = getGrandTotal();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="pb-4 border-b border-[#7A3E2D]/20">
        <h1 className="font-headline text-3xl font-bold text-[#4C0816]">
          Your Atelier Shopping Cart
        </h1>
        <p className="text-xs text-[#71594D] mt-1">
          Review your customized celebration cakes and transparent pricing breakdown.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-[#7A3E2D]/20 shadow-sm space-y-4">
          <span className="text-5xl">🎂</span>
          <h2 className="font-bold text-lg text-[#4C0816]">Your cart is currently empty</h2>
          <p className="text-xs text-[#71594D] max-w-sm mx-auto">
            Explore our ready-made signature catalog or design your dream 2D cake in Studio AI.
          </p>
          <div className="flex justify-center gap-4 pt-2">
            <Link
              href="/menu"
              className="px-5 py-2.5 rounded-full bg-[#4C0816] text-white text-xs font-bold hover:bg-[#280006]"
            >
              Browse Cake Menu
            </Link>
            <Link
              href="/studio"
              className="px-5 py-2.5 rounded-full bg-[#FFF8F4] border border-[#7A3E2D] text-[#4C0816] text-xs font-bold"
            >
              Open 2D Studio
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Cart Item Cards */}
          <div className="space-y-4">
            {items.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl p-5 border border-[#7A3E2D]/20 shadow-sm flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-xl bg-[#F3EDE9] overflow-hidden flex-shrink-0">
                    <img
                      src={item.cakeImage}
                      alt={item.cakeName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-[#280006]">{item.cakeName}</h3>
                    <div className="text-xs text-[#71594D]">
                      Quantity: {item.quantity} • Cake Price: {item.price.toLocaleString("vi-VN")} ₫
                    </div>
                    {item.customization?.cashGiftAmount ? (
                      <div className="text-[11px] text-[#B45309] font-bold">
                        + Cash Roll Escrow: {item.customization.cashGiftAmount.toLocaleString("vi-VN")} ₫
                      </div>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <span className="font-bold text-[#4C0816] text-sm tabular-nums">
                    {(
                      item.price * item.quantity +
                      (item.customization?.cashGiftAmount || 0) * item.quantity
                    ).toLocaleString("vi-VN")}{" "}
                    ₫
                  </span>
                  <button
                    onClick={() => removeItem(item.id)}
                    className="text-xs text-[#BA1A1A] hover:underline"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Pricing Breakdown Summary (Strict Separation) */}
          <div className="bg-white rounded-2xl p-6 border border-[#7A3E2D]/20 shadow-sm space-y-4">
            <h2 className="font-bold text-sm text-[#4C0816] uppercase tracking-wider">
              Transparent Price Summary
            </h2>
            <div className="space-y-2 text-xs divide-y divide-[#7A3E2D]/10">
              <div className="flex justify-between py-1.5 text-[#1D1B19]">
                <span>Net Bakery Cake Subtotal</span>
                <span className="font-bold tabular-nums">
                  {cakeTotal.toLocaleString("vi-VN")} ₫
                </span>
              </div>
              <div className="flex justify-between py-1.5 text-[#B45309]">
                <span>Customer Cash-in-Cake Gift (100% Escrow)</span>
                <span className="font-bold tabular-nums">
                  {cashGiftTotal.toLocaleString("vi-VN")} ₫
                </span>
              </div>
              <div className="flex justify-between py-2 text-base font-bold text-[#4C0816]">
                <span>Total Payment via VietQR</span>
                <span className="tabular-nums">{grandTotal.toLocaleString("vi-VN")} ₫</span>
              </div>
            </div>

            <Link
              href="/checkout"
              className="w-full py-3.5 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold transition-all shadow flex items-center justify-center gap-2"
            >
              <span>💳</span> Proceed to VietQR Checkout ➔
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
