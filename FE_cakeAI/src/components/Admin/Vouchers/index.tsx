"use client";

import React, { useState, useEffect, useCallback } from "react";
import { getStaffAuthHeaders } from "@/stores/staffAuthStore";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";

export interface AdminVoucher {
  id: string;
  code: string;
  description: string;
  discountType: "PERCENT" | "FIXED";
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount: number;
  usedCount: number;
  usageLimit: number;
  validFrom: string;
  validUntil: string;
  status: "ACTIVE" | "PAUSED" | "EXPIRED";
}

function formatApiErrorMessage(err: unknown, fallback: string): string {
  if (!err) return fallback;
  if (typeof err === "string") return err;
  if (Array.isArray(err)) {
    const msgs = err
      .map((item) => {
        if (typeof item === "string") return item;
        if (item && typeof item === "object") {
          return (item as any).msg || (item as any).message || JSON.stringify(item);
        }
        return String(item);
      })
      .filter(Boolean);
    return msgs.join(", ") || fallback;
  }
  if (typeof err === "object") {
    const obj = err as Record<string, any>;
    if (obj.detail) return formatApiErrorMessage(obj.detail, fallback);
    if (obj.message) return formatApiErrorMessage(obj.message, fallback);
    if (obj.msg) return String(obj.msg);
    return JSON.stringify(err);
  }
  return String(err);
}

export default function AdminVouchersManagementView() {
  const [vouchers, setVouchers] = useState<AdminVoucher[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"ALL" | "ACTIVE" | "PAUSED">("ALL");
  const [editingId, setEditingId] = useState<string | null>(null);

  const [isVoucherModalOpen, setIsVoucherModalOpen] = useState(false);
  const [isTestModalOpen, setIsTestModalOpen] = useState(false);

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
      const res = await fetch(`${API_BASE}/admin/vouchers`, {
        cache: "no-store",
        headers: getStaffAuthHeaders(),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.status === 1 && Array.isArray(json.data)) {
        setVouchers(json.data);
        if (json.data.length > 0) {
          setTestCode((prev) => prev || json.data[0].code);
        }
      } else {
        setErrorMsg(formatApiErrorMessage(json.detail || json.message, "Failed to load vouchers."));
      }
    } catch {
      setErrorMsg("Network error loading vouchers.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchVouchers();
    const onRefresh = () => fetchVouchers();
    window.addEventListener("focus", onRefresh);
    window.addEventListener("admin-refresh", onRefresh);
    return () => {
      window.removeEventListener("focus", onRefresh);
      window.removeEventListener("admin-refresh", onRefresh);
    };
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

  const handleOpenCreateModal = () => {
    handleResetForm();
    setIsVoucherModalOpen(true);
  };

  const handleOpenEditModal = (v: AdminVoucher) => {
    setEditingId(v.id);
    setFormCode(v.code);
    setFormDesc(v.description || "");
    setFormType(v.discountType);
    setFormValue(v.discountValue);
    setFormMinOrder(Number(v.minOrderAmount ?? (v as any).minOrderValue ?? 0));
    setFormMaxDiscount(v.maxDiscountAmount);
    setFormUsageLimit(v.usageLimit);
    setFormValidUntil(v.validUntil);
    setIsVoucherModalOpen(true);
  };

  const handleOpenTestModal = (code?: string) => {
    if (code) setTestCode(code);
    setIsTestModalOpen(true);
  };

  const handleSaveVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setBannerMsg(null);
    if (!formCode.trim()) {
      setErrorMsg("Voucher code is required.");
      return;
    }
    setIsSaving(true);
    try {
      if (editingId) {
        const res = await fetch(`${API_BASE}/admin/vouchers/${editingId}`, {
          method: "PUT",
          headers: getStaffAuthHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({
            code: formCode.trim().toUpperCase(),
            description: formDesc.trim(),
            discountType: formType,
            discountValue: Number(formValue),
            minOrderAmount: Number(formMinOrder),
            maxDiscountAmount: Number(formMaxDiscount),
            usageLimit: Number(formUsageLimit),
            validUntil: formValidUntil,
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || json.status !== 1) {
          setErrorMsg(formatApiErrorMessage(json.detail || json.message || json.errors, "Failed to update voucher."));
        } else {
          setBannerMsg(`Updated voucher ${json.data.code}.`);
          handleResetForm();
          setIsVoucherModalOpen(false);
          await fetchVouchers();
        }
      } else {
        const res = await fetch(`${API_BASE}/admin/vouchers`, {
          method: "POST",
          headers: getStaffAuthHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({
            code: formCode.trim().toUpperCase(),
            description: formDesc.trim(),
            discountType: formType,
            discountValue: Number(formValue),
            minOrderAmount: Number(formMinOrder),
            maxDiscountAmount: Number(formMaxDiscount),
            usageLimit: Number(formUsageLimit),
            validUntil: formValidUntil,
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || json.status !== 1) {
          setErrorMsg(formatApiErrorMessage(json.detail || json.message || json.errors, "Failed to create voucher."));
        } else {
          setBannerMsg(`Created voucher ${json.data.code}.`);
          handleResetForm();
          setIsVoucherModalOpen(false);
          await fetchVouchers();
        }
      }
    } catch {
      setErrorMsg("Network error while saving voucher.");
    }
    setIsSaving(false);
  };

  const handleToggleStatus = async (v: AdminVoucher) => {
    const nextStatus = v.status === "ACTIVE" ? "PAUSED" : "ACTIVE";
    setErrorMsg(null);
    try {
      const res = await fetch(`${API_BASE}/admin/vouchers/${v.id}/status`, {
        method: "PATCH",
        headers: getStaffAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.status === 1) {
        setBannerMsg(`Voucher ${v.code} status changed to ${nextStatus}.`);
        await fetchVouchers();
      } else {
        setErrorMsg(formatApiErrorMessage(json.detail || json.message, `Failed to update status for ${v.code}.`));
      }
    } catch {
      setErrorMsg(`Network error updating status for ${v.code}.`);
    }
  };

  const handleDeleteVoucher = async (v: AdminVoucher) => {
    setErrorMsg(null);
    try {
      const res = await fetch(`${API_BASE}/admin/vouchers/${v.id}`, {
        method: "DELETE",
        headers: getStaffAuthHeaders(),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.status === 1) {
        setBannerMsg(`Removed voucher ${v.code}.`);
        await fetchVouchers();
      } else {
        setErrorMsg(formatApiErrorMessage(json.detail || json.message, `Failed to remove voucher ${v.code}.`));
      }
    } catch {
      setErrorMsg(`Network error removing voucher ${v.code}.`);
    }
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
      if (json.status === 1 && json.data) {
        const disc = Number(json.data.discount_amount || 0);
        const finalSub =
          json.data.final_subtotal !== undefined && json.data.final_subtotal !== null
            ? Number(json.data.final_subtotal)
            : Math.max(0, testSubtotal - disc);
        setTestResult({
          valid: true,
          message: `Voucher Applied: -${disc.toLocaleString("vi-VN")} VND discount`,
          discountAmount: disc,
          finalSubtotal: finalSub,
        });
      } else {
        setTestResult({
          valid: false,
          message: json.message || "Invalid voucher code for this subtotal.",
        });
      }
    } catch {
      setTestResult({
        valid: false,
        message: "Network error validating voucher.",
      });
    }
  };

  const filteredVouchers = vouchers.filter((v) => {
    if (activeTab === "ALL") return true;
    return v.status === activeTab;
  });

  return (
    <div className="w-full flex flex-col gap-4 font-sans">
      {/* Clean Header Bar with Direct Action Triggers */}
      <section className="bg-white rounded-xl p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-headline text-lg font-bold text-[#280006]">
            Promotional Vouchers &amp; Checkout Discount Control
          </h2>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="px-3.5 py-2 rounded-lg bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">add_circle</span>
            <span>+ Create Voucher</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenTestModal()}
            className="px-3.5 py-2 rounded-lg bg-white hover:bg-[#FFF8F4] text-[#4C0816] text-xs font-bold flex items-center gap-1.5 border border-[#7A3E2D]/25 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">verified</span>
            <span>Test Discount Engine</span>
          </button>

          <span className="px-2.5 py-1 rounded-md bg-[#D8F3DC] text-[#2D6A4F] text-xs font-mono font-bold">
            {vouchers.filter((v) => v.status === "ACTIVE").length} Active Codes
          </span>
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
            <span>{typeof errorMsg === "string" ? errorMsg : JSON.stringify(errorMsg)}</span>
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

      {/* Full-Width Expansive Vouchers Table */}
      <section className="w-full bg-white rounded-xl p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#7A3E2D]/10">
          <h3 className="font-headline text-base font-bold text-[#280006]">
            Active &amp; Scheduled Vouchers ({filteredVouchers.length})
          </h3>
          <div className="inline-flex p-0.5 bg-[#F3EDE9] rounded-lg">
            {(["ALL", "ACTIVE", "PAUSED"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                  activeTab === tab
                    ? "bg-[#4C0816] text-[#FFF8F4]"
                    : "text-[#71594D] hover:text-[#280006]"
                }`}
              >
                {tab === "ALL" ? "All Vouchers" : tab}
              </button>
            ))}
          </div>
        </div>

        <div className="w-full overflow-x-auto rounded-lg border border-[#7A3E2D]/15">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="bg-[#F3EDE9] text-[#7A3E2D] text-[10px] font-bold uppercase tracking-wider h-10 border-b border-[#7A3E2D]/20">
                <th className="py-2.5 px-3.5">Voucher Code</th>
                <th className="py-2.5 px-3.5">Discount Rate</th>
                <th className="py-2.5 px-3.5">Threshold &amp; Cap</th>
                <th className="py-2.5 px-3.5">Usage / Quota</th>
                <th className="py-2.5 px-3.5">Expiry Date</th>
                <th className="py-2.5 px-3.5 text-center">Status</th>
                <th className="py-2.5 px-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#7A3E2D]/10">
              {filteredVouchers.map((v) => (
                <tr key={v.id} className="hover:bg-[#FFF8F4] transition-colors">
                  <td className="py-3 px-3.5">
                    <div className="font-mono font-bold text-[#4C0816] text-sm">{v.code}</div>
                    <div className="text-[11px] text-[#71594D] mt-0.5">{v.description || "General Promo"}</div>
                  </td>
                  <td className="py-3 px-3.5 font-bold text-[#280006]">
                    {v.discountType === "PERCENT"
                      ? `${v.discountValue}% OFF`
                      : `-${Number(v.discountValue).toLocaleString("vi-VN")} VND`}
                  </td>
                  <td className="py-3 px-3.5 text-[11px] text-[#71594D] font-mono">
                    <div>Min: {Number(v.minOrderAmount).toLocaleString("vi-VN")} VND</div>
                    <div>Cap: {Number(v.maxDiscountAmount).toLocaleString("vi-VN")} VND</div>
                  </td>
                  <td className="py-3 px-3.5 font-mono text-[#280006] font-semibold">
                    {v.usedCount} / {v.usageLimit}
                  </td>
                  <td className="py-3 px-3.5 font-mono text-[11px] text-[#71594D]">
                    {v.validUntil}
                  </td>
                  <td className="py-3 px-3.5 text-center">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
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
                  <td className="py-3 px-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenTestModal(v.code)}
                        className="px-2.5 py-1 rounded bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#280006] text-[11px] font-bold cursor-pointer"
                        title="Test this code in Checkout Engine"
                      >
                        Test
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(v)}
                        className="px-2.5 py-1 rounded bg-[#4C0816] text-[#FFDEA4] text-[11px] font-bold cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(v)}
                        className="px-2.5 py-1 rounded bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#71594D] text-[11px] font-bold cursor-pointer"
                      >
                        {v.status === "ACTIVE" ? "Pause" : "Activate"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteVoucher(v)}
                        className="px-2.5 py-1 rounded bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-bold cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && filteredVouchers.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-xs text-[#71594D]">
                    No vouchers found matching current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Pop-up Modal: Create / Edit Voucher */}
      {isVoucherModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg p-6 sm:p-7 shadow-2xl border-2 border-[#7A3E2D]/20 relative max-h-[92vh] overflow-y-auto space-y-4 animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-[#7A3E2D]/15">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#C9A45C] block">
                  Promotional Engine
                </span>
                <h3 className="font-headline text-lg sm:text-xl font-bold text-[#4C0816]">
                  {editingId ? "Edit Promotion Voucher" : "Create New Promotion Voucher"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsVoucherModalOpen(false);
                  handleResetForm();
                }}
                className="w-8 h-8 rounded-full bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] flex items-center justify-center font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveVoucher} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#71594D] mb-1">
                  Voucher Code
                </label>
                <input
                  type="text"
                  value={formCode}
                  onChange={(e) => setFormCode(e.target.value.toUpperCase())}
                  placeholder="e.g. WELCOME15 or SPECIAL2026"
                  className="w-full px-3.5 py-2 text-xs font-mono font-bold bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl focus:outline-none focus:border-[#4C0816]"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#71594D] mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="e.g. 15% discount for first custom bespoke cake"
                  className="w-full px-3.5 py-2 text-xs bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl focus:outline-none focus:border-[#4C0816]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#71594D] mb-1">
                    Discount Type
                  </label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value as "PERCENT" | "FIXED")}
                    className="w-full px-3 py-2 text-xs font-bold bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl focus:outline-none focus:border-[#4C0816]"
                  >
                    <option value="PERCENT">Percent (%)</option>
                    <option value="FIXED">Fixed (VND)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#71594D] mb-1">
                    Value
                  </label>
                  <input
                    type="number"
                    value={formValue}
                    onChange={(e) => setFormValue(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-mono font-bold bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl focus:outline-none focus:border-[#4C0816]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#71594D] mb-1">
                    Min Order (VND)
                  </label>
                  <input
                    type="number"
                    step="10000"
                    value={formMinOrder}
                    onChange={(e) => setFormMinOrder(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-mono bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl focus:outline-none focus:border-[#4C0816]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#71594D] mb-1">
                    Max Cap (VND)
                  </label>
                  <input
                    type="number"
                    step="10000"
                    value={formMaxDiscount}
                    onChange={(e) => setFormMaxDiscount(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-mono bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl focus:outline-none focus:border-[#4C0816]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#71594D] mb-1">
                    Quota Limit
                  </label>
                  <input
                    type="number"
                    value={formUsageLimit}
                    onChange={(e) => setFormUsageLimit(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-mono bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl focus:outline-none focus:border-[#4C0816]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#71594D] mb-1">
                    Valid Until
                  </label>
                  <input
                    type="date"
                    value={formValidUntil}
                    onChange={(e) => setFormValidUntil(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl focus:outline-none focus:border-[#4C0816]"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-[#7A3E2D]/15 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsVoucherModalOpen(false);
                    handleResetForm();
                  }}
                  className="px-4 py-2 rounded-xl border border-[#7A3E2D]/30 text-xs font-bold text-[#71594D] hover:bg-[#F3EDE9] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 rounded-xl bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] text-xs font-bold shadow-xs cursor-pointer disabled:opacity-60"
                >
                  {isSaving ? "Saving..." : editingId ? "Save Changes" : "Create & Publish"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Pop-up Modal: Test Voucher Discount Verifier */}
      {isTestModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 sm:p-7 shadow-2xl border-2 border-[#C9A45C]/40 relative space-y-4 animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-[#7A3E2D]/15">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#C9A45C] block">
                  Simulation &amp; Audit
                </span>
                <h3 className="font-headline text-lg font-bold text-[#4C0816]">
                  Checkout Discount Verifier
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsTestModalOpen(false);
                  setTestResult(null);
                }}
                className="w-8 h-8 rounded-full bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] flex items-center justify-center font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleTestVoucherDiscount} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold uppercase text-[#71594D] mb-1">
                  Voucher Code
                </label>
                <input
                  type="text"
                  value={testCode}
                  onChange={(e) => setTestCode(e.target.value.toUpperCase())}
                  className="w-full px-3.5 py-2 font-mono font-bold text-sm bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl"
                  placeholder="e.g. WELCOME10"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-[#71594D] mb-1">
                  Cake Subtotal (VND)
                </label>
                <input
                  type="number"
                  step="10000"
                  value={testSubtotal}
                  onChange={(e) => setTestSubtotal(Number(e.target.value))}
                  className="w-full px-3.5 py-2 font-mono text-sm bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl"
                  required
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] font-bold text-xs shadow-xs cursor-pointer"
              >
                Verify Live Discount Calculation
              </button>
            </form>

            {testResult && (
              <div
                className={`p-3.5 rounded-2xl text-xs ${
                  testResult.valid
                    ? "bg-emerald-50 border border-emerald-200 text-emerald-900"
                    : "bg-red-50 border border-red-200 text-red-900"
                }`}
              >
                <div className="font-bold">{testResult.message}</div>
                {testResult.valid && (
                  <div className="font-mono text-xs mt-1.5 pt-1.5 border-t border-emerald-200/60">
                    Payable Subtotal:{" "}
                    <strong>{testResult.finalSubtotal?.toLocaleString("vi-VN")} VND</strong>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
