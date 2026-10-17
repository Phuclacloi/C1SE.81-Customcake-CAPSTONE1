"use client";

import React, { useState } from "react";

export interface CakeCategoryItem {
  id: string;
  name: string;
  icon: string;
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
    url: "https://lh3.googleusercontent.com/aida-public/AB6AXuATS5X9h7Qrd3O8yE9N7uKjIlYyc5AAmfYvKM2UkAM_g_rDvOuuCrFkXjFnwGzgRHJgzN0f9V0kPC-gUPwdKpjt-P7KiQSeeWkd20bT4CsIzfcqNbe4_Cq8lg2OPhkTE0MMznGfgMeoNyjq0NaUWAUeA7QxvCdlGRALyN8zwdACD70qTIaU0xOzL3Dq8DzKSgcwv1lizb3KDGdUIengMgtBzzpCbhldRYBCuN9rE7Zhg810MBJk2a0",
  },
  {
    name: "Belgian Chocolate",
    url: "https://lh3.googleusercontent.com/aida-public/AB6AXuAmaoKb7VcOTN4oRtpMRc5YZUDAPt1axMk6IdFTHUgszr2LEZlmSiQYQ1GVWs6ts60j5uMR03nl56ZYcxbixHAUWRaa51QGRnmPW5tXoVSay2NvQx_8eB6ZRvQVE7tVJa61tAV5mEf9ZF900Iu3OpUFjzwnhoBMFu7WQjNwoKtPoBS3Ggiu8jZrmXeOXHyrx4ETauAiRU8jU5TA7nRmA-E-P2T0pYhZyjLuVV0KGqSBqQMLRAEFnKY",
  },
  {
    name: "Vintage Pastel Rose",
    url: "https://lh3.googleusercontent.com/aida-public/AB6AXuCShT73VYVbPjAKrwMWvRA8SDPVwA0QGXJ0gW4kUk9lZso5BX_c1vY5jJcxDlzdh7OA6QIl2gOIcGZ0-Jjy3NfG2oINTLY7LZJmPpvgjhuM3p-YfA5a_hA3bx8GyRgUhBuA1IMQbfwLKiJxK_zkLP4UnNsC2yw-Dp9M5GgcAVSUqPbETbqKjsu8lUWELI1KyYsbmqR6bN1RAZ914fY0LAZUPVw7tOOZ565E03E-2FEADowQQsd6Lg0",
  },
  {
    name: "Royal 2-Tier Crown",
    url: "https://lh3.googleusercontent.com/aida-public/AB6AXuBXNy9GmH-majnZf65YGpx73KbkaAYvjnXfRll38zkH25fs_R02hJ3GpH6a9y3Yuk_tICO4T1AO0SP77u1MvbD8JkgGDLiMyrq9FmjOtb_0puNks-jvrySA7mqSs-OSnFJ4H175Tusm4E10jpfSZHhGlkPBEZ36E3KDysuMIpMop4NP3pxtPBa9muq3XjISOXxPq0zfHAAlzyrILJhX7vKXcIoV-yaCJ6RK40iAHn_zQ_7Tmm-0GMc",
  },
  {
    name: "Fresh Mango Jasmine",
    url: "https://lh3.googleusercontent.com/aida-public/AB6AXuCzKku7sUcZTxYkDdCvNnDAjjOTSr-c8lUnMW2yXqrXto3AHT5RVrRqqu9TTKRqe5NfocbqhkFIGXOam--X7DXeD4wUin9FVq1CjodNfhnBvgG8a6I_BJ06l35yH7_gzlYLdqxCYoCPyVoUBYpGMQxejBg7LTIWmBWWy6vbdt4JSVjvTxQvb7jbvg9rdm_CW5gEZzHiQbYoxyPWXOoyf_u7NhOp04Tzqlx1E8dxrz-TAx9S9g42BKE",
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

const initialCatalog: CatalogCake[] = [
  {
    id: "cat-1",
    name: "Classic Strawberry Chiffon Cake",
    flavor: "Madagascar Vanilla Chiffon",
    sku: "ATEL-CHIF-01",
    category: "BIRTHDAY",
    categoryLabel: "Birthday Cakes",
    basePrice: 250000,
    priceNote: "+70k / +170k upgrades",
    isPublished: true,
    imgUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuATS5X9h7Qrd3O8yE9N7uKjIlYyc5AAmfYvKM2UkAM_g_rDvOuuCrFkXjFnwGzgRHJgzN0f9V0kPC-gUPwdKpjt-P7KiQSeeWkd20bT4CsIzfcqNbe4_Cq8lg2OPhkTE0MMznGfgMeoNyjq0NaUWAUeA7QxvCdlGRALyN8zwdACD70qTIaU0xOzL3Dq8DzKSgcwv1lizb3KDGdUIengMgtBzzpCbhldRYBCuN9rE7Zhg810MBJk2a0",
  },
  {
    id: "cat-2",
    name: "Belgian Chocolate Truffle Drip",
    flavor: "Dark Ganache & Cocoa Flakes",
    sku: "ATEL-CHOC-02",
    category: "CHOCOLATE",
    categoryLabel: "Chocolate Bakes",
    basePrice: 250000,
    priceNote: "+70k / +170k upgrades",
    isPublished: true,
    imgUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuAmaoKb7VcOTN4oRtpMRc5YZUDAPt1axMk6IdFTHUgszr2LEZlmSiQYQ1GVWs6ts60j5uMR03nl56ZYcxbixHAUWRaa51QGRnmPW5tXoVSay2NvQx_8eB6ZRvQVE7tVJa61tAV5mEf9ZF900Iu3OpUFjzwnhoBMFu7WQjNwoKtPoBS3Ggiu8jZrmXeOXHyrx4ETauAiRU8jU5TA7nRmA-E-P2T0pYhZyjLuVV0KGqSBqQMLRAEFnKY",
  },
  {
    id: "cat-3",
    name: "Korean Vintage Pastel Rose",
    flavor: "Whipped Chantilly & Silk Piping",
    sku: "ATEL-VINT-03",
    category: "ANNIVERSARY",
    categoryLabel: "Anniversary Cakes",
    basePrice: 250000,
    priceNote: "+70k / +170k upgrades",
    isPublished: true,
    imgUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuCShT73VYVbPjAKrwMWvRA8SDPVwA0QGXJ0gW4kUk9lZso5BX_c1vY5jJcxDlzdh7OA6QIl2gOIcGZ0-Jjy3NfG2oINTLY7LZJmPpvgjhuM3p-YfA5a_hA3bx8GyRgUhBuA1IMQbfwLKiJxK_zkLP4UnNsC2yw-Dp9M5GgcAVSUqPbETbqKjsu8lUWELI1KyYsbmqR6bN1RAZ914fY0LAZUPVw7tOOZ565E03E-2FEADowQQsd6Lg0",
  },
  {
    id: "cat-4",
    name: "Royal Princess 2-Tier Crown",
    flavor: "Tiered 16cm+22cm Sponge",
    sku: "ATEL-TIER-04",
    category: "WEDDING",
    categoryLabel: "Wedding Cakes",
    basePrice: 500000,
    priceNote: "Includes +80k tier arch",
    isPublished: true,
    imgUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuBXNy9GmH-majnZf65YGpx73KbkaAYvjnXfRll38zkH25fs_R02hJ3GpH6a9y3Yuk_tICO4T1AO0SP77u1MvbD8JkgGDLiMyrq9FmjOtb_0puNks-jvrySA7mqSs-OSnFJ4H175Tusm4E10jpfSZHhGlkPBEZ36E3KDysuMIpMop4NP3pxtPBa9muq3XjISOXxPq0zfHAAlzyrILJhX7vKXcIoV-yaCJ6RK40iAHn_zQ_7Tmm-0GMc",
  },
  {
    id: "cat-5",
    name: "Fresh Mango Jasmine Chiffon",
    flavor: "Tropical Puree & Light Cream",
    sku: "ATEL-FRUT-05",
    category: "FRUIT",
    categoryLabel: "Fresh Fruit & Chiffon",
    basePrice: 280000,
    priceNote: "+70k / +170k upgrades",
    isPublished: true,
    imgUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuCzKku7sUcZTxYkDdCvNnDAjjOTSr-c8lUnMW2yXqrXto3AHT5RVrRqqu9TTKRqe5NfocbqhkFIGXOam--X7DXeD4wUin9FVq1CjodNfhnBvgG8a6I_BJ06l35yH7_gzlYLdqxCYoCPyVoUBYpGMQxejBg7LTIWmBWWy6vbdt4JSVjvTxQvb7jbvg9rdm_CW5gEZzHiQbYoxyPWXOoyf_u7NhOp04Tzqlx1E8dxrz-TAx9S9g42BKE",
  },
];

interface CakeCatalogManagerProps {
  portalRole?: "SALES" | "ADMIN";
}

export const CakeCatalogManager: React.FC<CakeCatalogManagerProps> = ({ portalRole = "SALES" }) => {
  const [catalog, setCatalog] = useState<CatalogCake[]>(initialCatalog);
  const [categories, setCategories] = useState<CakeCategoryItem[]>(INITIAL_CATEGORIES);
  const [activeCategory, setActiveCategory] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [editingCake, setEditingCake] = useState<CatalogCake | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Category Modal State
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryIcon, setNewCategoryIcon] = useState("cake");

  // Form states for Cake creation
  const [formName, setFormName] = useState("");
  const [formCategory, setFormCategory] = useState("BIRTHDAY");
  const [formBasePrice, setFormBasePrice] = useState(250000);
  const [formFlavor, setFormFlavor] = useState("Madagascar Vanilla Chiffon");
  const [formImgUrl, setFormImgUrl] = useState(
    "https://lh3.googleusercontent.com/aida-public/AB6AXuATS5X9h7Qrd3O8yE9N7uKjIlYyc5AAmfYvKM2UkAM_g_rDvOuuCrFkXjFnwGzgRHJgzN0f9V0kPC-gUPwdKpjt-P7KiQSeeWkd20bT4CsIzfcqNbe4_Cq8lg2OPhkTE0MMznGfgMeoNyjq0NaUWAUeA7QxvCdlGRALyN8zwdACD70qTIaU0xOzL3Dq8DzKSgcwv1lizb3KDGdUIengMgtBzzpCbhldRYBCuN9rE7Zhg810MBJk2a0"
  );
  const [formDesc, setFormDesc] = useState(
    "Soft, pillowy vanilla chiffon layered with fresh Da Lat strawberries and whipped chantilly buttercream. Baked fresh every morning in our Da Nang atelier."
  );
  const [tierUpgrade, setTierUpgrade] = useState(true);
  const [publishWeb, setPublishWeb] = useState(true);

  const filteredCakes = catalog.filter((item) => {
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

  const handleOpenAdd = () => {
    setEditingCake(null);
    setFormName("");
    setFormCategory(categories[0]?.id || "BIRTHDAY");
    setFormBasePrice(250000);
    setFormFlavor("Madagascar Vanilla Chiffon");
    setFormImgUrl(SAMPLE_CAKE_PHOTOS[0].url);
    setFormDesc(
      "Soft, pillowy vanilla chiffon layered with fresh Da Lat strawberries and whipped chantilly buttercream. Baked fresh every morning in our Da Nang atelier."
    );
    setTierUpgrade(true);
    setPublishWeb(true);
    setIsFormOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenEdit = (cake: CatalogCake) => {
    setEditingCake(cake);
    setFormName(cake.name);
    setFormCategory(cake.category);
    setFormBasePrice(cake.basePrice);
    setFormFlavor(cake.flavor);
    setFormImgUrl(cake.imgUrl);
    setFormDesc(
      "Artisanal atelier recipe baked fresh daily with premium ingredients and customized decorations."
    );
    setTierUpgrade(true);
    setPublishWeb(cake.isPublished);
    setIsFormOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleTogglePublish = (id: string) => {
    setCatalog((prev) =>
      prev.map((c) => (c.id === id ? { ...c, isPublished: !c.isPublished } : c))
    );
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert("Please upload an image smaller than 5MB!");
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        setFormImgUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveCake = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      alert("Please enter the cake model name!");
      return;
    }
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      const matchedCat = categories.find((c) => c.id === formCategory) || categories[0];
      const finalImgUrl = formImgUrl.trim() || SAMPLE_CAKE_PHOTOS[0].url;

      if (editingCake) {
        setCatalog((prev) =>
          prev.map((c) =>
            c.id === editingCake.id
              ? {
                  ...c,
                  name: formName,
                  flavor: formFlavor,
                  basePrice: formBasePrice,
                  imgUrl: finalImgUrl,
                  category: matchedCat.id,
                  categoryLabel: matchedCat.name,
                  isPublished: publishWeb,
                }
              : c
          )
        );
      } else {
        const newCake: CatalogCake = {
          id: `cat-${Date.now()}`,
          name: formName,
          flavor: formFlavor,
          sku: `ATEL-NEW-${Date.now().toString().slice(-3)}`,
          category: matchedCat.id,
          categoryLabel: matchedCat.name,
          basePrice: formBasePrice,
          priceNote: "+70k / +170k upgrades",
          isPublished: publishWeb,
          imgUrl: finalImgUrl,
        };
        setCatalog((prev) => [newCake, ...prev]);
      }
      setIsFormOpen(false);
      alert("Successfully saved and synced cake model to Storefront!");
    }, 600);
  };

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) {
      alert("Please enter the category name!");
      return;
    }
    const catId = newCategoryName.trim().toUpperCase().replace(/[^A-Z0-9]/g, "_");
    if (categories.some((c) => c.id === catId || c.name.toLowerCase() === newCategoryName.trim().toLowerCase())) {
      alert("This category already exists in the system!");
      return;
    }
    const newCatItem: CakeCategoryItem = {
      id: catId,
      name: newCategoryName.trim(),
      icon: newCategoryIcon,
    };
    setCategories((prev) => [...prev, newCatItem]);
    setActiveCategory(catId);
    setNewCategoryName("");
    setNewCategoryIcon("cake");
    setIsCategoryModalOpen(false);
  };

  return (
    <div className="flex flex-col w-full px-8 py-6 gap-6">
      {/* =================================================================== */}
      {/* 1. ADD / EDIT CAKE FORM VIEW (WIDE WORKSTATION 1920x1080)          */}
      {/* =================================================================== */}
      {isFormOpen ? (
        <div className="flex flex-col w-full max-w-[1720px] mx-auto space-y-6 pb-12">
          {/* Top Navigation & Context Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-[#7A3E2D]/20">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#71594D] hover:text-[#4C0816] transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">arrow_back</span>
                  <span>Back to Catalog List</span>
                </button>
                <span className="text-[#7A3E2D]/30">•</span>
                <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-bold bg-[#D8F3DC] text-[#2D6A4F]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2D6A4F]"></span>
                  Active in Catalog
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#F3EDE9] text-[#71594D]">
                  SKU: {editingCake ? editingCake.sku : "ATEL-NEW-XX"}
                </span>
              </div>
              <h1 className="text-2xl font-bold text-[#4C0816]">
                {editingCake ? `Edit Model: ${editingCake.name}` : "Add New Catalog Cake"}
              </h1>
              <p className="text-xs text-[#71594D]">
                Configure display details, standardized pricing matrices, and recipe specifications for customer direct storefront orders.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="px-4 py-2.5 rounded-xl bg-white border border-[#7A3E2D]/30 text-[#71594D] font-bold text-xs hover:bg-[#F9F2EE] transition-colors cursor-pointer"
              >
                Discard
              </button>
              <button
                form="cake-catalog-form"
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#4C0816] text-white font-bold text-xs hover:bg-[#280006] transition-all shadow-sm cursor-pointer"
                type="submit"
              >
                <span className="material-symbols-outlined text-[18px]">check_circle</span>
                <span>{isSubmitting ? "Saving..." : "Save & Sync"}</span>
              </button>
            </div>
          </div>

          {/* Main 2-Column Workstation Form (No Photo Uploader as specified) */}
          <form onSubmit={handleSaveCake} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start" id="cake-catalog-form">
            {/* LEFT COLUMN: Metadata, Categories, Editorial Copy & Dispatch Rules (6 cols) */}
            <div className="lg:col-span-6 flex flex-col gap-6">
              {/* Panel 1: Cake Core Information */}
              <div className="bg-white rounded-2xl p-6 sm:p-7 shadow-sm border border-[#7A3E2D]/20 space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-[#7A3E2D]/10">
                  <div className="flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-[#C9A45C] text-[22px]">cake</span>
                    <h2 className="text-lg font-bold text-[#4C0816]">Cake Details &amp; Editorial</h2>
                  </div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#71594D]">Storefront Presentation</span>
                </div>

                {/* Cake Model Name */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-[#280006] flex items-center justify-between">
                    <span>Cake Model Name <span className="text-red-600">*</span></span>
                    <span className="text-xs font-normal text-[#71594D]">Max 80 chars</span>
                  </label>
                  <input
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full h-11 px-4 rounded-xl bg-[#FFF8F4] text-[#280006] text-sm border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] outline-none"
                    placeholder="e.g. Classic Strawberry Chiffon Cake"
                    type="text"
                    required
                  />
                </div>

                {/* Menu Category & Flavor Profile */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-[#280006]">
                        Menu Category <span className="text-red-600">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setIsCategoryModalOpen(true)}
                        className="text-[11px] font-bold text-[#C9A45C] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[13px]">add</span>
                        <span>New</span>
                      </button>
                    </div>
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="w-full h-11 px-4 rounded-xl bg-[#FFF8F4] text-[#280006] text-sm border border-[#7A3E2D]/30 focus:border-[#4C0816] outline-none cursor-pointer"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-[#280006]">
                      Flavor Profile &amp; Recipe Guidelines
                    </label>
                    <input
                      type="text"
                      value={formFlavor}
                      onChange={(e) => setFormFlavor(e.target.value)}
                      placeholder="e.g. Madagascar Vanilla Chiffon, Valrhona..."
                      className="w-full h-11 px-4 rounded-xl bg-[#FFF8F4] text-[#280006] text-sm border border-[#7A3E2D]/30 focus:border-[#4C0816] outline-none"
                    />
                  </div>
                </div>

                {/* Editorial Description */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[#280006]">Editorial Description (Storefront View)</label>
                    <span className="text-xs font-normal text-[#71594D]">Customer-facing luxury copy</span>
                  </div>
                  <textarea
                    value={formDesc}
                    onChange={(e) => setFormDesc(e.target.value)}
                    className="w-full p-4 rounded-xl bg-[#FFF8F4] text-[#280006] text-xs border border-[#7A3E2D]/30 focus:border-[#4C0816] outline-none resize-none leading-relaxed"
                    rows={3}
                  />
                </div>
              </div>

              {/* Panel 2: Cake Product Photograph */}
              <div className="bg-white rounded-2xl p-6 sm:p-7 shadow-sm border border-[#7A3E2D]/20 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#7A3E2D]/10">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[#C9A45C] text-[22px]">photo_camera</span>
                    <h2 className="text-lg font-bold text-[#4C0816]">Cake Product Photograph</h2>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#D8F3DC] text-[#2D6A4F]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#2D6A4F]"></span>
                    Storefront Ready
                  </span>
                </div>

                {/* Upload File & Link Controls */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#280006]">
                      Upload Photo or Enter Image Link <span className="text-red-600">*</span>
                    </span>
                    <span className="text-[11px] text-[#71594D]">PNG, JPG, WebP up to 5MB</span>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch gap-2.5">
                    {/* Hidden File Input & Upload Button */}
                    <input
                      type="file"
                      id="cake-photo-file-input"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                    <label
                      htmlFor="cake-photo-file-input"
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#7A3E2D]/35 hover:bg-[#FFF8F4] text-[#4C0816] text-xs font-bold shadow-xs transition-all cursor-pointer shrink-0"
                    >
                      <span className="material-symbols-outlined text-[18px] text-[#C9A45C]">upload_file</span>
                      <span>Upload Image</span>
                    </label>

                    {/* Text Input for URL */}
                    <input
                      type="text"
                      value={formImgUrl.startsWith("data:") ? `Local Image Selected (${Math.round(formImgUrl.length / 1024)} KB)` : formImgUrl}
                      onChange={(e) => setFormImgUrl(e.target.value)}
                      placeholder="Paste photo link or upload from your device..."
                      className="w-full h-11 px-4 rounded-xl bg-[#FFF8F4] text-[#280006] text-xs border border-[#7A3E2D]/30 focus:border-[#4C0816] outline-none"
                    />
                  </div>
                </div>

                {/* Quick Selection Presets */}
                <div className="flex flex-col gap-1.5 pt-1">
                  <span className="text-xs font-bold text-[#280006]">Or Select From Sample Atelier Creations:</span>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {SAMPLE_CAKE_PHOTOS.map((sample) => {
                      const isSelected = formImgUrl === sample.url;
                      return (
                        <button
                          key={sample.name}
                          type="button"
                          onClick={() => setFormImgUrl(sample.url)}
                          className={`flex items-center gap-2 p-1.5 rounded-xl border transition-all text-left cursor-pointer ${
                            isSelected
                              ? "bg-[#FFF8F4] border-[#4C0816] shadow-sm ring-1 ring-[#4C0816]"
                              : "bg-white border-[#7A3E2D]/20 hover:border-[#4C0816] hover:bg-[#FFF8F4]"
                          }`}
                        >
                          <img
                            src={sample.url}
                            alt={sample.name}
                            className="w-8 h-8 rounded-lg object-cover flex-shrink-0"
                          />
                          <span className="text-[10px] font-bold text-[#280006] truncate">
                            {sample.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live Photo Preview */}
                <div className="p-3 bg-[#FFF8F4] rounded-xl border border-[#7A3E2D]/20 flex flex-col sm:flex-row items-center gap-4">
                  <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl overflow-hidden bg-white border border-[#7A3E2D]/25 shadow-inner flex-shrink-0 flex items-center justify-center">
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
                      <span className="material-symbols-outlined text-[#71594D] text-3xl">cake</span>
                    )}
                  </div>
                  <div className="flex flex-col gap-1 text-center sm:text-left">
                    <span className="text-xs font-bold text-[#4C0816]">
                      Storefront Cover Photo (1:1 Ratio)
                    </span>
                    <p className="text-[11px] text-[#71594D]">
                      High-resolution photograph displayed on boutique storefronts and analyzed by CLIP AI for similarity search.
                    </p>
                    <span className="text-[10px] text-[#2D6A4F] font-semibold mt-1">
                      ✓ Ready for Catalog Display
                    </span>
                  </div>
                </div>
              </div>

              {/* Panel 2: Storefront & Dispatch Rules */}
              <div className="bg-white rounded-2xl p-6 sm:p-7 shadow-sm border border-[#7A3E2D]/20 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#7A3E2D]/10">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[#C9A45C] text-[22px]">storefront</span>
                    <h2 className="text-lg font-bold text-[#4C0816]">Storefront &amp; Dispatch Rules</h2>
                  </div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#71594D]">Online Sync</span>
                </div>

                <div className="flex items-center justify-between p-4 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-[#280006]">
                      Publish to Customer Storefront
                    </span>
                    <span className="text-[11px] text-[#71594D]">
                      Instantly displays this model on public boutique kiosks and the direct web ordering flow.
                    </span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                    <input
                      checked={publishWeb}
                      onChange={(e) => setPublishWeb(e.target.checked)}
                      type="checkbox"
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-[#E5D7D0] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#2D6A4F]"></div>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div className="p-3.5 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15 flex items-center gap-3">
                    <span className="material-symbols-outlined text-[#B45309] text-[22px]">schedule</span>
                    <div>
                      <span className="text-xs font-bold text-[#280006] block">Kitchen Lead Time</span>
                      <span className="text-[11px] text-[#71594D]">3 Hours Standard Baking</span>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15 flex items-center gap-3">
                    <span className="material-symbols-outlined text-[#2D6A4F] text-[22px]">inventory_2</span>
                    <div>
                      <span className="text-xs font-bold text-[#280006] block">Atelier Packaging</span>
                      <span className="text-[11px] text-[#71594D]">Gold Ribbon &amp; Gel Pack</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Pricing Truth Matrix & Specifications (6 cols) */}
            <div className="lg:col-span-6 flex flex-col gap-6">
              {/* Panel 3: Supported Sizes & Price Truth Matrix */}
              <div className="bg-white rounded-2xl p-6 sm:p-7 shadow-sm border border-[#7A3E2D]/20 space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-[#7A3E2D]/10">
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[#C9A45C] text-[22px]">payments</span>
                      <h2 className="text-lg font-bold text-[#4C0816]">Supported Sizes &amp; Base Price</h2>
                    </div>
                    <p className="text-xs text-[#71594D] mt-0.5">Immutable single source of price truth per Atelier guidelines</p>
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#F3EDE9] text-[#4C0816] uppercase tracking-wide">
                    VND Rules Enforced
                  </span>
                </div>

                <div className="flex flex-col gap-3.5">
                  {/* Size Card 1: 16cm */}
                  <div className="bg-[#FFF8F4] rounded-xl p-4 flex flex-col gap-2.5 border border-[#7A3E2D]/20">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-[#280006]">
                        Size 16cm <span className="text-xs font-normal text-[#71594D]">(4–6 Servings)</span>
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FEF3C7] text-[#B45309]">
                        Bestseller Base
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                      <div className="sm:col-span-6">
                        <span className="text-xs text-[#71594D] block mb-1">Standard Base Price</span>
                        <input
                          type="number"
                          step="10000"
                          min="50000"
                          value={formBasePrice}
                          onChange={(e) => setFormBasePrice(Number(e.target.value))}
                          className="w-full h-10 px-3 bg-white font-bold text-[#4C0816] rounded-lg text-sm border border-[#7A3E2D]/30 focus:border-[#4C0816] outline-none"
                        />
                      </div>
                      <div className="sm:col-span-6 text-xs text-[#71594D] leading-tight">
                        <span className="font-semibold text-[#280006] block">Dimensions:</span>
                        <span>Ø 160mm × H 90mm • ~600g</span>
                      </div>
                    </div>
                  </div>

                  {/* Size Card 2: 20cm */}
                  <div className="bg-[#FFF8F4] rounded-xl p-4 flex flex-col gap-2.5 border border-[#7A3E2D]/20">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-[#280006]">
                        Size 20cm <span className="text-xs font-normal text-[#71594D]">(8–10 Servings)</span>
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F3EDE9] text-[#71594D]">
                        +70,000 VND Upgrade
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                      <div className="sm:col-span-6">
                        <span className="text-xs text-[#71594D] block mb-1">Standard Base Price</span>
                        <input
                          className="w-full h-10 px-3 bg-white font-bold text-[#4C0816] rounded-lg text-sm border border-[#7A3E2D]/30"
                          readOnly
                          value={`${(Number(formBasePrice) + 70000).toLocaleString("vi-VN")} VND`}
                        />
                      </div>
                      <div className="sm:col-span-6 text-xs text-[#71594D] leading-tight">
                        <span className="font-semibold text-[#280006] block">Dimensions:</span>
                        <span>Ø 200mm × H 90mm • ~950g</span>
                      </div>
                    </div>
                  </div>

                  {/* Size Card 3: 24cm */}
                  <div className="bg-[#FFF8F4] rounded-xl p-4 flex flex-col gap-2.5 border border-[#7A3E2D]/20">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-[#280006]">
                        Size 24cm <span className="text-xs font-normal text-[#71594D]">(12–15 Servings)</span>
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F3EDE9] text-[#71594D]">
                        +170,000 VND Upgrade
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                      <div className="sm:col-span-6">
                        <span className="text-xs text-[#71594D] block mb-1">Standard Base Price</span>
                        <input
                          className="w-full h-10 px-3 bg-white font-bold text-[#4C0816] rounded-lg text-sm border border-[#7A3E2D]/30"
                          readOnly
                          value={`${(Number(formBasePrice) + 170000).toLocaleString("vi-VN")} VND`}
                        />
                      </div>
                      <div className="sm:col-span-6 text-xs text-[#71594D] leading-tight">
                        <span className="font-semibold text-[#280006] block">Dimensions:</span>
                        <span>Ø 240mm × H 100mm • ~1,400g</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2-Tier Structuring Upgrade Switch */}
                <div className="p-4 rounded-xl bg-[#FFF8F4] flex items-center justify-between gap-4 border border-[#7A3E2D]/20">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-white text-[#4C0816] flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm border border-[#7A3E2D]/15">
                      <span className="material-symbols-outlined text-[20px]">layers</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-[#280006]">
                        Allow 2-Tier Upgrade (16cm + 22cm Architecture)
                      </span>
                      <span className="text-[11px] text-[#71594D]">
                        Enables wedding / banquet multi-tier stacking with internal dowel support (+80,000 VND structuring fee).
                      </span>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                    <input
                      checked={tierUpgrade}
                      onChange={(e) => setTierUpgrade(e.target.checked)}
                      type="checkbox"
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-[#E5D7D0] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#2D6A4F]"></div>
                  </label>
                </div>

                {/* Atelier Frosting Tint Variations */}
                <div className="flex flex-col gap-2 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#280006]">
                      Atelier Frosting Tint Variations
                    </span>
                    <span className="text-xs text-[#71594D]">Customer selectable on checkout</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="flex items-center gap-2 p-2 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20">
                      <span className="w-5 h-5 rounded-full bg-[#FFF8F4] border border-[#7A3E2D]/30 shadow-sm flex-shrink-0"></span>
                      <span className="text-xs text-[#280006] font-semibold truncate">Cream White</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20">
                      <span className="w-5 h-5 rounded-full bg-[#FDDCCC] border border-[#7A3E2D]/20 shadow-sm flex-shrink-0"></span>
                      <span className="text-xs text-[#280006] font-semibold truncate">Blush Pink</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20">
                      <span className="w-5 h-5 rounded-full bg-[#312100] border border-[#7A3E2D]/20 shadow-sm flex-shrink-0"></span>
                      <span className="text-xs text-[#280006] font-semibold truncate">Belgian Cocoa</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20">
                      <span className="w-5 h-5 rounded-full bg-[#FFDEA4] border border-[#7A3E2D]/20 shadow-sm flex-shrink-0"></span>
                      <span className="text-xs text-[#280006] font-semibold truncate">Pastel Butter</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </form>
        </div>
      ) : (
        /* =================================================================== */
        /* 2. MAIN CATALOG LEDGER VIEW                                        */
        /* =================================================================== */
        <>
          {/* Header Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-1">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] uppercase tracking-wider bg-[#F3EDE9] text-[#71594D] font-bold">
                  {portalRole === "ADMIN" ? "Admin Master Ledger" : "Sales Catalog Workstation"}
                </span>
                <span className="text-[#7A3E2D]/40">•</span>
                <span className="text-xs text-[#71594D] font-medium">Real-Time Menu Synced</span>
              </div>
              <h1 className="font-display text-3xl font-bold text-[#4C0816] tracking-tight">
                Bakery Cake Menu &amp; Categories
              </h1>
              <p className="text-sm text-[#71594D] mt-1">
                Manage ready-to-order bakery creations, categorize with custom icons, set base prices, and toggle public storefront visibility.
              </p>
            </div>

            <div className="flex items-center gap-3 self-start lg:self-center flex-wrap">
              {/* Add Category Button */}
              <button
                onClick={() => setIsCategoryModalOpen(true)}
                className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-white text-[#4C0816] font-bold text-xs border border-[#7A3E2D]/35 hover:bg-[#FFF8F4] shadow-sm transition-all cursor-pointer"
                type="button"
              >
                <span className="material-symbols-outlined text-[19px] text-[#C9A45C]">create_new_folder</span>
                <span>+ Add Category</span>
              </button>

              {/* Add New Cake Button */}
              <button
                onClick={handleOpenAdd}
                className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-[#4C0816] text-[#FFF8F4] font-bold text-xs shadow-md hover:bg-[#280006] transition-all cursor-pointer"
                type="button"
              >
                <span className="material-symbols-outlined text-[20px]">add</span>
                <span>+ Add New Cake Model</span>
              </button>
            </div>
          </div>

          {/* Metric KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-white shadow-sm flex flex-col justify-between border border-[#7A3E2D]/20">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-wider text-[#71594D] font-bold">
                  Total Catalog Cakes
                </span>
                <span className="p-2 rounded-xl bg-[#F3EDE9] text-[#4C0816]">
                  <span className="material-symbols-outlined text-[20px]">cake</span>
                </span>
              </div>
              <div className="mt-4 flex items-baseline justify-between">
                <div className="text-2xl font-bold text-[#4C0816]">{catalog.length} Cakes</div>
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#D8F3DC] text-[#2D6A4F]">
                  {catalog.filter((c) => c.isPublished).length} Active
                </span>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white shadow-sm flex flex-col justify-between border border-[#7A3E2D]/20">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-wider text-[#71594D] font-bold">
                  Menu Categories
                </span>
                <span className="p-2 rounded-xl bg-[#F3EDE9] text-[#C9A45C]">
                  <span className="material-symbols-outlined text-[20px]">category</span>
                </span>
              </div>
              <div className="mt-4 flex items-baseline justify-between">
                <div className="text-2xl font-bold text-[#4C0816]">{categories.length} Categories</div>
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#FEF3C7] text-[#B45309]">
                  Dynamic Icons
                </span>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white shadow-sm flex flex-col justify-between border border-[#7A3E2D]/20">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-wider text-[#71594D] font-bold">
                  Base Starting Price
                </span>
                <span className="p-2 rounded-xl bg-[#F3EDE9] text-[#2D6A4F]">
                  <span className="material-symbols-outlined text-[20px]">payments</span>
                </span>
              </div>
              <div className="mt-4 flex items-baseline justify-between">
                <div className="text-2xl font-bold text-[#4C0816]">250,000 <span className="text-xs font-normal text-[#71594D]">VND</span></div>
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#F3EDE9] text-[#71594D]">
                  16cm Standard
                </span>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white shadow-sm flex flex-col justify-between border border-[#7A3E2D]/20">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-wider text-[#71594D] font-bold">
                  Storefront Live Sync
                </span>
                <span className="p-2 rounded-xl bg-[#D8F3DC] text-[#2D6A4F]">
                  <span className="material-symbols-outlined text-[20px]">storefront</span>
                </span>
              </div>
              <div className="mt-4 flex items-baseline justify-between">
                <div className="text-base font-bold text-[#280006]">100% Online</div>
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#D8F3DC] text-[#2D6A4F]">
                  Live Ready
                </span>
              </div>
            </div>
          </div>

          {/* Filter, Search & Category Tabs */}
          <div className="bg-white rounded-2xl p-4 shadow-sm flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-4 border border-[#7A3E2D]/20">
            {/* Search Box */}
            <div className="relative w-full xl:w-80 flex-shrink-0">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#71594D] text-[20px] pointer-events-none">
                search
              </span>
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FFF8F4] text-xs text-[#280006] placeholder:text-[#71594D] focus:outline-none focus:ring-1 focus:ring-[#4C0816] transition-all"
                placeholder="Search by cake name, flavor or SKU..."
                type="text"
              />
            </div>

            {/* Dynamic Category Tabs with Chosen Icons */}
            <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-none">
              <button
                onClick={() => setActiveCategory("ALL")}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  activeCategory === "ALL"
                    ? "bg-[#4C0816] text-[#FFF8F4] shadow-sm ring-1 ring-[#4C0816]"
                    : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#FFF8F4] hover:text-[#4C0816]"
                }`}
                type="button"
              >
                <span className="material-symbols-outlined text-[16px]">grid_view</span>
                <span>All ({catalog.length})</span>
              </button>

              {categories.map((cat) => {
                const count = catalog.filter((c) => c.category === cat.id).length;
                const isSelected = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setActiveCategory(cat.id)}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? "bg-[#4C0816] text-[#FFF8F4] shadow-sm font-bold ring-1 ring-[#4C0816]"
                        : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#FFF8F4] hover:text-[#4C0816]"
                    }`}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-[16px]">{cat.icon}</span>
                    <span>
                      {cat.name} ({count})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Data Table */}
          <div className="w-full overflow-x-auto rounded-2xl bg-white shadow-sm border border-[#7A3E2D]/20">
            <table className="table-fixed w-full min-w-[950px] border-collapse text-left">
              <thead>
                <tr className="bg-[#F9F2EE] text-xs font-bold text-[#71594D] uppercase tracking-wider h-12 border-b border-[#7A3E2D]/15">
                  <th className="w-[10%] px-4 py-3">Photo</th>
                  <th className="w-[28%] px-4 py-3">Cake Model &amp; Flavor</th>
                  <th className="w-[20%] px-4 py-3">Category</th>
                  <th className="w-[16%] px-4 py-3">Base Price (16cm)</th>
                  <th className="w-[14%] px-4 py-3">Store Status</th>
                  <th className="w-[12%] px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-xs text-[#280006] divide-y divide-[#7A3E2D]/10">
                {filteredCakes.map((cake) => {
                  const catItem = categories.find((c) => c.id === cake.category);
                  return (
                    <tr key={cake.id} className="hover:bg-[#FFF8F4]/80 transition-colors">
                      <td className="px-4 py-3.5 align-middle">
                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#F3EDE9] flex items-center justify-center shadow-inner">
                          <img className="w-full h-full object-cover" alt={cake.name} src={cake.imgUrl} />
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-middle">
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#4C0816] truncate">{cake.name}</div>
                          <div className="text-xs text-[#71594D] truncate mt-0.5">
                            {cake.flavor} • <span className="font-mono text-[#C9A45C] font-semibold">{cake.sku}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#F3EDE9] text-[#4C0816] border border-[#7A3E2D]/15">
                          <span className="material-symbols-outlined text-[15px] text-[#C9A45C]">
                            {catItem ? catItem.icon : "cake"}
                          </span>
                          <span>{cake.categoryLabel}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <div className="text-sm text-[#4C0816] font-bold">
                          {cake.basePrice.toLocaleString("vi-VN")} VND
                        </div>
                        <div className="text-[11px] text-[#71594D]">{cake.priceNote}</div>
                      </td>
                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        {cake.isPublished ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#D8F3DC] text-[#2D6A4F]">
                            <span className="w-2 h-2 rounded-full bg-[#2D6A4F]"></span>
                            Published
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#F3EDE9] text-[#71594D]">
                            <span className="w-2 h-2 rounded-full bg-[#71594D]"></span>
                            Hidden
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 align-middle text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => handleTogglePublish(cake.id)}
                            className="p-1.5 rounded-lg text-[#71594D] hover:bg-[#F3EDE9] hover:text-[#4C0816] transition-colors cursor-pointer"
                            title={cake.isPublished ? "Hide from Storefront" : "Publish to Storefront"}
                            type="button"
                          >
                            <span className="material-symbols-outlined text-[18px]">
                              {cake.isPublished ? "visibility_off" : "visibility"}
                            </span>
                          </button>
                          <button
                            onClick={() => handleOpenEdit(cake)}
                            className="p-1.5 rounded-lg text-[#71594D] hover:bg-[#F3EDE9] hover:text-[#4C0816] transition-colors cursor-pointer"
                            title="Edit Cake Model"
                            type="button"
                          >
                            <span className="material-symbols-outlined text-[18px]">edit</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* =================================================================== */}
      {/* 3. MODAL TẠO DANH MỤC MỚI + CHỌN ICON (CATEGORY CREATOR MODAL)       */}
      {/* =================================================================== */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6 shadow-2xl border-[1.5px] border-[#7A3E2D] space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#7A3E2D]/15">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#FDDCCC] text-[#4C0816] flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">create_new_folder</span>
                </div>
                <div>
                  <h3 className="font-bold text-base text-[#4C0816]">Create New Category</h3>
                  <p className="text-[11px] text-[#71594D]">Add a new menu category and select an artisan representative icon</p>
                </div>
              </div>
              <button
                onClick={() => setIsCategoryModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F3EDE9] text-[#71594D] hover:text-[#4C0816] flex items-center justify-center transition-colors cursor-pointer"
                type="button"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateCategory} className="space-y-4">
              {/* Category Name Input */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#280006] uppercase tracking-wider">
                  Category Name <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="e.g. Minimalist Bento, French Macarons, Cheesecakes..."
                  className="w-full px-4 py-2.5 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/30 text-sm font-semibold text-[#280006] focus:border-[#4C0816] outline-none"
                />
              </div>

              {/* Icon Selection Grid */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#280006] uppercase tracking-wider">
                  Select Menu Icon
                </label>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 p-3 bg-[#FFF8F4] rounded-xl border border-[#7A3E2D]/20 max-h-48 overflow-y-auto">
                  {ICON_OPTIONS.map((ico) => {
                    const isSelected = newCategoryIcon === ico.name;
                    return (
                      <button
                        key={ico.name}
                        type="button"
                        onClick={() => setNewCategoryIcon(ico.name)}
                        className={`flex flex-col items-center justify-center p-2 rounded-xl border text-center transition-all cursor-pointer ${
                          isSelected
                            ? "bg-[#4C0816] text-[#FFF8F4] border-[#4C0816] shadow-sm ring-2 ring-[#C9A45C]"
                            : "bg-white text-[#71594D] border-[#7A3E2D]/20 hover:border-[#4C0816] hover:bg-[#F9F2EE]"
                        }`}
                        title={ico.label}
                      >
                        <span className="material-symbols-outlined text-[20px]">{ico.name}</span>
                        <span className="text-[9px] font-medium truncate w-full mt-0.5">{ico.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Live Preview Chip */}
              <div className="p-3.5 bg-[#F9F2EE] rounded-xl border border-[#7A3E2D]/15 flex items-center justify-between">
                <span className="text-xs font-medium text-[#71594D]">Live Preview on Menu Tab:</span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-[#4C0816] text-[#FFF8F4] shadow-sm">
                  <span className="material-symbols-outlined text-[16px]">{newCategoryIcon}</span>
                  <span>{newCategoryName.trim() || "Category Name"}</span>
                </span>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-white border border-[#7A3E2D]/30 text-[#71594D] text-xs font-bold hover:bg-[#F9F2EE] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#4C0816] text-white text-xs font-bold hover:bg-[#280006] transition-all shadow-sm cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">add</span>
                  <span>Create Category</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
