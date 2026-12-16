"use client";

import React, { useState, useEffect, useCallback } from "react";
import apiClient from "@/utils/apiClient";

export interface SettlementRecord {
  id: string;
  txRef: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  timestamp: string;
  method: "VIETQR_SEPAY" | "COUNTER_CASH" | "COD";
  amount: number;
  status: "VERIFIED" | "DRAWER_COUNTED" | "REMITTED_TO_SAFE" | "AWAITING_REMITTANCE";
  staffHandler: string;
  bankAccountOrNote: string;
}

export interface SettlementResponsePayload {
  sepay_verified_sum: number;
  counter_cash_sum: number;
  cod_collected_sum: number;
  cod_pending_sum: number;
  opening_float: number;
  expected_drawer_cash: number;
  actual_counted_cash: number;
  records: SettlementRecord[];
}

export default function AdminSettlementView() {
  const [data, setData] = useState<SettlementResponsePayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [filterMethod, setFilterMethod] = useState<"ALL" | "VIETQR_SEPAY" | "COUNTER_CASH" | "COD">("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedTx, setSelectedTx] = useState<SettlementRecord | null>(null);
  const [showDrawerModal, setShowDrawerModal] = useState<boolean>(false);
  const [openingFloatInput, setOpeningFloatInput] = useState<number>(2000000);
  const [countedCashInput, setCountedCashInput] = useState<number>(2000000);
  const [savingDrawer, setSavingDrawer] = useState<boolean>(false);
  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [exportFormat, setExportFormat] = useState<"json" | "csv">("json");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const fetchSettlement = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res: any = await apiClient.get("/admin/settlement");
      const payload = res?.data || res;
      if (payload && Array.isArray(payload.records)) {
        setData(payload);
        if (!silent) {
          setOpeningFloatInput(Number(payload.opening_float || 2000000));
          setCountedCashInput(Number(payload.actual_counted_cash ?? payload.expected_drawer_cash ?? 2000000));
        }
      }
    } catch (err: any) {
      if (!silent) showToast(err?.message || "Failed to load settlement ledger.");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchSettlement(false);
    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      void fetchSettlement(true);
    }, 15000);
    const onRefresh = () => void fetchSettlement(true);
    window.addEventListener("focus", onRefresh);
    window.addEventListener("admin-refresh", onRefresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", onRefresh);
      window.removeEventListener("admin-refresh", onRefresh);
    };
  }, [fetchSettlement]);

  const records = data?.records || [];
  const sepaySum = data?.sepay_verified_sum ?? 0;
  const counterCashSum = data?.counter_cash_sum ?? 0;
  const codCollectedSum = data?.cod_collected_sum ?? 0;
  const codPendingSum = data?.cod_pending_sum ?? 0;
  const openingFloat = data?.opening_float ?? 2000000;
  const expectedDrawer = data?.expected_drawer_cash ?? openingFloat + counterCashSum + codCollectedSum;
  const actualCounted = data?.actual_counted_cash ?? expectedDrawer;
  const drawerVariance = actualCounted - expectedDrawer;
  const totalSettledInflow = sepaySum + counterCashSum + codCollectedSum;

  const sepayCount = records.filter((r) => r.method === "VIETQR_SEPAY").length;
  const cashCount = records.filter((r) => r.method === "COUNTER_CASH").length;
  const codCount = records.filter((r) => r.method === "COD").length;

  const filteredRecords = records.filter((tx) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      tx.orderCode.toLowerCase().includes(q) ||
      tx.txRef.toLowerCase().includes(q) ||
      tx.customerName.toLowerCase().includes(q) ||
      tx.customerPhone.toLowerCase().includes(q) ||
      tx.bankAccountOrNote.toLowerCase().includes(q);

    if (!matchesSearch) return false;
    if (filterMethod === "ALL") return true;
    return tx.method === filterMethod;
  });

  const handleSaveDrawer = async () => {
    setSavingDrawer(true);
    try {
      await apiClient.put("/admin/settlement/drawer", {
        opening_float: Number(openingFloatInput),
        actual_counted_cash: Number(countedCashInput),
      });
      await fetchSettlement();
      setShowDrawerModal(false);
      showToast("Saved physical cash drawer reconciliation.");
    } catch (err: any) {
      showToast(err?.message || "Could not update cash drawer balance.");
    } finally {
      setSavingDrawer(false);
    }
  };

  const handleDownloadSettlement = () => {
    if (!data) return;
    if (exportFormat === "json") {
      const content =
        "data:text/json;charset=utf-8," +
        encodeURIComponent(
          JSON.stringify(
            {
              reportTitle: "CustomCakeAI - Payment Settlement & Drawer Ledger",
              exportedAt: new Date().toISOString(),
              sepayVerifiedVnd: sepaySum,
              counterCashVnd: counterCashSum,
              codCollectedVnd: codCollectedSum,
              codPendingVnd: codPendingSum,
              openingFloatVnd: openingFloat,
              expectedDrawerVnd: expectedDrawer,
              actualCountedVnd: actualCounted,
              varianceVnd: drawerVariance,
              records: filteredRecords,
            },
            null,
            2
          )
        );
      const a = document.createElement("a");
      a.setAttribute("href", content);
      a.setAttribute("download", "customcakeai_settlement_ledger.json");
      document.body.appendChild(a);
      a.click();
      a.remove();
    } else {
      const headers = [
        "TransactionRef",
        "OrderCode",
        "CustomerName",
        "CustomerPhone",
        "Timestamp",
        "Method",
        "AmountVND",
        "Status",
        "Handler",
        "BankOrNote",
      ];
      const rows = filteredRecords.map((r) =>
        [
          r.txRef,
          r.orderCode,
          `"${r.customerName.replace(/"/g, '""')}"`,
          r.customerPhone,
          r.timestamp,
          r.method,
          r.amount,
          r.status,
          `"${r.staffHandler.replace(/"/g, '""')}"`,
          `"${r.bankAccountOrNote.replace(/"/g, '""')}"`,
        ].join(",")
      );
      const csvContent =
        "data:text/csv;charset=utf-8," + encodeURIComponent([headers.join(","), ...rows].join("\n"));
      const a = document.createElement("a");
      a.setAttribute("href", csvContent);
      a.setAttribute("download", "customcakeai_settlement_ledger.csv");
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
    setShowExportModal(false);
    showToast(`Exported ${filteredRecords.length} settlement records (${exportFormat.toUpperCase()}).`);
  };

  const methodBadge = (m: SettlementRecord["method"]) => {
    if (m === "VIETQR_SEPAY") {
      return {
        label: "VietQR SePay",
        bg: "bg-[#4C0816]/10",
        text: "text-[#4C0816]",
      };
    }
    if (m === "COUNTER_CASH") {
      return {
        label: "Counter Cash",
        bg: "bg-[#2D6A4F]/10",
        text: "text-[#2D6A4F]",
      };
    }
    return {
      label: "Delivery COD",
      bg: "bg-[#B45309]/10",
      text: "text-[#B45309]",
    };
  };

  return (
    <>
      <div className="w-full flex flex-col gap-5 text-[#1D1B19] animate-fade-in">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#7A3E2D]/20">
          <div>
            <h1 className="font-headline text-xl sm:text-2xl text-[#4C0816] font-bold tracking-tight">
              Payment Settlement &amp; Cash Drawer Reconciliation
            </h1>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-center shrink-0">
            <button
              type="button"
              onClick={() => void fetchSettlement(false)}
              className="h-9 px-3.5 rounded-xl bg-white border border-[#7A3E2D]/30 hover:bg-[#FFF8F4] text-[#4C0816] text-xs font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">refresh</span>
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => setShowDrawerModal(true)}
              className="h-9 px-3.5 rounded-xl bg-white border border-[#7A3E2D]/40 text-[#4C0816] hover:bg-[#F3EDE9] text-xs font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">point_of_sale</span>
              <span>Reconcile Cash Drawer</span>
            </button>

            <button
              type="button"
              onClick={() => setShowExportModal(true)}
              className="h-9 px-4 rounded-xl bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px] text-[#FFDEA4]">download</span>
              <span>Export</span>
            </button>
          </div>
        </header>

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <article className="bg-white rounded-xl border border-[#7A3E2D]/40 p-4 flex flex-col justify-between shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] uppercase tracking-wider text-[#71594D] font-bold">
                VietQR SePay Verified
              </span>
              <span className="bg-[#D8F3DC] text-[#2D6A4F] text-[10px] font-bold px-2 py-0.5 rounded">
                {sepayCount} Transfers
              </span>
            </div>
            <div className="mt-2 font-headline text-2xl font-bold text-[#4C0816]">
              {sepaySum.toLocaleString("vi-VN")} <span className="text-xs font-sans text-[#71594D]">₫</span>
            </div>
            <div className="pt-2 mt-2 border-t border-[#7A3E2D]/10 text-[11px] text-[#71594D] flex items-center justify-between">
              <span>VPBank • 0909322844</span>
              <span className="text-[#2D6A4F] font-bold">Auto-Synced</span>
            </div>
          </article>

          <article className="bg-white rounded-xl border border-[#7A3E2D]/40 p-4 flex flex-col justify-between shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] uppercase tracking-wider text-[#71594D] font-bold">
                Cash &amp; COD Collected
              </span>
              <span className="bg-[#EDCDBE] text-[#4C0816] text-[10px] font-bold px-2 py-0.5 rounded">
                {cashCount + codCount} Orders
              </span>
            </div>
            <div className="mt-2 font-headline text-2xl font-bold text-[#4C0816]">
              {(counterCashSum + codCollectedSum).toLocaleString("vi-VN")}{" "}
              <span className="text-xs font-sans text-[#71594D]">₫</span>
            </div>
            <div className="pt-2 mt-2 border-t border-[#7A3E2D]/10 text-[11px] text-[#71594D]">
              Counter: {counterCashSum.toLocaleString("vi-VN")} ₫ • COD: {codCollectedSum.toLocaleString("vi-VN")} ₫
            </div>
          </article>

          <article className="bg-white rounded-xl border border-[#7A3E2D]/40 p-4 flex flex-col justify-between shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] uppercase tracking-wider text-[#71594D] font-bold">
                Awaiting Remittance
              </span>
              <span className="bg-[#FEF3C7] text-[#B45309] text-[10px] font-bold px-2 py-0.5 rounded">
                Pending
              </span>
            </div>
            <div className="mt-2 font-headline text-2xl font-bold text-[#B45309]">
              {codPendingSum.toLocaleString("vi-VN")} <span className="text-xs font-sans text-[#71594D]">₫</span>
            </div>
            <div className="pt-2 mt-2 border-t border-[#7A3E2D]/10 text-[11px] text-[#71594D]">
              Unsettled QR or COD in transit
            </div>
          </article>

          <article className="bg-white rounded-xl border border-[#7A3E2D]/40 p-4 flex flex-col justify-between shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] uppercase tracking-wider text-[#71594D] font-bold">
                Total Settled Inflow
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                  drawerVariance === 0
                    ? "bg-[#D8F3DC] text-[#2D6A4F]"
                    : "bg-[#FEF3C7] text-[#B45309]"
                }`}
              >
                {drawerVariance === 0 ? "BALANCED" : "VARIANCE"}
              </span>
            </div>
            <div className="mt-2 font-headline text-2xl font-bold text-[#2D6A4F]">
              {totalSettledInflow.toLocaleString("vi-VN")}{" "}
              <span className="text-xs font-sans text-[#71594D]">₫</span>
            </div>
            <div className="pt-2 mt-2 border-t border-[#7A3E2D]/10 text-[11px] text-[#71594D]">
              Drawer Variance: {drawerVariance.toLocaleString("vi-VN")} ₫
            </div>
          </article>
        </section>

        <section className="w-full bg-[#FFF8F4] border border-[#7A3E2D]/40 rounded-xl p-4 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]">calculate</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-headline text-sm sm:text-base font-bold text-[#4C0816]">
                  Physical Safe &amp; Counter Cash Drawer Balance
                </h2>
                <span className="bg-[#D8F3DC] text-[#2D6A4F] text-[10px] font-bold px-2 py-0.5 rounded-full">
                  Live Synced
                </span>
              </div>
              <p className="text-xs text-[#71594D] mt-0.5">
                Opening Float: <strong>{openingFloat.toLocaleString("vi-VN")} ₫</strong> • Cash &amp; COD Sales:{" "}
                <strong>{(counterCashSum + codCollectedSum).toLocaleString("vi-VN")} ₫</strong> • Expected Drawer:{" "}
                <strong>{expectedDrawer.toLocaleString("vi-VN")} ₫</strong> • Counted:{" "}
                <strong>{actualCounted.toLocaleString("vi-VN")} ₫</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowDrawerModal(true)}
            className="px-3.5 py-2 rounded-xl bg-white border border-[#7A3E2D]/40 text-[#4C0816] hover:bg-[#F3EDE9] text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">edit_note</span>
            <span>Update Drawer Count</span>
          </button>
        </section>

        <section className="flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <h2 className="font-headline text-lg text-[#4C0816] font-bold">
                Customer Payment &amp; Settlement Ledger
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-[#F3EDE9] text-[#7A3E2D] font-mono text-xs font-bold border border-[#7A3E2D]/20">
                {filteredRecords.length} Records
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search customer, order, tx ref..."
                  className="pl-9 pr-3 py-1.5 text-xs bg-white border border-[#7A3E2D]/30 rounded-xl text-[#1D1B19] placeholder:text-gray-400 focus:outline-none focus:border-[#4C0816] w-48 sm:w-56"
                />
                <span className="material-symbols-outlined text-[15px] text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2">
                  search
                </span>
              </div>

              <div className="inline-flex rounded-xl bg-[#F3EDE9] p-0.5 border border-[#7A3E2D]/20 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setFilterMethod("ALL")}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    filterMethod === "ALL" ? "bg-white text-[#4C0816] shadow-2xs" : "text-[#71594D]"
                  }`}
                >
                  All ({records.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMethod("VIETQR_SEPAY")}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    filterMethod === "VIETQR_SEPAY" ? "bg-white text-[#4C0816] shadow-2xs" : "text-[#71594D]"
                  }`}
                >
                  VietQR ({sepayCount})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMethod("COUNTER_CASH")}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    filterMethod === "COUNTER_CASH" ? "bg-white text-[#2D6A4F] shadow-2xs" : "text-[#71594D]"
                  }`}
                >
                  Cash ({cashCount})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMethod("COD")}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    filterMethod === "COD" ? "bg-white text-[#B45309] shadow-2xs" : "text-[#71594D]"
                  }`}
                >
                  COD ({codCount})
                </button>
              </div>
            </div>
          </div>

          <div className="w-full overflow-x-auto rounded-xl border border-[#7A3E2D]/50 bg-white shadow-2xs">
            <table className="w-full min-w-[900px] table-fixed border-collapse text-left">
              <colgroup>
                <col style={{ width: "16%" }} />
                <col style={{ width: "22%" }} />
                <col style={{ width: "24%" }} />
                <col style={{ width: "13%" }} />
                <col style={{ width: "15%" }} />
                <col style={{ width: "10%" }} />
              </colgroup>
              <thead>
                <tr className="bg-[#F3EDE9] text-[#7A3E2D] font-bold text-[11px] uppercase tracking-wider h-10 border-b border-[#7A3E2D]/30">
                  <th className="px-3.5 py-2.5 align-middle">Order &amp; Timestamp</th>
                  <th className="px-3.5 py-2.5 align-middle">Customer Account</th>
                  <th className="px-3.5 py-2.5 align-middle">Payment Channel &amp; Ref</th>
                  <th className="px-3.5 py-2.5 align-middle">Amount (VND)</th>
                  <th className="px-3.5 py-2.5 align-middle">Status</th>
                  <th className="px-3.5 py-2.5 align-middle text-right">Audit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#7A3E2D]/15 text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[#71594D]">
                      Loading payment settlement records...
                    </td>
                  </tr>
                ) : filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[#71594D] italic">
                      No payment records match your search query.
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((tx) => {
                    const mBadge = methodBadge(tx.method);
                    return (
                      <tr key={tx.id} className="hover:bg-[#FFF8F4]/80 transition-colors">
                        <td className="px-3.5 py-2.5 align-middle whitespace-nowrap">
                          <div className="flex flex-col">
                            <span className="font-mono font-bold text-[#4C0816]">{tx.orderCode}</span>
                            <span className="text-[11px] text-gray-500">{tx.timestamp}</span>
                          </div>
                        </td>
                        <td className="px-3.5 py-2.5 align-middle">
                          <div className="flex flex-col">
                            <span className="font-bold text-[#1D1B19] truncate">{tx.customerName}</span>
                            <span className="text-[10px] text-[#71594D] font-mono">{tx.customerPhone}</span>
                          </div>
                        </td>
                        <td className="px-3.5 py-2.5 align-middle">
                          <div className="flex flex-col">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${mBadge.bg} ${mBadge.text}`}
                              >
                                {mBadge.label}
                              </span>
                              <span className="font-mono font-bold text-[11px] text-[#1D1B19]">
                                {tx.txRef}
                              </span>
                            </div>
                            <span className="text-[10px] text-[#71594D] truncate mt-0.5" title={tx.bankAccountOrNote}>
                              {tx.bankAccountOrNote}
                            </span>
                          </div>
                        </td>
                        <td className="px-3.5 py-2.5 align-middle whitespace-nowrap">
                          <span className="font-bold font-mono text-sm text-[#4C0816]">
                            {tx.amount.toLocaleString("vi-VN")} ₫
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5 align-middle whitespace-nowrap">
                          {tx.status !== "AWAITING_REMITTANCE" ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#D8F3DC] text-[#2D6A4F]">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#2D6A4F]" />
                              {tx.status === "VERIFIED"
                                ? "SePay Verified"
                                : tx.status === "DRAWER_COUNTED"
                                ? "In Cash Drawer"
                                : "Remitted"}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FEF3C7] text-[#B45309]">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#B45309]" />
                              Awaiting Payment
                            </span>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 align-middle text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedTx(tx)}
                            className="px-2.5 py-1 rounded-lg bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] font-bold text-xs transition-colors cursor-pointer"
                          >
                            Trace
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {showDrawerModal && (
        <div className="fixed inset-0 z-[10000] overflow-y-auto">
          <div
            onClick={() => setShowDrawerModal(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity cursor-pointer"
          />
          <div className="fixed inset-0 flex items-center justify-center p-4 pointer-events-none">
            <div className="bg-white rounded-2xl border border-[#7A3E2D]/40 shadow-2xl w-full max-w-md overflow-hidden flex flex-col p-5 gap-4 pointer-events-auto">
              <div className="flex items-center justify-between border-b border-[#7A3E2D]/15 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px]">point_of_sale</span>
                  </div>
                  <div>
                    <h3 className="font-headline text-base font-bold text-[#4C0816]">
                      Cash Drawer Reconciliation
                    </h3>
                    <span className="text-xs text-[#71594D]">Save physical drawer count</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDrawerModal(false)}
                  className="w-7 h-7 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-500 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-[#4C0816]">Opening Change Float (VND):</label>
                  <input
                    type="number"
                    step={50000}
                    value={openingFloatInput}
                    onChange={(e) => setOpeningFloatInput(Number(e.target.value) || 0)}
                    className="w-full h-9 px-3 rounded-xl border border-[#7A3E2D]/30 bg-[#FFF8F4] font-mono font-bold text-xs text-[#1D1B19]"
                  />
                </div>

                <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 flex justify-between items-center">
                  <span className="text-gray-600 font-medium">Expected Drawer Total (Float + Cash/COD):</span>
                  <span className="font-mono font-bold text-[#2D6A4F]">
                    {(openingFloatInput + counterCashSum + codCollectedSum).toLocaleString("vi-VN")} ₫
                  </span>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-bold text-[#4C0816]">Actual Physical Counted Cash (VND):</label>
                  <input
                    type="number"
                    step={10000}
                    value={countedCashInput}
                    onChange={(e) => setCountedCashInput(Number(e.target.value) || 0)}
                    className="w-full h-9 px-3 rounded-xl border border-[#7A3E2D]/30 bg-[#FFF8F4] font-mono font-bold text-xs text-[#1D1B19]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowDrawerModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#F3EDE9] text-[#4C0816] text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={savingDrawer}
                  onClick={handleSaveDrawer}
                  className="px-5 py-2 rounded-xl bg-[#4C0816] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {savingDrawer ? "Saving..." : "Save Reconciliation"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedTx && (
        <div className="fixed inset-0 z-[10000] overflow-y-auto">
          <div
            onClick={() => setSelectedTx(null)}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity cursor-pointer"
          />
          <div className="fixed inset-0 flex items-center justify-center p-4 pointer-events-none">
            <div className="bg-white rounded-2xl border border-[#7A3E2D]/40 shadow-2xl w-full max-w-md overflow-hidden flex flex-col p-5 gap-4 pointer-events-auto">
              <div className="flex items-center justify-between border-b border-[#7A3E2D]/15 pb-3">
                <div>
                  <h3 className="font-headline text-base font-bold text-[#4C0816]">
                    Payment Transaction Trace
                  </h3>
                  <span className="text-xs text-[#71594D] font-mono font-bold">{selectedTx.txRef}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTx(null)}
                  className="w-7 h-7 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-500 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>

              <div className="space-y-2 text-xs divide-y divide-gray-100">
                <div className="flex justify-between py-1.5">
                  <span className="text-gray-500">Order Code:</span>
                  <span className="font-mono font-bold text-[#4C0816]">{selectedTx.orderCode}</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-gray-500">Customer:</span>
                  <span className="font-bold text-[#1D1B19]">
                    {selectedTx.customerName} ({selectedTx.customerPhone})
                  </span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-gray-500">Method:</span>
                  <span className="font-semibold text-[#1D1B19]">{selectedTx.method}</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-gray-500">Handler:</span>
                  <span className="font-medium text-[#1D1B19]">{selectedTx.staffHandler}</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-gray-500">Bank / Note:</span>
                  <span className="font-mono text-[#71594D] text-right max-w-[220px]">
                    {selectedTx.bankAccountOrNote}
                  </span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-gray-500">Timestamp:</span>
                  <span className="font-mono text-[#1D1B19]">{selectedTx.timestamp}</span>
                </div>
                <div className="flex justify-between py-2 text-sm font-bold text-[#4C0816]">
                  <span>Settled Amount:</span>
                  <span className="font-mono">{selectedTx.amount.toLocaleString("vi-VN")} ₫</span>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedTx(null)}
                  className="px-5 py-2 rounded-xl bg-[#4C0816] text-white text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showExportModal && (
        <div className="fixed inset-0 z-[10000] overflow-y-auto">
          <div
            onClick={() => setShowExportModal(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity cursor-pointer"
          />
          <div className="fixed inset-0 flex items-center justify-center p-4 pointer-events-none">
            <div className="bg-white rounded-2xl border border-[#7A3E2D]/40 shadow-2xl w-full max-w-md overflow-hidden flex flex-col p-5 gap-4 pointer-events-auto">
              <div className="flex items-center justify-between border-b border-[#7A3E2D]/15 pb-3">
                <h3 className="font-headline text-base font-bold text-[#4C0816]">
                  Export Settlement Ledger
                </h3>
                <button
                  type="button"
                  onClick={() => setShowExportModal(false)}
                  className="w-7 h-7 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-500 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => setExportFormat("json")}
                  className={`p-3 rounded-xl border flex items-center gap-2 cursor-pointer ${
                    exportFormat === "json"
                      ? "border-[#4C0816] bg-[#FFF8F4] font-bold text-[#4C0816]"
                      : "border-gray-200 text-[#71594D]"
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">data_object</span>
                  <span>JSON Format</span>
                </button>
                <button
                  type="button"
                  onClick={() => setExportFormat("csv")}
                  className={`p-3 rounded-xl border flex items-center gap-2 cursor-pointer ${
                    exportFormat === "csv"
                      ? "border-[#4C0816] bg-[#FFF8F4] font-bold text-[#4C0816]"
                      : "border-gray-200 text-[#71594D]"
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">table_chart</span>
                  <span>CSV Spreadsheet</span>
                </button>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowExportModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#F3EDE9] text-[#4C0816] text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSettlement}
                  className="px-5 py-2 rounded-xl bg-[#4C0816] text-white text-xs font-bold cursor-pointer"
                >
                  Download
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-[10001] bg-[#280006] text-white px-4 py-2.5 rounded-xl shadow-xl border border-[#C9A45C]/50 flex items-center gap-2.5 text-xs">
          <span className="material-symbols-outlined text-[16px] text-[#FFDEA4]">check_circle</span>
          <span>{toastMessage}</span>
        </div>
      )}
    </>
  );
}
