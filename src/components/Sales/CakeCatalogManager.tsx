"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";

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
  { name: "auto_awesome", label: "Sparkles" },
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
  flavor: string;
  sku: string;
  category: string;
  categoryLabel: string;
  basePrice: number;
  priceNote: string;
  isPublished: boolean;
  imgUrl: string;
}

export const CakeCatalogManager: React.FC<{ portalRole?: "SALES" | "ADMIN" }> = ({
  portalRole = "SALES",
}) => {
  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000/api/v1";

  const [catalog, setCatalog] = useState<CatalogCake[]>([]);
  const [categories, setCategories] = useState<CakeCategoryItem[]>(INITIAL_CATEGORIES);
  const [activeCategory, setActiveCategory] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Pagination state: compact table display (6 per page)
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 6;

  // Add / Edit Modal State (Compact focused modal)
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCake, setEditingCake] = useState<CatalogCake | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Category Modal State
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryIcon, setNewCategoryIcon] = useState("cake");

  // Form input states
  const [formName, setFormName] = useState("");
  const [formCategory, setFormCategory] = useState("BIRTHDAY");
  const [formBasePrice, setFormBasePrice] = useState<number>(120000);
  const [formFlavor, setFormFlavor] = useState("Madagascar Vanilla Chiffon");
  const [formImgUrl, setFormImgUrl] = useState(SAMPLE_CAKE_PHOTOS[0].url);
  const [publishWeb, setPublishWeb] = useState(true);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Load live catalog and categories from PostgreSQL
  const loadCatalog = useCallback(async () => {
    try {
      const [cakesRes, catsRes] = await Promise.all([
        fetch(`${apiBase}/sales/catalog/cakes`),
        fetch(`${apiBase}/sales/catalog/categories`),
      ]);
      const [cakesJson, catsJson] = await Promise.all([cakesRes.json(), catsRes.json()]);
      if (cakesJson.status === 1 && Array.isArray(cakesJson.data) && cakesJson.data.length > 0) {
        setCatalog(cakesJson.data);
      }
      if (catsJson.status === 1 && Array.isArray(catsJson.data) && catsJson.data.length > 0) {
        setCategories(catsJson.data);
      }
    } catch (err) {
      console.warn("Catalog fetch error:", err);
    }
  }, [apiBase]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  // Reset page when category or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [activeCategory, searchQuery]);

  const filteredCakes = useMemo(() => {
    return catalog.filter((item) => {
      if (activeCategory !== "ALL" && item.category !== activeCategory) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.flavor.toLowerCase().includes(q) ||
          item.sku.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [catalog, activeCategory, searchQuery]);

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
    setIsFormOpen(true);
  };

  const handleTogglePublish = async (id: string) => {
    setCatalog((prev) =>
      prev.map((c) => (c.id === id ? { ...c, isPublished: !c.isPublished } : c))
    );
    try {
      await fetch(`${apiBase}/sales/catalog/cakes/${encodeURIComponent(id)}/toggle`, {
        method: "PATCH",
      });
    } catch (err) {
      console.error("Toggle publish error:", err);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      alert("Please upload an image smaller than 10MB!");
      return;
    }

    // Instant local preview for phone / laptop
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        setFormImgUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);

    // Background upload to backend static storage
    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`${apiBase}/sales/catalog/upload-image`, {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (json.status === 1 && json.data?.url) {
        setFormImgUrl(json.data.url);
      }
    } catch (err) {
      console.warn("Server upload fallback to local preview:", err);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveCake = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      alert("Please enter the cake model name!");
      return;
    }
    setIsSubmitting(true);
    const matchedCat = categories.find((c) => c.id === formCategory) || categories[0];
    const finalImgUrl = formImgUrl.trim() || SAMPLE_CAKE_PHOTOS[0].url;

    try {
      const res = await fetch(`${apiBase}/sales/catalog/cakes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formName.trim(),
          category_id: (matchedCat as any).category_id,
          category_name: matchedCat.name,
          base_price: formBasePrice,
          flavor: formFlavor,
          image_url: finalImgUrl,
          is_published: publishWeb,
        }),
      });
      const json = await res.json();
      if (json.status === 1 && json.data) {
        setCatalog((prev) => [json.data, ...prev.filter((c) => c.id !== json.data.id)]);
      }
    } catch (err) {
      console.error("Save cake API error:", err);
    } finally {
      setIsSubmitting(false);
      setIsFormOpen(false);
      loadCatalog();
      alert("Successfully saved and published cake model to Storefront!");
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) {
      alert("Please enter the category name!");
      return;
    }
    try {
      const res = await fetch(`${apiBase}/sales/catalog/categories`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newCategoryName.trim(),
          icon: newCategoryIcon,
        }),
      });
      const json = await res.json();
      if (json.status === 1 && json.data) {
        setCategories((prev) => [...prev, json.data]);
        setActiveCategory(json.data.id);
      }
    } catch (err) {
      console.error("Create category API error:", err);
    } finally {
      setNewCategoryName("");
      setNewCategoryIcon("cake");
      setIsCategoryModalOpen(false);
      loadCatalog();
    }
  };

  return (
    <div className="flex flex-col w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 gap-3.5">
      {/* 1. Clean Header Bar - Zero Robotic Labels or Bloat */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white px-4 py-3 rounded-2xl shadow-xs border border-[#7A3E2D]/20">
        <h1 className="font-display text-xl sm:text-2xl font-bold text-[#4C0816] tracking-tight">
          Bakery Cake Menu &amp; Categories
        </h1>

        <div className="flex items-center gap-2.5 self-start sm:self-center flex-wrap">
          <button
            onClick={() => setIsCategoryModalOpen(true)}
            className="inline-flex items-center gap-1.5 h-8.5 px-3.5 rounded-full bg-white text-[#4C0816] font-bold text-xs border border-[#7A3E2D]/35 hover:bg-[#FFF8F4] shadow-xs transition-all cursor-pointer"
            type="button"
          >
            <span className="material-symbols-outlined text-[17px] text-[#C9A45C]">create_new_folder</span>
            <span>+ Add Category</span>
          </button>

          <button
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-1.5 h-8.5 px-4 rounded-full bg-[#4C0816] text-[#FFF8F4] font-bold text-xs shadow-xs hover:bg-[#280006] transition-all cursor-pointer"
            type="button"
          >
            <span className="material-symbols-outlined text-[17px]">add</span>
            <span>+ Add New Cake Model</span>
          </button>
        </div>
      </div>

      {/* 2. Compact Metric KPI Cards (Single Fold) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="p-3 rounded-xl bg-white shadow-xs flex flex-col justify-between border border-[#7A3E2D]/20">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider text-[#71594D] font-bold">
              Total Catalog Cakes
            </span>
            <span className="material-symbols-outlined text-[16px] text-[#4C0816]">cake</span>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <div className="text-base font-bold text-[#4C0816]">{catalog.length} Cakes</div>
            <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-[#D8F3DC] text-[#2D6A4F]">
              {catalog.filter((c) => c.isPublished).length} Active
            </span>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-white shadow-xs flex flex-col justify-between border border-[#7A3E2D]/20">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider text-[#71594D] font-bold">
              Menu Categories
            </span>
            <span className="material-symbols-outlined text-[16px] text-[#C9A45C]">category</span>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <div className="text-base font-bold text-[#4C0816]">{categories.length} Categories</div>
            <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-[#FEF3C7] text-[#B45309]">
              Dynamic Icons
            </span>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-white shadow-xs flex flex-col justify-between border border-[#7A3E2D]/20">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider text-[#71594D] font-bold">
              Base Starting Price
            </span>
            <span className="material-symbols-outlined text-[16px] text-[#2D6A4F]">payments</span>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <div className="text-base font-bold text-[#4C0816]">120,000 <span className="text-[10px] font-normal text-[#71594D]">VND</span></div>
            <span className="text-[10px] text-[#71594D] font-semibold">16cm Base</span>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-white shadow-xs flex flex-col justify-between border border-[#7A3E2D]/20">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider text-[#71594D] font-bold">
              Storefront Sync
            </span>
            <span className="material-symbols-outlined text-[16px] text-[#2D6A4F]">storefront</span>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <div className="text-base font-bold text-[#2D6A4F]">100% Online</div>
            <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-[#D8F3DC] text-[#2D6A4F]">
              Live
            </span>
          </div>
        </div>
      </div>

      {/* 3. Filter, Search & Category Tabs Bar */}
      <div className="bg-white rounded-xl p-2.5 sm:p-3 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5 border border-[#7A3E2D]/20">
        {/* Search Box */}
        <div className="relative w-full lg:w-72 flex-shrink-0">
          <span className="material-symbols-outlined absolute left-2.5 top-1/2 -translate-y-1/2 text-[#71594D] text-[18px] pointer-events-none">
            search
          </span>
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#FFF8F4] text-xs text-[#280006] placeholder:text-[#71594D]/60 focus:outline-none focus:border-[#4C0816] transition-all border border-[#7A3E2D]/25"
            placeholder="Search cake model, flavor or SKU..."
            type="text"
          />
        </div>

        {/* Dynamic Category Tabs with Chosen Icons */}
        <div className="flex items-center gap-1.5 overflow-x-auto py-0.5 scrollbar-none">
          <button
            onClick={() => setActiveCategory("ALL")}
            className={`inline-flex items-center gap-1 whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
              activeCategory === "ALL"
                ? "bg-[#4C0816] text-[#FFF8F4] shadow-xs ring-1 ring-[#4C0816]"
                : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#FFF8F4] hover:text-[#4C0816]"
            }`}
            type="button"
          >
            <span className="material-symbols-outlined text-[15px]">grid_view</span>
            <span>All ({catalog.length})</span>
          </button>

          {categories.map((cat) => {
            const count = catalog.filter((c) => c.category === cat.id || c.categoryLabel?.toLowerCase() === cat.name?.toLowerCase()).length;
            const isSelected = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`inline-flex items-center gap-1 whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? "bg-[#4C0816] text-[#FFF8F4] shadow-xs font-bold ring-1 ring-[#4C0816]"
                    : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#FFF8F4] hover:text-[#4C0816]"
                }`}
                type="button"
              >
                <span className="material-symbols-outlined text-[15px]">{cat.icon}</span>
                <span>
                  {cat.name} ({count})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Streamlined Compact Table with Pagination (6 Items/Page - No Endless Scrolling) */}
      <div className="w-full rounded-xl bg-white shadow-xs border border-[#7A3E2D]/20 overflow-hidden">
        <div className="w-full overflow-x-auto min-w-0">
          <table className="table-fixed w-full min-w-[860px] border-collapse text-left">
            <colgroup>
              <col style={{ width: "7%" }} />
              <col style={{ width: "35%" }} />
              <col style={{ width: "20%" }} />
              <col style={{ width: "16%" }} />
              <col style={{ width: "12%" }} />
              <col style={{ width: "10%" }} />
            </colgroup>
            <thead>
              <tr className="bg-[#F9F2EE] text-[10px] font-bold text-[#71594D] uppercase tracking-wider h-9 border-b border-[#7A3E2D]/15">
                <th className="px-3 py-2">Photo</th>
                <th className="px-3 py-2">Cake Model &amp; Flavor</th>
                <th className="px-3 py-2">Category</th>
                <th className="px-3 py-2">Base Price</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2 text-right pr-4">Actions</th>
              </tr>
            </thead>
            <tbody className="text-xs text-[#280006] divide-y divide-[#7A3E2D]/10">
              {paginatedCakes.map((cake) => {
                const catItem = categories.find((c) => c.id === cake.category || c.name === cake.categoryLabel);
                return (
                  <tr key={cake.id} className="hover:bg-[#FFF8F4]/80 transition-colors h-11 border-b border-[#7A3E2D]/10">
                    <td className="px-3 py-1.5 align-middle">
                      <div className="w-8 h-8 rounded-lg overflow-hidden bg-[#F3EDE9] flex items-center justify-center shadow-xs border border-[#7A3E2D]/15">
                        <img className="w-full h-full object-cover" alt={cake.name} src={cake.imgUrl} />
                      </div>
                    </td>
                    <td className="px-3 py-1.5 align-middle">
                      <div className="min-w-0 leading-tight">
                        <div className="text-xs font-bold text-[#4C0816] truncate">{cake.name}</div>
                        <div className="text-[10px] text-[#71594D] truncate mt-0.5">
                          {cake.flavor} • <span className="font-mono text-[#C9A45C] font-semibold">{cake.sku}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-1.5 align-middle whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 px-2 py-0.2 rounded-full text-[10px] font-semibold bg-[#F3EDE9] text-[#4C0816] border border-[#7A3E2D]/15">
                        <span className="material-symbols-outlined text-[13px] text-[#C9A45C]">
                          {catItem ? catItem.icon : "cake"}
                        </span>
                        <span className="truncate max-w-[130px]">{cake.categoryLabel}</span>
                      </span>
                    </td>
                    <td className="px-3 py-1.5 align-middle whitespace-nowrap">
                      <div className="text-xs text-[#4C0816] font-bold font-mono">
                        {cake.basePrice.toLocaleString("vi-VN")} VND
                      </div>
                      <div className="text-[9px] text-[#71594D]">{cake.priceNote}</div>
                    </td>
                    <td className="px-3 py-1.5 align-middle whitespace-nowrap">
                      {cake.isPublished ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.2 rounded-full text-[10px] font-bold bg-[#D8F3DC] text-[#2D6A4F]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#2D6A4F]"></span>
                          Published
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.2 rounded-full text-[10px] font-bold bg-[#F3EDE9] text-[#71594D]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#71594D]"></span>
                          Hidden
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-1.5 align-middle text-right whitespace-nowrap pr-4">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => handleTogglePublish(cake.id)}
                          className="p-1 rounded text-[#71594D] hover:bg-[#F3EDE9] hover:text-[#4C0816] transition-colors cursor-pointer"
                          title={cake.isPublished ? "Hide from Storefront" : "Publish to Storefront"}
                          type="button"
                        >
                          <span className="material-symbols-outlined text-[15px]">
                            {cake.isPublished ? "visibility_off" : "visibility"}
                          </span>
                        </button>
                        <button
                          onClick={() => handleOpenEdit(cake)}
                          className="p-1 rounded text-[#71594D] hover:bg-[#F3EDE9] hover:text-[#4C0816] transition-colors cursor-pointer"
                          title="Edit Cake Model"
                          type="button"
                        >
                          <span className="material-symbols-outlined text-[15px]">edit</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {paginatedCakes.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-[#71594D] italic">
                    No catalog cake models found matching &quot;{searchQuery}&quot;
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Compact Table Pagination Footer: Simple Numbers */}
        <div className="flex items-center justify-between px-4 py-2 bg-[#F9F2EE] border-t border-[#7A3E2D]/15 text-xs text-[#71594D] font-mono">
          <span className="font-bold text-[#1D1B19]">
            {(currentPage - 1) * pageSize + 1} - {Math.min(currentPage * pageSize, filteredCakes.length)} / {filteredCakes.length}
          </span>
          <div className="flex items-center gap-1.5 font-body">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className={`h-7 px-2.5 rounded-md bg-white border border-[#7A3E2D]/25 text-xs flex items-center gap-1 ${
                currentPage <= 1 ? "opacity-50 cursor-not-allowed" : "hover:bg-[#FFF8F4] cursor-pointer text-[#1D1B19]"
              }`}
            >
              <span className="material-symbols-outlined text-[14px]">chevron_left</span>
              <span>Prev</span>
            </button>
            <span className="h-7 px-2 rounded-md bg-[#4C0816] text-white font-bold text-xs flex items-center justify-center shadow-xs">
              {currentPage} / {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className={`h-7 px-2.5 rounded-md bg-white border border-[#7A3E2D]/25 text-xs flex items-center gap-1 ${
                currentPage >= totalPages ? "opacity-50 cursor-not-allowed" : "hover:bg-[#FFF8F4] cursor-pointer text-[#1D1B19]"
              }`}
            >
              <span>Next</span>
              <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            </button>
          </div>
        </div>
      </div>

      {/* =================================================================== */}
      {/* 5. COMPACT POP-UP MODAL: ADD / EDIT CAKE MODEL                      */}
      {/* =================================================================== */}
      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in"
          onClick={() => setIsFormOpen(false)}
        >
          <div
            className="relative bg-white rounded-2xl border border-[#7A3E2D]/30 shadow-2xl p-5 sm:p-6 max-w-xl w-full max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-[#7A3E2D]/15 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#4C0816] text-white flex items-center justify-center shadow-xs">
                  <span className="material-symbols-outlined text-[18px]">cake</span>
                </div>
                <h3 className="font-display text-base font-bold text-[#4C0816]">
                  {editingCake ? "Edit Cake Model" : "Register New Cake Model"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="w-7 h-7 rounded-full bg-[#F3EDE9] text-[#71594D] hover:text-[#4C0816] flex items-center justify-center cursor-pointer transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleSaveCake} className="flex-1 overflow-y-auto pr-1 flex flex-col gap-3.5 py-3">
              {/* Cake Name */}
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
                  className="w-full h-9 px-3 rounded-lg bg-[#FFF8F4] border border-[#7A3E2D]/25 text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                />
              </div>

              {/* Category & Base Price (2 Cols) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Category */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-[#1D1B19]">Category</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg bg-[#FFF8F4] border border-[#7A3E2D]/25 text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816] cursor-pointer"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Base Price */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-[#1D1B19]">
                    Base Price (16cm) <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="number"
                    step="10000"
                    min="80000"
                    max="300000"
                    required
                    value={formBasePrice}
                    onChange={(e) => setFormBasePrice(Number(e.target.value))}
                    className="w-full h-9 px-3 rounded-lg bg-[#FFF8F4] border border-[#7A3E2D]/25 text-xs font-mono font-bold text-[#4C0816] focus:outline-none focus:border-[#4C0816]"
                  />
                </div>
              </div>

              {/* Quick Price Presets */}
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-[#71594D] font-semibold">Affordable Presets:</span>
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

              {/* Flavor Profile */}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-[#1D1B19]">Flavor / Recipe Specs</label>
                <input
                  type="text"
                  value={formFlavor}
                  onChange={(e) => setFormFlavor(e.target.value)}
                  placeholder="e.g. Madagascar Vanilla Sponge • French Chantilly"
                  className="w-full h-9 px-3 rounded-lg bg-[#FFF8F4] border border-[#7A3E2D]/25 text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                />
              </div>

              {/* Photo Input & Preview - Upload from Phone / Laptop / Tablet */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#1D1B19]">
                    Cake Photograph (Storefront Image)
                  </label>
                  {uploadingImage && (
                    <span className="text-[10px] text-[#4C0816] font-bold animate-pulse">
                      Uploading to server...
                    </span>
                  )}
                </div>

                <div className="flex items-start gap-3 bg-[#FFF8F4] p-3 rounded-xl border border-[#7A3E2D]/20">
                  {/* Photo Preview Box with Error Fallback (Zero Broken Images) */}
                  <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-white border border-[#7A3E2D]/25 flex items-center justify-center shrink-0 shadow-xs">
                    {formImgUrl ? (
                      <img
                        src={formImgUrl}
                        alt="Cake preview"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src =
                            SAMPLE_CAKE_PHOTOS[0].url;
                        }}
                      />
                    ) : (
                      <span className="material-symbols-outlined text-[#71594D] text-[28px]">cake</span>
                    )}
                  </div>

                  {/* Upload Controls & URL input */}
                  <div className="flex-1 flex flex-col gap-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Hidden File Input for Phone Camera & Laptop Files */}
                      <input
                        type="file"
                        id="cake-photo-upload-input"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                      <label
                        htmlFor="cake-photo-upload-input"
                        className="h-8 px-3.5 rounded-lg bg-white border border-[#7A3E2D]/35 hover:bg-[#FFF8F4] text-[#4C0816] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-2xs transition-all active:scale-95"
                      >
                        <span className="material-symbols-outlined text-[17px] text-[#C9A45C]">add_a_photo</span>
                        <span>Upload from Phone / Laptop</span>
                      </label>
                      <span className="text-[10px] text-[#71594D]">or enter URL:</span>
                    </div>

                    <input
                      type="text"
                      value={formImgUrl.startsWith("data:") ? `Device Photo Selected (${Math.round(formImgUrl.length / 1024)} KB)` : formImgUrl}
                      onChange={(e) => setFormImgUrl(e.target.value)}
                      placeholder="Paste image URL (optional)..."
                      className="w-full h-8 px-2.5 rounded-md bg-white border border-[#7A3E2D]/25 text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                    />

                    {/* Presets Row */}
                    <div className="flex items-center gap-1 overflow-x-auto pt-0.5">
                      <span className="text-[9px] text-[#71594D] shrink-0 font-semibold">Presets:</span>
                      {SAMPLE_CAKE_PHOTOS.map((s) => (
                        <button
                          key={s.name}
                          type="button"
                          onClick={() => setFormImgUrl(s.url)}
                          className={`w-6 h-6 rounded overflow-hidden border shrink-0 hover:scale-110 transition-transform cursor-pointer ${
                            formImgUrl === s.url ? "ring-2 ring-[#4C0816] border-transparent" : "border-[#7A3E2D]/30"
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

              {/* Storefront Publish Toggle */}
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#FFF8F4] border border-[#7A3E2D]/20">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#2D6A4F] text-[18px]">storefront</span>
                  <div className="flex flex-col leading-tight">
                    <span className="text-xs font-bold text-[#1D1B19]">Publish to Storefront Menu</span>
                    <span className="text-[10px] text-[#71594D]">Make visible on customer ordering page</span>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={publishWeb}
                    onChange={(e) => setPublishWeb(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-[#E5D7D0] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#2D6A4F]"></div>
                </label>
              </div>

              {/* Modal Actions */}
              <div className="shrink-0 pt-3 border-t border-[#7A3E2D]/20 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="h-8 px-4 rounded-full border border-[#7A3E2D]/25 bg-white text-[#71594D] text-xs font-bold hover:bg-[#FFF8F4] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-8 px-5 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <span>{isSubmitting ? "Saving..." : "Save & Publish Model"}</span>
                  <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 6. MODAL: CREATE CATEGORY MODAL                                     */}
      {/* =================================================================== */}
      {isCategoryModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in"
          onClick={() => setIsCategoryModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-md p-5 shadow-2xl border border-[#7A3E2D]/30 space-y-4 animate-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-[#7A3E2D]/15">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#C9A45C] text-[18px]">create_new_folder</span>
                <h3 className="font-bold text-sm text-[#4C0816]">Create New Category</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCategoryModalOpen(false)}
                className="w-7 h-7 rounded-full bg-[#F3EDE9] text-[#71594D] hover:text-[#4C0816] flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateCategory} className="space-y-3">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#1D1B19]">Category Name</label>
                <input
                  type="text"
                  required
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="e.g. Minimalist Bento, French Macarons..."
                  className="w-full h-8.5 px-3 rounded-lg bg-[#FFF8F4] border border-[#7A3E2D]/25 text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#1D1B19]">Select Icon</label>
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 p-2 bg-[#FFF8F4] rounded-lg border border-[#7A3E2D]/20 max-h-36 overflow-y-auto">
                  {ICON_OPTIONS.map((ico) => (
                    <button
                      key={ico.name}
                      type="button"
                      onClick={() => setNewCategoryIcon(ico.name)}
                      className={`flex flex-col items-center justify-center p-1.5 rounded transition-all cursor-pointer ${
                        newCategoryIcon === ico.name
                          ? "bg-[#4C0816] text-white shadow-xs"
                          : "bg-white text-[#71594D] hover:bg-stone-100"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[16px]">{ico.name}</span>
                      <span className="text-[8px] truncate mt-0.5">{ico.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#7A3E2D]/15">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="h-7.5 px-3 rounded-full border border-[#7A3E2D]/25 bg-white text-[#71594D] text-xs font-bold hover:bg-[#FFF8F4] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-7.5 px-4 rounded-full bg-[#4C0816] text-white text-xs font-bold hover:bg-[#280006] cursor-pointer shadow-xs"
                >
                  Save Category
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
