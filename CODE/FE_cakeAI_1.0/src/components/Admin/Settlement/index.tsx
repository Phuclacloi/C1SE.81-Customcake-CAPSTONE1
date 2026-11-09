"use client";

import React, { useState } from "react";

// ----------------------------------------------------------------------------
// DATA TYPES & INTERFACES
// ----------------------------------------------------------------------------
export interface SettlementTransaction {
  id: string;
  orderCode: string;
  cakeDetails: string;
  transactionRef: string;
  timestamp: string;
  paymentMethod: "VIETQR" | "CASH_DRAWER" | "COD";
  channelLabel: string;
  amount: number;
  status: "RECONCILED" | "PENDING_REMITTANCE" | "DRAWER_DEPOSITED";
  cashierName?: string;
  bankTraceId?: string;
}

export interface CashDenomination {
  value: number;
  label: string;
  count: number;
}

export default function AdminSettlementView() {
  // 1. Transactions dataset for today's financial closing (24 orders)
  const [transactions, setTransactions] = useState<SettlementTransaction[]>([
    {
      id: "TX-01",
      orderCode: "#CC-2609-881",
      cakeDetails: "2-Tier Valrhona Chocolate & Raspberries (16cm+20cm)",
      transactionRef: "VPB-SEPAY-99881",
      timestamp: "Today • 14:15:30",
      paymentMethod: "VIETQR",
      channelLabel: "VietQR (VPBank • SePay Webhook)",
      amount: 858000,
      status: "RECONCILED",
      bankTraceId: "TXID-8891440212-VN",
    },
    {
      id: "TX-02",
      orderCode: "#CC-2609-879",
      cakeDetails: "Single 20cm Kyoto Uji Matcha Opera",
      transactionRef: "VPB-SEPAY-99879",
      timestamp: "Today • 13:40:12",
      paymentMethod: "VIETQR",
      channelLabel: "VietQR (VPBank • SePay Webhook)",
      amount: 320000,
      status: "RECONCILED",
      bankTraceId: "TXID-8891440198-VN",
    },
    {
      id: "TX-03",
      orderCode: "#CC-2609-875",
      cakeDetails: "Single 20cm Tahitian Vanilla & Fresh Strawberries",
      transactionRef: "POS-REC-104",
      timestamp: "Today • 12:20:05",
      paymentMethod: "CASH_DRAWER",
      channelLabel: "In-Store Cash Drawer (Tray #1)",
      amount: 320000,
      status: "DRAWER_DEPOSITED",
      cashierName: "Nguyen Huu Phuc (NV-BH)",
    },
    {
      id: "TX-04",
      orderCode: "#CC-2609-872",
      cakeDetails: "Single 24cm Belgian Dark Ganache Grand Family",
      transactionRef: "COD-AHAMOVE-82",
      timestamp: "Today • 11:05:44",
      paymentMethod: "COD",
      channelLabel: "Delivery COD (Ahamove • Driver Tran Duc)",
      amount: 445000,
      status: "PENDING_REMITTANCE",
    },
    {
      id: "TX-05",
      orderCode: "#CC-2609-868",
      cakeDetails: "Single 16cm Bento Silk Caramel Petite",
      transactionRef: "VPB-SEPAY-99868",
      timestamp: "Today • 10:15:20",
      paymentMethod: "VIETQR",
      channelLabel: "VietQR (VPBank • SePay Webhook)",
      amount: 270000,
      status: "RECONCILED",
      bankTraceId: "TXID-8891439904-VN",
    },
    {
      id: "TX-06",
      orderCode: "#CC-2609-865",
      cakeDetails: "Single 20cm Red Velvet Cocoa Silk",
      transactionRef: "POS-REC-102",
      timestamp: "Today • 09:30:15",
      paymentMethod: "CASH_DRAWER",
      channelLabel: "In-Store Cash Drawer (Tray #1)",
      amount: 420000,
      status: "DRAWER_DEPOSITED",
      cashierName: "Nguyen Huu Phuc (NV-BH)",
    },
    {
      id: "TX-07",
      orderCode: "#CC-2609-862",
      cakeDetails: "Single 16cm Passionfruit Meringue Petite",
      transactionRef: "COD-GRAB-14",
      timestamp: "Today • 08:45:00",
      paymentMethod: "COD",
      channelLabel: "Delivery COD (GrabExpress • Driver Le Van)",
      amount: 280000,
      status: "PENDING_REMITTANCE",
    },
  ]);

  // 2. Physical Cash Drawer Denomination Sheet (Polymer VND Notes)
  const initialDenominations: CashDenomination[] = [
    { value: 500000, label: "500,000 ₫", count: 2 }, // 1,000,000
    { value: 200000, label: "200,000 ₫", count: 2 }, // 400,000
    { value: 100000, label: "100,000 ₫", count: 3 }, // 300,000
    { value: 50000, label: "50,000 ₫", count: 1 },  // 50,000
    { value: 20000, label: "20,000 ₫", count: 0 },  // 0
    { value: 10000, label: "10,000 ₫", count: 0 },  // 0
  ];
  const [denominations, setDenominations] = useState<CashDenomination[]>(initialDenominations);
  const [openingFloat] = useState<number>(500000); // 500k opening change float
  const [cashierSignoffNote, setCashierSignoffNote] = useState(
    "Morning and evening retail cash drawer balanced. Cash registers match 100% with POS turnover."
  );

  // 3. Modals & Filters
  const [filterMethod, setFilterMethod] = useState<"ALL" | "VIETQR" | "CASH_DRAWER" | "COD">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTxForAudit, setSelectedTxForAudit] = useState<SettlementTransaction | null>(null);
  const [showDrawerModal, setShowDrawerModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportFormat, setExportFormat] = useState<"xlsx" | "csv">("xlsx");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // 4. Calculations
  const vietQrTotal = 6450000;
  const cashDrawerExpected = 1250000;
  const codPendingTotal = 725000;
  const totalSettledInflow = vietQrTotal + cashDrawerExpected + codPendingTotal;

  // Counted cash in drawer
  const actualCountedCash = denominations.reduce((sum, d) => sum + d.value * d.count, 0);
  const expectedTotalWithFloat = cashDrawerExpected + openingFloat; // 1,250,000 + 500,000 = 1,750,000
  const drawerVariance = actualCountedCash - expectedTotalWithFloat;

  // Filtered list
  const filteredTransactions = transactions.filter((tx) => {
    const matchesSearch =
      tx.orderCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tx.transactionRef.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tx.cakeDetails.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;
    if (filterMethod === "ALL") return true;
    return tx.paymentMethod === filterMethod;
  });

  // Handle denomination count input
  const handleCountChange = (index: number, val: number) => {
    setDenominations((prev) =>
      prev.map((d, i) => (i === index ? { ...d, count: Math.max(0, val) } : d))
    );
  };

  // Save drawer sign-off
  const handleSaveDrawerSignoff = () => {
    setShowDrawerModal(false);
    showToast(`✓ Cash drawer settlement complete! Counted cash: ${actualCountedCash.toLocaleString("vi-VN")} VND (Variance: ${drawerVariance.toLocaleString("vi-VN")} ₫)`);
  };

  // Export action
  const handleDownloadSettlement = () => {
    const dataStr =
      "data:text/json;charset=utf-8," +
      encodeURIComponent(
        JSON.stringify(
          {
            report: "Daily Payment Settlement & Cash Drawer Balancing",
            date: "October 08, 2026",
            vietQrDeposits: vietQrTotal,
            cashDrawerSales: cashDrawerExpected,
            openingFloat: openingFloat,
            actualCountedCash: actualCountedCash,
            drawerVariance: drawerVariance,
            pendingCod: codPendingTotal,
            totalGrossInflow: totalSettledInflow,
            transactions: transactions,
          },
          null,
          2
        )
      );
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `daily_settlement_ledger_oct_2026.${exportFormat === "xlsx" ? "json" : "csv"}`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    setShowExportModal(false);
    showToast(`✓ Exported Daily Settlement Ledger (${exportFormat.toUpperCase()}).`);
  };

  return (
    <>
      <div className="w-full flex flex-col gap-6 text-[#1D1B19] animate-fade-in">
        {/* =========================================================================
            1. TOP OPERATIONAL UTILITY & PAGE HEADER BAR
           ========================================================================= */}
        <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-[#7A3E2D]/20">
          <div className="flex flex-col gap-1.5 max-w-3xl">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs uppercase tracking-wider text-[#71594D] font-bold">
                Admin Workbench
              </span>
              <span className="text-gray-300">/</span>
              <span className="text-xs uppercase tracking-wider text-[#71594D] font-bold">
                Production &amp; Accounting
              </span>
              <span className="text-gray-300">/</span>
              <span className="text-xs uppercase tracking-wider text-[#4C0816] font-bold px-2 py-0.5 rounded bg-[#EDCDBE]">
                Settlement &amp; Cash Drawer
              </span>
            </div>

            <h1 className="font-headline text-2xl sm:text-3xl lg:text-[32px] text-[#4C0816] font-bold tracking-tight">
              Payment Settlement &amp; Cash Drawer Balancing
            </h1>

            <p className="text-xs sm:text-sm text-[#71594D] leading-relaxed">
              Reconcile daily VietQR bank transfers, front-counter cash drawer balances, and delivery driver COD collections against verified store orders with zero revenue leakage.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start lg:self-center shrink-0">
            {/* Count Cash Drawer CTA */}
            <button
              type="button"
              onClick={() => setShowDrawerModal(true)}
              className="h-11 px-5 rounded-full bg-white border border-[#7A3E2D]/40 text-[#4C0816] hover:bg-[#F3EDE9] text-xs sm:text-sm font-bold flex items-center gap-2 shadow-2xs transition-all active:scale-95 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">point_of_sale</span>
              <span>Count Cash Drawer</span>
            </button>

            {/* Export Settlement Ledger CTA */}
            <button
              type="button"
              onClick={() => setShowExportModal(true)}
              className="h-11 px-5 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px] text-[#FFDEA4]">download</span>
              <span>Export Settlement Ledger</span>
            </button>
          </div>
        </header>

        {/* =========================================================================
            2. TOP KPI RECONCILIATION SUMMARY CARDS (4 FINANCIAL BALANCE CARDS)
           ========================================================================= */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: VietQR Bank Deposits */}
          <article className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-5 sm:p-6 flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs uppercase tracking-wider text-[#71594D] font-bold">
                Total VietQR Bank Deposits
              </span>
              <div className="w-10 h-10 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 flex items-center justify-center text-[#4C0816]">
                <span className="material-symbols-outlined text-[22px]">account_balance</span>
              </div>
            </div>

            <div className="mt-2">
              <div className="font-headline text-2xl sm:text-3xl font-bold text-[#4C0816] tracking-tight">
                6,450,000 <span className="text-xs font-sans text-[#71594D]">₫</span>
              </div>
            </div>

            <div className="pt-3 mt-2 border-t border-[#7A3E2D]/15 flex items-center justify-between text-xs text-[#71594D]">
              <span className="inline-flex items-center gap-1 font-semibold text-[#2D6A4F] text-[11px] bg-[#D8F3DC] px-2 py-0.5 rounded">
                <span className="material-symbols-outlined text-[14px]">verified</span>
                100% Matched • 18 Transfers
              </span>
              <span className="text-[11px] font-bold text-[#71594D]">Auto-cleared</span>
            </div>
          </article>

          {/* Card 2: Physical Counter Cash in Drawer */}
          <article className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-5 sm:p-6 flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs uppercase tracking-wider text-[#71594D] font-bold">
                Counter Cash in Drawer
              </span>
              <div className="w-10 h-10 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 flex items-center justify-center text-[#4C0816]">
                <span className="material-symbols-outlined text-[22px]">point_of_sale</span>
              </div>
            </div>

            <div className="mt-2">
              <div className="font-headline text-2xl sm:text-3xl font-bold text-[#4C0816] tracking-tight">
                1,250,000 <span className="text-xs font-sans text-[#71594D]">₫</span>
              </div>
            </div>

            <div className="pt-3 mt-2 border-t border-[#7A3E2D]/15 flex items-center justify-between text-xs text-[#71594D]">
              <span className="inline-flex items-center gap-1 font-semibold text-[#2D6A4F] text-[11px] bg-[#D8F3DC] px-2 py-0.5 rounded">
                <span className="material-symbols-outlined text-[14px]">check_circle</span>
                Reconciled • 4 POS Walk-ins
              </span>
              <span className="text-[11px] font-bold text-[#71594D]">Shift A+B</span>
            </div>
          </article>

          {/* Card 3: Delivery COD Courier Remittance */}
          <article className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-5 sm:p-6 flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs uppercase tracking-wider text-[#71594D] font-bold">
                Delivery COD Collections
              </span>
              <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] flex items-center justify-center text-[#B45309]">
                <span className="material-symbols-outlined text-[22px]">local_shipping</span>
              </div>
            </div>

            <div className="mt-2">
              <div className="font-headline text-2xl sm:text-3xl font-bold text-[#B45309] tracking-tight">
                725,000 <span className="text-xs font-sans text-[#71594D]">₫</span>
              </div>
            </div>

            <div className="pt-3 mt-2 border-t border-[#7A3E2D]/15 flex items-center justify-between text-xs text-[#71594D]">
              <span className="inline-flex items-center gap-1 font-semibold text-[#B45309] text-[11px] bg-[#FEF3C7] px-2 py-0.5 rounded">
                <span className="material-symbols-outlined text-[14px]">schedule</span>
                2 Orders Dispatched
              </span>
              <span className="text-[11px] font-bold text-[#B45309]">Pending Handoff</span>
            </div>
          </article>

          {/* Card 4: Discrepancy Audit & Settlement Status */}
          <article className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-5 sm:p-6 flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs uppercase tracking-wider text-[#71594D] font-bold">
                Total Daily Inflow
              </span>
              <span className="bg-[#D8F3DC] text-[#2D6A4F] text-[10px] font-bold px-2 py-0.5 rounded border border-[#B7E4C7]">
                STATUS: BALANCED
              </span>
            </div>

            <div className="mt-2">
              <div className="font-headline text-2xl sm:text-3xl font-bold text-[#2D6A4F] tracking-tight">
                8,425,000 <span className="text-xs font-sans text-[#71594D]">₫</span>
              </div>
            </div>

            <div className="pt-3 mt-2 border-t border-[#7A3E2D]/15 flex items-center justify-between text-xs text-[#71594D]">
              <span className="inline-flex items-center gap-1 font-bold text-[#2D6A4F] text-xs">
                <span className="material-symbols-outlined text-[15px]">done_all</span>
                Variance: 0 ₫ (Perfect Match)
              </span>
              <span className="text-[10px] text-gray-400 font-mono">16:42 ICT</span>
            </div>
          </article>
        </section>

        {/* =========================================================================
            3. CASH DRAWER AUDIT & RECONCILIATION SUMMARY BOX
           ========================================================================= */}
        <section className="w-full bg-[#FFF8F4] border-[1.5px] border-[#7A3E2D] rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center shrink-0 shadow-xs">
              <span className="material-symbols-outlined text-[24px]">calculate</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <h2 className="font-headline text-base sm:text-lg font-bold text-[#4C0816]">
                  Front-Counter Cash Drawer Balance Audit (End-of-Day Shift)
                </h2>
                <span className="bg-[#D8F3DC] text-[#2D6A4F] text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Reconciled
                </span>
              </div>
              <p className="text-xs text-[#71594D] leading-relaxed">
                Opening Float: <strong>500,000 ₫</strong> • Shift Cash Sales: <strong>1,250,000 ₫</strong> • Expected Drawer: <strong>1,750,000 ₫</strong> • Actual Counted: <strong>{actualCountedCash.toLocaleString("vi-VN")} ₫</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowDrawerModal(true)}
            className="px-5 py-2.5 rounded-xl bg-white border border-[#7A3E2D]/40 text-[#4C0816] hover:bg-[#F3EDE9] text-xs font-bold transition-all shadow-2xs whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[17px]">edit_note</span>
            <span>View / Update Cash Count</span>
          </button>
        </section>

        {/* =========================================================================
            4. DAILY SETTLEMENT LEDGER TABLE
           ========================================================================= */}
        <section className="flex flex-col gap-3">
          {/* Table Header & Method Filters */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
            <div className="flex items-center gap-2.5">
              <h2 className="font-headline text-xl text-[#4C0816] font-bold">
                Daily Settlement &amp; Reconciliation Ledger
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-[#F3EDE9] text-[#7A3E2D] font-mono text-xs font-bold border border-[#7A3E2D]/20">
                {filteredTransactions.length} Transactions
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Search */}
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search ref or order code..."
                  className="pl-8 pr-3 py-1.5 text-xs bg-white border border-[#7A3E2D]/30 rounded-xl text-[#1D1B19] placeholder:text-gray-400 focus:outline-none focus:border-[#4C0816] w-44 sm:w-56 shadow-2xs"
                />
                <span className="material-symbols-outlined text-[16px] text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2">
                  search
                </span>
              </div>

              {/* Filter Tabs */}
              <div className="inline-flex rounded-xl bg-[#F3EDE9] p-0.5 border border-[#7A3E2D]/20 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setFilterMethod("ALL")}
                  className={`px-3 py-1 rounded-lg transition-all ${
                    filterMethod === "ALL"
                      ? "bg-white text-[#4C0816] shadow-2xs"
                      : "text-[#71594D] hover:text-[#4C0816]"
                  }`}
                >
                  All (24)
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMethod("VIETQR")}
                  className={`px-3 py-1 rounded-lg transition-all ${
                    filterMethod === "VIETQR"
                      ? "bg-white text-[#4C0816] shadow-2xs"
                      : "text-[#71594D] hover:text-[#4C0816]"
                  }`}
                >
                  VietQR Bank (18)
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMethod("CASH_DRAWER")}
                  className={`px-3 py-1 rounded-lg transition-all ${
                    filterMethod === "CASH_DRAWER"
                      ? "bg-white text-[#4C0816] shadow-2xs"
                      : "text-[#71594D] hover:text-[#4C0816]"
                  }`}
                >
                  Counter Cash (4)
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMethod("COD")}
                  className={`px-3 py-1 rounded-lg transition-all ${
                    filterMethod === "COD"
                      ? "bg-white text-[#B45309] shadow-2xs"
                      : "text-[#71594D] hover:text-[#B45309]"
                  }`}
                >
                  Courier COD (2)
                </button>
              </div>
            </div>
          </div>

          {/* Table Container with Rigid 1.5px Terracotta Border */}
          <div className="w-full overflow-x-auto min-w-0 rounded-2xl border-[1.5px] border-[#7A3E2D] bg-white shadow-xs">
            <table className="w-full min-w-[920px] table-fixed border-collapse text-left">
              <colgroup>
                <col style={{ width: "24%" }} />
                <col style={{ width: "22%" }} />
                <col style={{ width: "16%" }} />
                <col style={{ width: "14%" }} />
                <col style={{ width: "14%" }} />
                <col style={{ width: "10%" }} />
              </colgroup>
              <thead>
                <tr className="bg-[#F3EDE9] text-[#7A3E2D] font-bold text-xs uppercase tracking-wider h-12 border-b border-[#7A3E2D]/40">
                  <th className="px-4 py-3.5 align-middle whitespace-nowrap" scope="col">
                    ORDER &amp; SPECIFICATION
                  </th>
                  <th className="px-4 py-3.5 align-middle whitespace-nowrap" scope="col">
                    PAYMENT CHANNEL &amp; REF
                  </th>
                  <th className="px-4 py-3.5 align-middle whitespace-nowrap" scope="col">
                    TIMESTAMP
                  </th>
                  <th className="px-4 py-3.5 align-middle whitespace-nowrap" scope="col">
                    CAKE NET REVENUE
                  </th>
                  <th className="px-4 py-3.5 align-middle whitespace-nowrap" scope="col">
                    SETTLED STATUS
                  </th>
                  <th className="px-4 py-3.5 align-middle text-right whitespace-nowrap" scope="col">
                    ACTION
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#7A3E2D]/20 text-xs">
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-[#71594D] italic">
                      No settlement records match your query.
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-[#FFF8F4]/80 transition-colors">
                      {/* Column 1: Order Ref & Cake */}
                      <td className="px-4 py-3.5 align-middle">
                        <div className="flex flex-col min-w-0">
                          <span className="font-mono font-bold text-xs text-[#4C0816]">{tx.orderCode}</span>
                          <span className="text-[11px] text-[#544243] truncate font-medium mt-0.5" title={tx.cakeDetails}>
                            {tx.cakeDetails}
                          </span>
                        </div>
                      </td>

                      {/* Column 2: Channel & Ref */}
                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="font-mono font-bold text-[11px] text-[#1D1B19]">
                            {tx.transactionRef}
                          </span>
                          <span className="text-[10px] text-[#71594D] truncate font-medium" title={tx.channelLabel}>
                            {tx.channelLabel}
                          </span>
                        </div>
                      </td>

                      {/* Column 3: Timestamp */}
                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <span className="text-xs text-[#544243] font-medium">{tx.timestamp}</span>
                      </td>

                      {/* Column 4: Amount */}
                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <span className="font-bold font-mono text-sm text-[#4C0816]">
                          {tx.amount.toLocaleString("vi-VN")} ₫
                        </span>
                      </td>

                      {/* Column 5: Status */}
                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        {tx.status === "RECONCILED" && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#D8F3DC] text-[#2D6A4F] border border-[#B7E4C7]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#2D6A4F]"></span>
                            ✓ Reconciled
                          </span>
                        )}
                        {tx.status === "DRAWER_DEPOSITED" && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#D8F3DC] text-[#2D6A4F] border border-[#B7E4C7]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#2D6A4F]"></span>
                            ✓ In Drawer
                          </span>
                        )}
                        {tx.status === "PENDING_REMITTANCE" && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#B45309] animate-pulse"></span>
                            ⏳ Pending Remittance
                          </span>
                        )}
                      </td>

                      {/* Column 6: Action */}
                      <td className="px-4 py-3.5 align-middle text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedTxForAudit(tx)}
                          className="px-2.5 py-1 rounded-lg bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] font-bold text-xs transition-colors cursor-pointer"
                        >
                          [Audit]
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* =========================================================================
          POP-UP MODAL 1: PHYSICAL CASH DRAWER COUNTING SHEET MODAL DIALOG
         ========================================================================= */}
      {showDrawerModal && (
        <div className="fixed inset-0 z-[10000] overflow-y-auto">
          {/* Backdrop */}
          <div
            onClick={() => setShowDrawerModal(false)}
            className="fixed inset-0 bg-black/75 backdrop-blur-xs transition-opacity cursor-pointer"
          />

          {/* Centered Modal Card */}
          <div className="fixed inset-0 flex items-center justify-center p-4 pointer-events-none">
            <div className="bg-white rounded-2xl border border-[#7A3E2D]/40 shadow-2xl w-full max-w-lg overflow-hidden flex flex-col p-6 gap-4 pointer-events-auto max-h-[92vh]">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-[#7A3E2D]/15 pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[22px]">point_of_sale</span>
                  </div>
                  <div>
                    <h3 className="font-headline text-lg font-bold text-[#4C0816]">
                      End-of-Day Cash Drawer Counting Sheet
                    </h3>
                    <span className="text-xs text-[#71594D]">Shift Close Reconciliation • Station ADM-01</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowDrawerModal(false)}
                  className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-500 hover:text-black cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>

              {/* Cash Reconciliation Summary Bar */}
              <div className="grid grid-cols-3 gap-2 text-center p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 text-xs">
                <div>
                  <span className="text-gray-500 block text-[10px] uppercase font-bold">Opening Float</span>
                  <span className="font-bold font-mono text-[#1D1B19]">{openingFloat.toLocaleString("vi-VN")} ₫</span>
                </div>
                <div>
                  <span className="text-gray-500 block text-[10px] uppercase font-bold">Shift POS Sales</span>
                  <span className="font-bold font-mono text-[#4C0816]">{cashDrawerExpected.toLocaleString("vi-VN")} ₫</span>
                </div>
                <div>
                  <span className="text-gray-500 block text-[10px] uppercase font-bold">Expected Total</span>
                  <span className="font-bold font-mono text-[#2D6A4F]">{expectedTotalWithFloat.toLocaleString("vi-VN")} ₫</span>
                </div>
              </div>

              {/* Denominations Table Input */}
              <div className="flex flex-col gap-2 overflow-y-auto pr-1">
                <span className="text-xs font-bold text-[#4C0816] uppercase tracking-wider">
                  Physical Polymer Note Counting:
                </span>
                <div className="space-y-1.5 text-xs">
                  {denominations.map((denom, idx) => (
                    <div
                      key={denom.value}
                      className="flex items-center justify-between p-2 rounded-xl bg-gray-50 border border-gray-200"
                    >
                      <span className="font-bold font-mono text-[#4C0816] w-24">{denom.label}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-gray-500">Count:</span>
                        <input
                          type="number"
                          min={0}
                          value={denom.count}
                          onChange={(e) => handleCountChange(idx, parseInt(e.target.value) || 0)}
                          className="w-16 h-8 rounded-lg border border-[#7A3E2D]/30 bg-white font-mono font-bold text-center text-xs focus:outline-none focus:border-[#4C0816]"
                        />
                      </div>
                      <span className="font-mono font-bold text-[#1D1B19] w-28 text-right">
                        {(denom.value * denom.count).toLocaleString("vi-VN")} ₫
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Total & Variance Callout */}
              <div className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                drawerVariance === 0
                  ? "bg-emerald-50 border-emerald-200 text-[#2D6A4F]"
                  : "bg-red-50 border-red-200 text-red-700"
              }`}>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px]">
                    {drawerVariance === 0 ? "check_circle" : "error"}
                  </span>
                  <span>
                    Counted: <strong>{actualCountedCash.toLocaleString("vi-VN")} ₫</strong>
                  </span>
                </div>
                <span className="font-bold font-mono">
                  Variance: {drawerVariance === 0 ? "0 VND (100% Balanced)" : `${drawerVariance.toLocaleString("vi-VN")} ₫`}
                </span>
              </div>

              {/* Cashier Sign-off Note */}
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-[#4C0816]">Shift Handover Notes:</label>
                <textarea
                  rows={2}
                  value={cashierSignoffNote}
                  onChange={(e) => setCashierSignoffNote(e.target.value)}
                  className="w-full bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl p-2.5 text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                />
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowDrawerModal(false)}
                  className="px-4 py-2 rounded-full bg-[#F3EDE9] text-[#4C0816] text-xs font-bold hover:bg-[#EDCDBE] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveDrawerSignoff}
                  className="px-6 py-2.5 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold shadow-md cursor-pointer flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px]">save</span>
                  <span>Save & Settle Cash Drawer</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          POP-UP MODAL 2: TRANSACTION SETTLEMENT DETAIL AUDIT DIALOG
         ========================================================================= */}
      {selectedTxForAudit && (
        <div className="fixed inset-0 z-[10000] overflow-y-auto">
          {/* Backdrop */}
          <div
            onClick={() => setSelectedTxForAudit(null)}
            className="fixed inset-0 bg-black/75 backdrop-blur-xs transition-opacity cursor-pointer"
          />

          {/* Centered Modal Card */}
          <div className="fixed inset-0 flex items-center justify-center p-4 pointer-events-none">
            <div className="bg-white rounded-2xl border border-[#7A3E2D]/40 shadow-2xl w-full max-w-md overflow-hidden flex flex-col p-6 gap-4 pointer-events-auto">
              <div className="flex items-center justify-between border-b border-[#7A3E2D]/15 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px]">fact_check</span>
                  </div>
                  <div>
                    <h3 className="font-headline text-lg font-bold text-[#4C0816]">
                      Audit Transaction Trace
                    </h3>
                    <span className="text-xs text-gray-500 font-mono font-bold">
                      {selectedTxForAudit.transactionRef}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedTxForAudit(null)}
                  className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-500 hover:text-black cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>

              {/* Details List */}
              <div className="space-y-2 text-xs divide-y divide-gray-100">
                <div className="flex justify-between py-1.5">
                  <span className="text-gray-500">Order Code:</span>
                  <span className="font-mono font-bold text-[#4C0816]">{selectedTxForAudit.orderCode}</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-gray-500">Product:</span>
                  <span className="font-medium text-[#1D1B19] text-right truncate max-w-[220px]" title={selectedTxForAudit.cakeDetails}>
                    {selectedTxForAudit.cakeDetails}
                  </span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-gray-500">Channel / Method:</span>
                  <span className="font-medium text-[#1D1B19]">{selectedTxForAudit.channelLabel}</span>
                </div>
                {selectedTxForAudit.bankTraceId && (
                  <div className="flex justify-between py-1.5">
                    <span className="text-gray-500">Bank Webhook Trace:</span>
                    <span className="font-mono font-bold text-[#2D6A4F]">{selectedTxForAudit.bankTraceId}</span>
                  </div>
                )}
                {selectedTxForAudit.cashierName && (
                  <div className="flex justify-between py-1.5">
                    <span className="text-gray-500">Cashier Agent:</span>
                    <span className="font-bold text-[#1D1B19]">{selectedTxForAudit.cashierName}</span>
                  </div>
                )}
                <div className="flex justify-between py-2 text-sm font-bold border-t border-[#7A3E2D]/20">
                  <span className="text-[#4C0816]">Settled Cake Revenue:</span>
                  <span className="font-mono text-[#4C0816] text-base">
                    {selectedTxForAudit.amount.toLocaleString("vi-VN")} ₫
                  </span>
                </div>
              </div>

              {/* Audit Badge */}
              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-[#2D6A4F] flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-bold">
                  <span className="material-symbols-outlined text-[16px]">verified</span>
                  Cleared &amp; Matched via Ledger
                </span>
                <span className="text-[10px] font-mono font-bold bg-emerald-100 px-2 py-0.5 rounded">
                  AUTHENTICATED
                </span>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedTxForAudit(null)}
                  className="px-6 py-2 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold cursor-pointer"
                >
                  Close Audit
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          POP-UP MODAL 3: EXPORT SETTLEMENT LEDGER DIALOG
         ========================================================================= */}
      {showExportModal && (
        <div className="fixed inset-0 z-[10000] overflow-y-auto">
          {/* Backdrop */}
          <div
            onClick={() => setShowExportModal(false)}
            className="fixed inset-0 bg-black/75 backdrop-blur-xs transition-opacity cursor-pointer"
          />

          {/* Centered Modal Card */}
          <div className="fixed inset-0 flex items-center justify-center p-4 pointer-events-none">
            <div className="bg-white rounded-2xl border border-[#7A3E2D]/40 shadow-2xl w-full max-w-md overflow-hidden flex flex-col p-6 gap-4 pointer-events-auto">
              <div className="flex items-center justify-between border-b border-[#7A3E2D]/15 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[22px]">download</span>
                  </div>
                  <div>
                    <h3 className="font-headline text-lg font-bold text-[#4C0816]">
                      Export Settlement Ledger
                    </h3>
                    <span className="text-xs text-[#71594D]">Daily Payment Reconciliation File</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowExportModal(false)}
                  className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-500 hover:text-black cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>

              <p className="text-xs text-[#544243] leading-relaxed">
                Export verified daily payment transactions including VietQR SePay, in-store cash drawers, and courier COD remittances.
              </p>

              {/* Format Select */}
              <div className="flex flex-col gap-2 text-xs">
                <label className="font-bold text-[#4C0816]">Choose File Format:</label>
                <div className="grid grid-cols-2 gap-3">
                  <label
                    onClick={() => setExportFormat("xlsx")}
                    className={`p-3 rounded-xl border flex items-center gap-2.5 cursor-pointer transition-all ${
                      exportFormat === "xlsx"
                        ? "border-[#4C0816] bg-[#FFF8F4] ring-2 ring-[#4C0816]/20 font-bold text-[#4C0816]"
                        : "border-gray-200 text-[#71594D]"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[20px]">table_chart</span>
                    <span>Excel (.xlsx)</span>
                  </label>

                  <label
                    onClick={() => setExportFormat("csv")}
                    className={`p-3 rounded-xl border flex items-center gap-2.5 cursor-pointer transition-all ${
                      exportFormat === "csv"
                        ? "border-[#4C0816] bg-[#FFF8F4] ring-2 ring-[#4C0816]/20 font-bold text-[#4C0816]"
                        : "border-gray-200 text-[#71594D]"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[20px]">csv</span>
                    <span>CSV Format (.csv)</span>
                  </label>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowExportModal(false)}
                  className="px-4 py-2 rounded-full bg-[#F3EDE9] text-[#4C0816] text-xs font-bold hover:bg-[#EDCDBE] cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleDownloadSettlement}
                  className="px-6 py-2 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold cursor-pointer flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px]">file_download</span>
                  <span>Download Ledger</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TOAST NOTIFICATION POPUP
         ========================================================================= */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-[10001] bg-[#280006] text-white px-5 py-3 rounded-2xl shadow-2xl border border-[#C9A45C]/50 flex items-center gap-3 animate-fade-in text-xs sm:text-sm">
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
    </>
  );
}
