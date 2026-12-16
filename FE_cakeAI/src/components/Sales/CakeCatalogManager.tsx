"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { getStaffAuthHeaders } from "@/stores/staffAuthStore";
import { broadcastLiveSync, subscribeLiveSync } from "@/lib/liveSync";

export interface CakeCategoryItem {
  id: string;
  name: string;
  icon: string;
  category_id?: string;
}

export const INITIAL_CATEGORIES: CakeCategoryItem[] = [
  { id: "BIRTHDAY", name: "Birthday Cakes", icon: "cake" },
  { id: "WEDDING", name: "Wedding Cakes", icon: "celebration" },
  { id: "ANNIVERSARY", name: "Anniversary Cakes", icon: "favorite" },
  { id: "CHOCOLATE", name: "Chocolate Bakes", icon: "bakery_dining" },
  { id: "FRUIT", name: "Fresh Fruit & Chiffon", icon: "local_florist" },
];

export const ICON_OPTIONS = [
  { name: "cake", label: "Cake" },
  { name: "celebration", label: "Party" },
  { name: "favorite", label: "Heart" },
  { name: "bakery_dining", label: "Bakery" },
  { name: "local_florist", label: "Floral" },
  { name: "star", label: "Star" },
  { name: "child_care", label: "Kids" },
  { name: "icecream", label: "Ice Cream" },
  { name: "cookie", label: "Cookie" },
  { name: "card_giftcard", label: "Gift" },
  { name: "diamond", label: "Luxury" },
  { name: "local_cafe", label: "Cafe/Tea" },
  { name: "restaurant", label: "Dessert" },
  { name: "palette", label: "Artisan" },
  { name: "spa", label: "Zen" },
];

export const SAMPLE_CAKE_PHOTOS = [
  {
    name: "Classic Strawberry",
    url: "https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=600",
  },
  {
    name: "Belgian Chocolate",
    url: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600",
  },
  {
    name: "Vintage Pastel Rose",
    url: "https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?w=600",
  },
  {
    name: "Royal 2-Tier Crown",
    url: "https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?w=600",
  },
  {
    name: "Fresh Mango Jasmine",
    url: "https://images.unsplash.com/photo-1535141192574-5d4897c13136?w=600",
  },
];

export interface CatalogCake {
  id: string;
  name: string;
  description?: string;
  flavor: string;
  sku: string;
  category: string;
  categoryLabel: string;
  basePrice: number;
  priceNote: string;
  isPublished: boolean;
  imgUrl: string;
  dailyStock?: number;
  daily_stock?: number;
  fulfillmentType?: "READY_TO_EAT" | "PRE_ORDER";
  fulfillment_type?: "READY_TO_EAT" | "PRE_ORDER";
  prepTimeMinutes?: number;
  prep_time_minutes?: number;
}

export const CakeCatalogManager: React.FC<{ portalRole?: "SALES" | "ADMIN" }> = ({
  portalRole = "SALES",
}) => {
  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";

  const [catalog, setCatalog] = useState<CatalogCake[]>([]);
  const [categories, setCategories] = useState<CakeCategoryItem[]>(INITIAL_CATEGORIES);
  const [activeCategory, setActiveCategory] = useState<string>("ALL");
  const [activeTrack, setActiveTrack] = useState<"ALL" | "READY_TO_EAT" | "PRE_ORDER">("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 8;

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCake, setEditingCake] = useState<CatalogCake | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryIcon, setNewCategoryIcon] = useState("cake");

  const [formName, setFormName] = useState("");
  const [formCategory, setFormCategory] = useState("BIRTHDAY");
  const [formBasePrice, setFormBasePrice] = useState<number>(120000);
  const [formFlavor, setFormFlavor] = useState("Madagascar Vanilla Chiffon");
  const [formImgUrl, setFormImgUrl] = useState(SAMPLE_CAKE_PHOTOS[0].url);
  const [publishWeb, setPublishWeb] = useState(true);
  const [formFulfillmentType, setFormFulfillmentType] = useState<"READY_TO_EAT" | "PRE_ORDER">("PRE_ORDER");
  const [formDailyStock, setFormDailyStock] = useState<number>(0);
  const [formPrepTime, setFormPrepTime] = useState<number>(30);
  const [formDescription, setFormDescription] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [stockDrafts, setStockDrafts] = useState<Record<string, string>>({});
  const [activeSizeSteps, setActiveSizeSteps] = useState<
    Array<{ diameterCm: number; label: string; extraPrice: number }>
  >([]);

  const loadCatalog = useCallback(async () => {
    try {
      const authHeaders = getStaffAuthHeaders();
      const [cakesRes, catsRes, pricingRes] = await Promise.all([
        fetch(`${apiBase}/sales/catalog/cakes`, { cache: "no-store", headers: authHeaders }),
        fetch(`${apiBase}/sales/catalog/categories`, { cache: "no-store", headers: authHeaders }),
        fetch(`${apiBase}/client/pricing-config`, { cache: "no-store" }).catch(() => null),
      ]);
      const [cakesJson, catsJson] = await Promise.all([cakesRes.json(), catsRes.json()]);
      if (cakesJson.status === 1 && Array.isArray(cakesJson.data)) {
        setCatalog(cakesJson.data);
      }
      if (catsJson.status === 1 && Array.isArray(catsJson.data) && catsJson.data.length > 0) {
        setCategories(catsJson.data);
      }
      if (pricingRes && pricingRes.ok) {
        const pJson = await pricingRes.json().catch(() => null);
        const rawSizes = Array.isArray(pJson?.data?.sizes) ? pJson.data.sizes : [];
        const active = rawSizes
          .filter((s: any) => s && s.active !== false && Number(s.diameterCm) > 0)
          .sort((a: any, b: any) => Number(a.diameterCm) - Number(b.diameterCm));
        if (active.length > 0) {
          const minBase = Math.min(...active.map((s: any) => Number(s.basePrice || 0)));
          setActiveSizeSteps(
            active.map((s: any) => ({
              diameterCm: Number(s.diameterCm),
              label: String(s.label || `${s.diameterCm}cm`),
              extraPrice: Math.max(0, Number(s.basePrice || 0) - minBase),
            }))
          );
        }
      }
    } catch {
      setStatusBanner("Could not sync catalog from backend.");
    }
  }, [apiBase]);

  useEffect(() => {
    loadCatalog();
    const unsub = subscribeLiveSync(["pricing", "catalog"], () => loadCatalog(), 0);
    const onRefresh = () => loadCatalog();
    window.addEventListener("admin-refresh", onRefresh);
    return () => {
      unsub();
      window.removeEventListener("admin-refresh", onRefresh);
    };
  }, [loadCatalog]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeCategory, activeTrack, searchQuery]);

  const isReadyToEatCake = (item: CatalogCake) =>
    (item.fulfillmentType || item.fulfillment_type) === "READY_TO_EAT";

  const readyToEatCount = useMemo(
    () => catalog.filter(isReadyToEatCake).length,
    [catalog]
  );
  const preOrderCount = catalog.length - readyToEatCount;

  const filteredCakes = useMemo(() => {
    const filtered = catalog.filter((item) => {
      if (activeCategory !== "ALL" && item.category !== activeCategory) {
        return false;
      }
      if (activeTrack === "READY_TO_EAT" && !isReadyToEatCake(item)) {
        return false;
      }
      if (activeTrack === "PRE_ORDER" && isReadyToEatCake(item)) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.flavor.toLowerCase().includes(q) ||
          item.sku.toLowerCase().includes(q) ||
          Boolean(item.description && item.description.toLowerCase().includes(q))
        );
      }
      return true;
    });

    // Keep Showcase (Instant) cakes grouped cleanly together first, then Bespoke Pre-order cakes
    return [...filtered].sort((a, b) => {
      const aRte = isReadyToEatCake(a) ? 0 : 1;
      const bRte = isReadyToEatCake(b) ? 0 : 1;
      if (aRte !== bRte) return aRte - bRte;
      return a.name.localeCompare(b.name);
    });
  }, [catalog, activeCategory, activeTrack, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredCakes.length / pageSize));
  const paginatedCakes = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredCakes.slice(start, start + pageSize);
  }, [filteredCakes, currentPage, pageSize]);

  const handleOpenAdd = () => {
    setEditingCake(null);
    setFormName("");
    setFormCategory(categories[0]?.id || "BIRTHDAY");
    setFormBasePrice(120000);
    setFormFlavor("Madagascar Vanilla Chiffon");
    setFormImgUrl(SAMPLE_CAKE_PHOTOS[0].url);
    setPublishWeb(true);
    setFormFulfillmentType("PRE_ORDER");
    setFormDailyStock(0);
    setFormPrepTime(30);
    setFormDescription("Artisanal atelier recipe baked fresh daily with premium ingredients.");
    setIsFormOpen(true);
  };

  const handleOpenEdit = (cake: CatalogCake) => {
    setEditingCake(cake);
    setFormName(cake.name);
    setFormCategory(cake.category);
    setFormBasePrice(cake.basePrice);
    setFormFlavor(cake.flavor);
    setFormImgUrl(cake.imgUrl);
    setPublishWeb(cake.isPublished);
    setFormFulfillmentType((cake.fulfillmentType || cake.fulfillment_type || "PRE_ORDER") as "READY_TO_EAT" | "PRE_ORDER");
    setFormDailyStock(cake.dailyStock ?? cake.daily_stock ?? 0);
    setFormPrepTime(cake.prepTimeMinutes ?? cake.prep_time_minutes ?? 30);
    setFormDescription(cake.description || "Artisanal atelier recipe baked fresh daily with premium ingredients.");
    setIsFormOpen(true);
  };

  const handleSetExactStock = async (
    cake: CatalogCake,
    targetQty: number,
    reason = "Stock adjustment"
  ) => {
    const newStock = Math.max(0, Math.min(200, Math.round(Number(targetQty) || 0)));
    setStockDrafts((prev) => {
      const next = { ...prev };
      delete next[cake.id];
      return next;
    });
    setCatalog((prev) =>
      prev.map((c) =>
        c.id === cake.id ? { ...c, dailyStock: newStock, daily_stock: newStock } : c
      )
    );
    try {
      const res = await fetch(`${apiBase}/sales/catalog/cakes/${encodeURIComponent(cake.id)}/stock`, {
        method: "PATCH",
        headers: getStaffAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ daily_stock: newStock, reason }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.status === 1) {
        setStatusBanner(`Showcase stock for "${cake.name}" updated to ${newStock} pcs.`);
        broadcastLiveSync("catalog");
      } else {
        setStatusBanner(json?.detail || json?.message || "Failed to update showcase stock.");
        await loadCatalog();
      }
    } catch {
      await loadCatalog();
    }
  };

  const handleQuickRestock = async (cake: CatalogCake, addQty: number) => {
    const currentStock = cake.dailyStock ?? cake.daily_stock ?? 0;
    const label = addQty >= 0 ? `Quick restock +${addQty}` : `Quick adjust ${addQty}`;
    await handleSetExactStock(cake, currentStock + addQty, label);
  };

  const handleTogglePublish = async (id: string) => {
    setCatalog((prev) =>
      prev.map((c) => (c.id === id ? { ...c, isPublished: !c.isPublished } : c))
    );
    try {
      await fetch(`${apiBase}/sales/catalog/cakes/${encodeURIComponent(id)}/toggle`, {
        method: "PATCH",
        headers: getStaffAuthHeaders(),
      });
      setStatusBanner("Updated cake publication status on Storefront.");
      broadcastLiveSync("catalog");
    } catch {}
  };

  const handleDeleteCake = async (cake: CatalogCake) => {
    try {
      const res = await fetch(
        `${apiBase}/sales/catalog/cakes/${encodeURIComponent(cake.id)}`,
        { method: "DELETE", headers: getStaffAuthHeaders() }
      );
      if (res.ok) {
        setCatalog((prev) => prev.filter((c) => c.id !== cake.id));
        setStatusBanner(`Deleted cake model "${cake.name}" from catalog.`);
        broadcastLiveSync("catalog");
      }
    } catch {}
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setStatusBanner("Please upload an image smaller than 10MB.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        setFormImgUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);

    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`${apiBase}/sales/catalog/upload-image`, {
        method: "POST",
        headers: getStaffAuthHeaders(),
        body: formData,
      });
      const json = await res.json();
      if (json.status === 1 && json.data?.url) {
        setFormImgUrl(json.data.url);
      }
    } catch {
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveCake = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      return;
    }
    setIsSubmitting(true);
    const matchedCat = categories.find((c) => c.id === formCategory) || categories[0];
    const finalImgUrl = formImgUrl.trim() || SAMPLE_CAKE_PHOTOS[0].url;

    const payload = {
      name: formName.trim(),
      description: formDescription.trim(),
      category_id: matchedCat?.category_id,
      category_name: matchedCat?.name || "Birthday Cakes",
      base_price: Number(formBasePrice),
      flavor: formFlavor.trim(),
      image_url: finalImgUrl,
      is_published: publishWeb,
      fulfillment_type: formFulfillmentType,
      daily_stock: formFulfillmentType === "READY_TO_EAT" ? Number(formDailyStock) : 0,
      prep_time_minutes: Number(formPrepTime),
    };

    try {
      if (editingCake) {
        const res = await fetch(
          `${apiBase}/sales/catalog/cakes/${encodeURIComponent(editingCake.id)}`,
          {
            method: "PUT",
            headers: getStaffAuthHeaders({ "Content-Type": "application/json" }),
            body: JSON.stringify(payload),
          }
        );
        const json = await res.json();
        if (json.status === 1) {
          setStatusBanner(`Updated cake model "${formName.trim()}".`);
          broadcastLiveSync("catalog");
        }
      } else {
        const res = await fetch(`${apiBase}/sales/catalog/cakes`, {
          method: "POST",
          headers: getStaffAuthHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (json.status === 1) {
          setStatusBanner(`Created new cake model "${formName.trim()}".`);
          broadcastLiveSync("catalog");
        }
      }
    } catch {
    } finally {
      setIsSubmitting(false);
      setIsFormOpen(false);
      setEditingCake(null);
      await loadCatalog();
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) {
      return;
    }
    try {
      const res = await fetch(`${apiBase}/sales/catalog/categories`, {
        method: "POST",
        headers: getStaffAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          name: newCategoryName.trim(),
          icon: newCategoryIcon,
        }),
      });
      const json = await res.json();
      if (json.status === 1 && json.data) {
        setCategories((prev) => [...prev, json.data]);
        setActiveCategory(json.data.id);
        setStatusBanner(`Created category "${newCategoryName.trim()}".`);
        broadcastLiveSync("catalog");
      }
    } catch {
    } finally {
      setNewCategoryName("");
      setNewCategoryIcon("cake");
      setIsCategoryModalOpen(false);
      await loadCatalog();
    }
  };

  const handleDeleteCategory = async (cat: CakeCategoryItem) => {
    const targetId = cat.category_id || cat.id;
    try {
      const res = await fetch(
        `${apiBase}/sales/catalog/categories/${encodeURIComponent(targetId)}`,
        { method: "DELETE", headers: getStaffAuthHeaders() }
      );
      if (res.ok) {
        setStatusBanner(`Removed category "${cat.name}".`);
        if (activeCategory === cat.id) setActiveCategory("ALL");
        broadcastLiveSync("catalog");
        await loadCatalog();
      }
    } catch {}
  };

  return (
    <div className="flex flex-col w-full max-w-6xl mx-auto gap-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-white px-4 py-3 rounded-xl shadow-xs border border-[#7A3E2D]/20">
        <div>
          <h1 className="font-headline text-lg sm:text-xl font-bold text-[#4C0816] tracking-tight">
            Cake Menu &amp; Category CRUD ({portalRole === "ADMIN" ? "Admin" : "Sales"})
          </h1>

        </div>

        <div className="flex items-center gap-2 self-start sm:self-center flex-wrap">
          <button
            onClick={() => setIsCategoryModalOpen(true)}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-white text-[#4C0816] font-bold text-xs border border-[#7A3E2D]/35 hover:bg-[#FFF8F4] shadow-xs transition-all cursor-pointer"
            type="button"
          >
            <span className="material-symbols-outlined text-[16px] text-[#C9A45C]">create_new_folder</span>
            <span>Categories ({categories.length})</span>
          </button>

          <button
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-[#4C0816] text-[#FFF8F4] font-bold text-xs shadow-xs hover:bg-[#280006] transition-all cursor-pointer"
            type="button"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
            <span>Add New Cake</span>
          </button>
        </div>
      </div>

      {statusBanner && (
        <div className="px-3.5 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px] text-emerald-700">check_circle</span>
            <span>{statusBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="text-emerald-700 hover:text-emerald-950 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="p-3 rounded-xl bg-white shadow-xs flex flex-col justify-between border border-[#7A3E2D]/20">
          <span className="text-[10px] uppercase tracking-wider text-[#71594D] font-bold">
            Total Catalog Cakes
          </span>
          <div className="mt-1 flex items-baseline justify-between">
            <div className="text-base font-bold text-[#4C0816]">{catalog.length} Models</div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#D8F3DC] text-[#2D6A4F]">
              {catalog.filter((c) => c.isPublished).length} Published
            </span>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-white shadow-xs flex flex-col justify-between border border-[#7A3E2D]/20">
          <span className="text-[10px] uppercase tracking-wider text-[#71594D] font-bold">
            Showcase In-Stock
          </span>
          <div className="mt-1 flex items-baseline justify-between">
            <div className="text-base font-bold text-[#E65100]">
              {catalog
                .filter((c) => (c.fulfillmentType || c.fulfillment_type) === "READY_TO_EAT")
                .reduce((acc, c) => acc + (c.dailyStock ?? c.daily_stock ?? 0), 0)}{" "}
              Units
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FFF3E0] text-[#E65100]">
              {catalog.filter((c) => (c.fulfillmentType || c.fulfillment_type) === "READY_TO_EAT").length} Ready-to-Eat
            </span>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-white shadow-xs flex flex-col justify-between border border-[#7A3E2D]/20">
          <span className="text-[10px] uppercase tracking-wider text-[#71594D] font-bold">
            Lowest Base Price
          </span>
          <div className="mt-1 flex items-baseline justify-between">
            <div className="text-base font-bold text-[#4C0816] font-mono">
              {(catalog.length > 0 ? Math.min(...catalog.map((c) => c.basePrice)) : 0).toLocaleString("vi-VN")} VND
            </div>
            <span className="text-[10px] text-[#71594D] font-semibold">
              {activeSizeSteps[0] ? `${activeSizeSteps[0].diameterCm}cm Base` : "Base Tier"}
            </span>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-white shadow-xs flex flex-col justify-between border border-[#7A3E2D]/20">
          <span className="text-[10px] uppercase tracking-wider text-[#71594D] font-bold">
            Hidden / Draft Models
          </span>
          <div className="mt-1 flex items-baseline justify-between">
            <div className="text-base font-bold text-[#71594D]">
              {catalog.filter((c) => !c.isPublished).length} Hidden
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F3EDE9] text-[#4C0816]">
              Instant Toggle
            </span>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl p-2.5 shadow-xs flex flex-col gap-2.5 border border-[#7A3E2D]/20">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5">
          <div className="relative w-full lg:w-64 shrink-0">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#71594D] text-[17px] pointer-events-none">
              search
            </span>
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-3 py-1.5 rounded-lg bg-[#FFF8F4] text-xs text-[#280006] placeholder:text-[#71594D]/60 focus:outline-none focus:border-[#4C0816] border border-[#7A3E2D]/25"
              placeholder="Search cake model, flavor or SKU..."
              type="text"
            />
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#71594D] mr-1">
              Fulfillment Track:
            </span>
            <button
              type="button"
              onClick={() => setActiveTrack("ALL")}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                activeTrack === "ALL"
                  ? "bg-[#4C0816] text-white shadow-xs"
                  : "bg-[#FFF8F4] text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#F3EDE9]"
              }`}
            >
              All Tracks ({catalog.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTrack("READY_TO_EAT")}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                activeTrack === "READY_TO_EAT"
                  ? "bg-amber-600 text-white shadow-xs"
                  : "bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100"
              }`}
            >
              Showcase (Instant) ({readyToEatCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveTrack("PRE_ORDER")}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                activeTrack === "PRE_ORDER"
                  ? "bg-purple-700 text-white shadow-xs"
                  : "bg-purple-50 text-purple-800 border border-purple-200 hover:bg-purple-100"
              }`}
            >
              Bespoke Pre-order ({preOrderCount})
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto py-0.5 pt-2 border-t border-[#7A3E2D]/15">
          <button
            onClick={() => setActiveCategory("ALL")}
            className={`inline-flex items-center gap-1 whitespace-nowrap px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeCategory === "ALL"
                ? "bg-[#4C0816] text-[#FFF8F4]"
                : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#FFF8F4]"
            }`}
            type="button"
          >
            <span className="material-symbols-outlined text-[14px]">grid_view</span>
            <span>All ({catalog.length})</span>
          </button>

          {categories.map((cat) => {
            const count = catalog.filter(
              (c) => c.category === cat.id || c.categoryLabel?.toLowerCase() === cat.name?.toLowerCase()
            ).length;
            const isSelected = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`inline-flex items-center gap-1 whitespace-nowrap px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? "bg-[#4C0816] text-[#FFF8F4] font-bold"
                    : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#FFF8F4]"
                }`}
                type="button"
              >
                <span className="material-symbols-outlined text-[14px]">
                  {cat.icon || "bakery_dining"}
                </span>
                <span>
                  {cat.name} ({count})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="w-full rounded-xl bg-white shadow-xs border border-[#7A3E2D]/20 overflow-hidden">
        <div className="w-full overflow-x-auto min-w-0">
          <table className="table-fixed w-full min-w-[880px] border-collapse text-left">
            <colgroup>
              <col style={{ width: "6%" }} />
              <col style={{ width: "24%" }} />
              <col style={{ width: "17%" }} />
              <col style={{ width: "23%" }} />
              <col style={{ width: "13%" }} />
              <col style={{ width: "17%" }} />
            </colgroup>
            <thead>
              <tr className="bg-[#F9F2EE] text-[10px] font-bold text-[#71594D] uppercase tracking-wider h-9 border-b border-[#7A3E2D]/15">
                <th className="px-3 py-2">Photo</th>
                <th className="px-3 py-2">Cake Model &amp; Flavor</th>
                <th className="px-3 py-2">Category &amp; Track</th>
                <th className="px-3 py-2">Showcase Stock / Oven</th>
                <th className="px-3 py-2">Base Price</th>
                <th className="px-3 py-2 text-right pr-4">Status &amp; Actions</th>
              </tr>
            </thead>
            <tbody className="text-xs text-[#280006] divide-y divide-[#7A3E2D]/10">
              {paginatedCakes.map((cake) => {
                const catItem = categories.find(
                  (c) => c.id === cake.category || c.name === cake.categoryLabel
                );
                const isReadyToEat = (cake.fulfillmentType || cake.fulfillment_type) === "READY_TO_EAT";
                const currentStock = cake.dailyStock ?? cake.daily_stock ?? 0;
                return (
                  <tr
                    key={cake.id}
                    className="hover:bg-[#FFF8F4]/80 transition-colors h-11 border-b border-[#7A3E2D]/10"
                  >
                    <td className="px-3 py-1.5 align-middle">
                      <div className="w-8 h-8 rounded-lg overflow-hidden bg-[#F3EDE9] flex items-center justify-center border border-[#7A3E2D]/15">
                        <img
                          className="w-full h-full object-cover"
                          alt={cake.name}
                          src={cake.imgUrl}
                        />
                      </div>
                    </td>
                    <td className="px-3 py-1.5 align-middle">
                      <div className="min-w-0 leading-tight" title={cake.description || "Artisanal atelier recipe baked fresh daily with premium ingredients."}>
                        <div className="text-xs font-bold text-[#4C0816] truncate">{cake.name}</div>
                        <div className="text-[10px] text-[#71594D] truncate mt-0.5">
                          {cake.flavor} •{" "}
                          <span className="font-mono text-[#C9A45C] font-semibold">{cake.sku}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-1.5 align-middle whitespace-nowrap">
                      <div className="flex flex-col gap-0.5 items-start">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#F3EDE9] text-[#4C0816] border border-[#7A3E2D]/15">
                          <span className="material-symbols-outlined text-[13px] text-[#C9A45C]">
                            {catItem?.icon || "cake"}
                          </span>
                          <span className="truncate max-w-[110px]">{cake.categoryLabel}</span>
                        </span>
                        {isReadyToEat ? (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-50 text-amber-800 border border-amber-300">
                            Showcase (Instant)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[9px] font-bold bg-purple-50 text-purple-800 border border-purple-200">
                            Bespoke Pre-order
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2 align-middle whitespace-nowrap">
                      {isReadyToEat ? (
                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                                currentStock >= 4
                                  ? "bg-[#E9F5EE] text-[#2D6A4F] border-[#B7E4C7]"
                                  : currentStock >= 1
                                  ? "bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]"
                                  : "bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]"
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  currentStock >= 4
                                    ? "bg-[#2D6A4F]"
                                    : currentStock >= 1
                                    ? "bg-[#D97706]"
                                    : "bg-[#DC2626]"
                                }`}
                              />
                              <span>
                                {currentStock >= 4
                                  ? "In Stock"
                                  : currentStock >= 1
                                  ? "Low Stock"
                                  : "Out of Stock"}
                              </span>
                            </span>
                            <span className="text-[11px] font-semibold tabular-nums text-[#280006]">
                              {currentStock} pcs
                            </span>
                            <span className="text-[9px] text-[#8C7367]">· 0 oven slots</span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <div className="inline-flex items-center rounded-lg bg-[#FDFBF9] border border-[#E5D5CC] overflow-hidden shadow-2xs">
                              <button
                                type="button"
                                disabled={currentStock <= 0}
                                onClick={() => handleQuickRestock(cake, -1)}
                                className="w-6 h-6 flex items-center justify-center text-[#4C0816] hover:bg-[#F3EDE9] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                                title="Decrease showcase stock by 1"
                              >
                                <span className="material-symbols-outlined text-[13px]">remove</span>
                              </button>
                              <input
                                type="number"
                                min={0}
                                max={200}
                                aria-label={`Showcase stock for ${cake.name}`}
                                value={stockDrafts[cake.id] ?? String(currentStock)}
                                onChange={(e) =>
                                  setStockDrafts((prev) => ({
                                    ...prev,
                                    [cake.id]: e.target.value,
                                  }))
                                }
                                onBlur={(e) => {
                                  const raw = e.target.value.trim();
                                  if (raw === "") {
                                    setStockDrafts((prev) => {
                                      const next = { ...prev };
                                      delete next[cake.id];
                                      return next;
                                    });
                                    return;
                                  }
                                  const parsed = parseInt(raw, 10);
                                  if (!Number.isNaN(parsed) && parsed !== currentStock) {
                                    void handleSetExactStock(cake, parsed, "Manual stock update");
                                  } else {
                                    setStockDrafts((prev) => {
                                      const next = { ...prev };
                                      delete next[cake.id];
                                      return next;
                                    });
                                  }
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    (e.currentTarget as HTMLInputElement).blur();
                                  }
                                }}
                                className="w-9 h-6 text-center text-[11px] font-semibold tabular-nums text-[#280006] bg-transparent border-x border-[#E5D5CC] focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                              />
                              <button
                                type="button"
                                onClick={() => handleQuickRestock(cake, 1)}
                                className="w-6 h-6 flex items-center justify-center text-[#4C0816] hover:bg-[#F3EDE9] cursor-pointer transition-colors"
                                title="Increase showcase stock by 1"
                              >
                                <span className="material-symbols-outlined text-[13px]">add</span>
                              </button>
                            </div>

                            <button
                              onClick={() => handleQuickRestock(cake, 5)}
                              className="h-6 px-2 rounded-md bg-[#F7EFEA] hover:bg-[#EDE0D8] border border-[#7A3E2D]/20 text-[#4C0816] text-[10px] font-semibold tabular-nums cursor-pointer transition-colors"
                              title="Quick Restock +5 units to daily showcase"
                              type="button"
                            >
                              +5
                            </button>
                            <button
                              onClick={() => handleQuickRestock(cake, 10)}
                              className="h-6 px-2 rounded-md bg-[#F7EFEA] hover:bg-[#EDE0D8] border border-[#7A3E2D]/20 text-[#4C0816] text-[10px] font-semibold tabular-nums cursor-pointer transition-colors"
                              title="Quick Restock +10 units to daily showcase"
                              type="button"
                            >
                              +10
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-1 items-start">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#F7EFEA] text-[#4C0816] border border-[#7A3E2D]/20">
                            <span className="material-symbols-outlined text-[12px] text-[#7A3E2D]">oven_gen</span>
                            <span>Made to order</span>
                          </span>
                          <span className="text-[10px] text-[#8C7367] pl-0.5">1 oven slot / order</span>
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-1.5 align-middle whitespace-nowrap">
                      <div className="text-xs text-[#4C0816] font-bold font-mono">
                        {cake.basePrice.toLocaleString("vi-VN")} VND
                      </div>
                      <div className="text-[9px] text-[#71594D]">{cake.priceNote}</div>
                    </td>
                    <td className="px-3 py-1.5 align-middle text-right whitespace-nowrap pr-4">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => handleTogglePublish(cake.id)}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                            cake.isPublished
                              ? "bg-emerald-50 text-emerald-800 border border-emerald-300"
                              : "bg-[#F3EDE9] text-[#71594D] border border-[#7A3E2D]/20"
                          }`}
                          title={cake.isPublished ? "Hide from Storefront" : "Publish to Storefront"}
                          type="button"
                        >
                          {cake.isPublished ? "Live" : "Draft"}
                        </button>
                        <button
                          onClick={() => handleOpenEdit(cake)}
                          className="px-2 py-1 rounded bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] text-[10px] font-bold cursor-pointer"
                          title="Edit Cake Model"
                          type="button"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteCake(cake)}
                          className="px-2 py-1 rounded bg-red-50 hover:bg-red-100 text-red-700 text-[10px] font-bold cursor-pointer"
                          title="Delete Cake Model"
                          type="button"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {paginatedCakes.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-[#71594D]">
                    No catalog cake models found matching current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between px-4 py-2 bg-[#F9F2EE] border-t border-[#7A3E2D]/15 text-xs text-[#71594D] font-mono">
          <span className="font-bold text-[#1D1B19]">
            {filteredCakes.length === 0 ? 0 : (currentPage - 1) * pageSize + 1} -{" "}
            {Math.min(currentPage * pageSize, filteredCakes.length)} / {filteredCakes.length}
          </span>
          <div className="flex items-center gap-1.5 font-body">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className={`h-7 px-2.5 rounded-md bg-white border border-[#7A3E2D]/25 text-xs flex items-center gap-1 ${
                currentPage <= 1
                  ? "opacity-50 cursor-not-allowed"
                  : "hover:bg-[#FFF8F4] cursor-pointer text-[#1D1B19]"
              }`}
              type="button"
            >
              <span className="material-symbols-outlined text-[14px]">chevron_left</span>
              <span>Prev</span>
            </button>
            <span className="h-7 px-2.5 rounded-md bg-[#4C0816] text-white font-bold text-xs flex items-center justify-center">
              {currentPage} / {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className={`h-7 px-2.5 rounded-md bg-white border border-[#7A3E2D]/25 text-xs flex items-center gap-1 ${
                currentPage >= totalPages
                  ? "opacity-50 cursor-not-allowed"
                  : "hover:bg-[#FFF8F4] cursor-pointer text-[#1D1B19]"
              }`}
              type="button"
            >
              <span>Next</span>
              <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            </button>
          </div>
        </div>
      </div>

      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => setIsFormOpen(false)}
        >
          <div
            className="relative bg-white rounded-xl border border-[#7A3E2D]/30 shadow-2xl p-5 max-w-xl w-full max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#7A3E2D]/15 shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#4C0816] text-white flex items-center justify-center">
                  <span className="material-symbols-outlined text-[16px]">cake</span>
                </div>
                <h3 className="font-headline text-base font-bold text-[#4C0816]">
                  {editingCake ? `Edit Cake Model: ${editingCake.name}` : "Create New Cake Model"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="w-7 h-7 rounded-full bg-[#F3EDE9] text-[#71594D] hover:text-[#4C0816] flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={handleSaveCake}
              className="flex-1 overflow-y-auto pr-1 flex flex-col gap-3 py-3"
            >
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-[#1D1B19]">
                  Cake Model Name <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Classic Strawberry Chiffon Cake"
                  className="w-full h-8.5 px-3 rounded-lg bg-[#FFF8F4] border border-[#7A3E2D]/25 text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-[#1D1B19]">Category</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full h-8.5 px-2.5 rounded-lg bg-[#FFF8F4] border border-[#7A3E2D]/25 text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816] cursor-pointer"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-[#1D1B19]">
                    {formFulfillmentType === "READY_TO_EAT"
                      ? "Showcase Unit Price (VND)"
                      : `Base Price (${activeSizeSteps[0] ? `${activeSizeSteps[0].diameterCm}cm` : "Base Size"})`}{" "}
                    <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="number"
                    step="5000"
                    min="10000"
                    max="5000000"
                    required
                    value={formBasePrice}
                    onChange={(e) => setFormBasePrice(Number(e.target.value))}
                    className="w-full h-8.5 px-3 rounded-lg bg-[#FFF8F4] border border-[#7A3E2D]/25 text-xs font-mono font-bold text-[#4C0816] focus:outline-none focus:border-[#4C0816]"
                  />
                </div>
              </div>

              {formFulfillmentType === "PRE_ORDER" && activeSizeSteps.length > 0 && (
                <div className="p-2.5 rounded-lg bg-[#F9F2EE] border border-[#7A3E2D]/15 text-[11px] text-[#4C0816] flex flex-wrap items-center gap-2">
                  <span className="font-bold">Storefront Size Pricing:</span>
                  {activeSizeSteps.map((s) => (
                    <span
                      key={s.diameterCm}
                      className="px-2 py-0.5 rounded bg-white border border-[#7A3E2D]/20 font-mono text-[10px]"
                    >
                      {s.diameterCm}cm: {(Number(formBasePrice || 0) + s.extraPrice).toLocaleString("vi-VN")}đ
                    </span>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-[#71594D] font-semibold">Quick Presets:</span>
                {[120000, 140000, 160000, 200000].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setFormBasePrice(p)}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors cursor-pointer ${
                      formBasePrice === p
                        ? "bg-[#4C0816] text-white border-[#4C0816]"
                        : "bg-[#FFF8F4] text-[#71594D] border-[#7A3E2D]/20 hover:bg-white"
                    }`}
                  >
                    {p / 1000}k
                  </button>
                ))}
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-[#1D1B19]">Flavor / Recipe Specs</label>
                <input
                  type="text"
                  value={formFlavor}
                  onChange={(e) => setFormFlavor(e.target.value)}
                  placeholder="e.g. Madagascar Vanilla Sponge • French Chantilly"
                  className="w-full h-8.5 px-3 rounded-lg bg-[#FFF8F4] border border-[#7A3E2D]/25 text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-[#1D1B19]">
                  Description / Story / Atelier Notes
                </label>
                <textarea
                  rows={3}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="e.g. Artisanal atelier recipe baked fresh daily with premium ingredients."
                  className="w-full p-2.5 rounded-lg bg-[#FFF8F4] border border-[#7A3E2D]/25 text-xs text-[#4C0816] focus:outline-none focus:border-[#4C0816]"
                />
              </div>

              {/* Dual-Track Fulfillment Configuration */}
              <div className="p-3 rounded-lg bg-[#FFF8F4] border border-[#7A3E2D]/20 flex flex-col gap-2.5">
                <label className="text-xs font-bold text-[#1D1B19]">
                  Fulfillment Track (Dual-Track Architecture) <span className="text-red-600">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label
                    className={`flex items-start gap-2 p-2.5 rounded-lg border cursor-pointer transition-all ${
                      formFulfillmentType === "PRE_ORDER"
                        ? "bg-purple-50/70 border-purple-400 text-purple-950 shadow-xs"
                        : "bg-white border-[#7A3E2D]/20 text-[#71594D] hover:bg-white/80"
                    }`}
                  >
                    <input
                      type="radio"
                      name="fulfillmentTypeRadio"
                      value="PRE_ORDER"
                      checked={formFulfillmentType === "PRE_ORDER"}
                      onChange={() => setFormFulfillmentType("PRE_ORDER")}
                      className="mt-0.5 accent-[#4C0816]"
                    />
                    <div className="flex flex-col text-xs leading-tight">
                      <span className="font-bold text-[#4C0816]">Bespoke Pre-Order</span>
                      <span className="text-[10px] text-[#71594D] mt-0.5">
                        Celebration &amp; party cakes. Occupies 1 workshop oven slot. Made to order.
                      </span>
                    </div>
                  </label>

                  <label
                    className={`flex items-start gap-2 p-2.5 rounded-lg border cursor-pointer transition-all ${
                      formFulfillmentType === "READY_TO_EAT"
                        ? "bg-amber-50/70 border-amber-400 text-amber-950 shadow-xs"
                        : "bg-white border-[#7A3E2D]/20 text-[#71594D] hover:bg-white/80"
                    }`}
                  >
                    <input
                      type="radio"
                      name="fulfillmentTypeRadio"
                      value="READY_TO_EAT"
                      checked={formFulfillmentType === "READY_TO_EAT"}
                      onChange={() => setFormFulfillmentType("READY_TO_EAT")}
                      className="mt-0.5 accent-[#4C0816]"
                    />
                    <div className="flex flex-col text-xs leading-tight">
                      <span className="font-bold text-[#E65100]">Ready-to-Eat Showcase</span>
                      <span className="text-[10px] text-[#71594D] mt-0.5">
                        Grab &amp; go in chill showcase. Deducts daily stock; zero oven slot used.
                      </span>
                    </div>
                  </label>
                </div>

                {formFulfillmentType === "READY_TO_EAT" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#7A3E2D]/15 mt-1">
                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] font-bold text-[#1D1B19]">
                        Daily In-Stock Quantity (Boutique Showcase)
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min="0"
                          max="200"
                          value={formDailyStock}
                          onChange={(e) => setFormDailyStock(Math.max(0, parseInt(e.target.value) || 0))}
                          className="w-24 h-8 px-2.5 rounded-lg bg-white border border-[#7A3E2D]/25 text-xs font-mono font-bold text-[#E65100] focus:outline-none focus:border-[#4C0816]"
                        />
                        <button
                          type="button"
                          onClick={() => setFormDailyStock((s) => s + 5)}
                          className="h-8 px-2 rounded bg-amber-100 hover:bg-amber-200 text-amber-900 text-[10px] font-bold cursor-pointer"
                        >
                          +5
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormDailyStock((s) => s + 10)}
                          className="h-8 px-2 rounded bg-amber-100 hover:bg-amber-200 text-amber-900 text-[10px] font-bold cursor-pointer"
                        >
                          +10
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] font-bold text-[#1D1B19]">
                        Prep / Packaging Time (Minutes)
                      </label>
                      <input
                        type="number"
                        min="5"
                        max="120"
                        value={formPrepTime}
                        onChange={(e) => setFormPrepTime(Math.max(5, parseInt(e.target.value) || 15))}
                        className="w-full h-8 px-2.5 rounded-lg bg-white border border-[#7A3E2D]/25 text-xs font-mono font-bold text-[#4C0816] focus:outline-none focus:border-[#4C0816]"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#1D1B19]">
                    Cake Photograph (Storefront Image)
                  </label>
                  {uploadingImage && (
                    <span className="text-[10px] text-[#4C0816] font-bold">
                      Uploading to server...
                    </span>
                  )}
                </div>

                <div className="flex items-start gap-3 bg-[#FFF8F4] p-2.5 rounded-lg border border-[#7A3E2D]/20">
                  <div className="w-16 h-16 rounded-lg overflow-hidden bg-white border border-[#7A3E2D]/25 flex items-center justify-center shrink-0">
                    {formImgUrl ? (
                      <img
                        src={formImgUrl}
                        alt="Cake preview"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = SAMPLE_CAKE_PHOTOS[0].url;
                        }}
                      />
                    ) : (
                      <span className="material-symbols-outlined text-[#71594D] text-[24px]">
                        cake
                      </span>
                    )}
                  </div>

                  <div className="flex-1 flex flex-col gap-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="file"
                        id="cake-photo-upload-input"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                      <label
                        htmlFor="cake-photo-upload-input"
                        className="h-7 px-3 rounded-md bg-white border border-[#7A3E2D]/35 hover:bg-[#FFF8F4] text-[#4C0816] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[15px] text-[#C9A45C]">
                          add_a_photo
                        </span>
                        <span>Upload Photo</span>
                      </label>
                    </div>

                    <input
                      type="text"
                      value={
                        formImgUrl.startsWith("data:")
                          ? `Uploaded Image (${Math.round(formImgUrl.length / 1024)} KB)`
                          : formImgUrl
                      }
                      onChange={(e) => setFormImgUrl(e.target.value)}
                      placeholder="Paste image URL..."
                      className="w-full h-7.5 px-2.5 rounded-md bg-white border border-[#7A3E2D]/25 text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                    />

                    <div className="flex items-center gap-1 overflow-x-auto pt-0.5">
                      <span className="text-[9px] text-[#71594D] shrink-0 font-semibold">
                        Presets:
                      </span>
                      {SAMPLE_CAKE_PHOTOS.map((s) => (
                        <button
                          key={s.name}
                          type="button"
                          onClick={() => setFormImgUrl(s.url)}
                          className={`w-6 h-6 rounded overflow-hidden border shrink-0 cursor-pointer ${
                            formImgUrl === s.url
                              ? "ring-2 ring-[#4C0816] border-transparent"
                              : "border-[#7A3E2D]/30"
                          }`}
                          title={s.name}
                        >
                          <img src={s.url} alt={s.name} className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#FFF8F4] border border-[#7A3E2D]/20">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#2D6A4F] text-[18px]">
                    storefront
                  </span>
                  <div className="flex flex-col leading-tight">
                    <span className="text-xs font-bold text-[#1D1B19]">
                      Publish to Storefront Menu
                    </span>
                    <span className="text-[10px] text-[#71594D]">
                      Make visible on customer ordering page
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={publishWeb}
                  onChange={(e) => setPublishWeb(e.target.checked)}
                  className="w-4 h-4 accent-[#4C0816] cursor-pointer"
                />
              </div>

              <div className="shrink-0 pt-2.5 border-t border-[#7A3E2D]/20 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="h-8 px-4 rounded-lg border border-[#7A3E2D]/25 bg-white text-[#71594D] text-xs font-bold hover:bg-[#FFF8F4] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-8 px-5 rounded-lg bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <span>
                    {isSubmitting
                      ? "Saving..."
                      : editingCake
                      ? "Save Changes"
                      : "Create & Publish"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isCategoryModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => setIsCategoryModalOpen(false)}
        >
          <div
            className="bg-white rounded-xl w-full max-w-md p-5 shadow-2xl border border-[#7A3E2D]/30 space-y-3.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#7A3E2D]/15">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#C9A45C] text-[18px]">
                  create_new_folder
                </span>
                <h3 className="font-bold text-sm text-[#4C0816]">Manage Cake Categories</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCategoryModalOpen(false)}
                className="w-7 h-7 rounded-full bg-[#F3EDE9] text-[#71594D] hover:text-[#4C0816] flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#FFF8F4] border border-[#7A3E2D]/15 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[15px] text-[#4C0816]">
                      {cat.icon || "bakery_dining"}
                    </span>
                    <span className="font-bold text-[#280006]">{cat.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(cat)}
                    className="text-[10px] font-bold text-red-700 hover:underline cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleCreateCategory} className="space-y-3 pt-2 border-t border-[#7A3E2D]/15">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#1D1B19]">New Category Name</label>
                <input
                  type="text"
                  required
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="e.g. Minimalist Bento, French Macarons..."
                  className="w-full h-8 px-3 rounded-lg bg-[#FFF8F4] border border-[#7A3E2D]/25 text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#1D1B19]">Select Icon</label>
                <div className="grid grid-cols-5 gap-1.5 p-2 bg-[#FFF8F4] rounded-lg border border-[#7A3E2D]/20 max-h-32 overflow-y-auto">
                  {ICON_OPTIONS.map((ico) => (
                    <button
                      key={ico.name}
                      type="button"
                      onClick={() => setNewCategoryIcon(ico.name)}
                      className={`flex flex-col items-center justify-center p-1.5 rounded transition-all cursor-pointer ${
                        newCategoryIcon === ico.name
                          ? "bg-[#4C0816] text-white"
                          : "bg-white text-[#71594D] hover:bg-stone-100"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[15px]">{ico.name}</span>
                      <span className="text-[8px] truncate mt-0.5">{ico.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#7A3E2D]/15">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="h-7.5 px-3 rounded-lg border border-[#7A3E2D]/25 bg-white text-[#71594D] text-xs font-bold hover:bg-[#FFF8F4] cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="h-7.5 px-4 rounded-lg bg-[#4C0816] text-white text-xs font-bold hover:bg-[#280006] cursor-pointer"
                >
                  Add Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CakeCatalogManager;
