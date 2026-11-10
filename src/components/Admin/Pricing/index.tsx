"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";

const API_BASE = "http://localhost:8000/api/v1";

export interface SizeMatrixItem {
  id: string;
  diameterCm: number;
  label: string;
  servings: string;
  heightCm: number;
  basePrice: number;
  active: boolean;
}

export interface TierMatrixItem {
  id: string;
  tiers: number;
  label: string;
  surchargePrice: number;
  minBaseDiameterCm: number;
  structuralNote: string;
  active: boolean;
}

export interface SpongeMatrixItem {
  id: string;
  name: string;
  description: string;
  surchargePrice: number;
  densityClass: string;
  active: boolean;
}

export interface FrostingMatrixItem {
  id: string;
  name: string;
  hex: string;
  finishType: string;
  surchargePrice: number;
  active: boolean;
}

export interface AccessoryMatrixItem {
  id: string;
  name: string;
  category: string;
  unitPrice: number;
  stockQty: number;
  active: boolean;
}

export default function AdminPricingView() {
  const [activeTab, setActiveTab] = useState<
    "sizes" | "tiers" | "sponges" | "frostings" | "accessories"
  >("sizes");

  const [sizes, setSizes] = useState<SizeMatrixItem[]>([]);
  const [tiers, setTiers] = useState<TierMatrixItem[]>([]);
  const [sponges, setSponges] = useState<SpongeMatrixItem[]>([]);
  const [frostings, setFrostings] = useState<FrostingMatrixItem[]>([]);
  const [accessories, setAccessories] = useState<AccessoryMatrixItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  const [simSizeCm, setSimSizeCm] = useState<number>(20);
  const [simTiers, setSimTiers] = useState<number>(1);
  const [simSpongeName, setSimSpongeName] = useState<string>("Vanille de Madagascar");
  const [simFrostingName, setSimFrostingName] = useState<string>("Butter Cream");
  const [simAccessoryIds, setSimAccessoryIds] = useState<string[]>([]);

  const [newAccName, setNewAccName] = useState("");
  const [newAccCat, setNewAccCat] = useState("Toppers");
  const [newAccPrice, setNewAccPrice] = useState(25000);
  const [newAccStock, setNewAccStock] = useState(100);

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

  const persistMatrix = async (
    nextSizes = sizes,
    nextTiers = tiers,
    nextSponges = sponges,
    nextFrostings = frostings,
    nextAccessories = accessories
  ) => {
    setSaving(true);
    setBannerMsg(null);
    try {
      const res = await fetch(`${API_BASE}/admin/pricing`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sizes: nextSizes,
          tiers: nextTiers,
          sponges: nextSponges,
          frostings: nextFrostings,
          accessories: nextAccessories,
        }),
      });
      const json = await res.json();
      if (res.ok && json.status === 1 && json.data) {
        setSizes(json.data.sizes || nextSizes);
        setTiers(json.data.tiers || nextTiers);
        setSponges(json.data.sponges || nextSponges);
        setFrostings(json.data.frostings || nextFrostings);
        setAccessories(json.data.accessories || nextAccessories);
        setBannerMsg("Saved pricing matrix to PostgreSQL and synced to Customer Studio & Checkout.");
      }
    } catch {}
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

  const handleSpongePriceChange = (id: string, val: number) => {
    setSponges((prev) => prev.map((s) => (s.id === id ? { ...s, surchargePrice: val } : s)));
  };

  const handleSpongeToggle = (id: string) => {
    setSponges((prev) => prev.map((s) => (s.id === id ? { ...s, active: !s.active } : s)));
  };

  const handleFrostingPriceChange = (id: string, val: number) => {
    setFrostings((prev) => prev.map((f) => (f.id === id ? { ...f, surchargePrice: val } : f)));
  };

  const handleFrostingToggle = (id: string) => {
    setFrostings((prev) => prev.map((f) => (f.id === id ? { ...f, active: !f.active } : f)));
  };

  const handleAccessoryPriceChange = (id: string, val: number) => {
    setAccessories((prev) => prev.map((a) => (a.id === id ? { ...a, unitPrice: val } : a)));
  };

  const handleAccessoryStockChange = (id: string, val: number) => {
    setAccessories((prev) => prev.map((a) => (a.id === id ? { ...a, stockQty: val } : a)));
  };

  const handleAccessoryToggle = (id: string) => {
    setAccessories((prev) => prev.map((a) => (a.id === id ? { ...a, active: !a.active } : a)));
  };

  const handleAddAccessory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccName.trim()) return;
    const added: AccessoryMatrixItem = {
      id: `new-${Date.now()}`,
      name: newAccName.trim(),
      category: newAccCat,
      unitPrice: Number(newAccPrice),
      stockQty: Number(newAccStock),
      active: true,
    };
    const nextAcc = [...accessories, added];
    setAccessories(nextAcc);
    setNewAccName("");
    await persistMatrix(sizes, tiers, sponges, frostings, nextAcc);
  };

  const simulatedBreakdown = useMemo(() => {
    const sz = sizes.find((s) => s.diameterCm === simSizeCm) || sizes[0];
    const tr = tiers.find((t) => t.tiers === simTiers) || tiers[0];
    const sp = sponges.find((s) => s.name === simSpongeName) || sponges[0];
    const fr = frostings.find((f) => f.name === simFrostingName) || frostings[0];
    const selectedAccs = accessories.filter((a) => simAccessoryIds.includes(a.id));

    const sizeBase = sz ? Number(sz.basePrice) : 100000;
    const tierFee = tr ? Number(tr.surchargePrice) : 0;
    const spongeFee = sp ? Number(sp.surchargePrice) : 0;
    const frostingFee = fr ? Number(fr.surchargePrice) : 0;
    const accFee = selectedAccs.reduce((sum, a) => sum + Number(a.unitPrice), 0);

    return {
      sizeBase,
      tierFee,
      spongeFee,
      frostingFee,
      accFee,
      total: sizeBase + tierFee + spongeFee + frostingFee + accFee,
    };
  }, [sizes, tiers, sponges, frostings, accessories, simSizeCm, simTiers, simSpongeName, simFrostingName, simAccessoryIds]);

  const toggleSimAccessory = (id: string) => {
    setSimAccessoryIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div className="w-full flex flex-col gap-4 font-sans">
      <section className="bg-white rounded-xl p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-headline text-lg font-bold text-[#280006]">
            5-Part Cake Pricing Matrix
          </h2>
          <p className="text-xs text-[#71594D] mt-0.5">
            Adjust base diameters, tier stacking fees, sponge flavors, frosting finishes, and accessories.
          </p>
        </div>
        <button
          type="button"
          onClick={() => persistMatrix()}
          disabled={saving || loading}
          className="px-4 py-2 rounded-lg bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] font-bold text-xs flex items-center gap-1.5 shadow-xs transition-all cursor-pointer disabled:opacity-60 self-start sm:self-auto"
        >
          <span className="material-symbols-outlined text-[16px]">save</span>
          <span>{saving ? "Saving to Database..." : "Save & Sync Pricing Matrix"}</span>
        </button>
      </section>

      {bannerMsg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px] text-emerald-700">check_circle</span>
            <span>{bannerMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerMsg(null)}
            className="text-emerald-700 hover:text-emerald-950 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-8 bg-white rounded-xl p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-col gap-3">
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
                className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === t.id
                    ? "bg-[#4C0816] text-[#FFDEA4]"
                    : "bg-[#F3EDE9] text-[#71594D] hover:text-[#280006]"
                }`}
              >
                <span className="material-symbols-outlined text-[15px]">{t.icon}</span>
                <span>{t.label}</span>
              </button>
            ))}
          </div>

          {activeTab === "sizes" && (
            <div className="overflow-x-auto rounded-lg border border-[#7A3E2D]/15">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#F3EDE9] text-[#7A3E2D] text-[10px] font-bold uppercase tracking-wider h-9 border-b border-[#7A3E2D]/20">
                    <th className="py-2 px-3">Mold Diameter</th>
                    <th className="py-2 px-3">Servings</th>
                    <th className="py-2 px-3">Height</th>
                    <th className="py-2 px-3">Base Price (VND)</th>
                    <th className="py-2 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#7A3E2D]/10">
                  {sizes.map((s) => (
                    <tr key={s.id} className="hover:bg-[#FFF8F4]">
                      <td className="py-2.5 px-3 font-bold text-[#280006]">
                        {s.label} ({s.diameterCm}cm)
                      </td>
                      <td className="py-2.5 px-3 text-[#71594D]">{s.servings}</td>
                      <td className="py-2.5 px-3 font-mono text-[#71594D]">{s.heightCm} cm</td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          step="5000"
                          value={s.basePrice}
                          onChange={(e) => handleSizePriceChange(s.id, Number(e.target.value))}
                          className="w-32 px-2.5 py-1 rounded border border-[#7A3E2D]/30 font-mono font-bold text-[#4C0816] bg-white"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleSizeToggle(s.id)}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                            s.active ? "bg-[#D8F3DC] text-[#2D6A4F]" : "bg-stone-200 text-stone-600"
                          }`}
                        >
                          {s.active ? "ACTIVE" : "DISABLED"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "tiers" && (
            <div className="overflow-x-auto rounded-lg border border-[#7A3E2D]/15">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#F3EDE9] text-[#7A3E2D] text-[10px] font-bold uppercase tracking-wider h-9 border-b border-[#7A3E2D]/20">
                    <th className="py-2 px-3">Tier Structure</th>
                    <th className="py-2 px-3">Engineering Note</th>
                    <th className="py-2 px-3">Min Diameter</th>
                    <th className="py-2 px-3">Surcharge (VND)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#7A3E2D]/10">
                  {tiers.map((t) => (
                    <tr key={t.id} className="hover:bg-[#FFF8F4]">
                      <td className="py-2.5 px-3 font-bold text-[#280006]">{t.label}</td>
                      <td className="py-2.5 px-3 text-[#71594D]">{t.structuralNote}</td>
                      <td className="py-2.5 px-3 font-mono text-[#71594D]">
                        {t.minBaseDiameterCm} cm
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          step="5000"
                          value={t.surchargePrice}
                          onChange={(e) => handleTierPriceChange(t.id, Number(e.target.value))}
                          className="w-32 px-2.5 py-1 rounded border border-[#7A3E2D]/30 font-mono font-bold text-[#4C0816] bg-white"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "sponges" && (
            <div className="overflow-x-auto rounded-lg border border-[#7A3E2D]/15">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#F3EDE9] text-[#7A3E2D] text-[10px] font-bold uppercase tracking-wider h-9 border-b border-[#7A3E2D]/20">
                    <th className="py-2 px-3">Sponge Flavor</th>
                    <th className="py-2 px-3">Density Class</th>
                    <th className="py-2 px-3">Surcharge (VND)</th>
                    <th className="py-2 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#7A3E2D]/10">
                  {sponges.map((sp) => (
                    <tr key={sp.id} className="hover:bg-[#FFF8F4]">
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-[#280006]">{sp.name}</div>
                        <div className="text-[10px] text-[#71594D]">{sp.description}</div>
                      </td>
                      <td className="py-2.5 px-3 text-[#71594D] font-medium">{sp.densityClass}</td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          step="5000"
                          value={sp.surchargePrice}
                          onChange={(e) => handleSpongePriceChange(sp.id, Number(e.target.value))}
                          className="w-28 px-2.5 py-1 rounded border border-[#7A3E2D]/30 font-mono font-bold text-[#4C0816] bg-white"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleSpongeToggle(sp.id)}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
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
          )}

          {activeTab === "frostings" && (
            <div className="overflow-x-auto rounded-lg border border-[#7A3E2D]/15 max-h-[380px] overflow-y-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="sticky top-0 bg-[#F3EDE9]">
                  <tr className="text-[#7A3E2D] text-[10px] font-bold uppercase tracking-wider h-9 border-b border-[#7A3E2D]/20">
                    <th className="py-2 px-3">Frosting Palette</th>
                    <th className="py-2 px-3">Finish Technique</th>
                    <th className="py-2 px-3">Surcharge (VND)</th>
                    <th className="py-2 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#7A3E2D]/10">
                  {frostings.map((fr) => (
                    <tr key={fr.id} className="hover:bg-[#FFF8F4]">
                      <td className="py-2 px-3">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-4 h-4 rounded-full border border-[#7A3E2D]/40 shrink-0"
                            style={{ backgroundColor: fr.hex }}
                          ></span>
                          <span className="font-bold text-[#280006]">{fr.name}</span>
                        </div>
                      </td>
                      <td className="py-2 px-3 text-[#71594D]">{fr.finishType}</td>
                      <td className="py-2 px-3">
                        <input
                          type="number"
                          step="1000"
                          value={fr.surchargePrice}
                          onChange={(e) => handleFrostingPriceChange(fr.id, Number(e.target.value))}
                          className="w-28 px-2.5 py-1 rounded border border-[#7A3E2D]/30 font-mono font-bold text-[#4C0816] bg-white"
                        />
                      </td>
                      <td className="py-2 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleFrostingToggle(fr.id)}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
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
          )}

          {activeTab === "accessories" && (
            <div className="space-y-3">
              <div className="overflow-x-auto rounded-lg border border-[#7A3E2D]/15 max-h-[300px] overflow-y-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="sticky top-0 bg-[#F3EDE9]">
                    <tr className="text-[#7A3E2D] text-[10px] font-bold uppercase tracking-wider h-9 border-b border-[#7A3E2D]/20">
                      <th className="py-2 px-3">Accessory Item</th>
                      <th className="py-2 px-3">Category</th>
                      <th className="py-2 px-3">Unit Price (VND)</th>
                      <th className="py-2 px-3">Stock</th>
                      <th className="py-2 px-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#7A3E2D]/10">
                    {accessories.map((acc) => (
                      <tr key={acc.id} className="hover:bg-[#FFF8F4]">
                        <td className="py-2 px-3 font-bold text-[#280006]">{acc.name}</td>
                        <td className="py-2 px-3 text-[#71594D]">{acc.category}</td>
                        <td className="py-2 px-3">
                          <input
                            type="number"
                            step="5000"
                            value={acc.unitPrice}
                            onChange={(e) =>
                              handleAccessoryPriceChange(acc.id, Number(e.target.value))
                            }
                            className="w-28 px-2 py-1 rounded border border-[#7A3E2D]/30 font-mono font-bold text-[#4C0816] bg-white"
                          />
                        </td>
                        <td className="py-2 px-3">
                          <input
                            type="number"
                            value={acc.stockQty}
                            onChange={(e) =>
                              handleAccessoryStockChange(acc.id, Number(e.target.value))
                            }
                            className="w-20 px-2 py-1 rounded border border-[#7A3E2D]/30 font-mono text-[#280006] bg-white"
                          />
                        </td>
                        <td className="py-2 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleAccessoryToggle(acc.id)}
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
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
                className="p-3 rounded-lg bg-[#FFF8F4] border border-[#7A3E2D]/20 grid grid-cols-1 sm:grid-cols-12 gap-2 items-end"
              >
                <div className="sm:col-span-4">
                  <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-0.5">
                    New Accessory Name
                  </label>
                  <input
                    type="text"
                    value={newAccName}
                    onChange={(e) => setNewAccName(e.target.value)}
                    placeholder="e.g. Pearl Tiara Topper"
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#7A3E2D]/30 rounded"
                    required
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-0.5">
                    Category
                  </label>
                  <select
                    value={newAccCat}
                    onChange={(e) => setNewAccCat(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs bg-white border border-[#7A3E2D]/30 rounded"
                  >
                    <option value="Toppers">Toppers</option>
                    <option value="Candles">Candles</option>
                    <option value="Ribbons">Ribbons</option>
                    <option value="Fresh Fruits">Fresh Fruits</option>
                    <option value="Candies & Sweets">Candies &amp; Sweets</option>
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-0.5">
                    Unit Price (VND)
                  </label>
                  <input
                    type="number"
                    step="5000"
                    value={newAccPrice}
                    onChange={(e) => setNewAccPrice(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-[#7A3E2D]/30 rounded"
                  />
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    className="w-full py-1.5 px-3 rounded bg-[#4C0816] text-[#FFDEA4] text-xs font-bold cursor-pointer"
                  >
                    + Add
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-white rounded-xl p-4 shadow-xs border border-[#C9A45C] flex flex-col gap-3">
          <div className="pb-2 border-b border-[#7A3E2D]/15">
            <h3 className="font-headline text-base font-bold text-[#280006]">
              Customer Price Simulator
            </h3>
            <p className="text-[11px] text-[#71594D]">
              Verify live formula calculations for Customer Studio &amp; Checkout.
            </p>
          </div>

          <div className="space-y-2.5 text-xs">
            <div>
              <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                1. Mold Diameter
              </label>
              <select
                value={simSizeCm}
                onChange={(e) => setSimSizeCm(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#FFF8F4] border border-[#7A3E2D]/30 font-bold text-[#280006]"
              >
                {sizes.map((s) => (
                  <option key={s.id} value={s.diameterCm}>
                    {s.label} ({s.diameterCm}cm) — {Number(s.basePrice).toLocaleString("vi-VN")} VND
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                2. Tier Structure
              </label>
              <select
                value={simTiers}
                onChange={(e) => setSimTiers(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#FFF8F4] border border-[#7A3E2D]/30 font-bold text-[#280006]"
              >
                {tiers.map((t) => (
                  <option key={t.id} value={t.tiers}>
                    {t.label} (+{Number(t.surchargePrice).toLocaleString("vi-VN")} VND)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                3. Sponge Flavor
              </label>
              <select
                value={simSpongeName}
                onChange={(e) => setSimSpongeName(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#FFF8F4] border border-[#7A3E2D]/30 font-bold text-[#280006]"
              >
                {sponges.map((sp) => (
                  <option key={sp.id} value={sp.name}>
                    {sp.name} (+{Number(sp.surchargePrice).toLocaleString("vi-VN")} VND)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                4. Frosting Finish
              </label>
              <select
                value={simFrostingName}
                onChange={(e) => setSimFrostingName(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#FFF8F4] border border-[#7A3E2D]/30 font-bold text-[#280006]"
              >
                {frostings.map((fr) => (
                  <option key={fr.id} value={fr.name}>
                    {fr.name} (+{Number(fr.surchargePrice).toLocaleString("vi-VN")} VND)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                5. Optional Accessories
              </label>
              <div className="max-h-28 overflow-y-auto space-y-1 p-2 rounded-lg bg-[#FFF8F4] border border-[#7A3E2D]/20">
                {accessories.slice(0, 6).map((acc) => (
                  <label
                    key={acc.id}
                    className="flex items-center justify-between text-[11px] cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <input
                        type="checkbox"
                        checked={simAccessoryIds.includes(acc.id)}
                        onChange={() => toggleSimAccessory(acc.id)}
                        className="accent-[#4C0816]"
                      />
                      <span className="truncate">{acc.name}</span>
                    </span>
                    <span className="font-mono text-[#4C0816] font-bold shrink-0">
                      +{Number(acc.unitPrice).toLocaleString("vi-VN")}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[#280006] text-[#FFF8F4] space-y-1.5 text-xs">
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
            <div className="pt-2 border-t border-[#C9A45C]/30 flex items-center justify-between">
              <span className="font-bold text-[#FFDEA4]">Customer Total:</span>
              <span className="font-mono text-base font-bold text-[#FFDEA4]">
                {simulatedBreakdown.total.toLocaleString("vi-VN")} VND
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
