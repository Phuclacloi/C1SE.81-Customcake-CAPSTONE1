"use client";

import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { useSearchParams } from "next/navigation";
import Icon from "@/components/Common/Icon";
import CakeCard from "./CakeCard";
import FilterDrawer from "./FilterDrawer";
import FloatingCategoryRail from "./FloatingCategoryRail";
import QuickOrderModal from "./QuickOrderModal";
import StudioTeaserBanner from "./StudioTeaserBanner";
import CakeRecommendation from "./CakeRecommendation";
import { useCakeRecommendation } from "@/hooks/useCakeRecommendation";
import {
  DynamicCategoryOption,
  MainCategoryType,
  MenuCakeItem,
  FilterState,
  SortOption,
} from "./types";
import {
  MAIN_CATEGORIES,
  MENU_CAKES,
  mapDbCategoryToMainCategory,
} from "./menuData";
import { useClientTranslation } from "@/i18n/useClientTranslation";
import { subscribeLiveSync } from "@/lib/liveSync";

interface LiveCategoryRow {
  category_id: string;
  category_name: string;
  icon?: string | null;
  cake_count?: number;
}

function matchesSelectedCategory(
  cake: MenuCakeItem,
  selected: MainCategoryType
): boolean {
  if (!selected || selected === "All") return true;
  const selectedLower = selected.toLowerCase();
  const rawLower = (cake.rawCategoryName || "").toLowerCase();

  if (
    selectedLower === "snacks" ||
    selectedLower === "snacks & beverages" ||
    selectedLower === "artisan snacks & treats"
  ) {
    return (
      rawLower.includes("petite") ||
      rawLower.includes("bento") ||
      rawLower.includes("snack") ||
      cake.mainCategory === "Snacks" ||
      cake.mainCategory === "Snacks & Beverages"
    );
  }

  if (rawLower) {
    return rawLower === selectedLower;
  }

  if (
    (selectedLower.includes("petite") || selectedLower.includes("bento")) &&
    (cake.mainCategory === "Snacks" || cake.mainCategory === "Snacks & Beverages")
  ) {
    return true;
  }

  return cake.mainCategory.toLowerCase() === selectedLower;
}

export default function MenuView() {
  const searchParams = useSearchParams();
  const { locale, t, formatCategoryLabel } = useClientTranslation();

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
  const [liveCategoryRows, setLiveCategoryRows] = useState<LiveCategoryRow[]>([]);
  const categoryBarRef = useRef<HTMLDivElement>(null);
  const resultsBarRef = useRef<HTMLElement>(null);
  const syncedCategoryParamRef = useRef<string | null>(null);
  const userSelectedManuallyRef = useRef<boolean>(false);
  const lastCakesJsonRef = useRef<string>("");
  const lastCatsJsonRef = useRef<string>("");

  const {
    selectedCakeId,
    selectCake,
    recommendations,
    loading: recLoading,
    error: recError,
    activeReason,
  } = useCakeRecommendation(cakesList, searchQuery);

  const trimmedSearch = searchQuery.trim();
  const isSearchActive = trimmedSearch.length >= 2;
  const selectedRecCake =
    cakesList.find((c) => c.id === selectedCakeId) || null;

  // Synchronize live cakes & categories with backend PostgreSQL (Sales / Admin changes)
  const fetchLiveCatalog = useCallback(async () => {
    const apiBase =
      process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000/api/v1";

    const [cakesRes, catsRes] = await Promise.allSettled([
      fetch(`${apiBase}/client/catalog/cakes`, { cache: "no-store" }),
      fetch(`${apiBase}/client/catalog/categories`, { cache: "no-store" }),
    ]);

    let fetchedCats: LiveCategoryRow[] = [];
    if (catsRes.status === "fulfilled" && catsRes.value.ok) {
      try {
        const catsJson = await catsRes.value.json();
        if (catsJson.status === 1 && Array.isArray(catsJson.data)) {
          fetchedCats = catsJson.data
            .filter((cat: any) => cat && cat.category_name)
            .map((cat: any) => ({
              category_id: String(cat.category_id),
              category_name: String(cat.category_name).trim(),
              icon: cat.icon ? String(cat.icon) : "cake",
              cake_count:
                typeof cat.cake_count === "number"
                  ? cat.cake_count
                  : undefined,
            }));
          const catsSerialized = JSON.stringify(fetchedCats);
          if (catsSerialized !== lastCatsJsonRef.current) {
            lastCatsJsonRef.current = catsSerialized;
            setLiveCategoryRows(fetchedCats);
          }
        }
      } catch (err) {
        console.warn("Failed to parse live categories from API:", err);
      }
    }

    if (cakesRes.status === "fulfilled" && cakesRes.value.ok) {
      try {
        const json = await cakesRes.value.json();
        if (json.status === 1 && Array.isArray(json.data) && json.data.length > 0) {
          const cakesSerialized = JSON.stringify(json.data);
          if (cakesSerialized === lastCakesJsonRef.current) return;
          lastCakesJsonRef.current = cakesSerialized;

          const liveCakes: MenuCakeItem[] = json.data
            .filter(
              (c: any) =>
                c.is_available &&
                String(c.cake_name || "").trim().toUpperCase() !== "PHUC" &&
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
                  rawCategoryName ||
                  (resolvedMainCategory === "Snacks"
                    ? "Artisan Snacks & Treats"
                    : String(resolvedMainCategory)),
                rawCategoryName: rawCategoryName || undefined,
                categoryId: c.category_id ? String(c.category_id) : undefined,
                categoryIcon: c.category_icon ? String(c.category_icon) : undefined,
                subCategory:
                  matchedStatic?.subCategory ||
                  (rawCategoryName ||
                    (isRte ? "Artisan Showcase Delicacies" : "Celebration Cake")),
                sizes: matchedStatic?.sizes || ["16cm / 4–6 pax", "20cm / 8–10 pax"],
                img:
                  c.image_url ||
                  matchedStatic?.img ||
                  "/images/cakes/vanilla_bean_fresh_cream.jpg",
                alt: String(c.cake_name),
                isBestseller: matchedStatic?.isBestseller || false,
                isNew: matchedStatic?.isNew || false,
                dailyStock:
                  c.daily_stock !== undefined
                    ? Number(c.daily_stock)
                    : c.dailyStock !== undefined
                      ? Number(c.dailyStock)
                      : matchedStatic?.dailyStock ?? 0,
                fulfillmentType: isRte ? "READY_TO_EAT" : "PRE_ORDER",
                prepTimeMinutes: Number(
                  c.prep_time_minutes ||
                    c.prepTimeMinutes ||
                    matchedStatic?.prepTimeMinutes ||
                    30
                ),
              };
            });

          const hasPetiteBento = fetchedCats.some((cat) =>
            cat.category_name.toLowerCase().includes("petite")
          );

          const unmatchedStatic = MENU_CAKES.filter(
            (m) =>
              !liveCakes.some(
                (l) => l.name.toLowerCase() === m.name.toLowerCase()
              )
          ).map((m) => {
            if (m.mainCategory === "Snacks" && hasPetiteBento) {
              return { ...m, rawCategoryName: "Petite & Bento Boxes" };
            }
            return m;
          });

          setCakesList([...liveCakes, ...unmatchedStatic]);
        }
      } catch (err) {
        console.warn("Failed to fetch live cakes from API:", err);
      }
    }
  }, []);

  useEffect(() => {
    void fetchLiveCatalog();
    const handleRefresh = () => {
      void fetchLiveCatalog();
    };
    window.addEventListener("admin-refresh", handleRefresh);
    const unsubLive = subscribeLiveSync(["pricing", "catalog"], handleRefresh, 3000);
    return () => {
      window.removeEventListener("admin-refresh", handleRefresh);
      unsubLive();
    };
  }, [fetchLiveCatalog]);

  // Build dynamic categories list synced across Top Pills, Left Rail, and FilterDrawer
  const dynamicCategories = useMemo<DynamicCategoryOption[]>(() => {
    if (liveCategoryRows.length > 0) {
      return [
        {
          value: "All",
          label: "View All",
          icon: "grid_view",
          count: cakesList.length,
        },
        ...liveCategoryRows.map((cat) => ({
          value: cat.category_name,
          label: cat.category_name,
          icon: cat.icon || "cake",
          categoryId: cat.category_id,
          count:
            typeof cat.cake_count === "number"
              ? cat.cake_count
              : cakesList.filter((cake) =>
                  matchesSelectedCategory(cake, cat.category_name)
                ).length,
        })),
      ];
    }

    return MAIN_CATEGORIES.map((cat) => ({
      ...cat,
      count:
        cat.value === "All"
          ? cakesList.length
          : cakesList.filter((cake) =>
              matchesSelectedCategory(cake, cat.value)
            ).length,
    }));
  }, [liveCategoryRows, cakesList]);

  // 2. Synchronize with URL Search Params from Home categories & Navbar dropdown
  useEffect(() => {
    const categoryParam = searchParams.get("category");
    if (!categoryParam) return;

    const paramChanged = syncedCategoryParamRef.current !== categoryParam;
    if (!paramChanged && userSelectedManuallyRef.current) return;

    const lower = categoryParam.toLowerCase().trim();
    let matchedValue: MainCategoryType | null = null;

    if (lower.includes("all")) {
      matchedValue = "All";
    } else {
      const nonAll = dynamicCategories.filter((c) => c.value !== "All");
      const exactMatch = nonAll.find((c) => c.value.toLowerCase() === lower);
      if (exactMatch) {
        matchedValue = exactMatch.value;
      } else if (
        lower.includes("snack") ||
        lower.includes("pastr") ||
        lower.includes("cookie") ||
        lower.includes("bento") ||
        lower.includes("petite")
      ) {
        const snackCat = nonAll.find((c) => {
          const v = c.value.toLowerCase();
          return (
            v.includes("petite") || v.includes("bento") || v.includes("snack")
          );
        });
        matchedValue = snackCat ? snackCat.value : "Snacks";
      } else {
        const startsWithMatch = nonAll.find((c) =>
          c.value.toLowerCase().startsWith(lower)
        );
        const includesMatch = nonAll.find((c) => {
          const v = c.value.toLowerCase();
          const firstWord = v.split(/\s+/)[0];
          return v.includes(lower) || (firstWord.length >= 3 && lower.includes(firstWord));
        });
        const found = startsWithMatch || includesMatch;
        if (found) {
          matchedValue = found.value;
        } else if (lower.includes("birth")) {
          matchedValue = "Birthday Cakes";
        } else if (lower.includes("wed")) {
          matchedValue = "Wedding Cakes";
        } else if (lower.includes("annivers")) {
          matchedValue = "Anniversary Cakes";
        }
      }
    }

    if (matchedValue) {
      syncedCategoryParamRef.current = categoryParam;
      if (paramChanged) {
        userSelectedManuallyRef.current = false;
      }
      setSelectedMainCategory(matchedValue);
      setFilterState((prev) => ({ ...prev, mainCategory: matchedValue! }));
      if (paramChanged) {
        setSearchQuery("");
      }
    }
  }, [searchParams, dynamicCategories]);

  // Handle main category change
  const handleMainCategoryChange = (cat: MainCategoryType) => {
    userSelectedManuallyRef.current = true;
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
      if (!matchesSelectedCategory(cake, selectedMainCategory)) {
        return false;
      }

      // Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = cake.name.toLowerCase().includes(q);
        const matchesDesc = cake.desc.toLowerCase().includes(q);
        const matchesFlavor = (cake.flavor || "").toLowerCase().includes(q);
        const matchesMain = cake.mainCategory.toLowerCase().includes(q);
        const matchesRawCat = (cake.rawCategoryName || "").toLowerCase().includes(q);
        if (!matchesName && !matchesDesc && !matchesFlavor && !matchesMain && !matchesRawCat) {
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
    userSelectedManuallyRef.current = true;
    setSelectedMainCategory("All");
    setFulfillmentFilter("ALL");
    setSearchQuery("");
    setFilterState({
      mainCategory: "All",
      maxPrice: 1000000,
    });
  };

  return (
    <div className="w-full bg-[#FFF8F4] min-h-screen py-10 px-4 sm:px-6 lg:pl-[88px] lg:pr-8 2xl:px-12">
      <FloatingCategoryRail
        categories={dynamicCategories}
        selectedCategory={selectedMainCategory}
        onSelectCategory={(val) => {
          handleMainCategoryChange(val);
          resultsBarRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }}
        categoryBarRef={categoryBarRef}
      />

      <div className="max-w-[1360px] mx-auto bg-white rounded-3xl shadow-[0_4px_24px_rgba(76,8,22,0.06)] p-6 sm:p-10 lg:p-14 border-[1.5px] border-[#7A3E2D]/20">
        {/* 1. Top Section Header */}
        <section className="flex flex-col items-center text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#F3EDE9] text-[#71594D] text-xs font-bold tracking-wider uppercase mb-3 border border-[#7A3E2D]/20 shadow-sm">
            <Icon name="local_florist" className="text-[16px] text-[#C9A45C]" />
            <span>{t.menu.badgeFreshDaily}</span>
          </div>
          <h1 className="font-headline text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#4C0816] tracking-tight">
            {t.menu.pageTitle}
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
                className="absolute left-4 top-1/2 -translate-y-1/2 text-[#71594D] pointer-events-none text-[20px]"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.menu.searchPlaceholder}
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
                <span>{t.menu.filterButton}</span>
                {activeFiltersCount > 0 && (
                  <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-[#4C0816] text-white text-[11px] font-bold ml-1">
                    {activeFiltersCount} {t.menu.activeFiltersSuffix}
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
                  <option value="bestsellers">{t.menu.sortBestSellers}</option>
                  <option value="price-asc">{t.menu.sortPriceAsc}</option>
                  <option value="price-desc">{t.menu.sortPriceDesc}</option>
                  <option value="newest">{t.menu.sortNewest}</option>
                </select>
                <Icon
                  name="expand_more"
                  className="absolute right-3.5 top-3.5 text-[#71594D] pointer-events-none text-[20px]"
                />
              </div>
            </div>
          </div>

          {/* Primary Main Category Pills (Synced Live with Sales/Admin DB Categories) */}
          <div
            ref={categoryBarRef}
            className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none"
          >
            {dynamicCategories.map((cat) => {
              const isSelected =
                selectedMainCategory.toLowerCase() === cat.value.toLowerCase();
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
                  <span>{formatCategoryLabel(cat.label)}</span>
                  {typeof cat.count === "number" && (
                    <span
                      className={`px-1.5 py-0.2 text-[10px] rounded-full font-bold tabular-nums ${
                        isSelected
                          ? "bg-white/20 text-white"
                          : "bg-white/80 text-[#71594D]"
                      }`}
                    >
                      {cat.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Fulfillment Track Quick Filter: All vs Pre-order vs In-Stock Vitrine */}
          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#7A3E2D]/15">
            <span className="text-xs font-bold uppercase tracking-wider text-[#71594D] mr-1 flex items-center gap-1">
              <Icon name="storefront" className="text-[16px] text-[#C9A45C]" />
              <span>{t.menu.availabilityLabel}</span>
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
              <span>{t.menu.allTypes}</span>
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
              <span>{t.menu.preOrderLabel}</span>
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
              <span>{t.menu.readyToEatLabel}</span>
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
        <section
          ref={resultsBarRef}
          className="scroll-mt-24 flex flex-wrap items-center justify-between gap-3 mb-8 px-1 pb-4 border-b border-[#7A3E2D]/15"
        >
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#71594D] font-bold uppercase tracking-wider">
              {t.menu.appliedFiltersLabel}
            </span>

            {/* Selected Main Category Chip */}
            {selectedMainCategory !== "All" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fddccc] text-[#785f53] border border-[#7A3E2D]/20 font-medium">
                {t.menu.categoryChipPrefix} {formatCategoryLabel(selectedMainCategory)}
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
                  ? t.menu.readyToEatLabel
                  : t.menu.preOrderLabel}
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
                {t.menu.maxPricePrefix} {filterState.maxPrice.toLocaleString("vi-VN")} VND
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
                {t.menu.clearActiveBtn}
              </button>
            )}
          </div>

          <span className="text-xs sm:text-sm font-medium text-[#71594D]">
            {locale === "vi"
              ? `Hiển thị ${filteredCakes.length} ${t.menu.showingCountPlural}`
              : `Showing ${filteredCakes.length} ${filteredCakes.length === 1 ? t.menu.showingCountSingular : t.menu.showingCountPlural}`}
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
                className="client-card-stagger flex w-full"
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
                {t.menu.emptyTitle}
              </h3>
              <p className="text-sm text-[#544243]">
                {t.menu.emptyDesc}
              </p>
            </div>
            <button
              type="button"
              onClick={clearAllFilters}
              className="px-6 py-2.5 rounded-full bg-[#4C0816] text-white font-bold text-xs hover:bg-[#280006] transition-colors shadow-sm cursor-pointer"
            >
              {t.menu.resetFiltersBtn}
            </button>
          </div>
        )}

        {/* 4.5. Hybrid CLIP + Catalog Recommendation Strip (Top 5) */}
        <CakeRecommendation
          selectedCake={selectedRecCake}
          recommendations={recommendations}
          loading={recLoading}
          error={recError}
          activeReason={activeReason}
          onSelectCake={(cake) => selectCake(cake.id)}
          onOrderCake={(cake) => setSelectedCakeForOrder(cake)}
          title={
            isSearchActive
              ? `${t.menu.recommendedForQueryPrefix} "${trimmedSearch}"`
              : selectedRecCake
                ? t.menu.youMayAlsoLike
                : t.menu.recommendedForYou
          }
          subtitle={
            isSearchActive
              ? `${t.menu.topMatchesPrefix} "${trimmedSearch}"`
              : selectedRecCake
                ? `${t.menu.inspiredByPrefix} "${selectedRecCake.name}"`
                : t.menu.popularPicksSubtitle
          }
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
          userSelectedManuallyRef.current = true;
          setSelectedMainCategory(newState.mainCategory);
          setFilterState(newState);
        }}
        onClearAll={clearAllFilters}
        categories={dynamicCategories}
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
