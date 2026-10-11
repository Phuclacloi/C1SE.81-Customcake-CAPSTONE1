"use client";

import React, { useState } from "react";

interface CatalogCake {
  id: string;
  name: string;
  flavor: string;
  sku: string;
  category: "BIRTHDAY" | "CHOCOLATE" | "FRUIT";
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
    category: "BIRTHDAY",
    categoryLabel: "Birthday Cakes",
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
    category: "BIRTHDAY",
    categoryLabel: "Birthday Cakes",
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
    categoryLabel: "Fruit Cakes",
    basePrice: 280000,
    priceNote: "+70k / +170k upgrades",
    isPublished: true,
    imgUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuCzKku7sUcZTxYkDdCvNnDAjjOTSr-c8lUnMW2yXqrXto3AHT5RVrRqqu9TTKRqe5NfocbqhkFIGXOam--X7DXeD4wUin9FVq1CjodNfhnBvgG8a6I_BJ06l35yH7_gzlYLdqxCYoCPyVoUBYpGMQxejBg7LTIWmBWWy6vbdt4JSVjvTxQvb7jbvg9rdm_CW5gEZzHiQbYoxyPWXOoyf_u7NhOp04Tzqlx1E8dxrz-TAx9S9g42BKE",
  },
];

export const CakeCatalogManager: React.FC = () => {
  const [catalog, setCatalog] = useState<CatalogCake[]>(initialCatalog);
  const [activeCategory, setActiveCategory] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [editingCake, setEditingCake] = useState<CatalogCake | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form states for GD-32
  const [formName, setFormName] = useState("");
  const [formCategory, setFormCategory] = useState("birthday");
  const [formDesc, setFormDesc] = useState(
    "Soft, pillowy vanilla chiffon layered with fresh Da Lat strawberries and whipped chantilly buttercream. Baked fresh every morning in our Da Nang atelier."
  );
  const [tierUpgrade, setTierUpgrade] = useState(true);
  const [publishWeb, setPublishWeb] = useState(true);

  const filteredCakes = catalog.filter((item) => {
    if (activeCategory === "BIRTHDAY" && item.category !== "BIRTHDAY") return false;
    if (activeCategory === "CHOCOLATE" && item.category !== "CHOCOLATE") return false;
    if (activeCategory === "FRUIT" && item.category !== "FRUIT") return false;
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
    setFormCategory("birthday");
    setIsFormOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenEdit = (cake: CatalogCake) => {
    setEditingCake(cake);
    setFormName(cake.name);
    setFormCategory(cake.category.toLowerCase());
    setIsFormOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleTogglePublish = (id: string) => {
    setCatalog((prev) =>
      prev.map((c) => (c.id === id ? { ...c, isPublished: !c.isPublished } : c))
    );
  };

  const handleSaveCake = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      alert("Vui lòng nhập tên mẫu bánh!");
      return;
    }
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      if (editingCake) {
        setCatalog((prev) =>
          prev.map((c) =>
            c.id === editingCake.id
              ? {
                  ...c,
                  name: formName,
                  isPublished: publishWeb,
                }
              : c
          )
        );
      } else {
        const newCake: CatalogCake = {
          id: `cat-${Date.now()}`,
          name: formName,
          flavor: "Special Atelier Recipe",
          sku: `ATEL-NEW-${Date.now().toString().slice(-2)}`,
          category: formCategory === "chocolate" ? "CHOCOLATE" : formCategory === "fruit" ? "FRUIT" : "BIRTHDAY",
          categoryLabel: formCategory === "chocolate" ? "Chocolate Bakes" : formCategory === "fruit" ? "Fruit Cakes" : "Birthday Cakes",
          basePrice: 250000,
          priceNote: "+70k / +170k upgrades",
          isPublished: publishWeb,
          imgUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuA2XD70ZzKfNa8P55hsC8jPoiumsItTdZhV9ATK0rY-4RzGJcD5phRRuz-wDyh6yC1pCXr7f_ogVwlhsUHl4Vwk8QHX5xdN7XD9BXLDecgd5Y2ZLn6pmjo1W7gJzqWduZPrzqS1D_UBclP0cEsmExZ23HUwf7SjDU4ta_e-_wNTBFzd5HycVO7dP92cTkv33Ee5IZXXQbtxmkH2Wkf97W1zUc28JyB_Er03UPr25DzxuC5DW7kd6vc",
        };
        setCatalog((prev) => [newCake, ...prev]);
      }
      setIsFormOpen(false);
      alert("Đã lưu và đồng bộ mẫu bánh lên Storefront thành công!");
    }, 900);
  };

  return (
    <div className="flex flex-col w-full px-8 py-6 gap-6">
      {/* GD-32 ADD / EDIT FORM VIEW */}
      {isFormOpen ? (
        <div className="flex flex-col w-full max-w-6xl mx-auto space-y-6 pb-12">
          {/* Top Navigation & Context Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 bg-surface-container-lowest p-6 rounded-2xl shadow-sm">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="inline-flex items-center gap-1.5 font-label-md text-secondary hover:text-primary transition-colors text-xs font-semibold"
                >
                  <span className="material-symbols-outlined text-[18px]">arrow_back</span>
                  <span>Back to Catalog List</span>
                </button>
                <span className="text-outline-variant">•</span>
                <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full font-label-md text-[11px] font-bold bg-[#D8F3DC] text-[#2D6A4F] whitespace-nowrap">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2D6A4F]"></span>
                  Active in Catalog
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-label-md text-[11px] font-semibold bg-surface-container text-on-surface-variant whitespace-nowrap">
                  SKU: {editingCake ? editingCake.sku : "ATEL-NEW-XX"}
                </span>
              </div>
              <h1 className="font-headline-md text-primary-container tracking-tight font-bold text-2xl">
                {editingCake ? "Edit Catalog Cake" : "Add New Catalog Cake"}
              </h1>
              <p className="font-body-md text-secondary text-sm">
                Configure display details, standardized pricing matrices, and high-resolution real bakery photographs for customer direct storefront orders.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-label-md text-secondary hover:bg-surface-container transition-all text-xs"
                type="button"
              >
                <span className="material-symbols-outlined text-[18px]">history</span>
                <span>Version Log (Rev 3.2)</span>
              </button>
              <button
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-surface-container text-primary font-label-md font-semibold hover:bg-secondary-fixed transition-all text-xs"
                type="button"
              >
                <span className="material-symbols-outlined text-[18px]">visibility</span>
                <span>Storefront Preview</span>
              </button>
            </div>
          </div>

          {/* Main 2-Column Workstation Form */}
          <form onSubmit={handleSaveCake} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start" id="cake-catalog-form">
            {/* LEFT COLUMN: Metadata, Categories, Editorial Copy, and Real-Photo Uploader (6 cols) */}
            <div className="lg:col-span-6 flex flex-col gap-6">
              {/* Panel 1: Cake Core Information */}
              <div className="bg-surface-container-lowest rounded-2xl p-6 sm:p-7 shadow-sm space-y-5">
                <div className="flex items-center justify-between pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-tertiary-fixed-dim text-[22px]">cake</span>
                    <h2 className="font-headline-sm text-primary-container text-lg font-bold">Cake Details &amp; Editorial</h2>
                  </div>
                  <span className="font-label-md text-secondary text-xs uppercase tracking-wider font-semibold">Storefront Presentation</span>
                </div>
                {/* Cake Model Name */}
                <div className="flex flex-col gap-1.5">
                  <label className="font-label-lg text-primary-container text-xs font-bold flex items-center justify-between" htmlFor="cake-name">
                    <span>Cake Model Name <span className="text-error">*</span></span>
                    <span className="font-label-md text-secondary text-xs font-normal">Max 80 chars</span>
                  </label>
                  <input
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full h-12 px-4 rounded-xl bg-surface text-on-surface font-body-md text-sm border border-outline-variant/60 focus:bg-surface-container-lowest focus:outline-none transition-all placeholder:text-outline"
                    placeholder="e.g. Classic Strawberry Chiffon Cake"
                    type="text"
                    required
                  />
                </div>
                {/* Menu Category & Tags */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="font-label-lg text-primary-container text-xs font-bold">Menu Category <span className="text-error">*</span></label>
                    <div className="relative">
                      <select
                        value={formCategory}
                        onChange={(e) => setFormCategory(e.target.value)}
                        className="w-full h-12 px-4 pr-10 rounded-xl bg-surface text-on-surface font-body-md text-sm border border-outline-variant/60 appearance-none focus:outline-none cursor-pointer"
                      >
                        <option value="birthday">Birthday Cakes</option>
                        <option value="chocolate">Chocolate Bakes</option>
                        <option value="fruit">Fruit Cakes</option>
                        <option value="mini">Mini Bakes &amp; Bento</option>
                        <option value="wedding">Tiered Celebrations</option>
                      </select>
                      <span className="material-symbols-outlined absolute right-3 top-3 text-secondary pointer-events-none text-[20px]">expand_more</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="font-label-lg text-primary-container text-xs font-bold">Bake Occasion Tags</label>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full font-label-md text-xs bg-secondary-container text-on-secondary-container font-semibold">
                        Kids Birthday
                      </span>
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full font-label-md text-xs bg-secondary-container text-on-secondary-container font-semibold">
                        Pastel Aesthetic
                      </span>
                    </div>
                  </div>
                </div>
                {/* Editorial Description */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label className="font-label-lg text-primary-container text-xs font-bold">Editorial Description (Storefront View)</label>
                    <span className="font-label-md text-secondary text-xs font-normal">Customer-facing luxury copy</span>
                  </div>
                  <textarea
                    value={formDesc}
                    onChange={(e) => setFormDesc(e.target.value)}
                    className="w-full p-4 rounded-xl bg-surface text-on-surface font-body-md text-xs border border-outline-variant/60 focus:bg-surface-container-lowest focus:outline-none transition-all resize-none"
                    rows={3}
                  />
                </div>
              </div>

              {/* Panel 2: Real Bakery Cake Photographs */}
              <div className="bg-surface-container-lowest rounded-2xl p-6 sm:p-7 shadow-sm space-y-5">
                <div className="flex items-center justify-between pb-3">
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-tertiary-fixed-dim text-[22px]">photo_camera</span>
                      <h2 className="font-headline-sm text-primary-container text-lg font-bold">Bakery Cake Photographs</h2>
                    </div>
                    <p className="font-label-md text-secondary text-xs mt-0.5">High-resolution authentic studio captures for customer order preview</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label-md text-xs bg-[#D8F3DC] text-[#2D6A4F] font-bold whitespace-nowrap">
                    <span className="material-symbols-outlined text-[14px]">verified</span>
                    100% Real Bakery Photo
                  </span>
                </div>

                {/* Primary Hero Photo */}
                <div className="relative group rounded-2xl overflow-hidden bg-surface-container-low">
                  <div className="relative w-full h-72 sm:h-80 overflow-hidden bg-surface-container">
                    <img
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      alt="Artisanal Cake"
                      src={editingCake ? editingCake.imgUrl : "https://lh3.googleusercontent.com/aida-public/AB6AXuA2XD70ZzKfNa8P55hsC8jPoiumsItTdZhV9ATK0rY-4RzGJcD5phRRuz-wDyh6yC1pCXr7f_ogVwlhsUHl4Vwk8QHX5xdN7XD9BXLDecgd5Y2ZLn6pmjo1W7gJzqWduZPrzqS1D_UBclP0cEsmExZ23HUwf7SjDU4ta_e-_wNTBFzd5HycVO7dP92cTkv33Ee5IZXXQbtxmkH2Wkf97W1zUc28JyB_Er03UPr25DzxuC5DW7kd6vc"}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-primary/80 via-primary/20 to-transparent flex flex-col justify-end p-5 text-on-primary">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="font-label-md uppercase tracking-wider text-tertiary-fixed text-[11px] font-bold">Hero Cover View (Primary)</span>
                          <p className="font-headline-sm text-surface leading-tight text-base font-bold">{formName || "Model Cake Cover"}</p>
                          <span className="font-label-md text-surface-container-highest/80 text-xs">2400 × 2400 px • 4.2 MB • Natural Atelier Sunlight</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Perspective Gallery */}
                <div className="flex flex-col gap-2 pt-1">
                  <span className="font-label-md text-secondary text-xs uppercase tracking-wider font-semibold">Storefront Perspective Gallery (3 Slots)</span>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="relative rounded-xl overflow-hidden bg-surface-container shadow-sm p-1">
                      <div className="h-24 w-full rounded-lg overflow-hidden relative">
                        <img
                          className="w-full h-full object-cover"
                          alt="Cover"
                          src="https://lh3.googleusercontent.com/aida-public/AB6AXuAuFHCq-4D_IC6zPF6GXwSI9VtwNu8LLcZPxUKzwhUPsX4g7cITRBGid4krZwERcaA2R61L4Ps4mzi1RbMqE0dke9il37yvKFrZhazp7kx1XTgFNAk1coORkxy6JTk6WN_lq6E1JeVQRlq7fe9JRQIjwqPcs8uDui1ljvfp1jpHvpOwGHZrBx4CKIaLPjojc-AjY507e-lMcjj180f7yOuHuMnyEwZsBvJ1p-RNcWSpbUcEg2eLOcA"
                        />
                        <span className="absolute top-1.5 left-1.5 bg-primary/80 text-tertiary-fixed text-[10px] font-bold px-2 py-0.5 rounded-full">Cover 1:1</span>
                      </div>
                      <div className="p-1 text-center">
                        <span className="font-label-md text-primary text-[11px] font-bold block truncate">Front Angle (Hero)</span>
                      </div>
                    </div>

                    <div className="relative rounded-xl overflow-hidden bg-surface-container-low shadow-sm p-1">
                      <div className="h-24 w-full rounded-lg overflow-hidden relative">
                        <img
                          className="w-full h-full object-cover"
                          alt="Cross Section"
                          src="https://lh3.googleusercontent.com/aida-public/AB6AXuCA_E8pj7BXDWbhsKxmIwTtnnmO66IQtqw9xAJHrP23Vpg03vFF9sf628ufls5QtpWijadZxusTcN1U-MO18L4Hi9sJavvVXisp-pOfEwH1Tndl9x7vKXo5pb3soJNwg_vY3AmRGAN8op2Ef6BoDzvJge2AHbkEpal2A_QnBuJ2SCh3tqawgM4qp5sEFNTVglXT9VtdNZCCXwqbsndHN26wpfKarreXiP7H60qbGMZ2UVKbzOOry5U"
                        />
                        <span className="absolute top-1.5 left-1.5 bg-surface/90 text-on-surface text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">Cross Section</span>
                      </div>
                      <div className="p-1 text-center">
                        <span className="font-label-md text-secondary text-[11px] block truncate">Crumb &amp; Fill View</span>
                      </div>
                    </div>

                    <div className="relative rounded-xl overflow-hidden bg-surface-container-low shadow-sm p-1">
                      <div className="h-24 w-full rounded-lg overflow-hidden relative">
                        <img
                          className="w-full h-full object-cover"
                          alt="Boxed presentation"
                          src="https://lh3.googleusercontent.com/aida-public/AB6AXuA2hYyTSFMikzVxN0zKeJmGg4zVM6XZRDKTnkD-OveEQEF34UGtuk2Yjs7X2veFi8kWuLsmbDO42ueYS56K5DIqfUTc2zEuItCrfpIPbe-UeeBRgPClXNsvfrtauVaCl4DBAkMXoQYFZx2AFpl0Hep1r2wFCQXYgSz_uEOPavnNtIsE-Ce_Ahd9chsiW9_BtsIOJNc2nrdpT32ElEj4KVSUUVSMwdto_PqRMUDygQfTSmF_ywfKpdo"
                        />
                        <span className="absolute top-1.5 left-1.5 bg-surface/90 text-on-surface text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">Boxed Tier</span>
                      </div>
                      <div className="p-1 text-center">
                        <span className="font-label-md text-secondary text-[11px] block truncate">Gift Packaging</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Pricing Matrix & Storefront Rules (6 cols) */}
            <div className="lg:col-span-6 flex flex-col gap-6">
              {/* Panel 3: Supported Sizes & Price Truth Matrix */}
              <div className="bg-surface-container-lowest rounded-2xl p-6 sm:p-7 shadow-sm space-y-5">
                <div className="flex items-center justify-between pb-3">
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-tertiary-fixed-dim text-[22px]">payments</span>
                      <h2 className="font-headline-sm text-primary-container text-lg font-bold">Supported Sizes &amp; Base Price</h2>
                    </div>
                    <p className="font-label-md text-secondary text-xs mt-0.5">Immutable single source of price truth per Atelier guidelines</p>
                  </div>
                  <span className="font-label-md text-[11px] font-bold px-2.5 py-1 rounded-full bg-surface-container text-primary uppercase tracking-wide">
                    VND Rules Enforced
                  </span>
                </div>

                <div className="flex flex-col gap-3.5">
                  {/* Size Card 1: 16cm */}
                  <div className="bg-surface-container-low rounded-xl p-4 flex flex-col gap-2.5 border border-outline-variant/40">
                    <div className="flex items-center justify-between">
                      <span className="font-title-md text-primary-container text-sm font-bold">
                        Size 16cm <span className="font-label-md text-secondary text-xs font-normal">(4–6 Servings)</span>
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full font-label-md text-[11px] font-bold bg-[#FEF3C7] text-[#B45309]">
                        Bestseller Base
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                      <div className="sm:col-span-6">
                        <span className="font-label-md text-secondary text-xs block mb-1">Standard Base Price</span>
                        <input
                          className="w-full h-10 px-3 bg-surface font-price-numeric text-primary font-bold rounded-lg text-sm border border-outline-variant/40"
                          readOnly
                          value="250,000 VND"
                        />
                      </div>
                      <div className="sm:col-span-6 text-xs text-secondary leading-tight">
                        <span className="font-semibold text-primary block">Dimensions:</span>
                        <span>Ø 160mm × H 90mm • ~600g</span>
                      </div>
                    </div>
                  </div>

                  {/* Size Card 2: 20cm */}
                  <div className="bg-surface-container-low rounded-xl p-4 flex flex-col gap-2.5 border border-outline-variant/40">
                    <div className="flex items-center justify-between">
                      <span className="font-title-md text-primary-container text-sm font-bold">
                        Size 20cm <span className="font-label-md text-secondary text-xs font-normal">(8–10 Servings)</span>
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full font-label-md text-[11px] font-bold bg-secondary-container text-on-secondary-container">
                        +70,000 VND Upgrade
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                      <div className="sm:col-span-6">
                        <span className="font-label-md text-secondary text-xs block mb-1">Standard Base Price</span>
                        <input
                          className="w-full h-10 px-3 bg-surface font-price-numeric text-primary font-bold rounded-lg text-sm border border-outline-variant/40"
                          readOnly
                          value="320,000 VND"
                        />
                      </div>
                      <div className="sm:col-span-6 text-xs text-secondary leading-tight">
                        <span className="font-semibold text-primary block">Dimensions:</span>
                        <span>Ø 200mm × H 90mm • ~950g</span>
                      </div>
                    </div>
                  </div>

                  {/* Size Card 3: 24cm */}
                  <div className="bg-surface-container-low rounded-xl p-4 flex flex-col gap-2.5 border border-outline-variant/40">
                    <div className="flex items-center justify-between">
                      <span className="font-title-md text-primary-container text-sm font-bold">
                        Size 24cm <span className="font-label-md text-secondary text-xs font-normal">(12–15 Servings)</span>
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full font-label-md text-[11px] font-bold bg-secondary-container text-on-secondary-container">
                        +170,000 VND Upgrade
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                      <div className="sm:col-span-6">
                        <span className="font-label-md text-secondary text-xs block mb-1">Standard Base Price</span>
                        <input
                          className="w-full h-10 px-3 bg-surface font-price-numeric text-primary font-bold rounded-lg text-sm border border-outline-variant/40"
                          readOnly
                          value="420,000 VND"
                        />
                      </div>
                      <div className="sm:col-span-6 text-xs text-secondary leading-tight">
                        <span className="font-semibold text-primary block">Dimensions:</span>
                        <span>Ø 240mm × H 100mm • ~1,400g</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2-Tier Structuring Upgrade Switch */}
                <div className="p-4 rounded-xl bg-surface-container flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-surface-container-lowest text-primary flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm">
                      <span className="material-symbols-outlined text-[20px]">layers</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="font-label-lg text-primary text-xs font-bold">
                        Allow 2-Tier Upgrade (16cm + 22cm Architecture)
                      </span>
                      <span className="font-body-md text-secondary text-[11px]">
                        Enables customers to request wedding / banquet multi-tier stacking with internal dowel support (+80,000 VND structuring fee).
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
                    <div className="w-11 h-6 bg-surface-container-highest peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#2D6A4F]"></div>
                  </label>
                </div>

                {/* Atelier Frosting Tint Variations */}
                <div className="flex flex-col gap-2 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="font-label-lg text-primary-container text-xs font-bold">
                      Atelier Frosting Tint Variations
                    </span>
                    <span className="font-label-md text-secondary text-xs">Customer selectable on checkout</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="flex items-center gap-2 p-2 rounded-xl bg-surface shadow-inner border border-outline-variant/30">
                      <span className="w-5 h-5 rounded-full bg-[#FFF8F4] border border-[#7A3E2D]/20 shadow-sm flex-shrink-0"></span>
                      <span className="font-label-md text-xs text-primary font-semibold truncate">Cream White</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 rounded-xl bg-surface shadow-inner border border-outline-variant/30">
                      <span className="w-5 h-5 rounded-full bg-[#FDDCCC] shadow-sm flex-shrink-0"></span>
                      <span className="font-label-md text-xs text-primary font-semibold truncate">Blush Pink</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 rounded-xl bg-surface shadow-inner border border-outline-variant/30">
                      <span className="w-5 h-5 rounded-full bg-[#312100] shadow-sm flex-shrink-0"></span>
                      <span className="font-label-md text-xs text-primary font-semibold truncate">Belgian Cocoa</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 rounded-xl bg-surface shadow-inner border border-outline-variant/30">
                      <span className="w-5 h-5 rounded-full bg-[#FFDEA4] shadow-sm flex-shrink-0"></span>
                      <span className="font-label-md text-xs text-primary font-semibold truncate">Pastel Butter</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Panel 4: Storefront & Dispatch Rules */}
              <div className="bg-surface-container-lowest rounded-2xl p-6 sm:p-7 shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-2">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-tertiary-fixed-dim text-[22px]">storefront</span>
                    <h2 className="font-headline-sm text-primary-container text-lg font-bold">Storefront &amp; Dispatch Rules</h2>
                  </div>
                  <span className="font-label-md text-secondary text-xs font-semibold uppercase tracking-wider">Online Sync</span>
                </div>

                <div className="flex items-center justify-between p-4 rounded-xl bg-surface-container-low border border-outline-variant/40">
                  <div className="flex flex-col">
                    <span className="font-label-lg text-primary text-xs font-bold">
                      Publish to Customer Storefront
                    </span>
                    <span className="font-body-md text-secondary text-[11px]">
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
                    <div className="w-11 h-6 bg-surface-container-highest peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#2D6A4F]"></div>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="p-3.5 rounded-xl bg-surface border border-outline-variant/40 flex flex-col gap-1">
                    <span className="font-title-md text-primary text-xs font-bold">Min 4 Hours Lead Time</span>
                    <span className="font-body-md text-secondary text-[11px]">Same-day cutoff at 17:00</span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-surface border border-outline-variant/40 flex flex-col gap-1">
                    <span className="font-title-md text-primary text-xs font-bold">Da Nang Metro (+25k VND)</span>
                    <span className="font-body-md text-secondary text-[11px]">Chilled temperature-controlled box</span>
                  </div>
                </div>

                {/* Artisanal Quality Alert */}
                <div className="p-3 rounded-xl bg-[#D8F3DC]/60 border border-[#B7E4C7] flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-[#2D6A4F] text-[18px] mt-0.5">verified</span>
                  <div className="flex flex-col text-xs text-[#2D6A4F]">
                    <span className="font-bold text-[#2D6A4F]">Artisanal Confectionery Quality Integrity</span>
                    <span>100% freshly baked daily with pure French dairy cream and premium imported chocolate.</span>
                  </div>
                </div>
              </div>
            </div>
          </form>

          {/* Sticky Bottom Atelier Action Ribbon */}
          <div className="sticky bottom-6 z-30 w-full bg-surface-container-lowest/95 backdrop-blur-md rounded-2xl p-4 sm:p-5 shadow-2xl flex flex-wrap items-center justify-between gap-4 border border-outline-variant/60">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="font-label-lg text-secondary hover:text-error transition-colors px-2 py-1 text-xs font-bold"
              >
                Discard Changes
              </button>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="px-6 py-3 rounded-xl bg-surface text-secondary hover:bg-surface-container font-label-md text-xs font-semibold transition-all"
              >
                Cancel &amp; Exit
              </button>
              <button
                form="cake-catalog-form"
                disabled={isSubmitting}
                className="inline-flex items-center gap-2.5 px-8 py-3 rounded-xl bg-primary-container text-surface hover:bg-[#58111A] font-label-lg text-xs font-bold shadow-lg transition-all"
                type="submit"
              >
                <span className="material-symbols-outlined text-tertiary-fixed-dim text-[20px]">
                  {isSubmitting ? "sync" : "check_circle"}
                </span>
                <span>{isSubmitting ? "Publishing to Web..." : "Save & Publish to Web"}</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* GD-31 MAIN CATALOG TABLE VIEW */
        <>
          {/* Summary & Quick Actions Header */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 rounded-full font-label-md text-[11px] uppercase tracking-wider bg-secondary-container text-on-secondary-container font-semibold">
                  Catalog Master Ledger
                </span>
                <span className="text-outline-variant">•</span>
                <span className="font-label-md text-xs text-secondary">Atelier Base Engine v4.2</span>
              </div>
              <h1 className="font-headline-lg text-primary tracking-tight font-bold text-3xl">
                Bakery Cake Menu Catalog
              </h1>
              <p className="font-body-md text-secondary text-sm mt-1">
                Manage ready-to-order bakery creations, update base prices, and toggle public storefront visibility.
              </p>
            </div>
            <div className="flex items-center gap-3 self-start lg:self-center">
              <button
                onClick={() => setCatalog([...initialCatalog])}
                className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-surface-container text-secondary font-label-lg text-xs font-bold shadow-sm hover:bg-surface-variant transition-colors"
                type="button"
              >
                <span className="material-symbols-outlined text-[18px]">sync</span>
                <span>Batch Status Sync</span>
              </button>
              <button
                onClick={handleOpenAdd}
                className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-[#4C0816] text-[#FFF8F4] font-label-lg text-xs font-bold shadow-md hover:bg-[#58111A] transition-all cursor-pointer"
                type="button"
              >
                <span className="material-symbols-outlined text-[20px]">add</span>
                <span>+ Add New Cake Model</span>
              </button>
            </div>
          </div>

          {/* Metric Summary Cards (4 Cards) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-surface-container-lowest shadow-sm flex flex-col justify-between border border-outline-variant/60">
              <div className="flex items-center justify-between">
                <span className="font-label-md text-xs uppercase tracking-wider text-secondary font-bold">
                  Total Catalog Items
                </span>
                <span className="p-2 rounded-xl bg-surface-container text-primary">
                  <span className="material-symbols-outlined text-[20px]">cake</span>
                </span>
              </div>
              <div className="mt-4 flex items-baseline justify-between">
                <div className="font-headline-md text-primary font-bold text-2xl">{catalog.length} Cakes</div>
                <span className="whitespace-nowrap px-2.5 py-1 rounded-full font-label-md text-xs font-bold bg-[#D8F3DC] text-[#2D6A4F]">
                  {catalog.filter((c) => c.isPublished).length} Active
                </span>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-surface-container-lowest shadow-sm flex flex-col justify-between border border-outline-variant/60">
              <div className="flex items-center justify-between">
                <span className="font-label-md text-xs uppercase tracking-wider text-secondary font-bold">
                  Base Starting Price
                </span>
                <span className="p-2 rounded-xl bg-surface-container text-primary">
                  <span className="material-symbols-outlined text-[20px]">payments</span>
                </span>
              </div>
              <div className="mt-4 flex items-baseline justify-between">
                <div className="font-headline-md text-primary font-bold text-2xl">
                  250,000 <span className="font-label-md text-xs text-secondary font-normal">VND</span>
                </div>
                <span className="whitespace-nowrap px-2.5 py-1 rounded-full font-label-md text-xs font-semibold bg-surface-container text-secondary">
                  16cm Standard
                </span>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-surface-container-lowest shadow-sm flex flex-col justify-between border border-outline-variant/60">
              <div className="flex items-center justify-between">
                <span className="font-label-md text-xs uppercase tracking-wider text-secondary font-bold">
                  Top Seller Category
                </span>
                <span className="p-2 rounded-xl bg-surface-container text-primary">
                  <span className="material-symbols-outlined text-[20px]">local_fire_department</span>
                </span>
              </div>
              <div className="mt-4 flex items-baseline justify-between">
                <div className="font-title-md text-primary font-bold truncate text-base">Birthday Cakes</div>
                <span className="whitespace-nowrap px-2.5 py-1 rounded-full font-label-md text-xs font-semibold bg-surface-container text-secondary">
                  8 Models
                </span>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-surface-container-lowest shadow-sm flex flex-col justify-between border border-outline-variant/60">
              <div className="flex items-center justify-between">
                <span className="font-label-md text-xs uppercase tracking-wider text-secondary font-bold">
                  Storefront Kiosk Mode
                </span>
                <span className="p-2 rounded-xl bg-surface-container text-primary">
                  <span className="material-symbols-outlined text-[20px]">storefront</span>
                </span>
              </div>
              <div className="mt-4 flex items-baseline justify-between">
                <div className="font-title-md text-primary font-bold text-base">Online &amp; Synced</div>
                <span className="whitespace-nowrap px-2.5 py-1 rounded-full font-label-md text-xs font-bold bg-[#D8F3DC] text-[#2D6A4F]">
                  Storefront Live
                </span>
              </div>
            </div>
          </div>

          {/* Filter & Search Controls */}
          <div className="bg-surface-container-lowest rounded-2xl p-4 shadow-sm flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-4 border border-outline-variant/60">
            <div className="relative w-full xl:w-96 flex-shrink-0">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-secondary text-[20px] pointer-events-none">
                search
              </span>
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-container-low font-body-md text-xs text-on-surface placeholder:text-secondary focus:outline-none focus:bg-surface-container transition-colors"
                placeholder="Search catalog cake by name, flavor or SKU..."
                type="text"
              />
            </div>
            <div className="flex items-center gap-2 overflow-x-auto py-1">
              <button
                onClick={() => setActiveCategory("ALL")}
                className={`whitespace-nowrap px-4 py-2 rounded-full font-label-md text-xs font-bold transition-all ${
                  activeCategory === "ALL"
                    ? "bg-[#4C0816] text-[#FFF8F4] shadow-sm font-bold ring-1 ring-[#4C0816]"
                    : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#FFF8F4] hover:text-[#4C0816]"
                }`}
                type="button"
              >
                All ({catalog.length})
              </button>
              <button
                onClick={() => setActiveCategory("BIRTHDAY")}
                className={`whitespace-nowrap px-4 py-2 rounded-full font-label-md text-xs font-semibold transition-all ${
                  activeCategory === "BIRTHDAY"
                    ? "bg-[#4C0816] text-[#FFF8F4] shadow-sm font-bold ring-1 ring-[#4C0816]"
                    : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#FFF8F4] hover:text-[#4C0816]"
                }`}
                type="button"
              >
                Birthday Cakes (8)
              </button>
              <button
                onClick={() => setActiveCategory("CHOCOLATE")}
                className={`whitespace-nowrap px-4 py-2 rounded-full font-label-md text-xs font-semibold transition-all ${
                  activeCategory === "CHOCOLATE"
                    ? "bg-[#4C0816] text-[#FFF8F4] shadow-sm font-bold ring-1 ring-[#4C0816]"
                    : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#FFF8F4] hover:text-[#4C0816]"
                }`}
                type="button"
              >
                Chocolate Bakes (5)
              </button>
              <button
                onClick={() => setActiveCategory("FRUIT")}
                className={`whitespace-nowrap px-4 py-2 rounded-full font-label-md text-xs font-semibold transition-all ${
                  activeCategory === "FRUIT"
                    ? "bg-[#4C0816] text-[#FFF8F4] shadow-sm font-bold ring-1 ring-[#4C0816]"
                    : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#FFF8F4] hover:text-[#4C0816]"
                }`}
                type="button"
              >
                Fruit Cakes (5)
              </button>
            </div>
            <div className="flex items-center justify-end flex-shrink-0">
              <div className="relative">
                <select className="appearance-none bg-surface-container-low text-on-surface font-label-md text-xs font-semibold pl-4 pr-10 py-2.5 rounded-xl focus:outline-none focus:bg-surface-container cursor-pointer transition-colors">
                  <option>Sort: Best Selling First</option>
                  <option>Sort: Price (Low to High)</option>
                  <option>Sort: Price (High to Low)</option>
                  <option>Sort: Newest Recipe Added</option>
                </select>
                <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-secondary pointer-events-none text-[18px]">
                  expand_more
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Data Table (Rigid Grid) */}
          <div className="w-full overflow-x-auto min-w-0 rounded-2xl bg-surface-container-lowest shadow-sm border border-outline-variant/60">
            <table className="table-fixed w-full min-w-[950px] border-collapse text-left">
              <thead>
                <tr className="bg-surface-container font-label-md text-xs font-bold text-secondary uppercase tracking-wider h-12">
                  <th className="w-[10%] px-4 py-3">Photo</th>
                  <th className="w-[28%] px-4 py-3">Cake Model &amp; Flavor</th>
                  <th className="w-[18%] px-4 py-3">Category</th>
                  <th className="w-[16%] px-4 py-3">Base Price (16cm)</th>
                  <th className="w-[14%] px-4 py-3">Store Status</th>
                  <th className="w-[14%] px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="font-body-md text-xs text-on-surface divide-y divide-outline-variant/40">
                {filteredCakes.map((cake) => (
                  <tr key={cake.id} className="hover:bg-surface-container-low/70 transition-colors">
                    <td className="px-4 py-3.5 align-middle">
                      <div className="w-12 h-12 rounded-xl overflow-hidden bg-surface-container flex items-center justify-center shadow-inner">
                        <img className="w-full h-full object-cover" alt={cake.name} src={cake.imgUrl} />
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-middle">
                      <div className="min-w-0">
                        <div className="font-title-md text-sm font-bold text-on-surface truncate">{cake.name}</div>
                        <div className="font-label-md text-xs text-secondary truncate mt-0.5">
                          {cake.flavor} • <span className="font-mono text-outline">SKU: {cake.sku}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                      <span className="inline-flex items-center px-3 py-1 rounded-full font-label-md text-xs font-semibold bg-surface-container text-secondary">
                        {cake.categoryLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                      <div className="font-price-numeric text-sm text-primary font-bold">
                        {cake.basePrice.toLocaleString("vi-VN")} VND
                      </div>
                      <div className="font-label-md text-[11px] text-secondary">{cake.priceNote}</div>
                    </td>
                    <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                      {cake.isPublished ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label-md text-xs font-bold bg-[#D8F3DC] text-[#2D6A4F]">
                          <span className="w-2 h-2 rounded-full bg-[#2D6A4F]"></span>
                          Published
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label-md text-xs font-bold bg-surface-container text-secondary">
                          <span className="w-2 h-2 rounded-full bg-secondary"></span>
                          Hidden
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 align-middle text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => handleOpenEdit(cake)}
                          className="px-3.5 py-1.5 rounded-full font-label-md text-xs font-bold bg-surface-container text-primary hover:bg-surface-variant transition-colors"
                          type="button"
                        >
                          Edit Details
                        </button>
                        <button
                          onClick={() => handleTogglePublish(cake.id)}
                          className="p-1.5 rounded-full text-secondary hover:text-primary hover:bg-surface-container transition-colors"
                          title="Toggle Storefront Visibility"
                          type="button"
                        >
                          <span className="material-symbols-outlined text-[20px]">
                            {cake.isPublished ? "visibility" : "visibility_off"}
                          </span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};
