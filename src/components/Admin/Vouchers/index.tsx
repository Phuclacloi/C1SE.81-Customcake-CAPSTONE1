"use client";

import React, { useState, useRef } from "react";

export interface VoucherItem {
  id: string;
  code: string;
  discountRate: number; // percentage (e.g. 10, 15, 20)
  expiryDate: string; // YYYY-MM-DD
  maxRedemptions: number | "unlimited";
  usedRedemptions: number;
  status: "ACTIVE" | "EXPIRED" | "INACTIVE";
  description?: string;
}

export default function AdminVouchersView() {
  // 1. Initial vouchers registry matching the Atelier promotions
  const [vouchers, setVouchers] = useState<VoucherItem[]>([
    {
      id: "VCH-01",
      code: "SWEETCAKE10",
      discountRate: 10,
      expiryDate: "2026-12-31",
      maxRedemptions: 200,
      usedRedemptions: 42,
      status: "ACTIVE",
      description: "Standard 10% holiday incentive for celebration cakes",
    },
    {
      id: "VCH-02",
      code: "BIRTHDAY15",
      discountRate: 15,
      expiryDate: "2026-10-15",
      maxRedemptions: 100,
      usedRedemptions: 18,
      status: "ACTIVE",
      description: "Exclusive 15% birthday celebration patron discount",
    },
    {
      id: "VCH-03",
      code: "VIPCELEBRATE",
      discountRate: 20,
      expiryDate: "2026-11-30",
      maxRedemptions: 300,
      usedRedemptions: 64,
      status: "ACTIVE",
      description: "Premium 20% privilege code for luxury multi-tier cakes",
    },
    {
      id: "VCH-04",
      code: "ATELIEROPEN",
      discountRate: 10,
      expiryDate: "2026-09-15",
      maxRedemptions: 50,
      usedRedemptions: 18,
      status: "EXPIRED",
      description: "Grand opening discount campaign for Da Nang Atelier",
    },
  ]);

  // 2. Search & filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "EXPIRED" | "INACTIVE">("ALL");

  // 3. Form / Editing states
  const [editingVoucherId, setEditingVoucherId] = useState<string | null>(null);
  const [formCode, setFormCode] = useState("");
  const [formDiscountRate, setFormDiscountRate] = useState<number>(15);
  const [formExpiryDate, setFormExpiryDate] = useState("2026-12-31");
  const [formMaxRedemptions, setFormMaxRedemptions] = useState<string>("unlimited");
  const [isFormHighlighted, setIsFormHighlighted] = useState(false);

  // 4. Toast notification state
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const formSectionRef = useRef<HTMLElement | null>(null);

  const showToast = (msg: string) => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToastMessage(msg);
    toastTimeoutRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  // 5. Scroll to form with smooth effect and highlight
  const scrollToForm = () => {
    if (formSectionRef.current) {
      formSectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      setIsFormHighlighted(true);
      setTimeout(() => setIsFormHighlighted(false), 2000);
    }
  };

  // 6. Copy code to clipboard
  const handleCopyCode = (code: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(code);
      showToast(`✓ Copied promo code "${code}" to clipboard!`);
    } else {
      showToast(`Promo code: ${code}`);
    }
  };

  // 7. Toggle Activate / Deactivate
  const handleToggleStatus = (id: string) => {
    setVouchers((prev) =>
      prev.map((v) => {
        if (v.id === id) {
          const newStatus = v.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
          showToast(
            newStatus === "ACTIVE"
              ? `✓ Voucher ${v.code} is now ACTIVE.`
              : `⚠ Voucher ${v.code} has been DEACTIVATED.`
          );
          return { ...v, status: newStatus };
        }
        return v;
      })
    );
  };

  // 8. Delete voucher
  const handleDeleteVoucher = (id: string, code: string) => {
    if (window.confirm(`Are you sure you want to permanently delete voucher "${code}"?`)) {
      setVouchers((prev) => prev.filter((v) => v.id !== id));
      if (editingVoucherId === id) {
        handleResetForm();
      }
      showToast(`✓ Voucher "${code}" was deleted.`);
    }
  };

  // 9. Load into form for editing
  const handleEditVoucher = (v: VoucherItem) => {
    setEditingVoucherId(v.id);
    setFormCode(v.code);
    setFormDiscountRate(v.discountRate);
    setFormExpiryDate(v.expiryDate);
    setFormMaxRedemptions(v.maxRedemptions.toString());
    scrollToForm();
    showToast(`Editing voucher "${v.code}". Make your adjustments below.`);
  };

  // 10. Reset form to default blank
  const handleResetForm = () => {
    setEditingVoucherId(null);
    setFormCode("");
    setFormDiscountRate(15);
    setFormExpiryDate("2026-12-31");
    setFormMaxRedemptions("unlimited");
  };

  // 11. Handle Publish / Save
  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = formCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");

    if (!cleanCode) {
      alert("Please enter a valid voucher code (letters and numbers).");
      return;
    }

    if (formDiscountRate < 1 || formDiscountRate > 100) {
      alert("Discount percentage must be between 1% and 100%.");
      return;
    }

    if (!formExpiryDate) {
      alert("Please select a valid expiry date.");
      return;
    }

    const parsedMax = formMaxRedemptions === "unlimited" ? "unlimited" : parseInt(formMaxRedemptions, 10);

    if (editingVoucherId) {
      // Update existing
      setVouchers((prev) =>
        prev.map((v) =>
          v.id === editingVoucherId
            ? {
                ...v,
                code: cleanCode,
                discountRate: formDiscountRate,
                expiryDate: formExpiryDate,
                maxRedemptions: parsedMax,
              }
            : v
        )
      );
      showToast(`✓ Voucher "${cleanCode}" successfully updated!`);
    } else {
      // Check duplicate code
      if (vouchers.some((v) => v.code === cleanCode)) {
        alert(`A voucher with code "${cleanCode}" already exists. Please choose a different code.`);
        return;
      }

      const newVoucher: VoucherItem = {
        id: `VCH-${Date.now().toString().slice(-4)}`,
        code: cleanCode,
        discountRate: formDiscountRate,
        expiryDate: formExpiryDate,
        maxRedemptions: parsedMax,
        usedRedemptions: 0,
        status: "ACTIVE",
        description: `Custom ${formDiscountRate}% promotional voucher`,
      };

      setVouchers((prev) => [newVoucher, ...prev]);
      showToast(`✓ Voucher "${cleanCode}" published with Cash-in-Cake Escrow Protection active!`);
    }

    handleResetForm();
  };

  // KPI Calculations
  const activeCount = vouchers.filter((v) => v.status === "ACTIVE").length;
  const totalRedemptions = vouchers.reduce((acc, curr) => acc + curr.usedRedemptions, 0);

  // Filtered list
  const filteredVouchers = vouchers.filter((v) => {
    const matchesSearch =
      v.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (v.description && v.description.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;

    if (statusFilter === "ALL") return true;
    if (statusFilter === "ACTIVE") return v.status === "ACTIVE";
    if (statusFilter === "EXPIRED") return v.status === "EXPIRED";
    if (statusFilter === "INACTIVE") return v.status === "INACTIVE";
    return true;
  });

  return (
    <div className="w-full flex flex-col gap-6 text-[#1D1B19] animate-fade-in">
      {/* =========================================================================
          1. TOP ACTION & NAVIGATION HEADER
         ========================================================================= */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-3 border-b border-[#7A3E2D]/20">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#7A3E2D] uppercase">
            <span>ADMIN WORKBENCH</span>
            <span className="text-[#DAC1C1]">/</span>
            <span>ATELIER MARKETING &amp; PROMOTIONS</span>
            <span className="text-[#DAC1C1]">/</span>
            <span className="text-[#4C0816]">VOUCHERS</span>
          </div>

          <h1 className="font-headline text-2xl sm:text-3xl lg:text-[32px] leading-tight text-[#4C0816] font-bold tracking-tight">
            Discounts &amp; Promotion Vouchers
          </h1>

          <p className="text-xs sm:text-sm text-[#71594D] max-w-2xl leading-relaxed">
            Create and monitor percentage discount codes for celebration cakes. Discounts apply exclusively to cake sponges and decorative accessories.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0 self-start md:self-end">
          <button
            onClick={() => {
              handleResetForm();
              scrollToForm();
            }}
            type="button"
            className="h-11 px-6 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs sm:text-sm font-bold shadow-md hover:shadow-lg transition-all duration-200 flex items-center gap-2 cursor-pointer active:scale-95 border border-[#280006]"
          >
            <span className="material-symbols-outlined text-[19px] text-[#FFDEA4]">add_circle</span>
            <span>+ Create New Voucher</span>
          </button>
        </div>
      </header>

      {/* =========================================================================
          2. QUICK PERFORMANCE KPI CARDS GRID (3 Cards)
         ========================================================================= */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-5">
        {/* Card 1: Active Promos */}
        <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-5 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-xs font-bold uppercase tracking-wider text-[#7A3E2D]">Active Promos</span>
              <span className="font-headline text-2xl sm:text-3xl text-[#4C0816] mt-1 font-bold tracking-tight">
                {activeCount} Running
              </span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 flex items-center justify-center text-[#4C0816]">
              <span className="material-symbols-outlined text-[22px]">loyalty</span>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-[#7A3E2D]/15 flex items-center justify-between text-xs font-medium text-[#71594D]">
            <span className="flex items-center gap-1.5 text-[#2D6A4F] font-semibold">
              <span className="w-2 h-2 rounded-full bg-[#2D6A4F]"></span>
              Owner Configurable Discounts
            </span>
            <span className="font-mono text-[11px] text-[#877273] font-semibold">Atelier Active</span>
          </div>
        </div>

        {/* Card 2: Total Cake Redemptions */}
        <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-5 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-xs font-bold uppercase tracking-wider text-[#7A3E2D]">Total Cake Redemptions</span>
              <span className="font-headline text-2xl sm:text-3xl text-[#4C0816] mt-1 font-bold tracking-tight">
                {totalRedemptions} Cakes
              </span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 flex items-center justify-center text-[#4C0816]">
              <span className="material-symbols-outlined text-[22px]">cake</span>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-[#7A3E2D]/15 flex items-center justify-between text-xs font-medium text-[#71594D]">
            <span className="text-[#2D6A4F] flex items-center gap-1">
              <span className="material-symbols-outlined text-[15px]">trending_up</span>
              4.8M VND customer savings generated
            </span>
            <span className="font-mono text-[11px] text-[#877273] font-semibold">YTD 2026</span>
          </div>
        </div>

        {/* Card 3: Cash Gift Separation Compliance */}
        <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-5 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-xs font-bold uppercase tracking-wider text-[#7A3E2D]">
                Cash Gift Separation Compliance
              </span>
              <span className="font-headline text-2xl sm:text-3xl text-[#2D6A4F] mt-1 font-bold tracking-tight">
                100% Protected
              </span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#D8F3DC] border border-[#B7E4C7] flex items-center justify-center text-[#2D6A4F]">
              <span className="material-symbols-outlined text-[22px]">verified_user</span>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-[#7A3E2D]/15 flex items-center justify-between text-[11px] font-medium text-[#71594D] gap-2">
            <span className="text-[#71594D] leading-tight">Zero discounts on cash-in-cake escrow</span>
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-[#D8F3DC] text-[#2D6A4F] whitespace-nowrap shrink-0">
              AUDITED
            </span>
          </div>
        </div>
      </section>

      {/* =========================================================================
          3. ATELIER VOUCHER REGISTRY TABLE
         ========================================================================= */}
      <section className="flex flex-col gap-3">
        {/* Table Header with Filters and Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-2.5">
            <h2 className="font-headline text-xl text-[#4C0816] font-bold">Atelier Voucher Registry</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-[#F3EDE9] text-[#7A3E2D] font-mono text-xs font-bold border border-[#7A3E2D]/20">
              {filteredVouchers.length} Vouchers
            </span>
            <span className="hidden sm:inline-block text-xs text-[#71594D] italic">
              • Strict percentage discounts (% Off Cake Only)
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Search Input */}
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search promo code..."
                className="pl-8 pr-3 py-1.5 text-xs bg-white border border-[#7A3E2D]/30 rounded-xl text-[#1D1B19] placeholder:text-gray-400 focus:outline-none focus:border-[#4C0816] w-36 sm:w-48"
              />
              <span className="material-symbols-outlined text-[16px] text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2">
                search
              </span>
            </div>

            {/* Filter Tabs */}
            <div className="inline-flex rounded-xl bg-[#F3EDE9] p-0.5 border border-[#7A3E2D]/20 text-xs font-bold">
              <button
                type="button"
                onClick={() => setStatusFilter("ALL")}
                className={`px-3 py-1 rounded-lg transition-all ${
                  statusFilter === "ALL" ? "bg-white text-[#4C0816] shadow-2xs" : "text-[#71594D] hover:text-[#4C0816]"
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("ACTIVE")}
                className={`px-3 py-1 rounded-lg transition-all ${
                  statusFilter === "ACTIVE"
                    ? "bg-white text-[#2D6A4F] shadow-2xs"
                    : "text-[#71594D] hover:text-[#2D6A4F]"
                }`}
              >
                Active
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("EXPIRED")}
                className={`px-3 py-1 rounded-lg transition-all ${
                  statusFilter === "EXPIRED"
                    ? "bg-white text-[#877273] shadow-2xs"
                    : "text-[#71594D] hover:text-[#877273]"
                }`}
              >
                Expired
              </button>
            </div>
          </div>
        </div>

        {/* Table Wrapper with Rigid 1.5px Terracotta Border */}
        <div className="w-full overflow-x-auto min-w-0 rounded-2xl border-[1.5px] border-[#7A3E2D] bg-white shadow-xs">
          <table className="w-full min-w-[900px] table-fixed border-collapse text-left">
            <colgroup>
              <col style={{ width: "19%" }} />
              <col style={{ width: "15%" }} />
              <col style={{ width: "20%" }} />
              <col style={{ width: "18%" }} />
              <col style={{ width: "11%" }} />
              <col style={{ width: "17%" }} />
            </colgroup>
            <thead>
              <tr className="bg-[#F3EDE9] text-[#7A3E2D] font-bold text-xs uppercase tracking-wider h-12 border-b border-[#7A3E2D]/40">
                <th className="px-4 py-3.5 align-middle whitespace-nowrap" scope="col">
                  PROMO CODE
                </th>
                <th className="px-4 py-3.5 align-middle whitespace-nowrap" scope="col">
                  DISCOUNT RATE
                </th>
                <th className="px-4 py-3.5 align-middle whitespace-nowrap" scope="col">
                  VALIDITY PERIOD
                </th>
                <th className="px-4 py-3.5 align-middle whitespace-nowrap" scope="col">
                  MAX REDEMPTIONS
                </th>
                <th className="px-4 py-3.5 align-middle whitespace-nowrap" scope="col">
                  STATUS
                </th>
                <th className="px-4 py-3.5 align-middle text-right whitespace-nowrap" scope="col">
                  ACTIONS
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#7A3E2D]/20 text-xs">
              {filteredVouchers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#71594D] italic">
                    No promotional vouchers match your search criteria.
                  </td>
                </tr>
              ) : (
                filteredVouchers.map((v) => {
                  const isExpired = v.status === "EXPIRED";
                  const isInactive = v.status === "INACTIVE";
                  const percentUsed =
                    v.maxRedemptions === "unlimited"
                      ? 0
                      : Math.min(100, Math.round((v.usedRedemptions / v.maxRedemptions) * 100));

                  return (
                    <tr
                      key={v.id}
                      className={`hover:bg-[#FFF8F4]/80 transition-colors ${
                        isExpired || isInactive ? "bg-[#FAF7F5]/50 opacity-85" : ""
                      }`}
                    >
                      {/* Column 1: Promo Code */}
                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleCopyCode(v.code)}
                          title="Click to copy code"
                          className="font-mono font-bold whitespace-nowrap text-[#4C0816] bg-[#FFF8F4] hover:bg-[#F3EDE9] border border-[#7A3E2D]/30 px-2.5 py-1 rounded inline-flex items-center gap-1.5 shadow-2xs tracking-wider cursor-pointer group transition-all"
                        >
                          <span>{v.code}</span>
                          <span className="material-symbols-outlined text-[14px] text-[#7A3E2D]/60 group-hover:text-[#4C0816] transition-colors">
                            content_copy
                          </span>
                        </button>
                      </td>

                      {/* Column 2: Discount Rate */}
                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <span
                          className={`font-bold whitespace-nowrap text-sm ${
                            isExpired ? "text-[#877273]" : "text-[#B45309]"
                          }`}
                        >
                          {v.discountRate}% OFF Cake
                        </span>
                      </td>

                      {/* Column 3: Validity Period */}
                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-xs text-[#544243]">
                          <span
                            className={`material-symbols-outlined text-[16px] ${
                              isExpired ? "text-[#877273]" : "text-[#7A3E2D]"
                            }`}
                          >
                            {isExpired ? "history" : "event"}
                          </span>
                          <span>
                            {isExpired
                              ? `Expired ${new Date(v.expiryDate).toLocaleDateString("en-US", {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                })}`
                              : `Until ${new Date(v.expiryDate).toLocaleDateString("en-US", {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                })}`}
                          </span>
                        </div>
                      </td>

                      {/* Column 4: Max Redemptions Progress */}
                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <div className="w-full flex flex-col gap-1.5 min-w-[130px]">
                          <div className="flex items-center justify-between text-xs leading-none">
                            <span className="font-mono font-bold text-[#1D1B19]">
                              {v.maxRedemptions === "unlimited"
                                ? `${v.usedRedemptions} / ∞`
                                : `${v.usedRedemptions} / ${v.maxRedemptions}`}
                            </span>
                            <span
                              className={`font-mono font-bold ${
                                isExpired ? "text-[#877273]" : "text-[#4C0816]"
                              }`}
                            >
                              {v.maxRedemptions === "unlimited" ? "Unlimited" : `${percentUsed}%`}
                            </span>
                          </div>
                          {v.maxRedemptions !== "unlimited" && (
                            <div className="w-full h-1.5 rounded-full bg-[#EDCDBE]/50 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                  isExpired ? "bg-[#877273]" : "bg-[#4C0816]"
                                }`}
                                style={{ width: `${percentUsed}%` }}
                              />
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Column 5: Status */}
                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        {v.status === "ACTIVE" && (
                          <span className="inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-1 rounded-full text-xs font-bold text-[#2D6A4F] bg-[#D8F3DC] border border-[#B7E4C7]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#2D6A4F]"></span>
                            Active
                          </span>
                        )}
                        {v.status === "EXPIRED" && (
                          <span className="inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-1 rounded-full text-xs font-bold text-[#877273] bg-[#E8E1DD] border border-[#DAC1C1]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#877273]"></span>
                            Expired
                          </span>
                        )}
                        {v.status === "INACTIVE" && (
                          <span className="inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-1 rounded-full text-xs font-bold text-[#B45309] bg-[#FEF3C7] border border-[#FDE68A]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#B45309]"></span>
                            Paused
                          </span>
                        )}
                      </td>

                      {/* Column 6: Actions */}
                      <td className="px-4 py-3.5 align-middle text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2 text-xs font-bold">
                          <button
                            type="button"
                            onClick={() => handleEditVoucher(v)}
                            className="text-[#4C0816] hover:underline cursor-pointer"
                          >
                            [Edit]
                          </button>
                          <span className="text-gray-300 font-normal">•</span>

                          {v.status === "ACTIVE" ? (
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(v.id)}
                              className="text-red-700 hover:underline cursor-pointer"
                            >
                              [Deactivate]
                            </button>
                          ) : v.status === "INACTIVE" ? (
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(v.id)}
                              className="text-emerald-700 hover:underline cursor-pointer"
                            >
                              [Activate]
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleEditVoucher(v)}
                              className="text-gray-500 hover:underline cursor-pointer"
                            >
                              [Extend]
                            </button>
                          )}

                          <span className="text-gray-300 font-normal">•</span>
                          <button
                            type="button"
                            onClick={() => handleDeleteVoucher(v.id, v.code)}
                            className="text-gray-400 hover:text-red-600 cursor-pointer"
                            title="Delete voucher"
                          >
                            <span className="material-symbols-outlined text-[15px] align-middle">delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* =========================================================================
          4. "CREATE NEW VOUCHER" INTERACTIVE FORM CARD
         ========================================================================= */}
      <section
        ref={formSectionRef}
        id="voucher-generator-section"
        className={`bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-6 lg:p-7 shadow-xs mt-2 flex flex-col gap-6 relative transition-all duration-500 ${
          isFormHighlighted ? "ring-4 ring-[#C9A45C] shadow-xl" : ""
        }`}
      >
        {/* Form Header */}
        <div className="flex items-start justify-between border-b border-[#7A3E2D]/20 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFF8F4] border border-[#C9A45C] flex items-center justify-center text-[#B45309]">
              <span className="material-symbols-outlined text-[24px]">
                {editingVoucherId ? "edit_calendar" : "auto_awesome"}
              </span>
            </div>
            <div>
              <h2 className="font-headline text-xl sm:text-2xl text-[#4C0816] font-bold tracking-tight">
                {editingVoucherId ? `Edit Promotion Voucher (${formCode})` : "Create New Cake Promotion Voucher"}
              </h2>
              <p className="text-xs sm:text-sm text-[#71594D]">
                Design single-purpose percentage reductions exclusively for cake orders.
              </p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEF3C7] border border-[#FDE68A] text-[#B45309] text-xs font-bold whitespace-nowrap">
            <span className="material-symbols-outlined text-[16px]">shield_lock</span>
            <span>Zero Escrow Dilution</span>
          </div>
        </div>

        {/* Generator Form Content */}
        <form onSubmit={handleSubmitForm} className="flex flex-col gap-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Field 1: Voucher Code */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label htmlFor="voucher-code" className="text-xs sm:text-sm font-bold text-[#4C0816]">
                  Voucher Code <span className="text-red-600">*</span>
                </label>
                <span className="text-xs text-[#71594D] font-mono">Auto-capitalized</span>
              </div>
              <div className="relative">
                <input
                  id="voucher-code"
                  type="text"
                  required
                  maxLength={16}
                  value={formCode}
                  onChange={(e) => setFormCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
                  placeholder="e.g. CELEBRATE15"
                  className="w-full h-12 px-4 bg-[#FFF8F4] border-[1.5px] border-[#7A3E2D] rounded-xl font-mono font-bold text-[#1D1B19] tracking-wider placeholder:text-gray-400 placeholder:font-normal focus:outline-none focus:border-[#4C0816] focus:ring-2 focus:ring-[#C9A45C] transition-all text-sm uppercase"
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 flex items-center pointer-events-none">
                  <span className="material-symbols-outlined text-[20px]">confirmation_number</span>
                </div>
              </div>
              <p className="text-[11px] text-[#71594D]">
                Letters and numbers only. Case automatically converts to standard uppercase.
              </p>
            </div>

            {/* Field 2: Discount Percentage (% Off Cake Only) */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label className="text-xs sm:text-sm font-bold text-[#4C0816]">
                  Discount Percentage (% Off Cake Only) <span className="text-red-600">*</span>{" "}
                  <span className="text-xs font-normal text-[#71594D]">(Owner Custom Rate)</span>
                </label>
                <span className="text-xs font-bold text-[#2D6A4F]">Owner Custom Freedom</span>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {/* Custom Number Input */}
                <div className="relative flex items-center w-24">
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={formDiscountRate}
                    onChange={(e) => setFormDiscountRate(Math.max(1, Math.min(100, parseInt(e.target.value) || 1)))}
                    className="w-full h-12 px-3 pr-7 bg-[#FFF8F4] border-[1.5px] border-[#7A3E2D] rounded-xl font-bold text-center text-[#4C0816] text-sm focus:outline-none focus:border-[#4C0816] focus:ring-2 focus:ring-[#C9A45C]"
                  />
                  <span className="absolute right-2.5 font-bold text-[#7A3E2D] text-xs pointer-events-none">%</span>
                </div>

                {/* Preset Chips */}
                <div className="flex items-center gap-1.5 flex-1 flex-wrap">
                  {[5, 10, 15, 20, 25].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setFormDiscountRate(preset)}
                      className={`h-12 px-3.5 rounded-xl border transition-all text-xs font-bold cursor-pointer ${
                        formDiscountRate === preset
                          ? "border-[2px] border-[#4C0816] bg-[#EDCDBE] text-[#4C0816] shadow-2xs"
                          : "border-[#7A3E2D]/40 bg-[#FFF8F4] hover:bg-[#F3EDE9] text-[#4C0816]"
                      }`}
                    >
                      {preset}%
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      const customVal = prompt("Enter custom discount percentage (1-100%):", formDiscountRate.toString());
                      if (customVal) {
                        const parsed = parseInt(customVal, 10);
                        if (!isNaN(parsed) && parsed >= 1 && parsed <= 100) {
                          setFormDiscountRate(parsed);
                        }
                      }
                    }}
                    className="h-12 px-3 rounded-xl border border-[#7A3E2D]/30 bg-[#FFF8F4] hover:bg-[#F3EDE9] text-xs text-[#7A3E2D] font-bold transition-all cursor-pointer"
                  >
                    Custom
                  </button>
                </div>
              </div>

              <p className="text-[11px] text-[#71594D]">
                Configure any percentage reduction for cake sponges &amp; toppings. Cash-in-cake escrow is excluded.
              </p>
            </div>

            {/* Field 3: Expiry Date */}
            <div className="flex flex-col gap-2">
              <label htmlFor="expiry-date" className="text-xs sm:text-sm font-bold text-[#4C0816]">
                Expiry Date <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <input
                  id="expiry-date"
                  type="date"
                  required
                  value={formExpiryDate}
                  onChange={(e) => setFormExpiryDate(e.target.value)}
                  className="w-full h-12 px-4 bg-[#FFF8F4] border-[1.5px] border-[#7A3E2D] rounded-xl text-xs sm:text-sm text-[#1D1B19] font-medium focus:outline-none focus:border-[#4C0816] focus:ring-2 focus:ring-[#C9A45C] transition-all cursor-pointer"
                />
              </div>
              <p className="text-[11px] text-[#71594D]">
                Campaign will automatically shift to Expired status at 23:59:59 ICT on this date.
              </p>
            </div>

            {/* Field 4: Max Redemptions */}
            <div className="flex flex-col gap-2">
              <label htmlFor="usage-ceiling" className="text-xs sm:text-sm font-bold text-[#4C0816]">
                Max Redemptions <span className="text-red-600">*</span>{" "}
                <span className="text-xs font-normal text-[#71594D]">(Total Storewide Limit)</span>
              </label>
              <div className="relative">
                <select
                  id="usage-ceiling"
                  value={formMaxRedemptions}
                  onChange={(e) => setFormMaxRedemptions(e.target.value)}
                  className="w-full h-12 px-4 bg-[#FFF8F4] border-[1.5px] border-[#7A3E2D] rounded-xl text-xs sm:text-sm text-[#1D1B19] font-medium focus:outline-none focus:border-[#4C0816] focus:ring-2 focus:ring-[#C9A45C] transition-all appearance-none cursor-pointer"
                >
                  <option value="unlimited">Unlimited Storewide Redemptions</option>
                  <option value="50">Max 50 Redemptions</option>
                  <option value="100">Max 100 Redemptions</option>
                  <option value="200">Max 200 Redemptions</option>
                  <option value="300">Max 300 Redemptions</option>
                  <option value="500">Max 500 Redemptions</option>
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#7A3E2D]">
                  <span className="material-symbols-outlined text-[20px]">expand_more</span>
                </div>
              </div>
              <p className="text-[11px] text-[#71594D]">
                Prevents promotional budget overextension during peak celebratory holidays.
              </p>
            </div>
          </div>

          {/* Mandatory Financial Rule Note highlighted in card */}
          <div className="rounded-xl border border-[#7A3E2D]/30 bg-[#FFF8F4] p-4 flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#FEF3C7] border border-[#FDE68A] shrink-0 flex items-center justify-center text-[#B45309]">
              <span className="material-symbols-outlined text-[18px]">verified</span>
            </div>
            <div className="flex-1 text-xs text-[#544243] leading-relaxed">
              <strong className="font-bold text-[#4C0816]">Mandatory Financial Rule Note:</strong>{" "}
              Percentage discount applies strictly to cake and accessory bill. Discount is never deducted from
              cash-in-cake gift money (tiền rút ruột).
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={handleResetForm}
              className="w-full sm:w-auto h-11 px-6 rounded-full bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] text-xs sm:text-sm font-bold border-[1.5px] border-[#7A3E2D] transition-colors cursor-pointer text-center"
            >
              Cancel / Reset
            </button>

            <button
              type="submit"
              className="w-full sm:w-auto h-11 px-8 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs sm:text-sm font-bold shadow-md hover:shadow-lg transition-all duration-200 border border-[#280006] active:scale-95 cursor-pointer flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[20px] text-[#FFDEA4]">
                {editingVoucherId ? "save" : "publish"}
              </span>
              <span>{editingVoucherId ? "Save Voucher Changes" : "Publish Voucher"}</span>
            </button>
          </div>
        </form>
      </section>

      {/* =========================================================================
          TOAST NOTIFICATION POPUP
         ========================================================================= */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#280006] text-white px-5 py-3 rounded-2xl shadow-2xl border border-[#C9A45C]/50 flex items-center gap-3 animate-fade-in text-xs sm:text-sm">
          <span className="material-symbols-outlined text-[18px] text-[#FFDEA4]">info</span>
          <span>{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            type="button"
            className="ml-2 text-gray-300 hover:text-white"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
