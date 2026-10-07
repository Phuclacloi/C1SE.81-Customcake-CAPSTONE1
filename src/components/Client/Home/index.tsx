"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { signatureBestsellers } from "@/data/mockCakes";

export default function HomeView() {
  return (
    <div className="w-full flex flex-col gap-16 pb-16">
      {/* 1. Hero Showcase Section */}
      <section className="relative w-full bg-[#4C0816] text-[#FFF8F4] overflow-hidden rounded-3xl mx-auto max-w-7xl mt-4 px-6 sm:px-12 py-16 sm:py-24 shadow-xl border border-[#7A3E2D]/40">
        <div className="relative z-10 max-w-2xl space-y-6">
          <div className="inline-flex items-center gap-2 bg-[#280006] text-[#C9A45C] text-xs font-bold px-3 py-1.5 rounded-full border border-[#C9A45C]/30">
            <span>✨</span> 3,500+ Sweet Celebrations Delivered Fresh in Da Nang
          </div>

          <h1 className="font-headline text-4xl sm:text-6xl font-bold tracking-tight leading-tight">
            FRESH BIRTHDAY CAKES <br />
            <span className="italic font-normal text-[#EDCDBE]">BAKED DAILY</span>
          </h1>

          <p className="text-sm sm:text-base text-[#EDCDBE] leading-relaxed">
            Personalize your dream celebration cake with generative AI 2D concept generation and real-scale interactive Canvas Studio. Baked from scratch with French butter and fresh Da Nang fruits.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link
              href="/studio"
              className="px-6 py-3.5 rounded-full bg-[#C9A45C] hover:bg-[#b5924b] text-[#280006] font-bold text-sm transition-all shadow-md active:scale-95 flex items-center gap-2"
            >
              <span>🎨</span> Design Your Cake
            </Link>
            <Link
              href="/menu"
              className="px-6 py-3.5 rounded-full bg-[#280006] hover:bg-[#3d030c] text-white border border-[#EDCDBE]/30 font-bold text-sm transition-all shadow-md active:scale-95"
            >
              Explore Cake Menu
            </Link>
          </div>
        </div>

        {/* Hero Background Decor */}
        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-96 h-96 bg-[#C9A45C]/10 rounded-full blur-3xl pointer-events-none"></div>
      </section>

      {/* 2. 3-Step Bespoke Creation Process */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="text-center max-w-2xl mx-auto space-y-2 mb-12">
          <span className="text-xs font-bold uppercase tracking-widest text-[#C9A45C]">
            Interactive Atelier Experience
          </span>
          <h2 className="font-headline text-3xl font-bold text-[#4C0816]">
            Bespoke Cake Design in 3 Simple Steps
          </h2>
          <p className="text-xs text-[#71594D]">
            From voice ideation to real-scale 2D Canvas decorating and fresh kitchen baking.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white rounded-2xl p-6 border border-[#7A3E2D]/20 shadow-sm space-y-3">
            <div className="w-12 h-12 rounded-xl bg-[#FFF8F4] text-[#4C0816] flex items-center justify-center font-bold text-xl border border-[#7A3E2D]/30">
              01
            </div>
            <h3 className="font-bold text-base text-[#4C0816]">Speak or Type Your Vision</h3>
            <p className="text-xs text-[#71594D] leading-relaxed">
              Describe your celebration theme, recipient, and favorite flavors in Vietnamese voice or text prompt.
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-[#7A3E2D]/20 shadow-sm space-y-3">
            <div className="w-12 h-12 rounded-xl bg-[#FFF8F4] text-[#4C0816] flex items-center justify-center font-bold text-xl border border-[#7A3E2D]/30">
              02
            </div>
            <h3 className="font-bold text-base text-[#4C0816]">AI 2D Concept Generation</h3>
            <p className="text-xs text-[#71594D] leading-relaxed">
              Review 3 clean 2D artisanal concept drafts matching gold standard bakery recipes and real dimensions.
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-[#7A3E2D]/20 shadow-sm space-y-3">
            <div className="w-12 h-12 rounded-xl bg-[#FFF8F4] text-[#4C0816] flex items-center justify-center font-bold text-xl border border-[#7A3E2D]/30">
              03
            </div>
            <h3 className="font-bold text-base text-[#4C0816]">2D Canvas Studio & Bake</h3>
            <p className="text-xs text-[#71594D] leading-relaxed">
              Customize tier sizes, drag & drop toppers, write personal lettering, and dispatch directly to the oven deck.
            </p>
          </div>
        </div>
      </section>

      {/* 3. Signature Bestsellers Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="flex items-center justify-between mb-8 pb-4 border-b border-[#7A3E2D]/15">
          <div>
            <h2 className="font-headline text-2xl sm:text-3xl font-bold text-[#4C0816]">
              Our Signature Bestsellers
            </h2>
            <p className="text-xs text-[#71594D]">
              Ready-made artistic cakes baked fresh every morning.
            </p>
          </div>
          <Link
            href="/menu"
            className="text-xs font-bold text-[#4C0816] hover:underline flex items-center gap-1"
          >
            View All Cakes ➔
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {signatureBestsellers.map((cake) => (
            <div
              key={cake.id}
              className="bg-white rounded-2xl border border-[#7A3E2D]/20 overflow-hidden shadow-sm hover:shadow-md transition-all group flex flex-col justify-between"
            >
              <div className="relative w-full h-56 bg-[#F3EDE9] overflow-hidden">
                <img
                  src={`/images/cakes/${cake.filename}`}
                  alt={cake.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  onError={(e) => {
                    // Fallback to remote URL if local asset pending
                    (e.target as HTMLImageElement).src = cake.url;
                  }}
                />
                <span className="absolute top-3 left-3 bg-[#4C0816]/90 text-white text-[10px] font-bold px-2.5 py-1 rounded-full backdrop-blur-sm">
                  {cake.size}
                </span>
              </div>

              <div className="p-4 flex flex-col gap-2 flex-1 justify-between">
                <div>
                  <div className="text-[10px] text-[#C9A45C] font-bold uppercase tracking-wider">
                    {cake.category}
                  </div>
                  <h3 className="font-bold text-sm text-[#280006] line-clamp-1 group-hover:text-[#4C0816] transition-colors">
                    {cake.name}
                  </h3>
                  <p className="text-xs text-[#71594D] line-clamp-1">{cake.flavor}</p>
                </div>

                <div className="pt-3 border-t border-[#7A3E2D]/10 flex items-center justify-between">
                  <div className="font-bold text-[#4C0816] text-sm tabular-nums">
                    {cake.price.toLocaleString("vi-VN")} ₫
                  </div>
                  <Link
                    href={`/menu/${cake.id}`}
                    className="px-3 py-1.5 rounded-lg bg-[#4C0816] text-white text-xs font-bold hover:bg-[#280006] transition-colors"
                  >
                    Order Now
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Atelier Guarantee Badges */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-6 bg-white rounded-2xl border border-[#7A3E2D]/20 shadow-sm text-center">
          <div className="space-y-1">
            <span className="text-2xl">🌅</span>
            <div className="font-bold text-xs text-[#4C0816]">Baked Morning of Delivery</div>
            <div className="text-[11px] text-[#71594D]">100% fresh sponge daily</div>
          </div>
          <div className="space-y-1">
            <span className="text-2xl">⚡</span>
            <div className="font-bold text-xs text-[#4C0816]">Instant Dynamic VietQR</div>
            <div className="text-[11px] text-[#71594D]">Automated SePay webhook</div>
          </div>
          <div className="space-y-1">
            <span className="text-2xl">🛡️</span>
            <div className="font-bold text-xs text-[#4C0816]">100% Transparent Price</div>
            <div className="text-[11px] text-[#71594D]">Zero hidden surcharges</div>
          </div>
          <div className="space-y-1">
            <span className="text-2xl">📍</span>
            <div className="font-bold text-xs text-[#4C0816]">439 Phan Châu Trinh</div>
            <div className="text-[11px] text-[#71594D]">Pickup or Chilled Delivery</div>
          </div>
        </div>
      </section>
    </div>
  );
}
