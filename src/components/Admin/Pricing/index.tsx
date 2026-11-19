"use client";

import React, { useState, useEffect, useCallback } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";

interface PricingSize {
  id: string;
  label: string;
  diameterCm: number;
  basePrice: number;
  active: boolean;
}

interface PricingTier {
  id: string;
  label: string;
  tiers: number;
  surchargePrice: number;
  active: boolean;
}

interface PricingSponge {
  id: string;
  name: string;
  surchargePrice: number;
  active: boolean;
}

interface PricingFrosting {
  id: string;
  name: string;
  surchargePrice: number;
  active: boolean;
}

interface PricingAccessory {
  id: string;
  name: string;
  category: string;
  unitPrice: number;
  stockQty: number;
  active: boolean;
}

export default function AdminPricingManagementView() {
  const [activeTab, setActiveTab] = useState<
    "sizes" | "tiers" | "sponges" | "frostings" | "accessories"
  >("sizes");

  const [sizes, setSizes] = useState<PricingSize[]>([]);
  const [tiers, setTiers] = useState<PricingTier[]>([]);
  const [sponges, setSponges] = useState<PricingSponge[]>([]);
  const [frostings, setFrostings] = useState<PricingFrosting[]>([]);
  const [accessories, setAccessories] = useState<PricingAccessory[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  const [isSimulatorModalOpen, setIsSimulatorModalOpen] = useState(false);

  // Simulator controls
  const [simSizeCm, setSimSizeCm] = useState<number>(16);
  const [simTiers, setSimTiers] = useState<number>(1);
  const [simSpongeName, setSimSpongeName] = useState<string>("Classic Vanilla Sponge");
  const [simFrostingName, setSimFrostingName] = useState<string>("Swiss Vanilla Buttercream");
  const [simAccessoryIds, setSimAccessoryIds] = useState<string[]>([]);

  // Add Item form controls
  const [newSpongeName, setNewSpongeName] = useState("");
  const [newSpongePrice, setNewSpongePrice] = useState<number>(20000);
  const [newFrostingName, setNewFrostingName] = useState("");
  const [newFrostingPrice, setNewFrostingPrice] = useState<number>(25000);
  const [newAccName, setNewAccName] = useState("");
  const [newAccCat, setNewAccCat] = useState("Candles & Toppers");
  const [newAccPrice, setNewAccPrice] = useState<number>(20000);

  const fetchPricing = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/admin/pricing`, { cache: "no-store" });
      const json = await res.json();
      if (json.status === 1 && json.data) {
        setSizes(json.data.sizes || []);
        setTiers(json.data.tiers || []);
        setSponges(json.data.sponges || []);
        setFrostings(json.data.frostings || []);
        setAccessories(json.data.accessories || []);
      }
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchPricing();
    const onRefresh = () => fetchPricing();
    window.addEventListener("admin-refresh", onRefresh);
    return () => window.removeEventListener("admin-refresh", onRefresh);
  }, [fetchPricing]);

  const persistMatrix = async () => {
    setSaving(true);
    setBannerMsg(null);
    try {
      const payload = { sizes, tiers, sponges, frostings, accessories };
      const res = await fetch(`${API_BASE}/admin/pricing`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (res.ok && json.status === 1) {
        if (json.data) {
          if (json.data.sizes) setSizes(json.data.sizes);
          if (json.data.tiers) setTiers(json.data.tiers);
          if (json.data.sponges) setSponges(json.data.sponges);
          if (json.data.frostings) setFrostings(json.data.frostings);
          if (json.data.accessories) setAccessories(json.data.accessories);
        }
        setBannerMsg(
          "Pricing matrix updated in PostgreSQL. Formulas synchronized with Studio & Checkout."
        );
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("pricing-updated"));
        }
      } else {
        setBannerMsg(json.message || "Failed to update pricing matrix.");
      }
    } catch {
      setBannerMsg("Network error saving pricing matrix.");
    }
    setSaving(false);
  };

  const handleSizePriceChange = (id: string, val: number) => {
    setSizes((prev) => prev.map((s) => (s.id === id ? { ...s, basePrice: val } : s)));
  };

  const handleSizeToggle = (id: string) => {
    setSizes((prev) => prev.map((s) => (s.id === id ? { ...s, active: !s.active } : s)));
  };

  const handleTierPriceChange = (id: string, val: number) => {
    setTiers((prev) => prev.map((t) => (t.id === id ? { ...t, surchargePrice: val } : t)));
  };

  const handleTierToggle = (id: string) => {
    setTiers((prev) => prev.map((t) => (t.id === id ? { ...t, active: !t.active } : t)));
  };

  const handleSpongePriceChange = (id: string, val: number) => {
    setSponges((prev) => prev.map((sp) => (sp.id === id ? { ...sp, surchargePrice: val } : sp)));
  };

  const handleSpongeToggle = (id: string) => {
    setSponges((prev) => prev.map((sp) => (sp.id === id ? { ...sp, active: !sp.active } : sp)));
  };

  const handleFrostingPriceChange = (id: string, val: number) => {
    setFrostings((prev) =>
      prev.map((fr) => (fr.id === id ? { ...fr, surchargePrice: val } : fr))
    );
  };

  const handleFrostingToggle = (id: string) => {
    setFrostings((prev) => prev.map((fr) => (fr.id === id ? { ...fr, active: !fr.active } : fr)));
  };

  const handleAccessoryPriceChange = (id: string, val: number) => {
    setAccessories((prev) =>
      prev.map((acc) => (acc.id === id ? { ...acc, unitPrice: val } : acc))
    );
  };

  const handleAccessoryStockChange = (id: string, val: number) => {
    setAccessories((prev) =>
      prev.map((acc) => (acc.id === id ? { ...acc, stockQty: val } : acc))
    );
  };

  const handleAccessoryToggle = (id: string) => {
    setAccessories((prev) =>
      prev.map((acc) => (acc.id === id ? { ...acc, active: !acc.active } : acc))
    );
  };

  const handleAddSponge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSpongeName.trim()) return;
    const newSp: PricingSponge = {
      id: `sponge-${Date.now()}`,
      name: newSpongeName.trim(),
      surchargePrice: Number(newSpongePrice),
      active: true,
    };
    setSponges((prev) => [...prev, newSp]);
    setNewSpongeName("");
    setNewSpongePrice(20000);
    setBannerMsg(`Added sponge flavor "${newSp.name}". Click Save to persist.`);
  };

  const handleAddFrosting = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFrostingName.trim()) return;
    const newFr: PricingFrosting = {
      id: `frosting-${Date.now()}`,
      name: newFrostingName.trim(),
      surchargePrice: Number(newFrostingPrice),
      active: true,
    };
    setFrostings((prev) => [...prev, newFr]);
    setNewFrostingName("");
    setNewFrostingPrice(25000);
    setBannerMsg(`Added frosting finish "${newFr.name}". Click Save to persist.`);
  };

  const handleAddAccessory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccName.trim()) return;
    const newAcc: PricingAccessory = {
      id: `acc-${Date.now()}`,
      name: newAccName.trim(),
      category: newAccCat,
      unitPrice: Number(newAccPrice),
      stockQty: 50,
      active: true,
    };
    setAccessories((prev) => [...prev, newAcc]);
    setNewAccName("");
    setNewAccPrice(20000);
    setBannerMsg(`Added accessory "${newAcc.name}". Click Save to persist.`);
  };

  // Live simulation calculate
  const simulatedBreakdown = (() => {
    const matchedSize = sizes.find((s) => s.diameterCm === simSizeCm) || sizes[0];
    const sizeBase = matchedSize ? Number(matchedSize.basePrice) : 220000;

    const matchedTier = tiers.find((t) => t.tiers === simTiers) || tiers[0];
    const tierFee = matchedTier ? Number(matchedTier.surchargePrice) : 0;

    const matchedSponge = sponges.find((s) => s.name === simSpongeName) || sponges[0];
    const spongeFee = matchedSponge ? Number(matchedSponge.surchargePrice) : 0;

    const matchedFrosting = frostings.find((f) => f.name === simFrostingName) || frostings[0];
    const frostingFee = matchedFrosting ? Number(matchedFrosting.surchargePrice) : 0;

    const accFee = accessories
      .filter((a) => simAccessoryIds.includes(a.id))
      .reduce((sum, a) => sum + Number(a.unitPrice), 0);

    const total = sizeBase + tierFee + spongeFee + frostingFee + accFee;

    return { sizeBase, tierFee, spongeFee, frostingFee, accFee, total };
  })();

  const toggleSimAccessory = (id: string) => {
    setSimAccessoryIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div className="w-full flex flex-col gap-4 font-sans">
      {/* Clean Header Bar with Direct Action Triggers */}
      <section className="bg-white rounded-xl p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-headline text-lg font-bold text-[#280006]">
            5-Part Cake Pricing Matrix
          </h2>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          <button
            type="button"
            onClick={() => setIsSimulatorModalOpen(true)}
            className="px-3.5 py-2 rounded-lg bg-white hover:bg-[#FFF8F4] text-[#4C0816] text-xs font-bold flex items-center gap-1.5 border border-[#7A3E2D]/25 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">calculate</span>
            <span>Live Price Simulator</span>
          </button>

          <button
            type="button"
            onClick={() => persistMatrix()}
            disabled={saving || loading}
            className="px-4 py-2 rounded-lg bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] font-bold text-xs flex items-center gap-1.5 shadow-xs transition-all cursor-pointer disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[16px]">save</span>
            <span>{saving ? "Saving to Database..." : "Save & Sync Pricing Matrix"}</span>
          </button>
        </div>
      </section>

      {/* Status Alert */}
      {bannerMsg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px] text-emerald-700">check_circle</span>
            <span>{bannerMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerMsg(null)}
            className="text-emerald-700 hover:text-emerald-950 font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Full-Width Expansive Pricing Matrix Section */}
      <section className="w-full bg-white rounded-xl p-4 sm:p-5 shadow-xs border border-[#7A3E2D]/20 flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-1.5 pb-2.5 border-b border-[#7A3E2D]/15">
          {(
            [
              { id: "sizes", label: `1. Diameters (${sizes.length})`, icon: "straighten" },
              { id: "tiers", label: `2. Tiers (${tiers.length})`, icon: "layers" },
              { id: "sponges", label: `3. Sponge Flavors (${sponges.length})`, icon: "cake" },
              { id: "frostings", label: `4. Frostings (${frostings.length})`, icon: "palette" },
              { id: "accessories", label: `5. Accessories (${accessories.length})`, icon: "redeem" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === t.id
                  ? "bg-[#4C0816] text-[#FFF8F4] shadow-xs"
                  : "bg-[#F3EDE9] text-[#71594D] hover:text-[#280006]"
              }`}
            >
              <span className="material-symbols-outlined text-[15px]">{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Tab 1: Mold Diameters */}
        {activeTab === "sizes" && (
          <div className="space-y-3">
            <div className="w-full overflow-x-auto rounded-lg border border-[#7A3E2D]/15">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-[#F3EDE9] text-[#7A3E2D] text-[10px] font-bold uppercase tracking-wider h-10 border-b border-[#7A3E2D]/20">
                    <th className="py-2.5 px-3.5">Diameter Size</th>
                    <th className="py-2.5 px-3.5">Dimension (cm)</th>
                    <th className="py-2.5 px-3.5">Base Mold Price (VND)</th>
                    <th className="py-2.5 px-3.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#7A3E2D]/10">
                  {sizes.map((sz) => (
                    <tr key={sz.id} className="hover:bg-[#FFF8F4]">
                      <td className="py-3 px-3.5 font-bold text-[#280006] text-sm">{sz.label}</td>
                      <td className="py-3 px-3.5 font-mono text-sm text-[#71594D]">{sz.diameterCm} cm</td>
                      <td className="py-3 px-3.5">
                        <input
                          type="number"
                          step="10000"
                          value={sz.basePrice}
                          onChange={(e) => handleSizePriceChange(sz.id, Number(e.target.value))}
                          className="w-36 px-3 py-1.5 rounded-lg border border-[#7A3E2D]/30 font-mono font-bold text-sm text-[#4C0816] bg-white"
                        />
                      </td>
                      <td className="py-3 px-3.5 text-center">
                        <button
                          type="button"
                          onClick={() => handleSizeToggle(sz.id)}
                          className={`px-3 py-1 rounded-full text-[10px] font-bold cursor-pointer ${
                            sz.active
                              ? "bg-[#D8F3DC] text-[#2D6A4F]"
                              : "bg-stone-200 text-stone-600"
                          }`}
                        >
                          {sz.active ? "ACTIVE" : "DISABLED"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 2: Tiers */}
        {activeTab === "tiers" && (
          <div className="space-y-3">
            <div className="w-full overflow-x-auto rounded-lg border border-[#7A3E2D]/15">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-[#F3EDE9] text-[#7A3E2D] text-[10px] font-bold uppercase tracking-wider h-10 border-b border-[#7A3E2D]/20">
                    <th className="py-2.5 px-3.5">Tier Tiering</th>
                    <th className="py-2.5 px-3.5">Tier Count</th>
                    <th className="py-2.5 px-3.5">Stacking Surcharge (VND)</th>
                    <th className="py-2.5 px-3.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#7A3E2D]/10">
                  {tiers.map((tr) => (
                    <tr key={tr.id} className="hover:bg-[#FFF8F4]">
                      <td className="py-3 px-3.5 font-bold text-[#280006] text-sm">{tr.label}</td>
                      <td className="py-3 px-3.5 font-mono text-sm text-[#71594D]">{tr.tiers} Tier(s)</td>
                      <td className="py-3 px-3.5">
                        <input
                          type="number"
                          step="10000"
                          value={tr.surchargePrice}
                          onChange={(e) => handleTierPriceChange(tr.id, Number(e.target.value))}
                          className="w-36 px-3 py-1.5 rounded-lg border border-[#7A3E2D]/30 font-mono font-bold text-sm text-[#4C0816] bg-white"
                        />
                      </td>
                      <td className="py-3 px-3.5 text-center">
                        <button
                          type="button"
                          onClick={() => handleTierToggle(tr.id)}
                          className={`px-3 py-1 rounded-full text-[10px] font-bold cursor-pointer ${
                            tr.active
                              ? "bg-[#D8F3DC] text-[#2D6A4F]"
                              : "bg-stone-200 text-stone-600"
                          }`}
                        >
                          {tr.active ? "ACTIVE" : "DISABLED"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 3: Sponges */}
        {activeTab === "sponges" && (
          <div className="space-y-4">
            <div className="w-full overflow-x-auto rounded-lg border border-[#7A3E2D]/15">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-[#F3EDE9] text-[#7A3E2D] text-[10px] font-bold uppercase tracking-wider h-10 border-b border-[#7A3E2D]/20">
                    <th className="py-2.5 px-3.5">Sponge Recipe Flavor</th>
                    <th className="py-2.5 px-3.5">Flavor Premium Surcharge (VND)</th>
                    <th className="py-2.5 px-3.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#7A3E2D]/10">
                  {sponges.map((sp) => (
                    <tr key={sp.id} className="hover:bg-[#FFF8F4]">
                      <td className="py-3 px-3.5 font-bold text-[#280006] text-sm">{sp.name}</td>
                      <td className="py-3 px-3.5">
                        <input
                          type="number"
                          step="5000"
                          value={sp.surchargePrice}
                          onChange={(e) => handleSpongePriceChange(sp.id, Number(e.target.value))}
                          className="w-36 px-3 py-1.5 rounded-lg border border-[#7A3E2D]/30 font-mono font-bold text-sm text-[#4C0816] bg-white"
                        />
                      </td>
                      <td className="py-3 px-3.5 text-center">
                        <button
                          type="button"
                          onClick={() => handleSpongeToggle(sp.id)}
                          className={`px-3 py-1 rounded-full text-[10px] font-bold cursor-pointer ${
                            sp.active
                              ? "bg-[#D8F3DC] text-[#2D6A4F]"
                              : "bg-stone-200 text-stone-600"
                          }`}
                        >
                          {sp.active ? "ACTIVE" : "DISABLED"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <form
              onSubmit={handleAddSponge}
              className="p-3.5 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 flex flex-wrap items-end gap-3"
            >
              <div className="flex-1 min-w-[200px]">
                <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                  New Sponge Flavor Name
                </label>
                <input
                  type="text"
                  value={newSpongeName}
                  onChange={(e) => setNewSpongeName(e.target.value)}
                  placeholder="e.g. Uji Ceremonial Matcha Sponge"
                  className="w-full px-3 py-1.5 text-xs bg-white border border-[#7A3E2D]/30 rounded-lg"
                  required
                />
              </div>
              <div className="w-40">
                <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                  Surcharge (VND)
                </label>
                <input
                  type="number"
                  step="5000"
                  value={newSpongePrice}
                  onChange={(e) => setNewSpongePrice(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-[#7A3E2D]/30 rounded-lg"
                />
              </div>
              <button
                type="submit"
                className="py-2 px-4 rounded-lg bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] text-xs font-bold cursor-pointer"
              >
                + Add Sponge Flavor
              </button>
            </form>
          </div>
        )}

        {/* Tab 4: Frostings */}
        {activeTab === "frostings" && (
          <div className="space-y-4">
            <div className="w-full overflow-x-auto rounded-lg border border-[#7A3E2D]/15">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-[#F3EDE9] text-[#7A3E2D] text-[10px] font-bold uppercase tracking-wider h-10 border-b border-[#7A3E2D]/20">
                    <th className="py-2.5 px-3.5">Frosting Finish Name</th>
                    <th className="py-2.5 px-3.5">Artisanal Surcharge (VND)</th>
                    <th className="py-2.5 px-3.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#7A3E2D]/10">
                  {frostings.map((fr) => (
                    <tr key={fr.id} className="hover:bg-[#FFF8F4]">
                      <td className="py-3 px-3.5 font-bold text-[#280006] text-sm">{fr.name}</td>
                      <td className="py-3 px-3.5">
                        <input
                          type="number"
                          step="5000"
                          value={fr.surchargePrice}
                          onChange={(e) =>
                            handleFrostingPriceChange(fr.id, Number(e.target.value))
                          }
                          className="w-36 px-3 py-1.5 rounded-lg border border-[#7A3E2D]/30 font-mono font-bold text-sm text-[#4C0816] bg-white"
                        />
                      </td>
                      <td className="py-3 px-3.5 text-center">
                        <button
                          type="button"
                          onClick={() => handleFrostingToggle(fr.id)}
                          className={`px-3 py-1 rounded-full text-[10px] font-bold cursor-pointer ${
                            fr.active
                              ? "bg-[#D8F3DC] text-[#2D6A4F]"
                              : "bg-stone-200 text-stone-600"
                          }`}
                        >
                          {fr.active ? "ACTIVE" : "DISABLED"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <form
              onSubmit={handleAddFrosting}
              className="p-3.5 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 flex flex-wrap items-end gap-3"
            >
              <div className="flex-1 min-w-[200px]">
                <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                  New Frosting Name
                </label>
                <input
                  type="text"
                  value={newFrostingName}
                  onChange={(e) => setNewFrostingName(e.target.value)}
                  placeholder="e.g. Mascarpone Chantilly Cream"
                  className="w-full px-3 py-1.5 text-xs bg-white border border-[#7A3E2D]/30 rounded-lg"
                  required
                />
              </div>
              <div className="w-40">
                <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                  Surcharge (VND)
                </label>
                <input
                  type="number"
                  step="5000"
                  value={newFrostingPrice}
                  onChange={(e) => setNewFrostingPrice(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-[#7A3E2D]/30 rounded-lg"
                />
              </div>
              <button
                type="submit"
                className="py-2 px-4 rounded-lg bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] text-xs font-bold cursor-pointer"
              >
                + Add Frosting Finish
              </button>
            </form>
          </div>
        )}

        {/* Tab 5: Accessories */}
        {activeTab === "accessories" && (
          <div className="space-y-4">
            <div className="w-full overflow-x-auto rounded-lg border border-[#7A3E2D]/15">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-[#F3EDE9] text-[#7A3E2D] text-[10px] font-bold uppercase tracking-wider h-10 border-b border-[#7A3E2D]/20">
                    <th className="py-2.5 px-3.5">Accessory Embellishment</th>
                    <th className="py-2.5 px-3.5">Category</th>
                    <th className="py-2.5 px-3.5">Unit Price (VND)</th>
                    <th className="py-2.5 px-3.5">Stock</th>
                    <th className="py-2.5 px-3.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#7A3E2D]/10">
                  {accessories.map((acc) => (
                    <tr key={acc.id} className="hover:bg-[#FFF8F4]">
                      <td className="py-3 px-3.5 font-bold text-[#280006] text-sm">{acc.name}</td>
                      <td className="py-3 px-3.5 text-[#71594D]">{acc.category}</td>
                      <td className="py-3 px-3.5">
                        <input
                          type="number"
                          step="5000"
                          value={acc.unitPrice}
                          onChange={(e) =>
                            handleAccessoryPriceChange(acc.id, Number(e.target.value))
                          }
                          className="w-32 px-3 py-1.5 rounded-lg border border-[#7A3E2D]/30 font-mono font-bold text-sm text-[#4C0816] bg-white"
                        />
                      </td>
                      <td className="py-3 px-3.5">
                        <input
                          type="number"
                          value={acc.stockQty}
                          onChange={(e) =>
                            handleAccessoryStockChange(acc.id, Number(e.target.value))
                          }
                          className="w-24 px-3 py-1.5 rounded-lg border border-[#7A3E2D]/30 font-mono text-sm text-[#280006] bg-white"
                        />
                      </td>
                      <td className="py-3 px-3.5 text-center">
                        <button
                          type="button"
                          onClick={() => handleAccessoryToggle(acc.id)}
                          className={`px-3 py-1 rounded-full text-[10px] font-bold cursor-pointer ${
                            acc.active
                              ? "bg-[#D8F3DC] text-[#2D6A4F]"
                              : "bg-stone-200 text-stone-600"
                          }`}
                        >
                          {acc.active ? "ACTIVE" : "DISABLED"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <form
              onSubmit={handleAddAccessory}
              className="p-3.5 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            >
              <div className="sm:col-span-4">
                <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                  New Accessory Name
                </label>
                <input
                  type="text"
                  value={newAccName}
                  onChange={(e) => setNewAccName(e.target.value)}
                  placeholder="e.g. Pearl Tiara Topper"
                  className="w-full px-3 py-1.5 text-xs bg-white border border-[#7A3E2D]/30 rounded-lg"
                  required
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                  Category
                </label>
                <select
                  value={newAccCat}
                  onChange={(e) => setNewAccCat(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-[#7A3E2D]/30 rounded-lg"
                >
                  <option value="Candles & Toppers">Candles &amp; Toppers</option>
                  <option value="Sugar Figurines">Sugar Figurines</option>
                  <option value="Packaging & Ribbons">Packaging &amp; Ribbons</option>
                  <option value="Candies & Sweets">Candies &amp; Sweets</option>
                </select>
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                  Unit Price (VND)
                </label>
                <input
                  type="number"
                  step="5000"
                  value={newAccPrice}
                  onChange={(e) => setNewAccPrice(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-[#7A3E2D]/30 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="w-full py-2 px-3 rounded-lg bg-[#4C0816] text-[#FFDEA4] text-xs font-bold cursor-pointer"
                >
                  + Add Item
                </button>
              </div>
            </form>
          </div>
        )}
      </section>

      {/* Pop-up Modal: Customer Price Simulator */}
      {isSimulatorModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg p-6 sm:p-7 shadow-2xl border-2 border-[#C9A45C]/40 relative max-h-[92vh] overflow-y-auto space-y-4 animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-[#7A3E2D]/15">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#C9A45C] block">
                  Studio Dynamic Formula Engine
                </span>
                <h3 className="font-headline text-lg sm:text-xl font-bold text-[#4C0816]">
                  Customer Price Simulator
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsSimulatorModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] flex items-center justify-center font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-bold uppercase text-[#71594D] mb-1">
                  1. Mold Diameter
                </label>
                <select
                  value={simSizeCm}
                  onChange={(e) => setSimSizeCm(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/30 font-bold text-[#280006]"
                >
                  {sizes.map((s) => (
                    <option key={s.id} value={s.diameterCm}>
                      {s.label} ({s.diameterCm}cm) — {Number(s.basePrice).toLocaleString("vi-VN")} VND
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-[#71594D] mb-1">
                  2. Tier Structure
                </label>
                <select
                  value={simTiers}
                  onChange={(e) => setSimTiers(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/30 font-bold text-[#280006]"
                >
                  {tiers.map((t) => (
                    <option key={t.id} value={t.tiers}>
                      {t.label} (+{Number(t.surchargePrice).toLocaleString("vi-VN")} VND)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-[#71594D] mb-1">
                  3. Sponge Flavor
                </label>
                <select
                  value={simSpongeName}
                  onChange={(e) => setSimSpongeName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/30 font-bold text-[#280006]"
                >
                  {sponges.map((sp) => (
                    <option key={sp.id} value={sp.name}>
                      {sp.name} (+{Number(sp.surchargePrice).toLocaleString("vi-VN")} VND)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-[#71594D] mb-1">
                  4. Frosting Finish
                </label>
                <select
                  value={simFrostingName}
                  onChange={(e) => setSimFrostingName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/30 font-bold text-[#280006]"
                >
                  {frostings.map((fr) => (
                    <option key={fr.id} value={fr.name}>
                      {fr.name} (+{Number(fr.surchargePrice).toLocaleString("vi-VN")} VND)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-[#71594D] mb-1">
                  5. Optional Accessories
                </label>
                <div className="max-h-32 overflow-y-auto space-y-1.5 p-2.5 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20">
                  {accessories.map((acc) => (
                    <label
                      key={acc.id}
                      className="flex items-center justify-between text-xs cursor-pointer"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <input
                          type="checkbox"
                          checked={simAccessoryIds.includes(acc.id)}
                          onChange={() => toggleSimAccessory(acc.id)}
                          className="accent-[#4C0816]"
                        />
                        <span className="truncate">{acc.name}</span>
                      </span>
                      <span className="font-mono text-[#4C0816] font-bold shrink-0">
                        +{Number(acc.unitPrice).toLocaleString("vi-VN")} VND
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#280006] text-[#FFF8F4] space-y-2 text-xs shadow-md">
              <div className="flex justify-between text-[#EDCDBE]">
                <span>Base Diameter ({simSizeCm}cm):</span>
                <span className="font-mono">
                  {simulatedBreakdown.sizeBase.toLocaleString("vi-VN")} VND
                </span>
              </div>
              <div className="flex justify-between text-[#EDCDBE]">
                <span>Tier Stacking ({simTiers}T):</span>
                <span className="font-mono">
                  +{simulatedBreakdown.tierFee.toLocaleString("vi-VN")} VND
                </span>
              </div>
              <div className="flex justify-between text-[#EDCDBE]">
                <span>Sponge + Frosting:</span>
                <span className="font-mono">
                  +{(simulatedBreakdown.spongeFee + simulatedBreakdown.frostingFee).toLocaleString("vi-VN")} VND
                </span>
              </div>
              <div className="flex justify-between text-[#EDCDBE]">
                <span>Accessories ({simAccessoryIds.length}):</span>
                <span className="font-mono">
                  +{simulatedBreakdown.accFee.toLocaleString("vi-VN")} VND
                </span>
              </div>
              <div className="pt-2.5 border-t border-[#C9A45C]/30 flex items-center justify-between">
                <span className="font-bold text-[#FFDEA4] text-sm">Customer Studio Total:</span>
                <span className="font-mono text-lg font-bold text-[#FFDEA4]">
                  {simulatedBreakdown.total.toLocaleString("vi-VN")} VND
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
