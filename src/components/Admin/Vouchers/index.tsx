"use client";

import React, { useState, useEffect, useCallback } from "react";

const API_BASE = "http://localhost:8000/api/v1";

export interface VoucherRecord {
  id: string;
  code: string;
  description: string;
  discountType: "PERCENT" | "FIXED";
  discountValue: number;
  minOrderValue: number;
  maxDiscountAmount: number;
  usageLimit: number;
  usedCount: number;
  validFrom: string;
  validUntil: string;
  status: "ACTIVE" | "PAUSED" | "EXPIRED";
}

export default function AdminVouchersView() {
  const [vouchers, setVouchers] = useState<VoucherRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "PAUSED" | "EXPIRED">("ALL");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [formCode, setFormCode] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formType, setFormType] = useState<"PERCENT" | "FIXED">("PERCENT");
  const [formValue, setFormValue] = useState<number>(15);
  const [formMinOrder, setFormMinOrder] = useState<number>(100000);
  const [formMaxDiscount, setFormMaxDiscount] = useState<number>(200000);
  const [formUsageLimit, setFormUsageLimit] = useState<number>(100);
  const [formValidUntil, setFormValidUntil] = useState<string>("2026-12-31");

  const [isSaving, setIsSaving] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [testCode, setTestCode] = useState("");
  const [testSubtotal, setTestSubtotal] = useState<number>(300000);
  const [testResult, setTestResult] = useState<{
    valid: boolean;
    message: string;
    discountAmount?: number;
    finalSubtotal?: number;
  } | null>(null);

  const fetchVouchers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/admin/vouchers`, { cache: "no-store" });
      const json = await res.json();
      if (json.status === 1 && Array.isArray(json.data)) {
        setVouchers(json.data);
        if (!testCode && json.data.length > 0) {
          setTestCode(json.data[0].code);
        }
      }
    } catch {}
    setLoading(false);
  }, [testCode]);

  useEffect(() => {
    fetchVouchers();
    const onRefresh = () => fetchVouchers();
    window.addEventListener("admin-refresh", onRefresh);
    return () => window.removeEventListener("admin-refresh", onRefresh);
  }, [fetchVouchers]);

  const handleResetForm = () => {
    setEditingId(null);
    setFormCode("");
    setFormDesc("");
    setFormType("PERCENT");
    setFormValue(15);
    setFormMinOrder(100000);
    setFormMaxDiscount(200000);
    setFormUsageLimit(100);
    setFormValidUntil("2026-12-31");
  };

  const handleEditVoucher = (v: VoucherRecord) => {
    setEditingId(v.id);
    setFormCode(v.code);
    setFormDesc(v.description);
    setFormType(v.discountType);
    setFormValue(v.discountValue);
    setFormMinOrder(v.minOrderValue);
    setFormMaxDiscount(v.maxDiscountAmount);
    setFormUsageLimit(v.usageLimit);
    setFormValidUntil(v.validUntil);
    setErrorMsg(null);
    setBannerMsg(null);
  };

  const handleSaveVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setBannerMsg(null);
    const cleanCode = formCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    if (!cleanCode) {
      setErrorMsg("Please enter a valid alphanumeric voucher code.");
      return;
    }

    setIsSaving(true);
    const payload = {
      code: cleanCode,
      description: formDesc.trim() || `${formValue}${formType === "PERCENT" ? "%" : " VND"} Promotional Discount`,
      discountType: formType,
      discountValue: Number(formValue),
      minOrderValue: Number(formMinOrder),
      maxDiscountAmount: Number(formMaxDiscount),
      usageLimit: Number(formUsageLimit),
      validFrom: "2026-01-01",
      validUntil: formValidUntil || "2026-12-31",
    };

    try {
      if (editingId) {
        const res = await fetch(`${API_BASE}/admin/vouchers/${editingId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok || json.status !== 1) {
          setErrorMsg(json.detail || json.message || "Failed to update voucher.");
        } else {
          setBannerMsg(`Updated voucher "${cleanCode}" in PostgreSQL.`);
          setTestCode(cleanCode);
          handleResetForm();
          await fetchVouchers();
        }
      } else {
        const res = await fetch(`${API_BASE}/admin/vouchers`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok || json.status !== 1) {
          setErrorMsg(json.detail || json.message || "Failed to create voucher.");
        } else {
          setBannerMsg(`Created voucher "${cleanCode}" and synced to Customer Cart & Checkout.`);
          setTestCode(cleanCode);
          handleResetForm();
          await fetchVouchers();
        }
      }
    } catch {
      setErrorMsg("Network error while saving voucher.");
    }
    setIsSaving(false);
  };

  const handleToggleStatus = async (v: VoucherRecord) => {
    const nextStatus = v.status === "ACTIVE" ? "PAUSED" : "ACTIVE";
    try {
      const res = await fetch(`${API_BASE}/admin/vouchers/${v.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        setBannerMsg(`Voucher ${v.code} status changed to ${nextStatus}.`);
        await fetchVouchers();
      }
    } catch {}
  };

  const handleDeleteVoucher = async (v: VoucherRecord) => {
    try {
      const res = await fetch(`${API_BASE}/admin/vouchers/${v.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setBannerMsg(`Deleted voucher ${v.code} from PostgreSQL.`);
        await fetchVouchers();
      }
    } catch {}
  };

  const handleTestVoucherDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testCode.trim()) return;
    try {
      const res = await fetch(
        `${API_BASE}/client/vouchers/validate?code=${encodeURIComponent(
          testCode.trim().toUpperCase()
        )}&subtotal=${testSubtotal}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (res.ok && json.status === 1 && json.data?.valid) {
        setTestResult({
          valid: true,
          message: `Voucher ${json.data.code} applied! Discount: -${Number(
            json.data.discountAmount
          ).toLocaleString("vi-VN")} VND`,
          discountAmount: Number(json.data.discountAmount),
          finalSubtotal: Number(json.data.finalSubtotal),
        });
      } else {
        setTestResult({
          valid: false,
          message: json.detail || json.message || "Voucher rejected.",
        });
      }
    } catch {
      setTestResult({ valid: false, message: "Validation request failed." });
    }
  };

  const filteredVouchers = vouchers.filter((v) => {
    if (statusFilter !== "ALL" && v.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        v.code.toLowerCase().includes(q) ||
        (v.description || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="w-full flex flex-col gap-4 font-sans">
      <section className="bg-white rounded-xl p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-headline text-lg font-bold text-[#280006]">
            Promotional Vouchers &amp; Checkout Discount Control
          </h2>
          <p className="text-xs text-[#71594D] mt-0.5">
            Create, edit, pause, or delete promotional codes. Vouchers immediately discount orders in Customer Cart &amp; Checkout.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="px-2.5 py-1 rounded-md bg-[#D8F3DC] text-[#2D6A4F] font-bold">
            {vouchers.filter((v) => v.status === "ACTIVE").length} Active Codes
          </span>
        </div>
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

      {errorMsg && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-900 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px] text-red-700">error</span>
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-red-700 hover:text-red-950 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-8 bg-white rounded-xl p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#7A3E2D]/10">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search voucher code or description..."
              className="w-60 px-3 py-1.5 rounded-lg bg-[#FFF8F4] border border-[#7A3E2D]/30 text-xs focus:outline-none focus:border-[#4C0816]"
            />

            <div className="inline-flex p-0.5 bg-[#F3EDE9] rounded-lg">
              {(["ALL", "ACTIVE", "PAUSED", "EXPIRED"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                    statusFilter === st
                      ? "bg-[#4C0816] text-[#FFF8F4]"
                      : "text-[#71594D] hover:text-[#280006]"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-[#7A3E2D]/15">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#F3EDE9] text-[#7A3E2D] text-[10px] font-bold uppercase tracking-wider h-9 border-b border-[#7A3E2D]/20">
                  <th className="py-2 px-3">Code</th>
                  <th className="py-2 px-3">Discount</th>
                  <th className="py-2 px-3">Min Order / Cap</th>
                  <th className="py-2 px-3">Redemptions</th>
                  <th className="py-2 px-3">Valid Until</th>
                  <th className="py-2 px-3 text-center">Status</th>
                  <th className="py-2 px-3 text-right">CRUD Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#7A3E2D]/10">
                {filteredVouchers.map((v) => (
                  <tr key={v.id} className="hover:bg-[#FFF8F4]">
                    <td className="py-2.5 px-3">
                      <span className="font-mono font-bold text-[#4C0816] bg-[#FFF8F4] px-2 py-0.5 rounded border border-[#7A3E2D]/25">
                        {v.code}
                      </span>
                      <div className="text-[10px] text-[#71594D] mt-0.5 max-w-[180px] truncate">
                        {v.description}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-[#280006]">
                      {v.discountType === "PERCENT"
                        ? `${v.discountValue}% OFF`
                        : `${Number(v.discountValue).toLocaleString("vi-VN")} VND`}
                    </td>
                    <td className="py-2.5 px-3 text-[11px] font-mono text-[#71594D]">
                      <div>Min: {Number(v.minOrderValue).toLocaleString("vi-VN")}</div>
                      <div>Cap: {Number(v.maxDiscountAmount).toLocaleString("vi-VN")}</div>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[#280006]">
                      {v.usedCount} / {v.usageLimit}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-[#71594D]">
                      {v.validUntil}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          v.status === "ACTIVE"
                            ? "bg-[#D8F3DC] text-[#2D6A4F]"
                            : v.status === "PAUSED"
                            ? "bg-[#FEF3C7] text-[#92400E]"
                            : "bg-stone-200 text-stone-600"
                        }`}
                      >
                        {v.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setTestCode(v.code);
                          }}
                          className="px-2 py-1 rounded bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#280006] text-[10px] font-bold cursor-pointer"
                        >
                          Test
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEditVoucher(v)}
                          className="px-2 py-1 rounded bg-[#4C0816] text-[#FFDEA4] text-[10px] font-bold cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(v)}
                          className="px-2 py-1 rounded bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#71594D] text-[10px] font-bold cursor-pointer"
                        >
                          {v.status === "ACTIVE" ? "Pause" : "Activate"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteVoucher(v)}
                          className="px-2 py-1 rounded bg-red-50 hover:bg-red-100 text-red-700 text-[10px] font-bold cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!loading && filteredVouchers.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-xs text-[#71594D]">
                      No vouchers found matching current filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="bg-white rounded-xl p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-col gap-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#7A3E2D]/10">
              <h3 className="font-headline text-base font-bold text-[#280006]">
                {editingId ? "Edit Voucher" : "Create New Voucher"}
              </h3>
              {editingId && (
                <button
                  type="button"
                  onClick={handleResetForm}
                  className="text-[11px] font-bold text-[#4C0816] underline cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <form onSubmit={handleSaveVoucher} className="space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                    Promo Code
                  </label>
                  <input
                    type="text"
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value.toUpperCase())}
                    placeholder="e.g. CAKEVIP25"
                    className="w-full px-2.5 py-1.5 font-mono font-bold uppercase bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                    Discount Type
                  </label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value as "PERCENT" | "FIXED")}
                    className="w-full px-2.5 py-1.5 font-bold bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-lg"
                  >
                    <option value="PERCENT">Percentage (%)</option>
                    <option value="FIXED">Fixed Amount (VND)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="e.g. 15% off bespoke birthday cakes"
                  className="w-full px-2.5 py-1.5 bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                    {formType === "PERCENT" ? "Discount (%)" : "Discount (VND)"}
                  </label>
                  <input
                    type="number"
                    value={formValue}
                    onChange={(e) => setFormValue(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 font-mono font-bold bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                    Min Order (VND)
                  </label>
                  <input
                    type="number"
                    step="10000"
                    value={formMinOrder}
                    onChange={(e) => setFormMinOrder(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 font-mono bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                    Max Cap (VND)
                  </label>
                  <input
                    type="number"
                    step="10000"
                    value={formMaxDiscount}
                    onChange={(e) => setFormMaxDiscount(Number(e.target.value))}
                    className="w-full px-2 py-1.5 font-mono bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                    Quota Limit
                  </label>
                  <input
                    type="number"
                    value={formUsageLimit}
                    onChange={(e) => setFormUsageLimit(Number(e.target.value))}
                    className="w-full px-2 py-1.5 font-mono bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                    Valid Until
                  </label>
                  <input
                    type="date"
                    value={formValidUntil}
                    onChange={(e) => setFormValidUntil(e.target.value)}
                    className="w-full px-2 py-1.5 font-mono bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-lg"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSaving}
                className="w-full py-2 px-4 rounded-lg bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] font-bold text-xs uppercase tracking-wider shadow-xs cursor-pointer"
              >
                {isSaving
                  ? "Saving..."
                  : editingId
                  ? "Save Voucher Changes"
                  : "Create & Publish Voucher"}
              </button>
            </form>
          </div>

          <div className="bg-white rounded-xl p-4 shadow-xs border border-[#C9A45C] flex flex-col gap-2.5">
            <h3 className="font-headline text-sm font-bold text-[#280006]">
              Checkout Discount Verifier
            </h3>
            <form onSubmit={handleTestVoucherDiscount} className="space-y-2 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-0.5">
                    Voucher Code
                  </label>
                  <input
                    type="text"
                    value={testCode}
                    onChange={(e) => setTestCode(e.target.value.toUpperCase())}
                    className="w-full px-2.5 py-1.5 font-mono font-bold bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-0.5">
                    Cake Subtotal (VND)
                  </label>
                  <input
                    type="number"
                    step="10000"
                    value={testSubtotal}
                    onChange={(e) => setTestSubtotal(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 font-mono bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-1.5 px-3 rounded bg-[#280006] text-[#FFDEA4] font-bold text-xs cursor-pointer"
              >
                Verify Live Discount Calculation
              </button>
            </form>

            {testResult && (
              <div
                className={`p-2.5 rounded-lg text-xs ${
                  testResult.valid
                    ? "bg-emerald-50 border border-emerald-200 text-emerald-900"
                    : "bg-red-50 border border-red-200 text-red-900"
                }`}
              >
                <div className="font-bold">{testResult.message}</div>
                {testResult.valid && (
                  <div className="font-mono text-[11px] mt-1">
                    Payable Subtotal:{" "}
                    <strong>{testResult.finalSubtotal?.toLocaleString("vi-VN")} VND</strong>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
