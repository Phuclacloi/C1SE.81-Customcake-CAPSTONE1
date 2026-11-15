"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Icon from "@/components/Common/Icon";
import CakeCard from "./CakeCard";
import FilterDrawer from "./FilterDrawer";
import QuickOrderModal from "./QuickOrderModal";
import StudioTeaserBanner from "./StudioTeaserBanner";
import CakeRecommendation from "./CakeRecommendation";
import { useCakeRecommendation } from "@/hooks/useCakeRecommendation";
import {
  MainCategoryType,
  MenuCakeItem,
  FilterState,
  SortOption,
} from "./types";
import {
  MAIN_CATEGORIES,
  MENU_CAKES,
} from "./menuData";

export default function MenuView() {
  const searchParams = useSearchParams();

  // 1. Navigation & Filter States
  const [selectedMainCategory, setSelectedMainCategory] = useState<MainCategoryType>("All");
  const [fulfillmentFilter, setFulfillmentFilter] = useState<"ALL" | "READY_TO_EAT" | "PRE_ORDER">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("bestsellers");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedCakeForOrder, setSelectedCakeForOrder] = useState<MenuCakeItem | null>(null);

  const [filterState, setFilterState] = useState<FilterState>({
    mainCategory: "All",
    maxPrice: 1000000,
  });

  const [cakesList, setCakesList] = useState<MenuCakeItem[]>(MENU_CAKES);
  const { selectedCakeId, selectCake, recommendations, isComputing } = useCakeRecommendation(
    cakesList,
    searchQuery
  );

  // Synchronize with backend PostgreSQL cakes published by Sales
  useEffect(() => {
    const fetchLiveCakes = async () => {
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
                dailyStock: c.daily_stock !== undefined ? Number(c.daily_stock) : (c.dailyStock !== undefined ? Number(c.dailyStock) : (matchedStatic?.dailyStock ?? 0)),
                fulfillmentType: isRte ? "READY_TO_EAT" : "PRE_ORDER",
                prepTimeMinutes: Number(c.prep_time_minutes || c.prepTimeMinutes || matchedStatic?.prepTimeMinutes || 30),
              };
            });

          const combined = [
            ...liveCakes,
            ...MENU_CAKES.filter(
              (m) => !liveCakes.some((l) => l.name.toLowerCase() === m.name.toLowerCase())
            ),
          ];
          setCakesList(combined);
        }
      } catch (err) {
        console.warn("Failed to fetch live cakes from API:", err);
      }
    };
    fetchLiveCakes();
  }, []);

  // 2. Synchronize with URL Search Params from Home categories & Navbar dropdown
  useEffect(() => {
    const categoryParam = searchParams.get("category");
    if (!categoryParam) return;

    const lower = categoryParam.toLowerCase();
    if (lower.includes("all")) {
      setSelectedMainCategory("All");
      setFilterState((prev) => ({ ...prev, mainCategory: "All" }));
      setSearchQuery("");
    } else if (lower.includes("birth")) {
      setSelectedMainCategory("Birthday Cakes");
      setFilterState((prev) => ({ ...prev, mainCategory: "Birthday Cakes" }));
      setSearchQuery("");
    } else if (lower.includes("wed")) {
      setSelectedMainCategory("Wedding Cakes");
      setFilterState((prev) => ({ ...prev, mainCategory: "Wedding Cakes" }));
      setSearchQuery("");
    } else if (lower.includes("annivers")) {
      setSelectedMainCategory("Anniversary Cakes");
      setFilterState((prev) => ({ ...prev, mainCategory: "Anniversary Cakes" }));
      setSearchQuery("");
    } else if (lower.includes("snack") || lower.includes("pastr") || lower.includes("cookie")) {
      setSelectedMainCategory("Snacks");
      setFilterState((prev) => ({ ...prev, mainCategory: "Snacks" }));
      setSearchQuery("");
    }
  }, [searchParams]);

  // Handle main category change
  const handleMainCategoryChange = (cat: MainCategoryType) => {
    setSelectedMainCategory(cat);
    setFilterState((prev) => ({ ...prev, mainCategory: cat }));
  };

  // 3. Dynamic counts for Fulfillment tracks
  const allCount = cakesList.length;
  const preOrderCount = useMemo(
    () => cakesList.filter((c) => c.fulfillmentType === "PRE_ORDER").length,
    [cakesList]
  );
  const readyCount = useMemo(
    () => cakesList.filter((c) => c.fulfillmentType === "READY_TO_EAT").length,
    [cakesList]
  );

  // Count active drawer & track filters
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (selectedMainCategory !== "All") count += 1;
    if (fulfillmentFilter !== "ALL") count += 1;
    if (filterState.maxPrice < 1000000) count += 1;
    return count;
  }, [selectedMainCategory, fulfillmentFilter, filterState.maxPrice]);

  // 4. Filter & Sort Pipeline
  const filteredCakes = useMemo(() => {
    return cakesList.filter((cake) => {
      // Fulfillment track filter (Pre-order vs Ready-to-eat)
      if (fulfillmentFilter === "READY_TO_EAT" && cake.fulfillmentType !== "READY_TO_EAT") {
        return false;
      }
      if (fulfillmentFilter === "PRE_ORDER" && cake.fulfillmentType !== "PRE_ORDER") {
        return false;
      }

      // Main category filter
      if (selectedMainCategory !== "All" && cake.mainCategory !== selectedMainCategory) {
        return false;
      }

      // Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = cake.name.toLowerCase().includes(q);
        const matchesDesc = cake.desc.toLowerCase().includes(q);
        const matchesMain = cake.mainCategory.toLowerCase().includes(q);
        if (!matchesName && !matchesDesc && !matchesMain) {
          return false;
        }
      }

      // Max price filter
      if (cake.price > filterState.maxPrice) {
        return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === "price-asc") return a.price - b.price;
      if (sortBy === "price-desc") return b.price - a.price;
      if (sortBy === "newest") return (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0);
      return (b.isBestseller ? 1 : 0) - (a.isBestseller ? 1 : 0);
    });
  }, [
    cakesList,
    selectedMainCategory,
    fulfillmentFilter,
    filterState.maxPrice,
    searchQuery,
    sortBy,
  ]);

  // Handlers for resetting filters
  const resetPrice = () => {
    setFilterState((prev) => ({ ...prev, maxPrice: 1000000 }));
  };

  const clearAllFilters = () => {
    setSelectedMainCategory("All");
    setFulfillmentFilter("ALL");
    setSearchQuery("");
    setFilterState({
      mainCategory: "All",
      maxPrice: 1000000,
    });
  };

  return (
    <div className="w-full bg-[#FFF8F4] min-h-screen py-10 px-4 sm:px-6 lg:px-12">
      <div className="max-w-[1360px] mx-auto bg-white rounded-3xl shadow-[0_4px_24px_rgba(76,8,22,0.06)] p-6 sm:p-10 lg:p-14 border-[1.5px] border-[#7A3E2D]/20">
        {/* 1. Top Section Header */}
        <section className="flex flex-col items-center text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#F3EDE9] text-[#71594D] text-xs font-bold tracking-wider uppercase mb-3 border border-[#7A3E2D]/20 shadow-sm">
            <Icon name="local_florist" className="text-[16px] text-[#C9A45C]" />
            <span>Fresh Daily Creations • Da Nang Kitchen</span>
          </div>
          <h1 className="font-headline text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#4C0816] tracking-tight">
            Our Artisan Cake Menu
          </h1>
        </section>

        {/* 2. Search, Filter, Sort & Main Category Selection */}
        <section className="space-y-6 mb-8">
          {/* Search bar & Controls Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            {/* Search Input (Col 1–6) */}
            <div className="lg:col-span-6 relative">
              <Icon
                name="search"
                className="absolute left-4 top-3.5 text-[#71594D] pointer-events-none text-[20px]"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search birthday, wedding, anniversary, cocoa cakes..."
                className="w-full h-12 pl-12 pr-4 bg-white text-[#1D1B19] rounded-xl text-sm border-[1.5px] border-[#71594D]/30 placeholder:text-[#877273] focus:outline-none focus:border-[#4C0816] focus:ring-2 focus:ring-[#C9A45C]/30 transition-all shadow-inner"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3.5 text-[#71594D] hover:text-[#4C0816] p-1 cursor-pointer"
                >
                  <Icon name="close" className="text-[18px]" />
                </button>
              )}
            </div>

            {/* Controls: Filter Drawer Toggle & Sort Select (Col 7–12) */}
            <div className="lg:col-span-6 flex flex-wrap sm:flex-nowrap items-center justify-start lg:justify-end gap-3">
              {/* Filter Drawer Button */}
              <button
                type="button"
                onClick={() => setIsDrawerOpen(true)}
                className="h-12 px-5 rounded-full bg-[#F3EDE9] text-[#4C0816] font-bold text-xs sm:text-sm border border-[#7A3E2D]/30 hover:bg-[#EDCDBE]/50 active:translate-y-0.5 transition-all flex items-center gap-2 cursor-pointer shadow-sm select-none"
              >
                <Icon name="tune" className="text-[20px]" />
                <span>Filter Cakes</span>
                {activeFiltersCount > 0 && (
                  <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-[#4C0816] text-white text-[11px] font-bold ml-1">
                    {activeFiltersCount} active
                  </span>
                )}
              </button>

              {/* Sort Select Dropdown */}
              <div className="relative flex-1 sm:flex-initial min-w-[210px]">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="w-full h-12 pl-5 pr-10 rounded-full bg-[#F3EDE9] text-[#1D1B19] font-bold text-xs sm:text-sm border border-[#7A3E2D]/30 focus:outline-none focus:border-[#4C0816] appearance-none cursor-pointer shadow-sm"
                >
                  <option value="bestsellers">Sort: Best Sellers</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="newest">Newest Bakes</option>
                </select>
                <Icon
                  name="expand_more"
                  className="absolute right-3.5 top-3.5 text-[#71594D] pointer-events-none text-[20px]"
                />
              </div>
            </div>
          </div>

          {/* Primary Main Category Pills (Only Main Categories matching Home dropdown) */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {MAIN_CATEGORIES.map((cat) => {
              const isSelected = selectedMainCategory === cat.value;
              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => handleMainCategoryChange(cat.value)}
                  className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer shadow-sm flex items-center gap-1.5 ${
                    isSelected
                      ? "bg-[#4C0816] text-white shadow-[0_2px_0_#280006]"
                      : "bg-[#F3EDE9] text-[#544243] border border-[#7A3E2D]/20 hover:bg-[#EDCDBE]/50 hover:text-[#1D1B19]"
                  }`}
                >
                  <Icon name={cat.icon} className="text-[16px]" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          {/* Fulfillment Track Quick Filter: All vs Pre-order vs In-Stock Vitrine */}
          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#7A3E2D]/15">
            <span className="text-xs font-bold uppercase tracking-wider text-[#71594D] mr-1 flex items-center gap-1">
              <Icon name="storefront" className="text-[16px] text-[#C9A45C]" />
              <span>Availability:</span>
            </span>

            <button
              type="button"
              onClick={() => setFulfillmentFilter("ALL")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                fulfillmentFilter === "ALL"
                  ? "bg-[#4C0816] text-white shadow-xs"
                  : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#F3EDE9] hover:text-[#4C0816]"
              }`}
            >
              <span>All Types</span>
              <span
                className={`px-1.5 py-0.2 text-[10px] rounded-full font-bold ${
                  fulfillmentFilter === "ALL"
                    ? "bg-white/20 text-white"
                    : "bg-[#F3EDE9] text-[#71594D]"
                }`}
              >
                {allCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFulfillmentFilter("PRE_ORDER")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                fulfillmentFilter === "PRE_ORDER"
                  ? "bg-[#7A3E2D] text-white shadow-xs"
                  : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#F3EDE9] hover:text-[#7A3E2D]"
              }`}
            >
              <Icon name="cake" className="text-[14px] text-[#C9A45C]" />
              <span>Pre-order</span>
              <span
                className={`px-1.5 py-0.2 text-[10px] rounded-full font-bold ${
                  fulfillmentFilter === "PRE_ORDER"
                    ? "bg-white/20 text-white"
                    : "bg-[#F3EDE9] text-[#71594D]"
                }`}
              >
                {preOrderCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFulfillmentFilter("READY_TO_EAT")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                fulfillmentFilter === "READY_TO_EAT"
                  ? "bg-[#4C0816] text-white shadow-xs"
                  : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#F3EDE9] hover:text-[#4C0816]"
              }`}
            >
              <Icon name="bakery_dining" className="text-[14px] text-[#C9A45C]" />
              <span>Ready to Eat</span>
              <span
                className={`px-1.5 py-0.2 text-[10px] rounded-full font-bold ${
                  fulfillmentFilter === "READY_TO_EAT"
                    ? "bg-white/20 text-white"
                    : "bg-[#F3EDE9] text-[#71594D]"
                }`}
              >
                {readyCount}
              </span>
            </button>
          </div>
        </section>

        {/* 3. Applied Filters Bar & Results Counter */}
        <section className="flex flex-wrap items-center justify-between gap-3 mb-8 px-1 pb-4 border-b border-[#7A3E2D]/15">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#71594D] font-bold uppercase tracking-wider">
              Applied Filters:
            </span>

            {/* Selected Main Category Chip */}
            {selectedMainCategory !== "All" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fddccc] text-[#785f53] border border-[#7A3E2D]/20 font-medium">
                Category: {selectedMainCategory}
                <button
                  type="button"
                  onClick={() => handleMainCategoryChange("All")}
                  className="hover:text-[#4C0816] cursor-pointer"
                >
                  <Icon name="close" className="text-[14px]" />
                </button>
              </span>
            )}

            {/* Selected Fulfillment Track Chip */}
            {fulfillmentFilter !== "ALL" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F3EDE9] text-[#4C0816] border border-[#7A3E2D]/20 font-medium">
                {fulfillmentFilter === "READY_TO_EAT"
                  ? "Ready to Eat"
                  : "Pre-order"}
                <button
                  type="button"
                  onClick={() => setFulfillmentFilter("ALL")}
                  className="hover:text-[#280006] cursor-pointer"
                >
                  <Icon name="close" className="text-[14px]" />
                </button>
              </span>
            )}

            {/* Max Price Chip */}
            {filterState.maxPrice < 1000000 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fddccc] text-[#785f53] border border-[#7A3E2D]/20 font-medium tabular-nums">
                Max {filterState.maxPrice.toLocaleString("vi-VN")} VND
                <button
                  type="button"
                  onClick={resetPrice}
                  className="hover:text-[#4C0816] cursor-pointer"
                >
                  <Icon name="close" className="text-[14px]" />
                </button>
              </span>
            )}

            {/* Clear All text button */}
            {activeFiltersCount > 0 && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-[#4C0816] font-bold underline hover:text-[#280006] ml-1 cursor-pointer"
              >
                Clear active
              </button>
            )}
          </div>

          <span className="text-xs sm:text-sm font-medium text-[#71594D]">
            Showing {filteredCakes.length} {filteredCakes.length === 1 ? "cake" : "cakes"}
          </span>
        </section>

        {/* 4. 3-Column Cake Grid */}
        {filteredCakes.length > 0 ? (
          <section
            key={`${selectedMainCategory}-${fulfillmentFilter}-${sortBy}`}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 client-tab-panel"
          >
            {filteredCakes.map((cake, idx) => (
              <div
                key={cake.id}
                style={{ animationDelay: `${Math.min(idx, 8) * 35}ms` }}
                className="client-card-stagger flex"
              >
                <CakeCard
                  cake={cake}
                  onOrderClick={(c) => setSelectedCakeForOrder(c)}
                />
              </div>
            ))}
          </section>
        ) : (
          <div className="py-20 text-center space-y-4 bg-[#F3EDE9]/60 rounded-2xl border border-[#7A3E2D]/15">
            <Icon name="cake" className="text-5xl text-[#C9A45C]" />
            <div className="space-y-1">
              <h3 className="font-headline text-xl font-bold text-[#4C0816]">
                No matching artisan cakes found
              </h3>
              <p className="text-sm text-[#544243]">
                Try adjusting your search criteria, price range, or selecting another category.
              </p>
            </div>
            <button
              type="button"
              onClick={clearAllFilters}
              className="px-6 py-2.5 rounded-full bg-[#4C0816] text-white font-bold text-xs hover:bg-[#280006] transition-colors shadow-sm cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        )}

        {/* 4.5. Shopee-style Keyword & Attribute Recommendation Strip (Top 5) */}
        <CakeRecommendation
          selectedCake={cakesList.find((c) => c.id === selectedCakeId)}
          recommendations={recommendations}
          isComputing={isComputing}
          onSelectCake={(cake) => selectCake(cake.id)}
          onOrderCake={(cake) => setSelectedCakeForOrder(cake)}
          title={searchQuery.trim() ? `Recommended for "${searchQuery}"` : "You May Also Like"}
        />

        {/* 5. Custom 2D Studio Teaser Callout Banner */}
        <StudioTeaserBanner />
      </div>

      {/* 6. Filter Drawer Slide-out Modal */}
      <FilterDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        filterState={{
          mainCategory: selectedMainCategory,
          maxPrice: filterState.maxPrice,
        }}
        onApply={(newState) => {
          setSelectedMainCategory(newState.mainCategory);
          setFilterState(newState);
        }}
        onClearAll={clearAllFilters}
      />

      {/* 7. Quick Order & Size Selection Modal */}
      <QuickOrderModal
        cake={selectedCakeForOrder}
        isOpen={Boolean(selectedCakeForOrder)}
        onClose={() => setSelectedCakeForOrder(null)}
      />
    </div>
  );
}
