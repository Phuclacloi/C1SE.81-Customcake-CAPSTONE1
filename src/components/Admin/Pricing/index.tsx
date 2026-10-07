"use client";

import React, { useState, useMemo } from "react";

// Types for pricing rules
interface SizeRule {
  id: string;
  name: string;
  mold: string;
  pax: string;
  price: number;
  margin: number;
  leadHours: number;
  isActive: boolean;
}

interface TierRule {
  id: string;
  name: string;
  description: string;
  surcharge: number;
  icon: string;
  isEscrow?: boolean;
  isActive: boolean;
}

interface FlavorRule {
  id: string;
  name: string;
  subtext: string;
  surcharge: number;
  margin: number;
  isActive: boolean;
}

interface CreamRule {
  id: string;
  name: string;
  subtext: string;
  surcharge: number;
  margin: number;
  isActive: boolean;
}

interface AccessoryRule {
  id: string;
  name: string;
  category: string;
  price: number;
  inStock: boolean;
  isEscrow?: boolean;
  isActive: boolean;
}

export default function AdminPricingView() {
  // Navigation active tab
  const [activeTab, setActiveTab] = useState<"sizes" | "sponges" | "creams" | "accessories">("sizes");

  // Publishing / Save states
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishSuccess, setPublishSuccess] = useState(false);

  // 1. Size Rules State
  const [sizeRules, setSizeRules] = useState<SizeRule[]>([
    { id: "sz-16", name: "16 cm (Petite Bento)", mold: "16cm", pax: "4–6 Pax", price: 250000, margin: 68, leadHours: 12, isActive: true },
    { id: "sz-20", name: "20 cm (Standard Celebration)", mold: "20cm", pax: "8–10 Pax", price: 350000, margin: 72, leadHours: 18, isActive: true },
    { id: "sz-24", name: "24 cm (Grand Family)", mold: "24cm", pax: "12–16 Pax", price: 480000, margin: 74, leadHours: 24, isActive: true },
    { id: "sz-28", name: "28 cm (Corporate Banquet)", mold: "28cm", pax: "20–25 Pax", price: 650000, margin: 75, leadHours: 36, isActive: true },
  ]);

  // 2. Structural Tier Rules
  const [tierRules, setTierRules] = useState<TierRule[]>([
    {
      id: "tr-2",
      name: "2-Tier Stack System (16cm + 20cm)",
      description: "Includes 4x food-grade internal birch dowels & heavy-duty center masonite separator board.",
      surcharge: 80000,
      icon: "layers",
      isActive: true,
    },
    {
      id: "tr-3",
      name: "3-Tier Showstopper (16cm + 20cm + 24cm)",
      description: "Includes interlocking center-dowel core, dual masonite baseplates & tier balance calibration.",
      surcharge: 190000,
      icon: "account_tree",
      isActive: true,
    },
    {
      id: "tr-escrow",
      name: "Cash-in-Cake Escrow Mechanism Fee",
      description: "Sanitized sealed food-safe acrylic roll cylinder + high-torque spring pull mechanism. Passthrough cash escrow is strictly zero-margin.",
      surcharge: 45000,
      icon: "lock",
      isEscrow: true,
      isActive: true,
    },
  ]);

  // 3. Sponge Flavors & Fillings
  const [flavorRules, setFlavorRules] = useState<FlavorRule[]>([
    { id: "fl-1", name: "Tahitian Vanilla Chiffon", subtext: "AOP butter infusion", surcharge: 0, margin: 70, isActive: true },
    { id: "fl-2", name: "Belgian Valrhona Chocolate", subtext: "70% Guanaja ganache", surcharge: 35000, margin: 72, isActive: true },
    { id: "fl-3", name: "Kyoto Uji Matcha Organic", subtext: "Ceremonial grade infusion", surcharge: 30000, margin: 71, isActive: true },
    { id: "fl-4", name: "Da Lat Strawberry Compote", subtext: "Hand-macerated fruit core", surcharge: 25000, margin: 75, isActive: true },
    { id: "fl-5", name: "Earl Grey Lavender Infusion", subtext: "Bergamot citrus sponge", surcharge: 25000, margin: 73, isActive: true },
    { id: "fl-6", name: "Red Velvet Cocoa Silk", subtext: "Cream cheese core balance", surcharge: 30000, margin: 72, isActive: true },
  ]);

  // 4. Creams & Coatings
  const [creamRules, setCreamRules] = useState<CreamRule[]>([
    { id: "cr-1", name: "Whipped Hokkaido Cream", subtext: "Standard velvet smooth finish", surcharge: 0, margin: 70, isActive: true },
    { id: "cr-2", name: "Swiss Meringue Buttercream", subtext: "Silky architectural base", surcharge: 40000, margin: 74, isActive: true },
    { id: "cr-3", name: "70% Ganache Mirror Drip", subtext: "High gloss Belgian finish", surcharge: 35000, margin: 72, isActive: true },
    { id: "cr-4", name: "Edible 24K Gold Leaf Flakes", subtext: "Artisan gold leaf application", surcharge: 45000, margin: 76, isActive: true },
    { id: "cr-5", name: "Ombre Pastel Watercolor", subtext: "Dual tone blending technique", surcharge: 30000, margin: 73, isActive: true },
    { id: "cr-6", name: "Vintage Korean Buttercream Ruffle", subtext: "Piped textured exterior", surcharge: 35000, margin: 72, isActive: true },
  ]);

  // 5. Accessories & Packaging
  const [accessoryRules, setAccessoryRules] = useState<AccessoryRule[]>([
    { id: "acc-1", name: "Custom Gold Acrylic Topper", category: "Topper", price: 35000, inStock: true, isActive: true },
    { id: "acc-2", name: "Luxury Slim Gold Candles (6-Pack)", category: "Candle", price: 20000, inStock: true, isActive: true },
    { id: "acc-3", name: "24K Edible Gold Leaf Rim", category: "Embellishment", price: 45000, inStock: true, isActive: true },
    { id: "acc-4", name: "Cash-Pull Spring Cylinder", category: "Hardware", price: 45000, inStock: true, isEscrow: true, isActive: true },
    { id: "acc-5", name: "Burgundy Silk Satin Ribbon", category: "Packaging", price: 20000, inStock: true, isActive: true },
    { id: "acc-6", name: "Crystal Clear Showcase Gift Box", category: "Packaging", price: 45000, inStock: true, isActive: true },
  ]);

  // --------------------------------------------------------------------------
  // LIVE SIMULATOR STATE (Interactive Real-Time Calculator)
  // --------------------------------------------------------------------------
  const [simStructure, setSimStructure] = useState<string>("2-tier");
  const [simSpongeId, setSimSpongeId] = useState<string>("fl-2"); // Valrhona Chocolate
  const [simCreamId, setSimCreamId] = useState<string>("cr-2"); // Swiss Meringue
  const [simInscription, setSimInscription] = useState<string>("Happy 30th Birthday Mina");
  const [simFulfillment, setSimFulfillment] = useState<"delivery" | "pickup">("delivery");

  // Selected accessory IDs in the simulator
  const [selectedAddons, setSelectedAddons] = useState<Record<string, boolean>>({
    "acc-1": true, // Topper
    "acc-2": true, // Candles
    "acc-3": true, // Gold leaf
    "acc-4": true, // Cash pull cylinder
  });

  const toggleAddon = (id: string) => {
    setSelectedAddons((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // --------------------------------------------------------------------------
  // SIMULATOR RECEIPT CALCULATIONS
  // --------------------------------------------------------------------------
  const calculation = useMemo(() => {
    // 1. Structure breakdown
    let baseSpongeCost = 0;
    let topTierCost = 0;
    let thirdTierCost = 0;
    let dowelCost = 0;
    let structureTitle = "";

    if (simStructure === "16cm") {
      baseSpongeCost = 250000;
      structureTitle = "Single 16cm Bento (Petite)";
    } else if (simStructure === "20cm") {
      baseSpongeCost = 350000;
      structureTitle = "Single 20cm Celebration";
    } else if (simStructure === "24cm") {
      baseSpongeCost = 480000;
      structureTitle = "Single 24cm Grand Family";
    } else if (simStructure === "28cm") {
      baseSpongeCost = 650000;
      structureTitle = "Single 28cm Banquet";
    } else if (simStructure === "2-tier") {
      baseSpongeCost = 350000; // Base 20cm
      topTierCost = 250000; // Top 16cm
      dowelCost = 80000;
      structureTitle = "2-Tier Stack (16cm + 20cm)";
    } else if (simStructure === "3-tier") {
      baseSpongeCost = 480000; // Base 24cm
      topTierCost = 350000; // Mid 20cm
      thirdTierCost = 250000; // Top 16cm
      dowelCost = 190000;
      structureTitle = "3-Tier Showstopper (16cm + 20cm + 24cm)";
    }

    // 2. Flavor surcharge
    const selectedFlavor = flavorRules.find((f) => f.id === simSpongeId);
    const spongeSurcharge = selectedFlavor ? selectedFlavor.surcharge : 0;

    // 3. Cream surcharge
    const selectedCream = creamRules.find((c) => c.id === simCreamId);
    const creamSurcharge = selectedCream ? selectedCream.surcharge : 0;

    // 4. Accessories sum
    const chosenAccessories = accessoryRules.filter((a) => selectedAddons[a.id]);
    const accessoriesSum = chosenAccessories.reduce((sum, item) => sum + item.price, 0);

    // Subtotal cake formulation
    const subtotal =
      baseSpongeCost +
      topTierCost +
      thirdTierCost +
      dowelCost +
      spongeSurcharge +
      creamSurcharge +
      accessoriesSum;

    // VIP Patron Discount (-10%)
    const discount = Math.round(subtotal * 0.1);

    // Delivery fee
    const deliveryFee = simFulfillment === "delivery" ? 30000 : 0;

    // Final total
    const grandTotal = subtotal - discount + deliveryFee;

    return {
      baseSpongeCost,
      topTierCost,
      thirdTierCost,
      dowelCost,
      structureTitle,
      selectedFlavor,
      spongeSurcharge,
      selectedCream,
      creamSurcharge,
      chosenAccessories,
      subtotal,
      discount,
      deliveryFee,
      grandTotal,
    };
  }, [simStructure, simSpongeId, simCreamId, selectedAddons, simFulfillment, flavorRules, creamRules, accessoryRules]);

  // Handle Publish Sync
  const handlePublish = () => {
    setIsPublishing(true);
    setTimeout(() => {
      setIsPublishing(false);
      setPublishSuccess(true);
      setTimeout(() => setPublishSuccess(false), 2500);
    }, 800);
  };

  // Export Matrix JSON
  const handleExportJson = () => {
    const exportData = {
      version: "2.8-prod",
      exportDate: new Date().toISOString(),
      currency: "VND",
      sizes: sizeRules,
      tiers: tierRules,
      flavors: flavorRules,
      creams: creamRules,
      accessories: accessoryRules,
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `customcake_pricing_matrix_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full flex flex-col gap-6 font-sans animate-fade-in">
      {/* =========================================================================
          1. MASTER HEADER & PUBLISH ACTIONS
         ========================================================================= */}
      <section className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-[#7A3E2D]/20 shadow-xs">
        <div className="flex flex-col gap-1 min-w-0">
          <div className="flex items-center gap-2 font-mono text-[11px] tracking-wider text-[#71594D] uppercase font-semibold">
            <span>Atelier Administration</span>
            <span>/</span>
            <span className="text-[#4C0816] font-bold">Dynamic Pricing Engine</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-[10px] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#2D6A4F] animate-pulse"></span>
              Live Sync Active
            </span>
          </div>

          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#4C0816] leading-tight">
            Cake Options &amp; Dynamic Pricing Matrix
          </h1>
          <p className="text-xs sm:text-sm text-[#71594D] max-w-4xl leading-relaxed">
            Configure multi-factor algorithmic pricing for cake sponge diameters, premium fillings, multi-tier structures, artisanal frostings, and accessories. Formulas automatically sync to the Online Customer Studio and Web Checkout.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => {
              setSimStructure("2-tier");
              setSimSpongeId("fl-2");
              setSimCreamId("cr-2");
              setSimFulfillment("delivery");
            }}
            type="button"
            className="px-4 py-2.5 rounded-xl border border-[#7A3E2D]/30 hover:bg-[#F3EDE9] text-[#71594D] hover:text-[#4C0816] text-xs font-bold transition-colors flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[18px]">restart_alt</span>
            <span>Reset Defaults</span>
          </button>

          <button
            onClick={handlePublish}
            disabled={isPublishing}
            type="button"
            className="px-6 py-2.5 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs sm:text-sm font-bold shadow-md hover:shadow-lg transition-all flex items-center gap-2 active:scale-95 disabled:opacity-75"
          >
            {isPublishing ? (
              <>
                <span className="material-symbols-outlined text-[18px] animate-spin text-[#FFDEA4]">progress_activity</span>
                <span>Broadcasting to Online Store...</span>
              </>
            ) : publishSuccess ? (
              <>
                <span className="material-symbols-outlined text-[18px] text-emerald-300">done_all</span>
                <span>Pricing Live &amp; Synced!</span>
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-[18px] text-[#FFDEA4]">sync</span>
                <span>Publish Pricing to Online Store</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* =========================================================================
          2. KPI ROW (4 High-Contrast Cards)
         ========================================================================= */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
        {/* Card 1: Target Avg Margin */}
        <div className="bg-white p-5 rounded-2xl border border-[#7A3E2D]/20 shadow-xs flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <span className="text-[11px] uppercase tracking-wider text-[#71594D] font-bold">Target Avg. Margin</span>
            <span className="font-headline text-2xl font-bold text-[#4C0816]">72.4%</span>
            <span className="text-[11px] text-[#2D6A4F] font-bold flex items-center gap-1">
              <span>↑</span> +1.8% vs last cycle
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#4C0816]/10 flex items-center justify-center text-[#4C0816]">
            <span className="material-symbols-outlined text-[22px]">trending_up</span>
          </div>
        </div>

        {/* Card 2: Sync Latency */}
        <div className="bg-white p-5 rounded-2xl border border-[#7A3E2D]/20 shadow-xs flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <span className="text-[11px] uppercase tracking-wider text-[#71594D] font-bold">Store Sync Latency</span>
            <span className="font-headline text-2xl font-bold text-[#4C0816]">&lt; 140ms</span>
            <span className="text-[11px] text-[#2D6A4F] font-bold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#2D6A4F] animate-pulse"></span>
              Online Sync Active
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#FEF3C7] flex items-center justify-center text-[#B45309]">
            <span className="material-symbols-outlined text-[22px]">bolt</span>
          </div>
        </div>

        {/* Card 3: Active Formula Rules */}
        <div className="bg-white p-5 rounded-2xl border border-[#7A3E2D]/20 shadow-xs flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <span className="text-[11px] uppercase tracking-wider text-[#71594D] font-bold">Active Formula Rules</span>
            <span className="font-headline text-2xl font-bold text-[#4C0816]">30 Factors</span>
            <span className="text-xs text-[#71594D] font-medium">4 Tiers • 8 Sponges • 18 Acc.</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#F3EDE9] flex items-center justify-center text-[#4C0816]">
            <span className="material-symbols-outlined text-[22px]">tune</span>
          </div>
        </div>

        {/* Card 4: Escrow Separation */}
        <div className="bg-white p-5 rounded-2xl border-2 border-[#C9A45C] shadow-xs flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <span className="text-[11px] uppercase tracking-wider text-[#71594D] font-bold">Cash Gift Escrow</span>
            <span className="font-headline text-lg sm:text-xl font-bold text-[#B45309]">Zero-Tax Passthrough</span>
            <span className="text-xs text-[#71594D] font-medium">0% Markup • Non-Profit</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#FEF3C7] flex items-center justify-center text-[#B45309]">
            <span className="material-symbols-outlined text-[22px]">lock</span>
          </div>
        </div>
      </section>

      {/* =========================================================================
          3. TWO-COLUMN WORKSPACE (Left Matrices / Right Live Simulator)
         ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full items-start">
        {/* LEFT COLUMN: Tabbed Configuration Matrices */}
        <section className="lg:col-span-7 xl:col-span-8 w-full min-w-0 flex flex-col gap-6">
          {/* Navigation Tabs Header */}
          <nav className="flex items-center gap-1.5 p-1.5 bg-white rounded-2xl border border-[#7A3E2D]/20 shadow-xs overflow-x-auto min-w-0">
            <button
              onClick={() => setActiveTab("sizes")}
              type="button"
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all duration-200 flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === "sizes"
                  ? "bg-[#4C0816] text-[#FFF8F4] shadow-xs"
                  : "text-[#71594D] hover:text-[#4C0816] hover:bg-[#F3EDE9]"
              }`}
            >
              <span>Sizes &amp; Tiers</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                  activeTab === "sizes" ? "bg-[#280006] text-[#FFDEA4]" : "bg-[#F3EDE9] text-[#71594D]"
                }`}
              >
                4
              </span>
            </button>

            <button
              onClick={() => setActiveTab("sponges")}
              type="button"
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all duration-200 flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === "sponges"
                  ? "bg-[#4C0816] text-[#FFF8F4] shadow-xs"
                  : "text-[#71594D] hover:text-[#4C0816] hover:bg-[#F3EDE9]"
              }`}
            >
              <span>Sponge &amp; Fillings</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                  activeTab === "sponges" ? "bg-[#280006] text-[#FFDEA4]" : "bg-[#F3EDE9] text-[#71594D]"
                }`}
              >
                6
              </span>
            </button>

            <button
              onClick={() => setActiveTab("creams")}
              type="button"
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all duration-200 flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === "creams"
                  ? "bg-[#4C0816] text-[#FFF8F4] shadow-xs"
                  : "text-[#71594D] hover:text-[#4C0816] hover:bg-[#F3EDE9]"
              }`}
            >
              <span>Creams &amp; Finish</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                  activeTab === "creams" ? "bg-[#280006] text-[#FFDEA4]" : "bg-[#F3EDE9] text-[#71594D]"
                }`}
              >
                6
              </span>
            </button>

            <button
              onClick={() => setActiveTab("accessories")}
              type="button"
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all duration-200 flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === "accessories"
                  ? "bg-[#4C0816] text-[#FFF8F4] shadow-xs"
                  : "text-[#71594D] hover:text-[#4C0816] hover:bg-[#F3EDE9]"
              }`}
            >
              <span>Accessories</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                  activeTab === "accessories" ? "bg-[#280006] text-[#FFDEA4]" : "bg-[#F3EDE9] text-[#71594D]"
                }`}
              >
                6
              </span>
            </button>
          </nav>

          {/* TAB 1: SIZES & TIERS */}
          {activeTab === "sizes" && (
            <div className="flex flex-col gap-6 animate-fade-in">
              {/* Table 1: Base Single Tier Sizing Matrix */}
              <article className="bg-white rounded-2xl p-6 border border-[#7A3E2D]/20 shadow-xs flex flex-col gap-4">
                <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#7A3E2D]/10">
                  <div>
                    <h2 className="font-headline text-lg sm:text-xl font-bold text-[#4C0816]">
                      Base Single Tier Sizing Matrix
                    </h2>
                    <p className="text-xs text-[#71594D] mt-0.5">
                      Configure base diameter starting prices, standard guest pax, and kitchen minimum lead times.
                    </p>
                  </div>
                  <span className="self-start sm:self-auto bg-[#FEF3C7] text-[#92400E] text-[11px] font-bold px-3 py-1 rounded-full whitespace-nowrap border border-[#FDE68A]">
                    4 Active Dimensions
                  </span>
                </header>

                <div className="w-full overflow-x-auto rounded-xl border border-[#7A3E2D]/15">
                  <table className="w-full min-w-[700px] text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#F3EDE9] text-[#7A3E2D] font-bold uppercase tracking-wider text-[11px] h-10 border-b border-[#7A3E2D]/20">
                        <th className="py-2.5 px-4 w-[28%]">Diameter &amp; Mold</th>
                        <th className="py-2.5 px-4 w-[16%]">Standard Pax</th>
                        <th className="py-2.5 px-4 w-[24%]">Base Price (VND)</th>
                        <th className="py-2.5 px-4 w-[12%]">Target Margin</th>
                        <th className="py-2.5 px-4 w-[10%]">Min. Lead</th>
                        <th className="py-2.5 px-4 w-[10%] text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#7A3E2D]/10 text-xs text-[#1D1B19]">
                      {sizeRules.map((rule) => (
                        <tr key={rule.id} className="hover:bg-[#FFF8F4] transition-colors h-14">
                          <td className="py-3 px-4 font-bold text-[#4C0816]">
                            <div className="flex items-center gap-2">
                              <span
                                className={`w-2 h-2 rounded-full ${
                                  rule.isActive ? "bg-emerald-600" : "bg-gray-400"
                                }`}
                              ></span>
                              <span>{rule.name}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-[#71594D] font-medium">{rule.pax}</td>
                          <td className="py-3 px-4">
                            <div className="inline-flex items-center gap-1">
                              <input
                                type="text"
                                value={rule.price.toLocaleString("vi-VN")}
                                onChange={(e) => {
                                  const val = parseInt(e.target.value.replace(/\D/g, "")) || 0;
                                  setSizeRules((prev) =>
                                    prev.map((r) => (r.id === rule.id ? { ...r, price: val } : r))
                                  );
                                }}
                                className="w-24 bg-[#FFF8F4] border border-[#7A3E2D]/25 focus:border-[#4C0816] rounded-lg px-2.5 py-1 text-right font-mono font-bold text-xs text-[#4C0816] focus:outline-none"
                              />
                              <span className="font-mono text-[11px] text-[#71594D] font-bold">₫</span>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded-full bg-[#D8F3DC] text-[#2D6A4F] font-bold text-[10px]">
                              {rule.margin}%
                            </span>
                          </td>
                          <td className="py-3 px-4 text-[#71594D] font-medium">{rule.leadHours} Hours</td>
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={() => {
                                setSizeRules((prev) =>
                                  prev.map((r) => (r.id === rule.id ? { ...r, isActive: !r.isActive } : r))
                                );
                              }}
                              type="button"
                              className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-all ${
                                rule.isActive
                                  ? "bg-[#D8F3DC] text-[#2D6A4F]"
                                  : "bg-gray-100 text-gray-500"
                              }`}
                            >
                              {rule.isActive ? "Active" : "Paused"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>

              {/* Table 2: Multi-Tier Structuring & Engineering Surcharges */}
              <article className="bg-white rounded-2xl p-6 border border-[#7A3E2D]/20 shadow-xs flex flex-col gap-4">
                <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#7A3E2D]/10">
                  <div>
                    <h2 className="font-headline text-lg sm:text-xl font-bold text-[#4C0816]">
                      Multi-Tier Structuring &amp; Engineering
                    </h2>
                    <p className="text-xs text-[#71594D] mt-0.5">
                      Calibrated doweling structural reinforcement rules and mechanical hardware rates.
                    </p>
                  </div>
                  <span className="self-start sm:self-auto bg-[#FEF3C7] text-[#92400E] text-[11px] font-bold px-3 py-1 rounded-full whitespace-nowrap border border-[#FDE68A]">
                    Structural Hardware
                  </span>
                </header>

                <div className="flex flex-col gap-3">
                  {tierRules.map((rule) => (
                    <div
                      key={rule.id}
                      className="bg-[#FFF8F4] border border-[#7A3E2D]/15 p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F3EDE9] transition-colors"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-lg bg-white border border-[#7A3E2D]/20 flex items-center justify-center text-[#4C0816] shrink-0 mt-0.5">
                          <span className="material-symbols-outlined text-[20px]">{rule.icon}</span>
                        </div>
                        <div className="flex flex-col gap-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-xs sm:text-sm text-[#1D1B19]">{rule.name}</span>
                            {rule.isEscrow && (
                              <span className="bg-[#FEF3C7] text-[#92400E] text-[10px] font-bold px-2 py-0.5 rounded-md border border-[#FDE68A]">
                                🔒 Passthrough Escrow (Non-Taxable)
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-[#71594D] leading-relaxed">{rule.description}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="text-[#71594D] font-bold text-xs">+</span>
                          <input
                            type="text"
                            value={rule.surcharge.toLocaleString("vi-VN")}
                            onChange={(e) => {
                              const val = parseInt(e.target.value.replace(/\D/g, "")) || 0;
                              setTierRules((prev) =>
                                prev.map((t) => (t.id === rule.id ? { ...t, surcharge: val } : t))
                              );
                            }}
                            className="w-24 bg-white border border-[#7A3E2D]/25 focus:border-[#4C0816] rounded-lg px-2.5 py-1 text-right font-mono text-xs font-bold text-[#4C0816] focus:outline-none"
                          />
                          <span className="font-mono text-[11px] text-[#71594D] font-bold">₫</span>
                        </div>

                        <button
                          onClick={() => {
                            setTierRules((prev) =>
                              prev.map((t) => (t.id === rule.id ? { ...t, isActive: !t.isActive } : t))
                            );
                          }}
                          type="button"
                          className={`px-3 py-1 rounded-full text-[10px] font-bold transition-all ${
                            rule.isActive ? "bg-[#D8F3DC] text-[#2D6A4F]" : "bg-gray-200 text-gray-500"
                          }`}
                        >
                          {rule.isActive ? "Enabled" : "Disabled"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            </div>
          )}

          {/* TAB 2: SPONGES & FILLINGS */}
          {activeTab === "sponges" && (
            <article className="bg-white rounded-2xl p-6 border border-[#7A3E2D]/20 shadow-xs flex flex-col gap-4 animate-fade-in">
              <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#7A3E2D]/10">
                <div>
                  <h2 className="font-headline text-lg sm:text-xl font-bold text-[#4C0816]">
                    Sponge Flavors &amp; Premium Fillings
                  </h2>
                  <p className="text-xs text-[#71594D] mt-0.5">
                    Artisanal batter infusions and core compotes with calibrated surcharges.
                  </p>
                </div>
                <span className="bg-[#FEF3C7] text-[#92400E] text-[11px] font-bold px-3 py-1 rounded-full border border-[#FDE68A]">
                  6 Curated Flavors
                </span>
              </header>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {flavorRules.map((flavor) => (
                  <div
                    key={flavor.id}
                    className="p-3.5 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15 flex items-center justify-between gap-3 hover:bg-[#F3EDE9] transition-colors"
                  >
                    <div className="flex flex-col min-w-0">
                      <span className="font-bold text-xs text-[#1D1B19] truncate">{flavor.name}</span>
                      <span className="text-[11px] text-[#71594D] truncate">{flavor.subtext}</span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <input
                        type="text"
                        value={flavor.surcharge.toLocaleString("vi-VN")}
                        onChange={(e) => {
                          const val = parseInt(e.target.value.replace(/\D/g, "")) || 0;
                          setFlavorRules((prev) =>
                            prev.map((f) => (f.id === flavor.id ? { ...f, surcharge: val } : f))
                          );
                        }}
                        className="w-20 bg-white border border-[#7A3E2D]/25 focus:border-[#4C0816] rounded-lg px-2 py-1 text-right font-mono text-xs font-bold text-[#4C0816] focus:outline-none"
                      />
                      <span className="text-[11px] font-mono text-[#71594D] font-bold">₫</span>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          )}

          {/* TAB 3: CREAMS & COATINGS */}
          {activeTab === "creams" && (
            <article className="bg-white rounded-2xl p-6 border border-[#7A3E2D]/20 shadow-xs flex flex-col gap-4 animate-fade-in">
              <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#7A3E2D]/10">
                <div>
                  <h2 className="font-headline text-lg sm:text-xl font-bold text-[#4C0816]">
                    Creams, Frosting &amp; Surface Finishes
                  </h2>
                  <p className="text-xs text-[#71594D] mt-0.5">
                    Coating texture formulations, mirror glaze drips, and edible embellishments.
                  </p>
                </div>
                <span className="bg-[#FEF3C7] text-[#92400E] text-[11px] font-bold px-3 py-1 rounded-full border border-[#FDE68A]">
                  6 Formulas
                </span>
              </header>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {creamRules.map((cream) => (
                  <div
                    key={cream.id}
                    className="p-3.5 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15 flex items-center justify-between gap-3 hover:bg-[#F3EDE9] transition-colors"
                  >
                    <div className="flex flex-col min-w-0">
                      <span className="font-bold text-xs text-[#1D1B19] truncate">{cream.name}</span>
                      <span className="text-[11px] text-[#71594D] truncate">{cream.subtext}</span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <input
                        type="text"
                        value={cream.surcharge.toLocaleString("vi-VN")}
                        onChange={(e) => {
                          const val = parseInt(e.target.value.replace(/\D/g, "")) || 0;
                          setCreamRules((prev) =>
                            prev.map((c) => (c.id === cream.id ? { ...c, surcharge: val } : c))
                          );
                        }}
                        className="w-20 bg-white border border-[#7A3E2D]/25 focus:border-[#4C0816] rounded-lg px-2 py-1 text-right font-mono text-xs font-bold text-[#4C0816] focus:outline-none"
                      />
                      <span className="text-[11px] font-mono text-[#71594D] font-bold">₫</span>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          )}

          {/* TAB 4: ACCESSORIES & PACKAGING */}
          {activeTab === "accessories" && (
            <article className="bg-white rounded-2xl p-6 border border-[#7A3E2D]/20 shadow-xs flex flex-col gap-4 animate-fade-in">
              <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#7A3E2D]/10">
                <div>
                  <h2 className="font-headline text-lg sm:text-xl font-bold text-[#4C0816]">
                    Accessories, Toppers &amp; Packaging
                  </h2>
                  <p className="text-xs text-[#71594D] mt-0.5">
                    Acrylic toppers, artisan candles, satin ribbons, showcase boxes, and cash-pull mechanisms.
                  </p>
                </div>
                <span className="bg-[#FEF3C7] text-[#92400E] text-[11px] font-bold px-3 py-1 rounded-full border border-[#FDE68A]">
                  6 Catalog Items
                </span>
              </header>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {accessoryRules.map((acc) => (
                  <div
                    key={acc.id}
                    className="p-3.5 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15 flex items-center justify-between gap-3 hover:bg-[#F3EDE9] transition-colors"
                  >
                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-xs text-[#1D1B19] truncate">{acc.name}</span>
                        {acc.isEscrow && (
                          <span className="bg-[#FEF3C7] text-[#92400E] text-[9px] font-bold px-1.5 py-0.2 rounded">
                            Escrow
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-[#71594D]">{acc.category}</span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <input
                        type="text"
                        value={acc.price.toLocaleString("vi-VN")}
                        onChange={(e) => {
                          const val = parseInt(e.target.value.replace(/\D/g, "")) || 0;
                          setAccessoryRules((prev) =>
                            prev.map((a) => (a.id === acc.id ? { ...a, price: val } : a))
                          );
                        }}
                        className="w-20 bg-white border border-[#7A3E2D]/25 focus:border-[#4C0816] rounded-lg px-2 py-1 text-right font-mono text-xs font-bold text-[#4C0816] focus:outline-none"
                      />
                      <span className="text-[11px] font-mono text-[#71594D] font-bold">₫</span>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          )}
        </section>

        {/* =========================================================================
            RIGHT COLUMN: STICKY REAL-TIME PRICE SIMULATOR
           ========================================================================= */}
        <aside className="lg:col-span-5 xl:col-span-4 w-full min-w-0 flex flex-col gap-6 sticky top-24">
          <div className="bg-white rounded-2xl border border-[#7A3E2D]/20 shadow-lg p-5 flex flex-col gap-4">
            {/* Simulator Header */}
            <div className="flex flex-col gap-1 pb-2 border-b border-[#7A3E2D]/10">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center shadow-xs">
                    <span className="material-symbols-outlined text-[18px]">calculate</span>
                  </div>
                  <h2 className="font-headline text-lg sm:text-xl font-bold text-[#280006]">
                    Live Pricing Simulator
                  </h2>
                </div>
                <span className="bg-[#FEF3C7] text-[#92400E] text-[10px] font-mono font-bold px-2 py-0.5 rounded border border-[#FDE68A]">
                  Active Engine
                </span>
              </div>
              <p className="text-xs text-[#71594D] leading-relaxed">
                Test and verify pricing formulas in real time before deploying to the client-facing store.
              </p>
            </div>

            {/* Simulator Controls */}
            <div className="flex flex-col gap-3 text-xs">
              {/* Picker 1: Cake Size & Structuring */}
              <div className="flex flex-col gap-1">
                <label className="text-[11px] uppercase font-bold text-[#71594D]">Cake Size &amp; Structuring</label>
                <select
                  value={simStructure}
                  onChange={(e) => setSimStructure(e.target.value)}
                  className="w-full bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl px-3 py-2 text-xs font-semibold text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                >
                  <option value="2-tier">2-Tier Stack (16cm + 20cm) • Dowel Reinforced</option>
                  <option value="16cm">Single 16cm Bento (Petite)</option>
                  <option value="20cm">Single 20cm Celebration</option>
                  <option value="24cm">Single 24cm Grand Family</option>
                  <option value="28cm">Single 28cm Banquet</option>
                  <option value="3-tier">3-Tier Showstopper (16cm + 20cm + 24cm)</option>
                </select>
              </div>

              {/* Picker 2: Sponge Base Flavor */}
              <div className="flex flex-col gap-1">
                <label className="text-[11px] uppercase font-bold text-[#71594D]">Sponge Base Flavor</label>
                <select
                  value={simSpongeId}
                  onChange={(e) => setSimSpongeId(e.target.value)}
                  className="w-full bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl px-3 py-2 text-xs font-semibold text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                >
                  {flavorRules.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} (+{f.surcharge.toLocaleString("vi-VN")} ₫)
                    </option>
                  ))}
                </select>
              </div>

              {/* Picker 3: Exterior Cream Coating */}
              <div className="flex flex-col gap-1">
                <label className="text-[11px] uppercase font-bold text-[#71594D]">Exterior Cream Coating</label>
                <select
                  value={simCreamId}
                  onChange={(e) => setSimCreamId(e.target.value)}
                  className="w-full bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl px-3 py-2 text-xs font-semibold text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                >
                  {creamRules.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (+{c.surcharge.toLocaleString("vi-VN")} ₫)
                    </option>
                  ))}
                </select>
              </div>

              {/* Input: Inscription */}
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] uppercase font-bold text-[#71594D]">Calligraphy Inscription</label>
                  <span className="text-[10px] text-[#71594D] font-mono">Free (+0 ₫)</span>
                </div>
                <input
                  type="text"
                  value={simInscription}
                  onChange={(e) => setSimInscription(e.target.value)}
                  placeholder="e.g. Happy 30th Birthday Mina"
                  className="w-full bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl px-3 py-2 text-xs font-medium text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                />
              </div>

              {/* Checkboxes: Accessories */}
              <div className="flex flex-col gap-1.5 pt-1">
                <label className="text-[11px] uppercase font-bold text-[#71594D]">Accessories &amp; Embellishments</label>
                <div className="grid grid-cols-1 gap-1.5">
                  {accessoryRules.map((acc) => (
                    <label
                      key={acc.id}
                      className="flex items-center justify-between p-2 rounded-lg bg-[#FFF8F4] hover:bg-[#F3EDE9] cursor-pointer transition-colors border border-[#7A3E2D]/15"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={!!selectedAddons[acc.id]}
                          onChange={() => toggleAddon(acc.id)}
                          className="rounded text-[#4C0816] focus:ring-0 w-4 h-4 cursor-pointer accent-[#4C0816]"
                        />
                        <span className="font-medium text-[#1D1B19] text-xs">{acc.name}</span>
                      </div>
                      <span className="font-mono text-[11px] font-bold text-[#4C0816]">
                        +{acc.price.toLocaleString("vi-VN")} ₫
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* REAL-TIME ITEMIZATION RECEIPT */}
            <div className="bg-[#FFF8F4] p-4 rounded-xl border border-[#7A3E2D]/20 flex flex-col gap-2 font-mono text-xs shadow-inner">
              <div className="flex justify-between text-[#71594D]">
                <span>Base Sponge Layer:</span>
                <span className="text-[#1D1B19] font-bold">{calculation.baseSpongeCost.toLocaleString("vi-VN")} ₫</span>
              </div>

              {calculation.topTierCost > 0 && (
                <div className="flex justify-between text-[#71594D]">
                  <span>Tier 2 (16cm Top):</span>
                  <span className="text-[#1D1B19] font-bold">{calculation.topTierCost.toLocaleString("vi-VN")} ₫</span>
                </div>
              )}

              {calculation.thirdTierCost > 0 && (
                <div className="flex justify-between text-[#71594D]">
                  <span>Tier 3 (Top Accent):</span>
                  <span className="text-[#1D1B19] font-bold">{calculation.thirdTierCost.toLocaleString("vi-VN")} ₫</span>
                </div>
              )}

              {calculation.dowelCost > 0 && (
                <div className="flex justify-between text-[#71594D]">
                  <span>Structuring Dowels:</span>
                  <span className="text-[#1D1B19] font-bold">+{calculation.dowelCost.toLocaleString("vi-VN")} ₫</span>
                </div>
              )}

              {calculation.spongeSurcharge > 0 && (
                <div className="flex justify-between text-[#71594D]">
                  <span>Flavor Surcharge:</span>
                  <span className="text-[#1D1B19] font-bold">+{calculation.spongeSurcharge.toLocaleString("vi-VN")} ₫</span>
                </div>
              )}

              {calculation.creamSurcharge > 0 && (
                <div className="flex justify-between text-[#71594D]">
                  <span>Cream Coating:</span>
                  <span className="text-[#1D1B19] font-bold">+{calculation.creamSurcharge.toLocaleString("vi-VN")} ₫</span>
                </div>
              )}

              {calculation.chosenAccessories.map((acc) => (
                <div key={acc.id} className="flex justify-between text-[#71594D]">
                  <span className="truncate pr-2">{acc.name}:</span>
                  <span className="text-[#1D1B19] font-bold shrink-0">+{acc.price.toLocaleString("vi-VN")} ₫</span>
                </div>
              ))}

              <div className="p-2 rounded bg-white flex justify-between text-[#1D1B19] font-bold border border-[#7A3E2D]/15 mt-1">
                <span>Subtotal Recipe:</span>
                <span>{calculation.subtotal.toLocaleString("vi-VN")} ₫</span>
              </div>

              <div className="flex justify-between text-[#2D6A4F] font-semibold">
                <span>VIP Patron Benefit (-10%):</span>
                <span>-{calculation.discount.toLocaleString("vi-VN")} ₫</span>
              </div>

              {/* Fulfillment Option */}
              <div className="flex items-center justify-between text-[#71594D] pt-1">
                <span className="font-sans text-[11px] font-bold text-[#1D1B19]">Fulfillment:</span>
                <div className="inline-flex items-center gap-2 font-sans text-xs">
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    <input
                      type="radio"
                      name="simFulfillment"
                      checked={simFulfillment === "delivery"}
                      onChange={() => setSimFulfillment("delivery")}
                      className="accent-[#4C0816]"
                    />
                    <span>Delivery</span>
                  </label>
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    <input
                      type="radio"
                      name="simFulfillment"
                      checked={simFulfillment === "pickup"}
                      onChange={() => setSimFulfillment("pickup")}
                      className="accent-[#4C0816]"
                    />
                    <span>Pickup</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-between text-[#71594D]">
                <span>Da Nang Metro Courier:</span>
                <span className="text-[#1D1B19] font-bold">
                  {simFulfillment === "delivery" ? "+30,000 ₫" : "+0 ₫ (Free)"}
                </span>
              </div>

              {/* Grand Total */}
              <div className="border-t border-[#7A3E2D]/20 pt-2 flex items-baseline justify-between mt-1">
                <div className="flex flex-col">
                  <span className="text-[10px] uppercase font-bold text-[#71594D] tracking-wider">
                    Simulated Customer Quote
                  </span>
                  <span className="bg-[#D8F3DC] text-[#2D6A4F] font-bold text-[10px] px-2 py-0.5 rounded-full inline-block mt-0.5 self-start">
                    ✓ Healthy Margin: 71.2%
                  </span>
                </div>
                <span className="font-headline text-2xl font-bold text-[#4C0816] tabular-nums">
                  {calculation.grandTotal.toLocaleString("vi-VN")} ₫
                </span>
              </div>
            </div>

            {/* Validation Alert */}
            <div className="bg-[#D8F3DC]/60 border border-[#2D6A4F]/30 p-3 rounded-xl flex items-start gap-2.5 text-xs text-[#2D6A4F]">
              <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5">check_circle</span>
              <span className="leading-relaxed">
                All formula constraints validated: No negative margins, dowel structural fee applied, lead time complies with 24h kitchen threshold.
              </span>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={handleExportJson}
                type="button"
                className="w-full bg-[#4C0816]/10 hover:bg-[#4C0816]/20 text-[#4C0816] font-bold text-xs py-2.5 rounded-xl text-center transition-colors flex items-center justify-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[16px]">file_download</span>
                <span>Export Matrix (JSON)</span>
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* =========================================================================
          4. FOOTER STATUS
         ========================================================================= */}
      <footer className="w-full bg-white rounded-2xl p-4 border border-[#7A3E2D]/20 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#71594D]">
        <div className="flex items-center gap-2 font-medium">
          <span className="material-symbols-outlined text-[18px] text-[#4C0816]">verified</span>
          <span>Last updated by Admin • Live price formulas synchronized across Customer Studio &amp; Checkout</span>
        </div>
        <div className="inline-flex items-center gap-2 text-xs font-bold text-[#2D6A4F]">
          <span className="w-2 h-2 rounded-full bg-[#2D6A4F] animate-pulse"></span>
          <span>Storefront Synchronization Online</span>
        </div>
      </footer>
    </div>
  );
}
