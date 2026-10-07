"use client";

import React from "react";
import Link from "next/link";
import { useCakeStudioStore } from "@/stores/cakeStudioStore";

export default function StudioView() {
  const { spec, setSize, setTiers, setFlavor, setFrostingColor, setLettering, setCashGift } =
    useCakeStudioStore();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Studio Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#7A3E2D]/20">
        <div>
          <span className="text-[11px] font-bold text-[#C9A45C] uppercase tracking-wider">
            Bespoke 2D Canvas Studio • GD-10–14
          </span>
          <h1 className="font-headline text-3xl sm:text-4xl font-bold text-[#4C0816]">
            Personalize Your Celebration Cake
          </h1>
        </div>

        <Link
          href="/cart"
          className="px-6 py-3 rounded-full bg-[#4C0816] text-white text-xs font-bold hover:bg-[#280006] transition-all shadow self-start sm:self-auto"
        >
          Add to Cart & Checkout ➔
        </Link>
      </div>

      {/* 2-Column Split: Canvas Simulator & Customization Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: 2D Interactive Canvas Preview (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-8 border-2 border-[#7A3E2D]/20 shadow-sm flex flex-col items-center justify-center min-h-[500px] relative overflow-hidden">
          <div className="absolute top-4 left-4 bg-[#F3EDE9] text-[#71594D] text-xs font-bold px-3 py-1 rounded-full">
            Real-Scale 2D Canvas Engine (Konva.js)
          </div>

          {/* Cake Visual Representation */}
          <div className="flex flex-col items-center justify-center gap-3 my-8">
            {spec.tiers === 2 && (
              <div
                className="w-40 h-24 rounded-2xl border-4 border-[#7A3E2D]/30 shadow-md flex items-center justify-center text-xs font-bold text-[#4C0816] transition-all"
                style={{ backgroundColor: spec.frostingColor }}
              >
                Top Tier (16cm)
              </div>
            )}
            <div
              className="w-64 h-32 rounded-2xl border-4 border-[#7A3E2D]/30 shadow-lg flex flex-col items-center justify-center text-sm font-bold text-[#4C0816] transition-all relative"
              style={{ backgroundColor: spec.frostingColor }}
            >
              <span>Base Tier ({spec.size}cm)</span>
              <span className="text-xs font-medium text-[#71594D] italic mt-1">
                &ldquo;{spec.letteringText}&rdquo;
              </span>
            </div>
            {/* Cake Stand */}
            <div className="w-72 h-4 bg-[#EDCDBE] rounded-full shadow-sm -mt-1"></div>
          </div>

          <div className="text-center text-xs text-[#71594D]">
            Interactive piping, topper rotation & drag-and-drop powered by Konva.js layer isolation.
          </div>
        </div>

        {/* Right Column: Customization Controls (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-[#7A3E2D]/20 shadow-sm space-y-6">
          <h2 className="font-bold text-base text-[#4C0816]">Cake Blueprint Options</h2>

          {/* Size Select */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-[#71594D] uppercase">Diameter Size</label>
            <div className="grid grid-cols-4 gap-2">
              {[16, 18, 20, 24].map((s) => (
                <button
                  key={s}
                  onClick={() => setSize(s)}
                  className={`py-2 rounded-xl text-xs font-bold transition-all ${
                    spec.size === s
                      ? "bg-[#4C0816] text-white shadow-sm"
                      : "bg-[#F3EDE9] text-[#71594D] hover:bg-[#EDCDBE]"
                  }`}
                >
                  {s} cm
                </button>
              ))}
            </div>
          </div>

          {/* Tiers Select */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-[#71594D] uppercase">Tiers Architecture</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setTiers(1)}
                className={`py-2.5 rounded-xl text-xs font-bold transition-all ${
                  spec.tiers === 1
                    ? "bg-[#4C0816] text-white shadow-sm"
                    : "bg-[#F3EDE9] text-[#71594D]"
                }`}
              >
                1 Tier (Classic)
              </button>
              <button
                onClick={() => setTiers(2)}
                className={`py-2.5 rounded-xl text-xs font-bold transition-all ${
                  spec.tiers === 2
                    ? "bg-[#4C0816] text-white shadow-sm"
                    : "bg-[#F3EDE9] text-[#71594D]"
                }`}
              >
                2 Tiers (+80,000 ₫)
              </button>
            </div>
          </div>

          {/* Lettering Text */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-[#71594D] uppercase">
              Cake Board Lettering
            </label>
            <input
              type="text"
              value={spec.letteringText}
              onChange={(e) => setLettering(e.target.value)}
              placeholder="e.g. Happy Birthday An"
              className="w-full px-4 py-2.5 rounded-xl border border-[#7A3E2D]/30 bg-[#FFF8F4] text-xs font-medium text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
            />
          </div>

          {/* Cash Gift Escrow */}
          <div className="space-y-2 bg-[#FFF8EE] p-4 rounded-2xl border border-[#C9A45C]">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[#B45309] uppercase">
                Surprise Cash Gift Roll (Escrow)
              </label>
              <span className="text-[10px] bg-[#FEF3C7] text-[#B45309] font-bold px-2 py-0.5 rounded">
                100% Passthrough
              </span>
            </div>
            <select
              value={spec.cashGiftAmount}
              onChange={(e) => setCashGift(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-[#C9A45C]/50 bg-white text-xs font-bold text-[#B45309]"
            >
              <option value={0}>No Cash Roll (0 ₫)</option>
              <option value={500000}>500,000 ₫ (5x 100k polymer)</option>
              <option value={1000000}>1,000,000 ₫ (10x 100k polymer)</option>
              <option value={2000000}>2,000,000 ₫ (10x 200k polymer)</option>
            </select>
            <p className="text-[11px] text-[#71594D]">
              Cash is placed inside cake core safely. Separated 100% from bakery income.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
