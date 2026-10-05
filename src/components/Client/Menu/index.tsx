"use client";

import React, { useState } from "react";
import Link from "next/link";
import { mockCakes } from "@/data/mockCakes";
import { CakeCategory } from "@/types/cake";

const categories: CakeCategory[] = [
  "Signature Bestsellers",
  "Fresh Fruit & Chiffon",
  "Chocolate Indulgence",
  "Minimalist & Bento Aesthetic",
  "Luxury Multitier Wedding",
  "Artisan Celebration Cakes",
  "Birthday Cakes",
];

export default function MenuView() {
  const [selectedCat, setSelectedCat] = useState<string>("All");

  const filtered =
    selectedCat === "All"
      ? mockCakes
      : mockCakes.filter((c) => c.category === selectedCat);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#7A3E2D]/20">
        <div>
          <h1 className="font-headline text-3xl sm:text-4xl font-bold text-[#4C0816]">
            Artisanal Cake Catalog
          </h1>
          <p className="text-xs text-[#71594D] mt-1">
            Choose from {mockCakes.length} handcrafted recipes or customize on 2D Studio.
          </p>
        </div>

        <Link
          href="/studio"
          className="px-5 py-2.5 rounded-full bg-[#4C0816] text-white text-xs font-bold hover:bg-[#280006] transition-all self-start sm:self-auto shadow"
        >
          ✨ Custom 2D Studio ➔
        </Link>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        <button
          onClick={() => setSelectedCat("All")}
          className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
            selectedCat === "All"
              ? "bg-[#4C0816] text-white shadow-sm"
              : "bg-white text-[#71594D] border border-[#7A3E2D]/20 hover:border-[#4C0816]"
          }`}
        >
          All Cakes ({mockCakes.length})
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCat(cat)}
            className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
              selectedCat === cat
                ? "bg-[#4C0816] text-white shadow-sm"
                : "bg-white text-[#71594D] border border-[#7A3E2D]/20 hover:border-[#4C0816]"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Cakes Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {filtered.map((cake) => (
          <div
            key={cake.id}
            className="bg-white rounded-2xl border border-[#7A3E2D]/20 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between group"
          >
            <div className="relative w-full h-56 bg-[#F3EDE9] overflow-hidden">
              <img
                src={`/images/cakes/${cake.filename}`}
                alt={cake.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = cake.url;
                }}
              />
              <span className="absolute top-3 left-3 bg-[#4C0816]/90 text-white text-[10px] font-bold px-2.5 py-1 rounded-full backdrop-blur-sm">
                {cake.size}
              </span>
            </div>

            <div className="p-4 flex flex-col gap-2 flex-1 justify-between">
              <div>
                <span className="text-[10px] text-[#C9A45C] font-bold uppercase tracking-wider block">
                  {cake.category}
                </span>
                <h3 className="font-bold text-sm text-[#280006] line-clamp-1 group-hover:text-[#4C0816]">
                  {cake.name}
                </h3>
                <p className="text-xs text-[#71594D] line-clamp-1">{cake.flavor}</p>
              </div>

              <div className="pt-3 border-t border-[#7A3E2D]/10 flex items-center justify-between">
                <span className="font-bold text-[#4C0816] text-sm tabular-nums">
                  {cake.price.toLocaleString("vi-VN")} ₫
                </span>
                <Link
                  href={`/menu/${cake.id}`}
                  className="px-3 py-1.5 rounded-lg bg-[#4C0816] text-white text-xs font-bold hover:bg-[#280006] transition-colors"
                >
                  Choose Size ▾
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
