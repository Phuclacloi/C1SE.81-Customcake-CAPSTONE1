"use client";

import React, { useState, useMemo } from "react";
import { useOrderStore } from "@/stores/orderStore";
import { CustomCakeOrder } from "@/types/order";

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
    unitPrice: 120000,
    image: "/images/cakes/strawberry_chiffon_cloud.jpg",
    specs: "Vanilla Chiffon • Fresh Da Lat Berries",
  },
  {
    id: 102,
    name: "Belgian Chocolate Truffle (20cm)",
    category: "CAKES",
    categoryLabel: "Boutique Cake",
    unitPrice: 160000,
    image: "/images/cakes/belgian_chocolate_truffle.jpg",
    specs: "Dark Ganache 70% • Cocoa Dusting",
  },
  {
    id: 103,
    name: "Vintage Pastel Rose Chantilly (18cm)",
    category: "CAKES",
    categoryLabel: "Boutique Cake",
    unitPrice: 140000,
    image: "/images/cakes/korean_vintage_garden.jpg",
    specs: "French Chantilly Cream • Silk Piping",
  },
  {
    id: 104,
    name: "Fresh Mango Jasmine Chiffon (16cm)",
    category: "CAKES",
    categoryLabel: "Boutique Cake",
    unitPrice: 130000,
    image: "/images/cakes/royal_parisian_fruit_crown.jpg",
    specs: "Cat Chu Mango Puree • Light Cream",
  },
  {
    id: 105,
    name: "Royal 2-Tier Princess Celebration",
    category: "CAKES",
    categoryLabel: "Boutique Cake",
    unitPrice: 200000,
    image: "/images/cakes/golden_monarch_2tier.jpg",
    specs: "Tiered 16cm+22cm • Golden Pearl Arch",
  },
  {
    id: 106,
    name: "Red Velvet Royal Dessert Slice",
    category: "SLICES",
    categoryLabel: "Pastry Slice",
    unitPrice: 45000,
    image: "/images/cakes/cake_010_15624404.jpg",
    specs: "Cream Cheese Frosting • Cocoa Velvet",
  },
  {
    id: 107,
    name: "Matcha Tiramisu Gourmet Slice",
    category: "SLICES",
    categoryLabel: "Pastry Slice",
    unitPrice: 45000,
    image: "/images/cakes/matcha_green_tea_zen.jpg",
    specs: "Uji Ceremonial Matcha • Mascarpone",
  },
  {
    id: 108,
    name: "Fresh Strawberry Cupcake Box (4pcs)",
    category: "SLICES",
    categoryLabel: "Cupcake Pack",
    unitPrice: 80000,
    image: "/images/cakes/cake_012_15428264.jpg",
    specs: "Vanilla Sponge • Strawberry Chantilly",
  },
  {
    id: 109,
    name: "Gold Acrylic 'Happy Birthday' Topper",
    category: "ACCESSORIES",
    categoryLabel: "Cake Accent",
    unitPrice: 25000,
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
    unitPrice: 35000,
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
  specs?: string;
}

interface CompletedReceipt {
  receiptCode: string;
  timestamp: string;
  items: CartItem[];
  subtotal: number;
  tenderMethod: "cash" | "vietqr";
  cashGiven: number;
  changeDue: number;
  customerName: string;
  orderNote?: string;
}

export const CounterCashierCheckout: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<"ALL" | "CAKES" | "SLICES" | "ACCESSORIES">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [isTicketOpen, setIsTicketOpen] = useState<boolean>(false);
  const [tenderMethod, setTenderMethod] = useState<"cash" | "vietqr">("cash");
  const [cashGiven, setCashGiven] = useState<number>(200000);
  const [customerName, setCustomerName] = useState<string>("Walk-in Guest");
  const [orderNote, setOrderNote] = useState<string>("");
  const [isQrChecking, setIsQrChecking] = useState<boolean>(false);
  const [receiptData, setReceiptData] = useState<CompletedReceipt | null>(null);

  const [cart, setCart] = useState<CartItem[]>([
    {
      id: 102,
      name: "Belgian Chocolate Truffle (20cm)",
      unitPrice: 160000,
      qty: 1,
      image: "/images/cakes/belgian_chocolate_truffle.jpg",
      specs: "Dark Ganache 70% • Cocoa Dusting",
    },
    {
      id: 109,
      name: "Gold Acrylic 'Happy Birthday' Topper",
      unitPrice: 25000,
      qty: 1,
      image: "/images/cakes/cake_025_15347665.jpg",
      specs: "Mirror Laser-Cut Acrylic • Reusable",
    },
    {
      id: 110,
      name: "Pastel Number Birthday Candle (#5)",
      unitPrice: 15000,
      qty: 1,
      image: "/images/cakes/cake_026_15150378.jpg",
      specs: "Smokeless Natural Wax • Gradient Pastel",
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
  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
  const changeDue = Math.max(0, cashGiven - subtotal);
  const isCashInsufficient = tenderMethod === "cash" && cashGiven < subtotal;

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
          specs: product.specs,
        },
      ]);
    }
  };

  const handleFinalizeSale = () => {
    if (cart.length === 0) {
      alert("Cannot checkout an empty ticket!");
      return;
    }
    if (tenderMethod === "cash" && cashGiven < subtotal) {
      alert(`Insufficient cash tendered! Need at least ${subtotal.toLocaleString("vi-VN")} VND.`);
      return;
    }

    const code = `#POS-${new Date().getFullYear().toString().slice(-2)}${(new Date().getMonth() + 1)
      .toString()
      .padStart(2, "0")}-${Math.floor(100 + Math.random() * 900)}`;

    const receipt: CompletedReceipt = {
      receiptCode: code,
      timestamp: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true }),
      items: [...cart],
      subtotal,
      tenderMethod,
      cashGiven: tenderMethod === "cash" ? cashGiven : subtotal,
      changeDue: tenderMethod === "cash" ? changeDue : 0,
      customerName: customerName.trim() || "Walk-in Guest",
      orderNote: orderNote.trim(),
    };

    setReceiptData(receipt);

    // Save Walk-in Counter Ticket to Backend DB & Store
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000/api/v1";
    fetch(`${apiBase}/sales/counter/ticket`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: cart.map(i => ({ name: i.name, qty: i.qty, price: i.unitPrice })),
        subtotal: subtotal,
        customer_name: customerName.trim() || "Walk-in Guest",
        pay_method: tenderMethod === "cash" ? "CASH" : "VIETQR",
        notes: orderNote.trim() || "Walk-in POS Order",
      }),
    })
      .then(res => res.json())
      .then(data => {
        console.log("Counter ticket created in DB:", data);
      })
      .catch(err => console.warn("Failed to create ticket on server:", err));

    const newStoreOrder: any = {
      id: code.replace("#", "").toLowerCase(),
      orderCode: code,
      customerId: "cust-walkin",
      customerName: customerName.trim() || "Walk-in Guest",
      customerPhone: "0905 000 999",
      deliveryAddress: "Counter Pickup (439 Phan Chau Trinh, Da Nang)",
      fulfillmentType: "pickup",
      status: "READY_FOR_HANDOFF",
      blueprint: {
        shape: "ROUND",
        sizeDiameterCm: 20,
        tiers: 1,
        spongeFlavor: "VANILLA",
        creamFlavor: "VANILLA",
        colorHexCode: "#FAD2E1",
        inscriptionText: orderNote.trim() || "Walk-in Counter Order",
        inscriptionColorHex: "#4C0816",
      } as any,
      pricing: {
        cakeSubtotal: subtotal,
        accessoriesTotal: 0,
        shippingFee: 0,
        grandTotal: subtotal,
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    useOrderStore.getState().addOrder(newStoreOrder);
  };

  const handleStartNewOrder = () => {
    setCart([]);
    setCashGiven(0);
    setCustomerName("Walk-in Guest");
    setOrderNote("");
    setReceiptData(null);
  };

  return (
    <main className="w-full min-h-screen bg-[#FFF8F4] px-4 sm:px-6 py-4 flex flex-col gap-4 relative">
      {/* Top Banner / Breadcrumb & View Toggle - Clean, Zero Bloat */}
      <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-white px-4 py-3 rounded-2xl shadow-xs border border-[#7A3E2D]/20">
        <h1 className="font-display text-lg sm:text-xl font-bold text-[#4C0816] leading-tight">
          Counter Sales &amp; Checkout
        </h1>

        {/* Action Toggle Button to Open/Close Current Order Ticket */}
        <div className="flex items-center gap-2.5 self-start sm:self-center flex-shrink-0">
          <button
            type="button"
            onClick={() => setIsTicketOpen(!isTicketOpen)}
            className={`h-9 px-4 rounded-full text-xs font-bold transition-all flex items-center gap-2 shadow-xs cursor-pointer active:scale-95 ${
              isTicketOpen
                ? "bg-[#F3EDE9] text-[#4C0816] border border-[#7A3E2D]/25 hover:bg-[#ebdcd4]"
                : "bg-[#4C0816] text-[#FFF8F4] hover:bg-[#280006] ring-2 ring-[#4C0816]/20"
            }`}
            title={isTicketOpen ? "Collapse Order Ticket" : "Open Order Ticket for Checkout"}
          >
            <span className="material-symbols-outlined text-[17px]">
              {isTicketOpen ? "dock_to_right" : "shopping_basket"}
            </span>
            <span>{isTicketOpen ? "Hide Ticket" : "Current Order Ticket"}</span>
            <span className="bg-[#E8C176] text-[#280006] text-[10px] font-bold px-1.5 py-0.2 rounded-full">
              {totalItems}
            </span>
            {!isTicketOpen && totalItems > 0 && (
              <span className="font-mono text-[11px] font-semibold pl-1 border-l border-white/20">
                {subtotal.toLocaleString("vi-VN")} đ
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Main Content Layout - Dynamic Grid Based on isTicketOpen */}
      <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT PANEL: Quick-Pick Counter Menu */}
        {/* When Ticket is closed: Takes full 12 cols (wide & expansive) */}
        {/* When Ticket is open: Takes 7 cols (spacious split) */}
        <section
          className={`flex flex-col gap-3.5 transition-all duration-300 ${
            isTicketOpen ? "lg:col-span-7 xl:col-span-8" : "lg:col-span-12"
          }`}
        >
          {/* Filter Bar & Search Box */}
          <div className="bg-white rounded-2xl border border-[#7A3E2D]/20 px-3.5 py-2 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            {/* Category Filter Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              <button
                type="button"
                onClick={() => setActiveCategory("ALL")}
                className={`px-3.5 py-1.5 rounded-full text-xs transition-all whitespace-nowrap cursor-pointer ${
                  activeCategory === "ALL"
                    ? "bg-[#4C0816] text-[#FFF8F4] font-bold shadow-xs"
                    : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#FFF8F4] hover:text-[#4C0816]"
                }`}
              >
                All Items ({QUICK_COUNTER_PRODUCTS.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveCategory("CAKES")}
                className={`px-3.5 py-1.5 rounded-full text-xs transition-all whitespace-nowrap cursor-pointer ${
                  activeCategory === "CAKES"
                    ? "bg-[#4C0816] text-[#FFF8F4] font-bold shadow-xs"
                    : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#FFF8F4] hover:text-[#4C0816]"
                }`}
              >
                Boutique Cakes (5)
              </button>
              <button
                type="button"
                onClick={() => setActiveCategory("SLICES")}
                className={`px-3.5 py-1.5 rounded-full text-xs transition-all whitespace-nowrap cursor-pointer ${
                  activeCategory === "SLICES"
                    ? "bg-[#4C0816] text-[#FFF8F4] font-bold shadow-xs"
                    : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#FFF8F4] hover:text-[#4C0816]"
                }`}
              >
                Slices &amp; Packs (3)
              </button>
              <button
                type="button"
                onClick={() => setActiveCategory("ACCESSORIES")}
                className={`px-3.5 py-1.5 rounded-full text-xs transition-all whitespace-nowrap cursor-pointer ${
                  activeCategory === "ACCESSORIES"
                    ? "bg-[#4C0816] text-[#FFF8F4] font-bold shadow-xs"
                    : "bg-white text-[#71594D] border border-[#7A3E2D]/25 hover:bg-[#FFF8F4] hover:text-[#4C0816]"
                }`}
              >
                Party Accents (4)
              </button>
            </div>

            {/* Search Input Box */}
            <div className="relative w-full sm:w-64 shrink-0">
              <span className="material-symbols-outlined absolute left-2.5 top-2 text-[#71594D] text-[16px]">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search cake, flavor, specs..."
                className="w-full pl-8 pr-3 py-1.5 bg-[#FFF8F4] border border-[#7A3E2D]/25 rounded-lg text-xs text-[#1D1B19] placeholder:text-[#71594D]/60 focus:outline-none focus:border-[#4C0816]"
              />
            </div>
          </div>

          {/* Product Catalog Cards Grid - Responsive, Even Heights, Zero White Space Void */}
          <div
            className={`grid gap-3.5 ${
              isTicketOpen
                ? "grid-cols-2 sm:grid-cols-3 xl:grid-cols-3"
                : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-4 2xl:grid-cols-5"
            }`}
          >
            {filteredProducts.map((product) => {
              const inCartItem = cart.find((i) => i.id === product.id);
              return (
                <div
                  key={product.id}
                  onClick={() => addQuickItem(product)}
                  className="p-3 rounded-2xl bg-white border border-[#7A3E2D]/20 hover:border-[#4C0816] hover:shadow-md transition-all flex flex-col justify-between group shadow-xs cursor-pointer relative"
                >
                  {/* Item Image with Fixed Aspect Ratio & Uniform Height */}
                  <div className="relative w-full h-32 rounded-xl overflow-hidden bg-stone-100 mb-2.5 border border-[#7A3E2D]/15 shrink-0">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-md bg-[#4C0816]/90 text-[#FFF8F4] text-[9px] font-bold tracking-wide backdrop-blur-xs">
                      {product.categoryLabel}
                    </span>
                    {/* Badge Count if already in cart */}
                    {inCartItem && (
                      <span className="absolute top-1.5 right-1.5 z-10 w-5 h-5 rounded-full bg-[#4C0816] text-[#FFF8F4] text-[10px] font-bold flex items-center justify-center shadow-xs animate-in zoom-in-75">
                        {inCartItem.qty}
                      </span>
                    )}
                  </div>

                  {/* Title & Description with Fixed Baseline Heights */}
                  <div className="flex flex-col gap-0.5 flex-1 min-h-[42px]">
                    <h4 className="font-bold text-xs text-[#1D1B19] group-hover:text-[#4C0816] transition-colors truncate">
                      {product.name}
                    </h4>
                    <p className="text-[10px] text-[#71594D] truncate">
                      {product.specs}
                    </p>
                  </div>

                  {/* Price & Action Row - Always Pinned Neatly at Bottom */}
                  <div className="flex items-center justify-between pt-2 border-t border-[#7A3E2D]/15 mt-2.5">
                    <span className="font-mono text-xs font-bold text-[#4C0816]">
                      {product.unitPrice.toLocaleString("vi-VN")} đ
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        addQuickItem(product);
                      }}
                      className="h-6.5 px-2.5 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white flex items-center justify-center gap-1 text-[10px] font-bold shadow-xs active:scale-95 transition-all cursor-pointer"
                      title="Add to ticket"
                    >
                      <span>+</span>
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              );
            })}

            {filteredProducts.length === 0 && (
              <div className="col-span-full py-16 text-center text-xs text-[#71594D] italic bg-white rounded-2xl border border-[#7A3E2D]/20">
                No quick-pick items found matching &quot;{searchQuery}&quot;
              </div>
            )}
          </div>
        </section>

        {/* RIGHT PANEL: Current Order Ticket & Checkout Panel */}
        {/* Visible when isTicketOpen is true - Ultra-Compact Unified Card 100% Above-the-Fold */}
        {isTicketOpen && (
          <section className="lg:col-span-5 xl:col-span-4 flex flex-col transition-all duration-300">
            <div className="bg-white rounded-2xl border border-[#7A3E2D]/20 shadow-xs flex flex-col overflow-hidden">
              {/* Ticket Header & Guest Name Inline */}
              <div className="px-3 py-2 bg-[#F3EDE9] flex items-center justify-between border-b border-[#7A3E2D]/15">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[#4C0816] text-[16px]">shopping_basket</span>
                  <span className="font-display text-xs font-bold text-[#1D1B19]">Order Ticket</span>
                  <span className="bg-[#4C0816] text-white text-[9px] font-bold px-1.5 py-0.2 rounded-full">
                    {totalItems}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Guest (optional)"
                    className="w-28 bg-white border border-[#7A3E2D]/20 rounded px-1.5 py-0.5 text-[11px] text-[#1D1B19] placeholder:text-[#71594D]/50 focus:outline-none focus:border-[#4C0816]"
                  />
                  <button
                    type="button"
                    onClick={() => setIsTicketOpen(false)}
                    className="h-6 w-6 rounded-full bg-white hover:bg-[#FFF8F4] text-[#71594D] hover:text-[#4C0816] border border-[#7A3E2D]/20 flex items-center justify-center transition-all cursor-pointer"
                    title="Collapse ticket to expand menu"
                  >
                    <span className="material-symbols-outlined text-[13px]">close</span>
                  </button>
                </div>
              </div>

              {/* Cart Items List - Ultra Compact */}
              <div className="max-h-28 overflow-y-auto p-1.5 flex flex-col gap-1">
                {cart.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between px-2 py-1 bg-[#FFF8F4] rounded-lg border border-[#7A3E2D]/10 hover:border-[#7A3E2D]/25 transition-all text-xs"
                  >
                    <div className="flex items-center gap-1.5 min-w-0 pr-1">
                      <span className="font-bold text-[11px] text-[#1D1B19] truncate max-w-[130px]">{item.name}</span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="flex items-center bg-[#F3EDE9] rounded p-0.5 border border-[#7A3E2D]/15">
                        <button
                          type="button"
                          onClick={() => updateQty(item.id, -1)}
                          className="w-4 h-4 flex items-center justify-center text-[#1D1B19] font-bold hover:bg-white rounded cursor-pointer text-[10px]"
                        >
                          -
                        </button>
                        <span className="w-3.5 text-center font-bold text-[10px] text-[#1D1B19]">{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.id, 1)}
                          className="w-4 h-4 flex items-center justify-center text-[#1D1B19] font-bold hover:bg-white rounded cursor-pointer text-[10px]"
                        >
                          +
                        </button>
                      </div>
                      <span className="font-mono text-[11px] font-bold text-[#4C0816] w-14 text-right">
                        {(item.unitPrice * item.qty).toLocaleString("vi-VN")} đ
                      </span>
                      <button
                        type="button"
                        onClick={() => removeRow(item.id)}
                        className="text-[#71594D] hover:text-red-700 p-0.5 cursor-pointer"
                        title="Remove item"
                      >
                        <span className="material-symbols-outlined text-[12px]">delete</span>
                      </button>
                    </div>
                  </div>
                ))}

                {cart.length === 0 && (
                  <div className="py-2.5 text-center text-xs text-[#71594D] italic">
                    Ticket is currently empty
                  </div>
                )}
              </div>

              {/* Order Total Row */}
              <div className="bg-[#F9F2EE] px-3 py-1.5 flex items-baseline justify-between border-t border-[#7A3E2D]/15">
                <span className="font-bold text-[11px] text-[#1D1B19]">Total Due (8% VAT incl):</span>
                <span className="font-mono text-sm font-bold text-[#4C0816]">
                  {subtotal.toLocaleString("vi-VN")} VND
                </span>
              </div>

              {/* Tender Payment Section Integrated in Same Card */}
              <div className="p-2.5 border-t border-[#7A3E2D]/15 flex flex-col gap-2 bg-white">
                {/* Tender Tabs */}
                <div className="grid grid-cols-2 gap-1 p-0.5 bg-[#F3EDE9] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setTenderMethod("cash")}
                    className={`py-1 rounded text-xs font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                      tenderMethod === "cash"
                        ? "bg-[#4C0816] text-white shadow-xs"
                        : "text-[#71594D] hover:text-[#1D1B19]"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[14px]">payments</span>
                    <span>Cash Tender</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTenderMethod("vietqr")}
                    className={`py-1 rounded text-xs font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                      tenderMethod === "vietqr"
                        ? "bg-[#4C0816] text-white shadow-xs"
                        : "text-[#71594D] hover:text-[#1D1B19]"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[14px]">qr_code_2</span>
                    <span>Dynamic VietQR</span>
                  </button>
                </div>

                {/* Cash vs VietQR Body */}
                {tenderMethod === "cash" ? (
                  <div className="flex flex-col gap-1.5">
                    <div className="grid grid-cols-3 gap-1">
                      <button
                        type="button"
                        onClick={() => setCashGiven(subtotal)}
                        className="h-6 bg-[#FDDCCC] text-[#4C0816] rounded text-[10px] font-bold hover:bg-[#fed6c2] transition-colors cursor-pointer"
                      >
                        Exact ({Math.round(subtotal / 1000)}k)
                      </button>
                      <button
                        type="button"
                        onClick={() => setCashGiven(200000)}
                        className="h-6 bg-[#FFF8F4] border border-[#7A3E2D]/20 rounded text-[10px] font-bold text-[#1D1B19] hover:bg-white transition-colors cursor-pointer"
                      >
                        200,000 đ
                      </button>
                      <button
                        type="button"
                        onClick={() => setCashGiven(500000)}
                        className="h-6 bg-[#FFF8F4] border border-[#7A3E2D]/20 rounded text-[10px] font-bold text-[#1D1B19] hover:bg-white transition-colors cursor-pointer"
                      >
                        500,000 đ
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 items-center bg-[#F9F2EE] px-2.5 py-1.5 rounded-lg border border-[#7A3E2D]/15">
                      <div className="flex flex-col">
                        <label className="text-[9px] text-[#71594D] font-bold">Cash Given:</label>
                        <input
                          type="number"
                          value={cashGiven}
                          onChange={(e) => setCashGiven(Number(e.target.value))}
                          className="w-full h-6.5 px-1.5 bg-white border border-[#7A3E2D]/25 rounded font-mono text-[11px] font-bold text-[#1D1B19] outline-none focus:border-[#4C0816]"
                        />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[9px] text-[#2D6A4F] font-bold">Change Due:</span>
                        <div
                          className={`h-6.5 rounded px-1.5 flex items-center justify-between font-mono font-bold text-[11px] ${
                            isCashInsufficient
                              ? "bg-red-100 text-red-700 border border-red-200"
                              : "bg-[#D8F3DC] text-[#2D6A4F] border border-[#B7E4C7]"
                          }`}
                        >
                          {isCashInsufficient ? (
                            <span className="text-[9px]">Short {(subtotal - cashGiven).toLocaleString()} đ</span>
                          ) : (
                            <span>{changeDue.toLocaleString("vi-VN")} đ</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 bg-[#FFF8F4] p-2.5 rounded-xl border border-[#7A3E2D]/20">
                    <div className="flex items-center gap-3">
                      {/* Crisp 1:1 Square QR Code Matrix - Zero Distortion */}
                      <div className="w-24 h-24 sm:w-28 sm:h-28 aspect-square bg-white p-1.5 rounded-xl border border-[#7A3E2D]/25 flex items-center justify-center shrink-0 shadow-xs">
                        <img
                          src={`https://img.vietqr.io/image/970432-0909322844-qr_only.png?amount=${subtotal}&addInfo=SALESPOS&accountName=NGO%20THI%20PHUONG%20UYEN`}
                          alt="VietQR Napas 247"
                          className="w-full h-full object-contain aspect-square"
                        />
                      </div>

                      {/* Payment Beneficiary & Live SePay Webhook Status */}
                      <div className="flex flex-col flex-1 min-w-0 leading-tight">
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span>
                          <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">
                            SePay Webhook Live
                          </span>
                        </div>
                        <span className="font-mono text-sm sm:text-base font-bold text-[#4C0816]">
                          {subtotal.toLocaleString("vi-VN")} VND
                        </span>
                        <div className="mt-1 pt-1 border-t border-[#7A3E2D]/15 flex flex-col gap-0.5 text-[10px] text-[#544243]">
                          <div className="flex items-center justify-between">
                            <span>Account:</span>
                            <strong className="text-[#1D1B19] font-mono text-[11px]">0909322844</strong>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>Bank:</span>
                            <span className="font-semibold text-[#1D1B19]">VPBank</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>Name:</span>
                            <span className="font-bold text-[#1D1B19] truncate">NGO THI PHUONG UYEN</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>Memo:</span>
                            <span className="font-mono bg-white px-1.5 py-0.2 rounded border border-[#7A3E2D]/20 font-bold text-[#4C0816]">
                              SALESPOS
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Finalize Button - High Visibility */}
                <button
                  type="button"
                  onClick={handleFinalizeSale}
                  disabled={cart.length === 0 || isCashInsufficient}
                  className={`w-full h-8.5 text-white font-bold rounded-lg shadow-xs transition-all flex items-center justify-center gap-1.5 text-xs cursor-pointer active:scale-98 ${
                    cart.length === 0 || isCashInsufficient
                      ? "bg-stone-300 text-stone-500 cursor-not-allowed shadow-none"
                      : "bg-[#4C0816] hover:bg-[#280006]"
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px]">point_of_sale</span>
                  <span>Finalize &amp; Print Counter Receipt</span>
                </button>
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Floating Checkout Trigger (Appears when ticket is closed and items are in cart) */}
      {!isTicketOpen && totalItems > 0 && (
        <button
          type="button"
          onClick={() => setIsTicketOpen(true)}
          className="fixed bottom-6 right-6 z-40 h-13 px-5 rounded-full bg-[#4C0816] text-[#FFF8F4] font-bold text-xs shadow-2xl flex items-center gap-3 hover:bg-[#280006] hover:scale-105 active:scale-95 transition-all border-2 border-[#E8C176] cursor-pointer animate-in fade-in slide-in-from-bottom-4"
        >
          <span className="material-symbols-outlined text-[20px]">shopping_basket</span>
          <span>View Ticket ({totalItems})</span>
          <span className="font-mono font-bold bg-[#E8C176] text-[#280006] px-2 py-0.5 rounded-full text-[11px]">
            {subtotal.toLocaleString("vi-VN")} đ
          </span>
        </button>
      )}

      {/* RENDERED RECEIPT MODAL UPON SALE FINALIZATION */}
      {receiptData && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-2xl p-5 shadow-2xl border border-[#7A3E2D]/25 flex flex-col gap-3.5 animate-in zoom-in-95">
            {/* Receipt Header */}
            <div className="text-center pb-3 border-b border-dashed border-[#7A3E2D]/30 flex flex-col items-center gap-1">
              <div className="w-9 h-9 rounded-full bg-[#4C0816] text-white flex items-center justify-center mb-1 shadow-xs">
                <span className="material-symbols-outlined text-[18px]">receipt_long</span>
              </div>
              <h3 className="font-display text-base font-bold text-[#4C0816] tracking-tight">
                CUSTOMCAKEAI ATELIER
              </h3>
              <p className="text-[10px] text-[#71594D]">
                Da Nang Flagship Counter • 439 Phan Chau Trinh
              </p>
              <div className="flex items-center justify-center gap-2 text-[10px] font-mono text-[#71594D] mt-1">
                <span className="font-bold text-[#1D1B19]">{receiptData.receiptCode}</span>
                <span>•</span>
                <span>{receiptData.timestamp}</span>
              </div>
              <span className="text-[10px] text-[#544243]">
                Cashier: <strong>Ta Quoc Thong (NV-BH #4810)</strong>
              </span>
            </div>

            {/* Line Items */}
            <div className="flex flex-col gap-1.5 py-1 text-xs max-h-48 overflow-y-auto">
              {receiptData.items.map((it) => (
                <div key={it.id} className="flex justify-between items-start text-[11px] leading-tight">
                  <div className="flex flex-col max-w-[200px]">
                    <span className="font-bold text-[#1D1B19]">{it.name}</span>
                    <span className="text-[9px] text-[#71594D] font-mono">
                      {it.qty} x {it.unitPrice.toLocaleString("vi-VN")} đ
                    </span>
                  </div>
                  <span className="font-mono font-bold text-[#1D1B19]">
                    {(it.qty * it.unitPrice).toLocaleString("vi-VN")} đ
                  </span>
                </div>
              ))}
            </div>

            {/* Calculations Breakdown */}
            <div className="pt-2.5 border-t border-dashed border-[#7A3E2D]/30 flex flex-col gap-1 text-[11px]">
              <div className="flex justify-between text-[#544243]">
                <span>Subtotal:</span>
                <span className="font-mono font-semibold">{receiptData.subtotal.toLocaleString("vi-VN")} VND</span>
              </div>
              <div className="flex justify-between text-[#544243]">
                <span>VAT (8% included):</span>
                <span className="font-mono font-semibold">
                  {Math.round((receiptData.subtotal * 8) / 108).toLocaleString("vi-VN")} VND
                </span>
              </div>
              <div className="flex justify-between text-[#4C0816] font-bold text-xs pt-1 border-t border-[#7A3E2D]/20">
                <span>Grand Total:</span>
                <span className="font-mono text-sm">{receiptData.subtotal.toLocaleString("vi-VN")} VND</span>
              </div>
              <div className="flex justify-between text-[#1D1B19] pt-1 text-[10px]">
                <span>Payment Method:</span>
                <span className="font-bold uppercase">
                  {receiptData.tenderMethod === "cash" ? "Cash Tendered" : "Dynamic VietQR"}
                </span>
              </div>
              {receiptData.tenderMethod === "cash" && (
                <>
                  <div className="flex justify-between text-[#544243] text-[10px]">
                    <span>Cash Tendered:</span>
                    <span className="font-mono">{receiptData.cashGiven.toLocaleString("vi-VN")} VND</span>
                  </div>
                  <div className="flex justify-between text-[#2D6A4F] font-bold text-[10px]">
                    <span>Change Returned:</span>
                    <span className="font-mono">{receiptData.changeDue.toLocaleString("vi-VN")} VND</span>
                  </div>
                </>
              )}
            </div>

            {/* Footer Notice */}
            <p className="text-center text-[9px] text-[#71594D] italic pt-1 border-t border-[#7A3E2D]/15">
              Thank you for visiting CustomCakeAI Atelier! Freshly baked with love.
            </p>

            {/* Modal Actions */}
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 h-8.5 rounded-lg border border-[#7A3E2D]/30 bg-[#FFF8F4] hover:bg-[#ebdcd4] text-[#4C0816] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[15px]">print</span>
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={handleStartNewOrder}
                className="flex-1 h-8.5 rounded-lg bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              >
                <span className="material-symbols-outlined text-[15px]">add_circle</span>
                <span>New Ticket</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default CounterCashierCheckout;
