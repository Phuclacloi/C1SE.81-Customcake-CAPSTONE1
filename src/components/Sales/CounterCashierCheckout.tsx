"use client";

import React, { useState, useMemo } from "react";

interface QuickProduct {
  id: number;
  name: string;
  category: "CAKES" | "SLICES" | "ACCESSORIES";
  categoryLabel: string;
  unitPrice: number;
  image: string;
  specs: string;
}

const QUICK_COUNTER_PRODUCTS: QuickProduct[] = [
  {
    id: 101,
    name: "Classic Strawberry Chiffon (16cm)",
    category: "CAKES",
    categoryLabel: "Boutique Cake",
    unitPrice: 250000,
    image: "/images/cakes/cake_001_15789855.jpg",
    specs: "Vanilla Chiffon • Fresh Da Lat Berries",
  },
  {
    id: 102,
    name: "Belgian Chocolate Truffle (20cm)",
    category: "CAKES",
    categoryLabel: "Boutique Cake",
    unitPrice: 320000,
    image: "/images/cakes/belgian_chocolate_truffle.jpg",
    specs: "Dark Ganache 70% • Cocoa Dusting",
  },
  {
    id: 103,
    name: "Vintage Pastel Rose Chantilly (18cm)",
    category: "CAKES",
    categoryLabel: "Boutique Cake",
    unitPrice: 280000,
    image: "/images/cakes/cake_002_15659580.jpg",
    specs: "French Chantilly Cream • Silk Piping",
  },
  {
    id: 104,
    name: "Fresh Mango Jasmine Chiffon (16cm)",
    category: "CAKES",
    categoryLabel: "Boutique Cake",
    unitPrice: 280000,
    image: "/images/cakes/cake_004_16068907.jpg",
    specs: "Cat Chu Mango Puree • Light Cream",
  },
  {
    id: 105,
    name: "Royal 2-Tier Princess Celebration",
    category: "CAKES",
    categoryLabel: "Boutique Cake",
    unitPrice: 520000,
    image: "/images/cakes/cake_005_15881955.jpg",
    specs: "Tiered 16cm+22cm • Golden Pearl Arch",
  },
  {
    id: 106,
    name: "Red Velvet Royal Dessert Slice",
    category: "SLICES",
    categoryLabel: "Pastry Slice",
    unitPrice: 55000,
    image: "/images/cakes/cake_010_15624404.jpg",
    specs: "Cream Cheese Frosting • Cocoa Velvet",
  },
  {
    id: 107,
    name: "Matcha Tiramisu Gourmet Slice",
    category: "SLICES",
    categoryLabel: "Pastry Slice",
    unitPrice: 60000,
    image: "/images/cakes/cake_011_15583012.jpg",
    specs: "Uji Ceremonial Matcha • Mascarpone",
  },
  {
    id: 108,
    name: "Fresh Strawberry Cupcake Box (4pcs)",
    category: "SLICES",
    categoryLabel: "Cupcake Pack",
    unitPrice: 120000,
    image: "/images/cakes/cake_012_15428264.jpg",
    specs: "Vanilla Sponge • Strawberry Chantilly",
  },
  {
    id: 109,
    name: "Gold Acrylic 'Happy Birthday' Topper",
    category: "ACCESSORIES",
    categoryLabel: "Cake Accent",
    unitPrice: 35000,
    image: "/images/cakes/cake_025_15347665.jpg",
    specs: "Mirror Laser-Cut Acrylic • Reusable",
  },
  {
    id: 110,
    name: "Pastel Number Birthday Candle (#5)",
    category: "ACCESSORIES",
    categoryLabel: "Candle Set",
    unitPrice: 15000,
    image: "/images/cakes/cake_026_15150378.jpg",
    specs: "Smokeless Natural Wax • Gradient Pastel",
  },
  {
    id: 111,
    name: "Luxury Atelier Satin Ribbon Bow",
    category: "ACCESSORIES",
    categoryLabel: "Packaging",
    unitPrice: 20000,
    image: "/images/cakes/cake_028_15573085.jpg",
    specs: "Deep Burgundy Satin • Hand-Tied",
  },
  {
    id: 112,
    name: "Artisanal Stainless Pastry Knife Set",
    category: "ACCESSORIES",
    categoryLabel: "Utensil",
    unitPrice: 45000,
    image: "/images/cakes/cake_030_15869852.jpg",
    specs: "Gold-Plated Stainless Steel • Serrated",
  },
];

interface CartItem {
  id: number;
  name: string;
  unitPrice: number;
  qty: number;
  image?: string;
}

export const CounterCashierCheckout: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<"ALL" | "CAKES" | "SLICES" | "ACCESSORIES">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [tenderMethod, setTenderMethod] = useState<"cash" | "vietqr">("cash");
  const [cashGiven, setCashGiven] = useState<number>(500000);
  const [cart, setCart] = useState<CartItem[]>([
    {
      id: 102,
      name: "Belgian Chocolate Truffle (20cm)",
      unitPrice: 320000,
      qty: 1,
      image: "/images/cakes/belgian_chocolate_truffle.jpg",
    },
    {
      id: 109,
      name: "Gold Acrylic 'Happy Birthday' Topper",
      unitPrice: 35000,
      qty: 1,
      image: "/images/cakes/cake_025_15347665.jpg",
    },
    {
      id: 110,
      name: "Pastel Number Birthday Candle (#5)",
      unitPrice: 15000,
      qty: 1,
      image: "/images/cakes/cake_026_15150378.jpg",
    },
  ]);

  const filteredProducts = useMemo(() => {
    return QUICK_COUNTER_PRODUCTS.filter((p) => {
      if (activeCategory !== "ALL" && p.category !== activeCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return p.name.toLowerCase().includes(q) || p.specs.toLowerCase().includes(q);
      }
      return true;
    });
  }, [activeCategory, searchQuery]);

  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  const changeDue = Math.max(0, cashGiven - subtotal);

  const updateQty = (id: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, qty: Math.max(0, item.qty + delta) } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const removeRow = (id: number) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const addQuickItem = (product: QuickProduct) => {
    const existing = cart.find((i) => i.id === product.id);
    if (existing) {
      updateQty(existing.id, 1);
    } else {
      setCart((prev) => [
        ...prev,
        {
          id: product.id,
          name: product.name,
          unitPrice: product.unitPrice,
          qty: 1,
          image: product.image,
        },
      ]);
    }
  };

  return (
    <main className="w-full min-h-screen bg-[#FFF8F4] px-8 py-6 flex flex-col gap-6">
      <div className="w-full max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT PANEL: 60% Width (7 Cols) Product Catalog & Quick-Picks */}
        <section className="lg:col-span-7 flex flex-col gap-5">
          {/* Quick-Pick Catalog Header & Filter Bar */}
          <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D]/20 p-5 sm:p-6 shadow-sm flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#7A3E2D]/15">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#2D6A4F] animate-pulse"></span>
                  <span className="font-mono text-xs uppercase font-bold text-[#71594D] tracking-wider">
                    ATELIER BOUTIQUE REGISTER
                  </span>
                </div>
                <h2 className="font-display text-2xl font-bold text-[#4C0816]">Quick-Pick Counter Menu</h2>
                <p className="text-xs text-[#544243] mt-0.5">
                  Direct walk-in pastries, whole cakes &amp; celebration accessories
                </p>
              </div>
              <div className="flex items-center gap-2 self-start sm:self-center">
                <span className="text-xs font-semibold px-3 py-1 bg-[#D8F3DC] text-[#2D6A4F] rounded-full border border-[#B7E4C7] flex items-center gap-1.5 shadow-xs">
                  <span className="material-symbols-outlined text-[14px]">storefront</span>
                  <span>Counter Active</span>
                </span>
              </div>
            </div>

            {/* Search Input & Category Pills */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              {/* Category Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                <button
                  type="button"
                  onClick={() => setActiveCategory("ALL")}
                  className={`px-3.5 py-1.5 rounded-full text-xs transition-all whitespace-nowrap cursor-pointer ${
                    activeCategory === "ALL"
                      ? "bg-[#4C0816] text-[#FFF8F4] font-bold shadow-sm"
                      : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#FFF8F4] hover:text-[#4C0816]"
                  }`}
                >
                  All ({QUICK_COUNTER_PRODUCTS.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveCategory("CAKES")}
                  className={`px-3.5 py-1.5 rounded-full text-xs transition-all whitespace-nowrap cursor-pointer ${
                    activeCategory === "CAKES"
                      ? "bg-[#4C0816] text-[#FFF8F4] font-bold shadow-sm"
                      : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#FFF8F4] hover:text-[#4C0816]"
                  }`}
                >
                  Whole Cakes (5)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveCategory("SLICES")}
                  className={`px-3.5 py-1.5 rounded-full text-xs transition-all whitespace-nowrap cursor-pointer ${
                    activeCategory === "SLICES"
                      ? "bg-[#4C0816] text-[#FFF8F4] font-bold shadow-sm"
                      : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#FFF8F4] hover:text-[#4C0816]"
                  }`}
                >
                  Slices &amp; Cupcakes (3)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveCategory("ACCESSORIES")}
                  className={`px-3.5 py-1.5 rounded-full text-xs transition-all whitespace-nowrap cursor-pointer ${
                    activeCategory === "ACCESSORIES"
                      ? "bg-[#4C0816] text-[#FFF8F4] font-bold shadow-sm"
                      : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#FFF8F4] hover:text-[#4C0816]"
                  }`}
                >
                  Party Accents (4)
                </button>
              </div>

              {/* Quick Search Box */}
              <div className="relative w-full sm:w-56 shrink-0">
                <span className="material-symbols-outlined absolute left-2.5 top-2.5 text-[#71594D] text-[18px]">
                  search
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Quick search cake..."
                  className="w-full pl-8 pr-3 py-1.5 bg-[#FFF8F4] border border-[#7A3E2D]/25 rounded-xl text-xs text-[#1D1B19] placeholder:text-[#71594D]/60 focus:outline-none focus:border-[#4C0816]"
                />
              </div>
            </div>

            {/* Quick Catalog Grid with Vibrant Photos */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 max-h-[580px] overflow-y-auto pr-1">
              {filteredProducts.map((product) => {
                const inCartItem = cart.find((i) => i.id === product.id);
                return (
                  <div
                    key={product.id}
                    onClick={() => addQuickItem(product)}
                    className="p-3 rounded-2xl bg-[#FFF8F4] border border-[#7A3E2D]/20 hover:border-[#4C0816] hover:shadow-md transition-all text-left flex flex-col justify-between group shadow-xs cursor-pointer relative"
                  >
                    {/* Badge Count if already in cart */}
                    {inCartItem && (
                      <span className="absolute top-2 right-2 z-10 w-6 h-6 rounded-full bg-[#4C0816] text-[#FFF8F4] text-xs font-bold flex items-center justify-center shadow-md animate-in zoom-in-75">
                        {inCartItem.qty}
                      </span>
                    )}

                    <div>
                      {/* Photo Container */}
                      <div className="relative w-full h-28 rounded-xl overflow-hidden bg-stone-100 mb-2.5 border border-[#7A3E2D]/15">
                        <img
                          src={product.image}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-300"
                        />
                        <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-md bg-[#4C0816]/90 text-[#FFF8F4] text-[10px] font-semibold tracking-wide backdrop-blur-xs">
                          {product.categoryLabel}
                        </span>
                      </div>

                      {/* Product Name & Specs */}
                      <p className="font-bold text-xs sm:text-sm text-[#1D1B19] group-hover:text-[#4C0816] transition-colors line-clamp-1">
                        {product.name}
                      </p>
                      <p className="text-[11px] text-[#71594D] line-clamp-1 mt-0.5">
                        {product.specs}
                      </p>
                    </div>

                    {/* Price & Instant Add Button */}
                    <div className="flex justify-between items-center mt-3 pt-2.5 border-t border-[#7A3E2D]/15">
                      <span className="font-mono text-xs sm:text-sm font-bold text-[#4C0816]">
                        {product.unitPrice.toLocaleString("vi-VN")} đ
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          addQuickItem(product);
                        }}
                        className="h-7 px-2.5 rounded-lg bg-[#4C0816] hover:bg-[#5C0D1B] text-[#FFF8F4] flex items-center justify-center gap-1 text-[11px] font-bold shadow-xs active:scale-95 transition-all"
                        title="Add to counter ticket"
                      >
                        <span>+</span>
                        <span>Add</span>
                      </button>
                    </div>
                  </div>
                );
              })}

              {filteredProducts.length === 0 && (
                <div className="col-span-full py-12 text-center text-xs text-[#71594D] italic">
                  No quick-pick items found matching &quot;{searchQuery}&quot;
                </div>
              )}
            </div>
          </div>
        </section>

        {/* RIGHT PANEL: 40% Width (5 Cols) Cashier Register & Tender Terminal */}
        <section className="lg:col-span-5 flex flex-col gap-4">
          {/* Ticket Line Items Box */}
          <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D]/20 shadow-sm flex flex-col overflow-hidden">
            <div className="p-4 bg-[#F3EDE9] flex items-center justify-between border-b border-[#7A3E2D]/15">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#4C0816] text-[20px]">shopping_basket</span>
                <span className="font-display text-base font-bold text-[#1D1B19]">Current Order Ticket</span>
              </div>
              <span className="bg-[#4C0816] text-white text-xs font-bold px-2.5 py-0.5 rounded-full">
                {cart.length} items
              </span>
            </div>

            {/* List */}
            <div className="max-h-72 overflow-y-auto p-3 flex flex-col gap-2">
              {cart.map((item) => (
                <div key={item.id} className="flex items-center justify-between p-2.5 bg-[#FFF8F4] rounded-xl border border-[#7A3E2D]/10">
                  <div className="flex items-center gap-2.5 min-w-0 pr-2">
                    {item.image && (
                      <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-[#7A3E2D]/20">
                        <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div className="flex flex-col min-w-0">
                      <span className="font-bold text-xs text-[#1D1B19] truncate">{item.name}</span>
                      <span className="text-[11px] text-[#71594D] font-mono">{item.unitPrice.toLocaleString("vi-VN")} đ / unit</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex items-center bg-[#F3EDE9] rounded-lg p-0.5">
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, -1)}
                        className="w-6 h-6 flex items-center justify-center text-[#1D1B19] font-bold hover:bg-white rounded cursor-pointer"
                      >
                        -
                      </button>
                      <span className="w-6 text-center font-bold text-xs text-[#1D1B19]">{item.qty}</span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, 1)}
                        className="w-6 h-6 flex items-center justify-center text-[#1D1B19] font-bold hover:bg-white rounded cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                    <span className="font-mono text-xs font-bold text-[#4C0816] w-20 text-right">
                      {(item.unitPrice * item.qty).toLocaleString("vi-VN")} đ
                    </span>
                    <button
                      type="button"
                      onClick={() => removeRow(item.id)}
                      className="text-[#71594D] hover:text-red-700 p-1 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                    </button>
                  </div>
                </div>
              ))}
              {cart.length === 0 && (
                <p className="text-center text-xs text-[#71594D] italic py-8">Ticket is empty</p>
              )}
            </div>

            {/* Totals Breakdown Ledger */}
            <div className="bg-[#F9F2EE] p-4 flex flex-col gap-2 border-t border-[#7A3E2D]/15">
              <div className="flex items-center justify-between text-xs text-[#544243]">
                <span>Item Subtotal:</span>
                <span className="font-mono font-bold">{subtotal.toLocaleString("vi-VN")} VND</span>
              </div>
              <div className="pt-2 border-t border-[#7A3E2D]/10 flex items-baseline justify-between">
                <div>
                  <span className="font-bold text-sm text-[#1D1B19]">Total Amount Due</span>
                  <p className="text-[10px] text-[#544243]">Includes 8% VAT &amp; standard packaging</p>
                </div>
                <span className="font-mono text-2xl font-bold text-[#4C0816]">
                  {subtotal.toLocaleString("vi-VN")} VND
                </span>
              </div>
            </div>
          </div>

          {/* Tender Section: STRICTLY 2 METHODS (Cash OR Dynamic VietQR) - NO CARD EDC */}
          <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D]/20 p-5 shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-[#71594D] font-bold">
                Tender Method (No Card EDC)
              </span>
              <span className="text-xs text-[#2D6A4F] flex items-center gap-1 font-bold">
                <span className="w-2 h-2 rounded-full bg-[#2D6A4F]"></span> Cash / QR Only
              </span>
            </div>

            {/* Two Toggle Tabs */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-[#F3EDE9] rounded-xl">
              <button
                type="button"
                onClick={() => setTenderMethod("cash")}
                className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  tenderMethod === "cash"
                    ? "bg-[#4C0816] text-white shadow-sm"
                    : "text-[#71594D] hover:text-[#1D1B19]"
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">payments</span>
                <span>Cash Tender</span>
              </button>
              <button
                type="button"
                onClick={() => setTenderMethod("vietqr")}
                className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  tenderMethod === "vietqr"
                    ? "bg-[#4C0816] text-white shadow-sm"
                    : "text-[#71594D] hover:text-[#1D1B19]"
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">qr_code_2</span>
                <span>Dynamic VietQR</span>
              </button>
            </div>

            {/* PANEL A: Cash Tender Quick Calculator */}
            {tenderMethod === "cash" ? (
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setCashGiven(500000)}
                    className="h-9 bg-[#FFF8F4] border border-[#7A3E2D]/20 rounded-lg text-xs font-bold text-[#1D1B19] hover:bg-white cursor-pointer"
                  >
                    500,000 đ
                  </button>
                  <button
                    type="button"
                    onClick={() => setCashGiven(subtotal)}
                    className="h-9 bg-[#FDDCCC] text-[#4C0816] rounded-lg text-xs font-bold hover:bg-[#fed6c2] cursor-pointer"
                  >
                    Exact ({Math.round(subtotal / 1000)}k)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCashGiven(cashGiven + 100000)}
                    className="h-9 bg-[#FFF8F4] border border-[#7A3E2D]/20 rounded-lg text-xs font-bold text-[#1D1B19] hover:bg-white cursor-pointer"
                  >
                    + 100,000 đ
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 items-center bg-[#F9F2EE] p-3 rounded-xl border border-[#7A3E2D]/15">
                  <div className="flex flex-col">
                    <label className="text-[11px] text-[#71594D] font-bold mb-1">Cash Given:</label>
                    <input
                      type="number"
                      value={cashGiven}
                      onChange={(e) => setCashGiven(Number(e.target.value))}
                      className="w-full h-9 px-2 bg-white rounded-lg font-mono text-xs font-bold text-[#1D1B19] outline-none"
                    />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11px] text-[#2D6A4F] font-bold mb-1">Change Due:</span>
                    <div className="h-9 bg-[#D8F3DC] rounded-lg px-2 flex items-center justify-between font-mono font-bold text-xs text-[#2D6A4F]">
                      <span>{changeDue.toLocaleString("vi-VN")} đ</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* PANEL B: Dynamic VietQR Pay View */
              <div className="flex flex-col items-center gap-3 bg-[#FFF8F4] p-4 rounded-xl border border-[#7A3E2D]/20 text-center">
                <span className="bg-[#D8F3DC] text-[#2D6A4F] text-[11px] font-bold px-3 py-0.5 rounded-full">
                  Dynamic VietQR Ready
                </span>
                <p className="font-bold text-sm text-[#1D1B19]">
                  Scan to Pay: <span className="text-[#4C0816] font-mono">{subtotal.toLocaleString("vi-VN")} VND</span>
                </p>
                <div className="w-40 h-40 bg-white p-2 rounded-xl shadow-sm border border-[#7A3E2D]/20 flex items-center justify-center">
                  <img
                    src={`https://api.vietqr.io/image/970432-0909322844-compact2.jpg?amount=${subtotal}&addInfo=SALES%20CHECKOUT&accountName=NGO%20THI%20PHUONG%20UYEN`}
                    alt="VietQR Napas"
                    className="w-full h-full object-contain"
                  />
                </div>
                <p className="text-[11px] text-[#71594D] font-mono">Account: NGO THI PHUONG UYEN • VPBank</p>
              </div>
            )}

            {/* Complete Button */}
            <button
              type="button"
              onClick={() => alert(`Sale completed! Receipt printed for ${subtotal.toLocaleString("vi-VN")} VND.`)}
              className="w-full h-12 bg-[#4C0816] hover:bg-[#5C0D1B] text-white font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 text-sm cursor-pointer active:scale-98"
            >
              <span className="material-symbols-outlined text-[20px]">point_of_sale</span>
              <span>Finalize &amp; Print Counter Receipt</span>
            </button>
          </div>
        </section>
      </div>
    </main>
  );
};

export default CounterCashierCheckout;
