"use client";

import React, { useState, useEffect, useCallback } from "react";
import { getStaffAuthHeaders } from "@/stores/staffAuthStore";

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
  hex: string;
  active: boolean;
}

const DEFAULT_FROSTING_HEX_BY_NAME: Record<string, string> = {
  "butter cream": "#FFF6E5",
  "pure white": "#FFFFFF",
  "blush pink": "#F8C8DC",
  "pastel rose": "#F4ACB7",
  "ruby red": "#C81D4E",
  "peach apricot": "#FBC4AB",
  "pastel lemon": "#FFE599",
  "fresh mint": "#C7EFCF",
  "sage green": "#B7C9B5",
  "sky blue": "#B8D8EB",
  "baby lavender": "#E2D1F9",
  "dusty lilac": "#C8B6E2",
  "soft ganache": "#4E2A1E",
  "royal burgundy": "#6B0F26",
  "gold leaf dust": "#D4AF37",
};

function resolveFrostingHex(fr: Partial<PricingFrosting>): string {
  const raw = (fr.hex || "").trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(raw)) return raw.toUpperCase();
  if (/^#[0-9A-Fa-f]{3}$/.test(raw)) {
    const r = raw[1];
    const g = raw[2];
    const b = raw[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  const key = (fr.name || "").trim().toLowerCase();
  return DEFAULT_FROSTING_HEX_BY_NAME[key] || "#F5EFE6";
}

export default function AdminPricingManagementView() {
  const [activeTab, setActiveTab] = useState<
    "sizes" | "tiers" | "sponges" | "frostings"
  >("sizes");

  const [sizes, setSizes] = useState<PricingSize[]>([]);
  const [tiers, setTiers] = useState<PricingTier[]>([]);
  const [sponges, setSponges] = useState<PricingSponge[]>([]);
  const [frostings, setFrostings] = useState<PricingFrosting[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [isSimulatorModalOpen, setIsSimulatorModalOpen] = useState(false);

  // Simulator controls (synced dynamically with active items)
  const [simSizeCm, setSimSizeCm] = useState<number>(16);
  const [simTiers, setSimTiers] = useState<number>(1);
  const [simSpongeName, setSimSpongeName] = useState<string>("");
  const [simFrostingName, setSimFrostingName] = useState<string>("");

  // Add Size form
  const [newSizeLabel, setNewSizeLabel] = useState("");
  const [newSizeCm, setNewSizeCm] = useState<number>(28);
  const [newSizePrice, setNewSizePrice] = useState<number>(160000);

  // Add Tier form
  const [newTierLabel, setNewTierLabel] = useState("");
  const [newTierCount, setNewTierCount] = useState<number>(3);
  const [newTierPrice, setNewTierPrice] = useState<number>(30000);

  // Add Sponge form
  const [newSpongeName, setNewSpongeName] = useState("");
  const [newSpongePrice, setNewSpongePrice] = useState<number>(10000);

  // Add Frosting form
  const [newFrostingName, setNewFrostingName] = useState("");
  const [newFrostingPrice, setNewFrostingPrice] = useState<number>(5000);
  const [newFrostingHex, setNewFrostingHex] = useState<string>("#FFD54F");

  const applyMatrixData = (raw: any) => {
    const nextSizes: PricingSize[] = (raw.sizes || []).map((s: any, idx: number) => ({
      id: String(s.id || `size-${s.diameterCm || idx}`),
      label: String(s.label || `${s.diameterCm || 16}cm Cake`),
      diameterCm: Number(s.diameterCm ?? 16),
      basePrice: Number(s.basePrice ?? 100000),
      active: s.active !== false,
    }));
    const nextTiers: PricingTier[] = (raw.tiers || []).map((t: any, idx: number) => ({
      id: String(t.id || `tier-${t.tiers || idx}`),
      label: String(t.label || `${t.tiers || 1} Tier`),
      tiers: Number(t.tiers ?? 1),
      surchargePrice: Number(t.surchargePrice ?? 0),
      active: t.active !== false,
    }));
    const nextSponges: PricingSponge[] = (raw.sponges || []).map((sp: any, idx: number) => ({
      id: String(sp.id || `sponge-${idx}`),
      name: String(sp.name || "Sponge Flavor"),
      surchargePrice: Number(sp.surchargePrice ?? 0),
      active: sp.active !== false,
    }));
    const nextFrostings: PricingFrosting[] = (raw.frostings || []).map((fr: any, idx: number) => ({
      id: String(fr.id || `frosting-${idx}`),
      name: String(fr.name || "Frosting"),
      surchargePrice: Number(fr.surchargePrice ?? 0),
      hex: resolveFrostingHex(fr),
      active: fr.active !== false,
    }));

    setSizes(nextSizes);
    setTiers(nextTiers);
    setSponges(nextSponges);
    setFrostings(nextFrostings);
  };

  const fetchPricing = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`${API_BASE}/admin/pricing`, {
        cache: "no-store",
        headers: getStaffAuthHeaders(),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.status === 1 && json.data) {
        applyMatrixData(json.data);
        setHasUnsavedChanges(false);
      } else {
        setErrorMsg(json?.detail || json?.message || "Failed to load pricing matrix from PostgreSQL.");
      }
    } catch {
      setErrorMsg("Network error loading pricing matrix.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchPricing();
    const onRefresh = () => fetchPricing();
    window.addEventListener("admin-refresh", onRefresh);
    return () => window.removeEventListener("admin-refresh", onRefresh);
  }, [fetchPricing]);

  // Keep Live Price Simulator selections synchronized with active items
  useEffect(() => {
    const activeSizes = sizes.filter((s) => s.active);
    if (activeSizes.length > 0 && !activeSizes.some((s) => s.diameterCm === simSizeCm)) {
      setSimSizeCm(activeSizes[0].diameterCm);
    }
  }, [sizes, simSizeCm]);

  useEffect(() => {
    const activeTiers = tiers.filter((t) => t.active);
    if (activeTiers.length > 0 && !activeTiers.some((t) => t.tiers === simTiers)) {
      setSimTiers(activeTiers[0].tiers);
    }
  }, [tiers, simTiers]);

  useEffect(() => {
    const activeSponges = sponges.filter((sp) => sp.active);
    if (activeSponges.length > 0 && !activeSponges.some((sp) => sp.name === simSpongeName)) {
      setSimSpongeName(activeSponges[0].name);
    }
  }, [sponges, simSpongeName]);

  useEffect(() => {
    const activeFrostings = frostings.filter((fr) => fr.active);
    if (activeFrostings.length > 0 && !activeFrostings.some((fr) => fr.name === simFrostingName)) {
      setSimFrostingName(activeFrostings[0].name);
    }
  }, [frostings, simFrostingName]);

  const markDirty = () => {
    setHasUnsavedChanges(true);
    setErrorMsg(null);
  };

  const persistMatrix = async (overridePayload?: {
    sizes?: PricingSize[];
    tiers?: PricingTier[];
    sponges?: PricingSponge[];
    frostings?: PricingFrosting[];
  }) => {
    const nextSizes = overridePayload?.sizes ?? sizes;
    const nextTiers = overridePayload?.tiers ?? tiers;
    const nextSponges = overridePayload?.sponges ?? sponges;
    const nextFrostings = (overridePayload?.frostings ?? frostings).map((fr) => ({
      ...fr,
      hex: resolveFrostingHex(fr),
    }));

    if (nextSizes.filter((s) => s.active).length < 1) {
      setErrorMsg("At least 1 active Size must remain before saving.");
      setActiveTab("sizes");
      return;
    }
    if (nextTiers.filter((t) => t.active).length < 1) {
      setErrorMsg("At least 1 active Tier must remain before saving.");
      setActiveTab("tiers");
      return;
    }
    if (nextSponges.filter((sp) => sp.active).length < 1) {
      setErrorMsg("At least 1 active Sponge Flavor must remain before saving.");
      setActiveTab("sponges");
      return;
    }
    if (nextFrostings.filter((fr) => fr.active).length < 1) {
      setErrorMsg("At least 1 active Frosting must remain before saving.");
      setActiveTab("frostings");
      return;
    }

    setSaving(true);
    setBannerMsg(null);
    setErrorMsg(null);
    try {
      const payload = {
        sizes: nextSizes,
        tiers: nextTiers,
        sponges: nextSponges,
        frostings: nextFrostings,
      };
      const res = await fetch(`${API_BASE}/admin/pricing`, {
        method: "PUT",
        headers: getStaffAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.status === 1) {
        if (json.data) {
          applyMatrixData(json.data);
        }
        setHasUnsavedChanges(false);
        setBannerMsg(
          "Pricing matrix updated in PostgreSQL. Formulas & swatches synchronized with Menu, Studio & Checkout."
        );
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("pricing-updated"));
          window.dispatchEvent(new CustomEvent("admin-refresh"));
        }
      } else {
        setErrorMsg(json?.detail || json?.message || "Failed to update pricing matrix.");
      }
    } catch {
      setErrorMsg("Network error saving pricing matrix.");
    }
    setSaving(false);
  };

  // --- Sizes CRUD ---
  const handleSizeFieldChange = (
    id: string,
    field: "label" | "diameterCm" | "basePrice",
    val: string | number
  ) => {
    markDirty();
    setSizes((prev) =>
      prev.map((s) => (s.id === id ? { ...s, [field]: val } : s))
    );
  };

  const handleSizeToggle = (id: string) => {
    const target = sizes.find((s) => s.id === id);
    if (!target) return;
    if (target.active && sizes.filter((s) => s.active).length <= 1) {
      setErrorMsg("Guard: At least 1 active Size must remain in the matrix.");
      return;
    }
    markDirty();
    setSizes((prev) => prev.map((s) => (s.id === id ? { ...s, active: !s.active } : s)));
  };

  const handleDeleteSize = (id: string) => {
    const target = sizes.find((s) => s.id === id);
    if (!target) return;
    const remainingActive = sizes.filter((s) => s.id !== id && s.active).length;
    if (sizes.length <= 1 || remainingActive < 1) {
      setErrorMsg("Guard: Cannot delete the last active Size. Keep at least 1 active size.");
      return;
    }
    markDirty();
    setSizes((prev) => prev.filter((s) => s.id !== id));
    setBannerMsg(`Removed size "${target.label}". Click Save & Sync Pricing Matrix to persist.`);
  };

  const handleAddSize = (e: React.FormEvent) => {
    e.preventDefault();
    const cm = Number(newSizeCm);
    const label = newSizeLabel.trim() || `${cm}cm`;
    if (!cm || cm < 8 || cm > 60) {
      setErrorMsg("Diameter (cm) must be between 8 and 60 cm.");
      return;
    }
    if (sizes.some((s) => Number(s.diameterCm) === cm)) {
      setErrorMsg(`Size ${cm}cm already exists. Edit the existing row instead.`);
      return;
    }
    const newSz: PricingSize = {
      id: `size-${cm}-${Date.now()}`,
      label,
      diameterCm: cm,
      basePrice: Math.max(0, Number(newSizePrice) || 0),
      active: true,
    };
    markDirty();
    setSizes((prev) => [...prev, newSz].sort((a, b) => a.diameterCm - b.diameterCm));
    setNewSizeLabel("");
    setNewSizeCm(cm + 2);
    setNewSizePrice(newSz.basePrice + 20000);
    setBannerMsg(`Added size "${newSz.label}" (${cm}cm). Click Save & Sync Pricing Matrix to persist.`);
  };

  // --- Tiers CRUD ---
  const handleTierFieldChange = (
    id: string,
    field: "label" | "tiers" | "surchargePrice",
    val: string | number
  ) => {
    markDirty();
    setTiers((prev) =>
      prev.map((t) => (t.id === id ? { ...t, [field]: val } : t))
    );
  };

  const handleTierToggle = (id: string) => {
    const target = tiers.find((t) => t.id === id);
    if (!target) return;
    if (target.active && tiers.filter((t) => t.active).length <= 1) {
      setErrorMsg("Guard: At least 1 active Tier option must remain in the matrix.");
      return;
    }
    markDirty();
    setTiers((prev) => prev.map((t) => (t.id === id ? { ...t, active: !t.active } : t)));
  };

  const handleDeleteTier = (id: string) => {
    const target = tiers.find((t) => t.id === id);
    if (!target) return;
    const remainingActive = tiers.filter((t) => t.id !== id && t.active).length;
    if (tiers.length <= 1 || remainingActive < 1) {
      setErrorMsg("Guard: Cannot delete the last active Tier. Keep at least 1 active tier.");
      return;
    }
    markDirty();
    setTiers((prev) => prev.filter((t) => t.id !== id));
    setBannerMsg(`Removed tier "${target.label}". Click Save & Sync Pricing Matrix to persist.`);
  };

  const handleAddTier = (e: React.FormEvent) => {
    e.preventDefault();
    const tierNum = Math.max(1, Math.round(Number(newTierCount) || 1));
    const label = newTierLabel.trim() || `${tierNum} Tier${tierNum > 1 ? "s" : ""}`;
    if (tiers.some((t) => Number(t.tiers) === tierNum)) {
      setErrorMsg(`${tierNum} Tier(s) already exists. Edit the existing row instead.`);
      return;
    }
    const newTr: PricingTier = {
      id: `tier-${tierNum}-${Date.now()}`,
      label,
      tiers: tierNum,
      surchargePrice: Math.max(0, Number(newTierPrice) || 0),
      active: true,
    };
    markDirty();
    setTiers((prev) => [...prev, newTr].sort((a, b) => a.tiers - b.tiers));
    setNewTierLabel("");
    setNewTierCount(tierNum + 1);
    setBannerMsg(`Added tier "${newTr.label}". Click Save & Sync Pricing Matrix to persist.`);
  };

  // --- Sponges CRUD ---
  const handleSpongeFieldChange = (
    id: string,
    field: "name" | "surchargePrice",
    val: string | number
  ) => {
    markDirty();
    setSponges((prev) =>
      prev.map((sp) => (sp.id === id ? { ...sp, [field]: val } : sp))
    );
  };

  const handleSpongeToggle = (id: string) => {
    const target = sponges.find((sp) => sp.id === id);
    if (!target) return;
    if (target.active && sponges.filter((sp) => sp.active).length <= 1) {
      setErrorMsg("Guard: At least 1 active Sponge Flavor must remain in the matrix.");
      return;
    }
    markDirty();
    setSponges((prev) => prev.map((sp) => (sp.id === id ? { ...sp, active: !sp.active } : sp)));
  };

  const handleDeleteSponge = (id: string) => {
    const target = sponges.find((sp) => sp.id === id);
    if (!target) return;
    const remainingActive = sponges.filter((sp) => sp.id !== id && sp.active).length;
    if (sponges.length <= 1 || remainingActive < 1) {
      setErrorMsg("Guard: Cannot delete the last active Sponge Flavor. Keep at least 1 active flavor.");
      return;
    }
    markDirty();
    setSponges((prev) => prev.filter((sp) => sp.id !== id));
    setBannerMsg(`Removed sponge flavor "${target.name}". Click Save & Sync Pricing Matrix to persist.`);
  };

  const handleAddSponge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSpongeName.trim()) return;
    const newSp: PricingSponge = {
      id: `sponge-${Date.now()}`,
      name: newSpongeName.trim(),
      surchargePrice: Math.max(0, Number(newSpongePrice) || 0),
      active: true,
    };
    markDirty();
    setSponges((prev) => [...prev, newSp]);
    setNewSpongeName("");
    setNewSpongePrice(10000);
    setBannerMsg(`Added sponge flavor "${newSp.name}". Click Save & Sync Pricing Matrix to persist.`);
  };

  // --- Frostings CRUD ---
  const handleFrostingFieldChange = (
    id: string,
    field: "name" | "surchargePrice" | "hex",
    val: string | number
  ) => {
    markDirty();
    setFrostings((prev) =>
      prev.map((fr) => (fr.id === id ? { ...fr, [field]: val } : fr))
    );
  };

  const handleFrostingToggle = (id: string) => {
    const target = frostings.find((fr) => fr.id === id);
    if (!target) return;
    if (target.active && frostings.filter((fr) => fr.active).length <= 1) {
      setErrorMsg("Guard: At least 1 active Frosting finish must remain in the matrix.");
      return;
    }
    markDirty();
    setFrostings((prev) => prev.map((fr) => (fr.id === id ? { ...fr, active: !fr.active } : fr)));
  };

  const handleDeleteFrosting = (id: string) => {
    const target = frostings.find((fr) => fr.id === id);
    if (!target) return;
    const remainingActive = frostings.filter((fr) => fr.id !== id && fr.active).length;
    if (frostings.length <= 1 || remainingActive < 1) {
      setErrorMsg("Guard: Cannot delete the last active Frosting. Keep at least 1 active frosting.");
      return;
    }
    markDirty();
    setFrostings((prev) => prev.filter((fr) => fr.id !== id));
    setBannerMsg(`Removed frosting "${target.name}". Click Save & Sync Pricing Matrix to persist.`);
  };

  const handleAddFrosting = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFrostingName.trim()) return;
    const newFr: PricingFrosting = {
      id: `frosting-${Date.now()}`,
      name: newFrostingName.trim(),
      surchargePrice: Math.max(0, Number(newFrostingPrice) || 0),
      hex: resolveFrostingHex({ hex: newFrostingHex, name: newFrostingName }),
      active: true,
    };
    markDirty();
    setFrostings((prev) => [...prev, newFr]);
    setNewFrostingName("");
    setNewFrostingPrice(5000);
    setBannerMsg(`Added frosting finish "${newFr.name}" (${newFr.hex}). Click Save & Sync Pricing Matrix to persist.`);
  };

  // Dynamic Live Simulation based on active items
  const activeSizesList = sizes.filter((s) => s.active);
  const activeTiersList = tiers.filter((t) => t.active);
  const activeSpongesList = sponges.filter((sp) => sp.active);
  const activeFrostingsList = frostings.filter((fr) => fr.active);

  const simulatedBreakdown = (() => {
    const matchedSize = activeSizesList.find((s) => s.diameterCm === simSizeCm) || activeSizesList[0] || sizes[0];
    const sizeBase = matchedSize ? Number(matchedSize.basePrice) : 0;

    const matchedTier = activeTiersList.find((t) => t.tiers === simTiers) || activeTiersList[0] || tiers[0];
    const tierFee = matchedTier ? Number(matchedTier.surchargePrice) : 0;

    const matchedSponge = activeSpongesList.find((s) => s.name === simSpongeName) || activeSpongesList[0] || sponges[0];
    const spongeFee = matchedSponge ? Number(matchedSponge.surchargePrice) : 0;

    const matchedFrosting = activeFrostingsList.find((f) => f.name === simFrostingName) || activeFrostingsList[0] || frostings[0];
    const frostingFee = matchedFrosting ? Number(matchedFrosting.surchargePrice) : 0;

    const total = sizeBase + tierFee + spongeFee + frostingFee;

    return { sizeBase, tierFee, spongeFee, frostingFee, total };
  })();

  return (
    <div className="w-full flex flex-col gap-4 font-sans">
      {/* Clean Header Bar with Direct Action Triggers */}
      <section className="bg-white rounded-xl p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h2 className="font-headline text-lg font-bold text-[#280006]">
            4-Part Cake Pricing Matrix
          </h2>
          {hasUnsavedChanges && (
            <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold">
              Unsaved edits — click Save &amp; Sync
            </span>
          )}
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

      {/* Status Alerts */}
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

      {errorMsg && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-900 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px] text-red-700">error</span>
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-red-700 hover:text-red-950 font-bold cursor-pointer"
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
              { id: "sizes", label: `1. Sizes (${sizes.length})`, icon: "straighten" },
              { id: "tiers", label: `2. Tiers (${tiers.length})`, icon: "layers" },
              { id: "sponges", label: `3. Sponge Flavors (${sponges.length})`, icon: "cake" },
              { id: "frostings", label: `4. Frostings (${frostings.length})`, icon: "palette" },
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

        {/* Tab 1: Sizes */}
        {activeTab === "sizes" && (
          <div className="space-y-4">
            <div className="w-full overflow-x-auto rounded-lg border border-[#7A3E2D]/15">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-[#F3EDE9] text-[#7A3E2D] text-[10px] font-bold uppercase tracking-wider h-10 border-b border-[#7A3E2D]/20">
                    <th className="py-2.5 px-3.5">Size Label</th>
                    <th className="py-2.5 px-3.5">Diameter (cm)</th>
                    <th className="py-2.5 px-3.5">Base Mold Price (VND)</th>
                    <th className="py-2.5 px-3.5 text-center">Status</th>
                    <th className="py-2.5 px-3.5 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#7A3E2D]/10">
                  {sizes.map((sz) => (
                    <tr key={sz.id} className="hover:bg-[#FFF8F4]">
                      <td className="py-2.5 px-3.5">
                        <input
                          type="text"
                          value={sz.label}
                          onChange={(e) => handleSizeFieldChange(sz.id, "label", e.target.value)}
                          className="w-48 px-2.5 py-1.5 rounded-lg border border-[#7A3E2D]/25 font-bold text-xs text-[#280006] bg-white focus:outline-none focus:border-[#4C0816]"
                        />
                      </td>
                      <td className="py-2.5 px-3.5">
                        <div className="inline-flex items-center gap-1.5">
                          <input
                            type="number"
                            min="8"
                            max="60"
                            value={sz.diameterCm}
                            onChange={(e) =>
                              handleSizeFieldChange(sz.id, "diameterCm", Number(e.target.value))
                            }
                            className="w-20 px-2.5 py-1.5 rounded-lg border border-[#7A3E2D]/25 font-mono font-bold text-xs text-[#280006] bg-white focus:outline-none focus:border-[#4C0816]"
                          />
                          <span className="font-mono text-xs text-[#71594D]">cm</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3.5">
                        <input
                          type="number"
                          step="10000"
                          min="0"
                          value={sz.basePrice}
                          onChange={(e) =>
                            handleSizeFieldChange(sz.id, "basePrice", Number(e.target.value))
                          }
                          className="w-36 px-3 py-1.5 rounded-lg border border-[#7A3E2D]/30 font-mono font-bold text-sm text-[#4C0816] bg-white focus:outline-none focus:border-[#4C0816]"
                        />
                      </td>
                      <td className="py-2.5 px-3.5 text-center">
                        <button
                          type="button"
                          onClick={() => handleSizeToggle(sz.id)}
                          className={`px-3 py-1 rounded-full text-[10px] font-bold cursor-pointer ${
                            sz.active
                              ? "bg-[#D8F3DC] text-[#2D6A4F]"
                              : "bg-stone-200 text-stone-600"
                          }`}
                        >
                          {sz.active ? "ACTIVE" : "INACTIVE"}
                        </button>
                      </td>
                      <td className="py-2.5 px-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteSize(sz.id)}
                          className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-bold cursor-pointer"
                          title="Delete Size"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <form
              onSubmit={handleAddSize}
              className="p-3.5 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 flex flex-wrap items-end gap-3"
            >
              <div className="flex-1 min-w-[180px]">
                <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                  New Size Label
                </label>
                <input
                  type="text"
                  value={newSizeLabel}
                  onChange={(e) => setNewSizeLabel(e.target.value)}
                  placeholder="e.g. 28cm Grand Celebration"
                  className="w-full px-3 py-1.5 text-xs bg-white border border-[#7A3E2D]/30 rounded-lg"
                  required
                />
              </div>
              <div className="w-32">
                <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                  Diameter (cm)
                </label>
                <input
                  type="number"
                  min="8"
                  max="60"
                  value={newSizeCm}
                  onChange={(e) => setNewSizeCm(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-[#7A3E2D]/30 rounded-lg"
                  required
                />
              </div>
              <div className="w-40">
                <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                  Base Price (VND)
                </label>
                <input
                  type="number"
                  step="10000"
                  min="0"
                  value={newSizePrice}
                  onChange={(e) => setNewSizePrice(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-[#7A3E2D]/30 rounded-lg"
                />
              </div>
              <button
                type="submit"
                className="py-2 px-4 rounded-lg bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] text-xs font-bold cursor-pointer"
              >
                + Add Size
              </button>
            </form>
          </div>
        )}

        {/* Tab 2: Tiers */}
        {activeTab === "tiers" && (
          <div className="space-y-4">
            <div className="w-full overflow-x-auto rounded-lg border border-[#7A3E2D]/15">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-[#F3EDE9] text-[#7A3E2D] text-[10px] font-bold uppercase tracking-wider h-10 border-b border-[#7A3E2D]/20">
                    <th className="py-2.5 px-3.5">Tier Label</th>
                    <th className="py-2.5 px-3.5">Tier Count</th>
                    <th className="py-2.5 px-3.5">Stacking Surcharge (VND)</th>
                    <th className="py-2.5 px-3.5 text-center">Status</th>
                    <th className="py-2.5 px-3.5 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#7A3E2D]/10">
                  {tiers.map((tr) => (
                    <tr key={tr.id} className="hover:bg-[#FFF8F4]">
                      <td className="py-2.5 px-3.5">
                        <input
                          type="text"
                          value={tr.label}
                          onChange={(e) => handleTierFieldChange(tr.id, "label", e.target.value)}
                          className="w-48 px-2.5 py-1.5 rounded-lg border border-[#7A3E2D]/25 font-bold text-xs text-[#280006] bg-white focus:outline-none focus:border-[#4C0816]"
                        />
                      </td>
                      <td className="py-2.5 px-3.5">
                        <div className="inline-flex items-center gap-1.5">
                          <input
                            type="number"
                            min="1"
                            max="5"
                            value={tr.tiers}
                            onChange={(e) =>
                              handleTierFieldChange(tr.id, "tiers", Number(e.target.value))
                            }
                            className="w-20 px-2.5 py-1.5 rounded-lg border border-[#7A3E2D]/25 font-mono font-bold text-xs text-[#280006] bg-white focus:outline-none focus:border-[#4C0816]"
                          />
                          <span className="font-mono text-xs text-[#71594D]">Tier(s)</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3.5">
                        <input
                          type="number"
                          step="10000"
                          min="0"
                          value={tr.surchargePrice}
                          onChange={(e) =>
                            handleTierFieldChange(tr.id, "surchargePrice", Number(e.target.value))
                          }
                          className="w-36 px-3 py-1.5 rounded-lg border border-[#7A3E2D]/30 font-mono font-bold text-sm text-[#4C0816] bg-white focus:outline-none focus:border-[#4C0816]"
                        />
                      </td>
                      <td className="py-2.5 px-3.5 text-center">
                        <button
                          type="button"
                          onClick={() => handleTierToggle(tr.id)}
                          className={`px-3 py-1 rounded-full text-[10px] font-bold cursor-pointer ${
                            tr.active
                              ? "bg-[#D8F3DC] text-[#2D6A4F]"
                              : "bg-stone-200 text-stone-600"
                          }`}
                        >
                          {tr.active ? "ACTIVE" : "INACTIVE"}
                        </button>
                      </td>
                      <td className="py-2.5 px-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteTier(tr.id)}
                          className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-bold cursor-pointer"
                          title="Delete Tier"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <form
              onSubmit={handleAddTier}
              className="p-3.5 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 flex flex-wrap items-end gap-3"
            >
              <div className="flex-1 min-w-[180px]">
                <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                  New Tier Label
                </label>
                <input
                  type="text"
                  value={newTierLabel}
                  onChange={(e) => setNewTierLabel(e.target.value)}
                  placeholder="e.g. 3 Tiers Royal"
                  className="w-full px-3 py-1.5 text-xs bg-white border border-[#7A3E2D]/30 rounded-lg"
                  required
                />
              </div>
              <div className="w-32">
                <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                  Tier Count
                </label>
                <input
                  type="number"
                  min="1"
                  max="5"
                  value={newTierCount}
                  onChange={(e) => setNewTierCount(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-[#7A3E2D]/30 rounded-lg"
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
                  min="0"
                  value={newTierPrice}
                  onChange={(e) => setNewTierPrice(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-[#7A3E2D]/30 rounded-lg"
                />
              </div>
              <button
                type="submit"
                className="py-2 px-4 rounded-lg bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] text-xs font-bold cursor-pointer"
              >
                + Add Tier
              </button>
            </form>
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
                    <th className="py-2.5 px-3.5 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#7A3E2D]/10">
                  {sponges.map((sp) => (
                    <tr key={sp.id} className="hover:bg-[#FFF8F4]">
                      <td className="py-2.5 px-3.5">
                        <input
                          type="text"
                          value={sp.name}
                          onChange={(e) => handleSpongeFieldChange(sp.id, "name", e.target.value)}
                          className="w-full max-w-xs px-2.5 py-1.5 rounded-lg border border-[#7A3E2D]/25 font-bold text-xs text-[#280006] bg-white focus:outline-none focus:border-[#4C0816]"
                        />
                      </td>
                      <td className="py-2.5 px-3.5">
                        <input
                          type="number"
                          step="5000"
                          min="0"
                          value={sp.surchargePrice}
                          onChange={(e) =>
                            handleSpongeFieldChange(sp.id, "surchargePrice", Number(e.target.value))
                          }
                          className="w-36 px-3 py-1.5 rounded-lg border border-[#7A3E2D]/30 font-mono font-bold text-sm text-[#4C0816] bg-white focus:outline-none focus:border-[#4C0816]"
                        />
                      </td>
                      <td className="py-2.5 px-3.5 text-center">
                        <button
                          type="button"
                          onClick={() => handleSpongeToggle(sp.id)}
                          className={`px-3 py-1 rounded-full text-[10px] font-bold cursor-pointer ${
                            sp.active
                              ? "bg-[#D8F3DC] text-[#2D6A4F]"
                              : "bg-stone-200 text-stone-600"
                          }`}
                        >
                          {sp.active ? "ACTIVE" : "INACTIVE"}
                        </button>
                      </td>
                      <td className="py-2.5 px-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteSponge(sp.id)}
                          className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-bold cursor-pointer"
                          title="Delete Sponge Flavor"
                        >
                          Delete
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
                  min="0"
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
                    <th className="py-2.5 px-3.5">Color Swatch</th>
                    <th className="py-2.5 px-3.5">Artisanal Surcharge (VND)</th>
                    <th className="py-2.5 px-3.5 text-center">Status</th>
                    <th className="py-2.5 px-3.5 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#7A3E2D]/10">
                  {frostings.map((fr) => {
                    const hexVal = resolveFrostingHex(fr);
                    return (
                      <tr key={fr.id} className="hover:bg-[#FFF8F4]">
                        <td className="py-2.5 px-3.5">
                          <input
                            type="text"
                            value={fr.name}
                            onChange={(e) => handleFrostingFieldChange(fr.id, "name", e.target.value)}
                            className="w-full max-w-xs px-2.5 py-1.5 rounded-lg border border-[#7A3E2D]/25 font-bold text-xs text-[#280006] bg-white focus:outline-none focus:border-[#4C0816]"
                          />
                        </td>
                        <td className="py-2.5 px-3.5">
                          <div className="inline-flex items-center gap-2">
                            <span
                              className="w-7 h-7 rounded-lg border border-[#7A3E2D]/30 shadow-2xs shrink-0"
                              style={{ backgroundColor: hexVal }}
                              title={`Preview ${hexVal}`}
                            />
                            <input
                              type="color"
                              value={hexVal}
                              onChange={(e) =>
                                handleFrostingFieldChange(fr.id, "hex", e.target.value.toUpperCase())
                              }
                              className="w-9 h-7 p-0.5 rounded border border-[#7A3E2D]/30 bg-white cursor-pointer"
                              title="Pick Frosting Color"
                            />
                            <span className="font-mono text-[11px] font-bold text-[#71594D]">
                              {hexVal}
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3.5">
                          <input
                            type="number"
                            step="5000"
                            min="0"
                            value={fr.surchargePrice}
                            onChange={(e) =>
                              handleFrostingFieldChange(fr.id, "surchargePrice", Number(e.target.value))
                            }
                            className="w-36 px-3 py-1.5 rounded-lg border border-[#7A3E2D]/30 font-mono font-bold text-sm text-[#4C0816] bg-white focus:outline-none focus:border-[#4C0816]"
                          />
                        </td>
                        <td className="py-2.5 px-3.5 text-center">
                          <button
                            type="button"
                            onClick={() => handleFrostingToggle(fr.id)}
                            className={`px-3 py-1 rounded-full text-[10px] font-bold cursor-pointer ${
                              fr.active
                                ? "bg-[#D8F3DC] text-[#2D6A4F]"
                                : "bg-stone-200 text-stone-600"
                            }`}
                          >
                            {fr.active ? "ACTIVE" : "INACTIVE"}
                          </button>
                        </td>
                        <td className="py-2.5 px-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteFrosting(fr.id)}
                            className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-bold cursor-pointer"
                            title="Delete Frosting"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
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
                  placeholder="e.g. Golden Mango Cream"
                  className="w-full px-3 py-1.5 text-xs bg-white border border-[#7A3E2D]/30 rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                  Color Swatch
                </label>
                <div className="inline-flex items-center gap-2 bg-white px-2.5 py-1 rounded-lg border border-[#7A3E2D]/30">
                  <span
                    className="w-5 h-5 rounded border border-[#7A3E2D]/30 shrink-0"
                    style={{ backgroundColor: newFrostingHex }}
                  />
                  <input
                    type="color"
                    value={newFrostingHex}
                    onChange={(e) => setNewFrostingHex(e.target.value.toUpperCase())}
                    className="w-8 h-6 p-0 border-0 bg-transparent cursor-pointer"
                  />
                  <span className="font-mono text-[11px] font-bold text-[#4C0816]">
                    {newFrostingHex}
                  </span>
                </div>
              </div>
              <div className="w-40">
                <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                  Surcharge (VND)
                </label>
                <input
                  type="number"
                  step="5000"
                  min="0"
                  value={newFrostingPrice}
                  onChange={(e) => setNewFrostingPrice(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-[#7A3E2D]/30 rounded-lg"
                />
              </div>
              <button
                type="submit"
                className="py-2 px-4 rounded-lg bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] text-xs font-bold cursor-pointer"
              >
                + Add Frosting
              </button>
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
                  1. Cake Size
                </label>
                <select
                  value={simSizeCm}
                  onChange={(e) => setSimSizeCm(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/30 font-bold text-[#280006]"
                >
                  {(activeSizesList.length > 0 ? activeSizesList : sizes).map((s) => (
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
                  {(activeTiersList.length > 0 ? activeTiersList : tiers).map((t) => (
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
                  {(activeSpongesList.length > 0 ? activeSpongesList : sponges).map((sp) => (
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
                  {(activeFrostingsList.length > 0 ? activeFrostingsList : frostings).map((fr) => (
                    <option key={fr.id} value={fr.name}>
                      {fr.name} ({resolveFrostingHex(fr)}) (+{Number(fr.surchargePrice).toLocaleString("vi-VN")} VND)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#280006] text-[#FFF8F4] space-y-2 text-xs shadow-md">
              <div className="flex justify-between text-[#EDCDBE]">
                <span>Base Size ({simSizeCm}cm):</span>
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
